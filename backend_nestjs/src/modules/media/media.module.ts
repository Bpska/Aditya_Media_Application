import { Module } from '@nestjs/common';
import { MediaService } from './media.service';
import { MediaController } from './media.controller';
import { StorageService } from './storage/storage.service';
import { VideoProviderService } from './storage/video-provider.service';
import { MediaTranscodeWorker } from './media-transcode.worker';

@Module({
  controllers: [MediaController],
  providers: [MediaService, StorageService, VideoProviderService, MediaTranscodeWorker],
})
export class MediaModule {}
