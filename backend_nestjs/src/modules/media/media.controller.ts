import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { MediaService } from './media.service';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator';
import type { Response } from 'express';
import { Public } from '../../common/decorators/public.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { CreateUploadUrlDto, UploadImageDto, VideoLinkDto } from './dto/media.dto';
import { MEDIA_SIZE_LIMITS } from './media-signatures';

@ApiTags('media')
@ApiBearerAuth()
@Controller('media')
export class MediaController {
  constructor(private readonly media: MediaService) {}

  @Roles('editor', 'admin', 'superadmin')
  @Get('images')
  images(@Query() page: PaginationDto) {
    return this.media.images(page.page, page.limit);
  }

  @Roles('editor', 'admin', 'superadmin')
  @Post('images')
  uploadImage(@CurrentUser('id') userId: string, @Body() body: UploadImageDto) {
    return this.media.uploadImage(userId, body.filename, body.data);
  }

  @Roles('admin', 'superadmin')
  @Delete('images/:id')
  deleteImage(@Param('id', ParseUUIDPipe) id: string) {
    return this.media.deleteImage(id);
  }

  @Public()
  @Get(':id/image')
  async readImage(@Param('id', ParseUUIDPipe) id: string, @Res() response: Response) {
    const image = await this.media.readImage(id);
    response.set('Cache-Control', 'public, max-age=31536000, immutable');
    response.type(image.contentType).send(Buffer.from(image.bytes));
  }

  @Roles('editor', 'admin', 'superadmin')
  @Post('video-link')
  videoLink(@CurrentUser('id') userId: string, @Body() dto: VideoLinkDto) {
    return this.media.videoLink(userId, dto.url, dto.posterUrl);
  }

  @Roles('editor', 'admin', 'superadmin')
  @Post('upload-video')
  @UseInterceptors(
    FileInterceptor('file', {
      dest: 'uploads/tmp',
      limits: { fileSize: MEDIA_SIZE_LIMITS.video, files: 1, fields: 1, fieldSize: 32 },
    }),
  )
  @ApiOperation({ summary: 'Direct video upload (up to 1 GB) with automatic ffmpeg compression' })
  uploadDirectVideo(
    @CurrentUser('id') userId: string,
    @UploadedFile() file: { path: string } | undefined,
    @Body('quality') quality?: string,
  ) {
    return this.media.uploadDirectVideo(userId, file, quality);
  }

  @Public()
  @Get(':id/video')
  async readVideo(@Param('id', ParseUUIDPipe) id: string, @Res() response: Response) {
    const filePath = await this.media.resolveVideoPath(id);
    response.set('Cache-Control', 'public, max-age=86400');
    response.sendFile(filePath);
  }

  @Roles('editor', 'admin', 'superadmin')
  @Post('upload-url')
  @ApiOperation({ summary: 'Get a signed upload URL and create a pending media asset' })
  createUploadUrl(@CurrentUser('id') userId: string, @Body() dto: CreateUploadUrlDto) {
    return this.media.createUploadUrl(userId, dto.type);
  }

  @Roles('editor', 'admin', 'superadmin')
  @Post(':id/complete')
  @ApiOperation({ summary: 'Mark upload complete; triggers CDN/transcode (HLS for video)' })
  complete(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() actor: AuthUser) {
    return this.media.completeUpload(id, actor);
  }

  @Roles('editor', 'admin', 'superadmin')
  @Get(':id/upload-status')
  uploadStatus(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() actor: AuthUser) {
    return this.media.uploadStatus(id, actor);
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.media.get(id);
  }
}
