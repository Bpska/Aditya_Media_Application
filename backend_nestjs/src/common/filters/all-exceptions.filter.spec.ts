/// <reference types="jest" />
jest.mock('@nestjs/common', () => {
  class HttpException extends Error {
    constructor(
      private readonly res: unknown,
      private readonly status: number,
    ) {
      super(typeof res === 'string' ? res : 'HttpException');
    }
    getStatus() {
      return this.status;
    }
    getResponse() {
      return this.res;
    }
  }
  return {
    Catch: () => () => undefined,
    Logger: class {
      warn() {}
      log() {}
      error() {}
    },
    HttpException,
    BadRequestException: class extends HttpException {
      constructor(res: unknown) {
        super(res, 400);
      }
    },
    HttpStatus: { INTERNAL_SERVER_ERROR: 500, CONFLICT: 409, NOT_FOUND: 404, BAD_REQUEST: 400 },
  };
});
import { ArgumentsHost, BadRequestException, HttpStatus } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AllExceptionsFilter } from './all-exceptions.filter';

function createHost(id = 'req-123') {
  const json = jest.fn();
  const status = jest.fn().mockReturnValue({ json });
  const req = { id, method: 'POST', url: '/api/v1/test' };
  const host = {
    switchToHttp: () => ({
      getResponse: () => ({ status }),
      getRequest: () => req,
    }),
  } as unknown as ArgumentsHost;
  return { host, status, json };
}

describe('AllExceptionsFilter', () => {
  const filter = new AllExceptionsFilter();

  it('preserves HttpException status and attaches requestId', () => {
    const { host, status, json } = createHost('req-400');
    filter.catch(new BadRequestException('Invalid payload'), host);

    expect(status).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        statusCode: HttpStatus.BAD_REQUEST,
        requestId: 'req-400',
      }),
    );
  });

  it('maps Prisma P2002 unique constraint error to 409 Conflict', () => {
    const { host, status, json } = createHost('req-409');
    const err = new Prisma.PrismaClientKnownRequestError('Unique failed', {
      code: 'P2002',
      clientVersion: '7.10.1',
    });
    filter.catch(err, host);

    expect(status).toHaveBeenCalledWith(HttpStatus.CONFLICT);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: HttpStatus.CONFLICT,
        requestId: 'req-409',
      }),
    );
  });
});
