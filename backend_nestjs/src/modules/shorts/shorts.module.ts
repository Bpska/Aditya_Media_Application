import { Module } from '@nestjs/common';
import { ShortsService } from './shorts.service';
import { ShortsController } from './shorts.controller';

@Module({ controllers: [ShortsController], providers: [ShortsService] })
export class ShortsModule {}
