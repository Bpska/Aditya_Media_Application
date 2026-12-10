import { Module } from '@nestjs/common';
import { MediaService } from './media.service';
import { MediaController } from './media.controller';
import { StorageService } from './storage/storage.service';

@Module({ controllers: [MediaController], providers: [MediaService, StorageService] })
export class MediaModule {}
