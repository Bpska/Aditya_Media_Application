import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { IsIn, IsOptional } from 'class-validator';

class TodayQueryDto {
  @IsOptional() @IsIn(['od', 'en', 'hi']) lang?: 'od' | 'en' | 'hi';
}
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AstrologyService } from './astrology.service';
import { RasiDto } from './dto/rasi.dto';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('astrology')
@Controller('astrology')
export class AstrologyController {
  constructor(private readonly astrology: AstrologyService) {}

  @Public()
  @Get('today')
  @ApiOperation({ summary: 'All 12 rasi for today (cached)' })
  today(@Query() q: TodayQueryDto) {
    return this.astrology.today(q.lang);
  }

  @Public()
  @Get('live')
  @ApiOperation({ summary: 'Fetch live open-source daily readings for all 12 rasi' })
  live() {
    return this.astrology.liveReadings();
  }

  @Public()
  @Get('panchang/today')
  panchang() {
    return this.astrology.panchangToday();
  }

  @ApiBearerAuth()
  @Roles('editor', 'admin', 'superadmin')
  @Post('rasi')
  @ApiOperation({ summary: 'Publish/update a rasi prediction' })
  upsert(@Body() dto: RasiDto) {
    return this.astrology.upsertRasi(dto);
  }
}
