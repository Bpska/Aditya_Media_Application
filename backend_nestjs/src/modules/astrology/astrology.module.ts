import { Module } from '@nestjs/common';
import { AstrologyService } from './astrology.service';
import { AstrologyController } from './astrology.controller';

@Module({ controllers: [AstrologyController], providers: [AstrologyService] })
export class AstrologyModule {}
