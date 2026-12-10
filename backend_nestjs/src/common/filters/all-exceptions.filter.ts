import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Request, Response } from 'express';
import { captureException } from '../observability/sentry';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exception');

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request & { id?: string }>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let payload: unknown = 'Internal server error';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      payload = exception.getResponse();
    } else if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      if (exception.code === 'P2002') {
        status = HttpStatus.CONFLICT;
        payload = { message: 'Resource already exists (unique constraint violation)' };
      } else if (exception.code === 'P2025') {
        status = HttpStatus.NOT_FOUND;
        payload = { message: 'Requested record was not found' };
      } else if (exception.code === 'P2003') {
        status = HttpStatus.BAD_REQUEST;
        payload = { message: 'Invalid reference (foreign key constraint)' };
      }
    }

    if (status >= 500) {
      this.logger.error(
        `[${request.id ?? '-'}] ${request.method} ${request.url}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
      captureException(exception);
    }

    response.status(status).json({
      success: false,
      statusCode: status,
      requestId: request.id,
      path: request.url,
      timestamp: new Date().toISOString(),
      error: typeof payload === 'string' ? { message: payload } : payload,
    });
  }
}
