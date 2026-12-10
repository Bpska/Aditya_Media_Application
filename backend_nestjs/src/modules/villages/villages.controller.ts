import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { VillagesService } from './villages.service';
import { QueryVillageDto } from './dto/query-village.dto';
import { VillageCorrectionDto } from './dto/village-correction.dto';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('villages')
@Controller('villages')
export class VillagesController {
  constructor(private readonly villages: VillagesService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Search villages by name / PIN / police station / district' })
  search(@Query() q: QueryVillageDto) {
    return this.villages.search(q);
  }

  @Public()
  @Get(':id')
  detail(@Param('id', ParseUUIDPipe) id: string) {
    return this.villages.detail(id);
  }

  @ApiBearerAuth()
  @Post(':id/corrections')
  @ApiOperation({ summary: 'Report wrong info for a village' })
  report(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
    @Body() dto: VillageCorrectionDto,
  ) {
    return this.villages.submitCorrection(id, userId, dto);
  }

  @ApiBearerAuth()
  @Roles('admin', 'superadmin')
  @Get('corrections/pending')
  pending() {
    return this.villages.pendingCorrections();
  }

  @ApiBearerAuth()
  @Roles('admin', 'superadmin')
  @Patch('corrections/:id/approve')
  approve(@Param('id', ParseUUIDPipe) id: string, @CurrentUser('id') reviewer: string) {
    return this.villages.reviewCorrection(id, 'approved', reviewer);
  }

  @ApiBearerAuth()
  @Roles('admin', 'superadmin')
  @Patch('corrections/:id/reject')
  reject(@Param('id', ParseUUIDPipe) id: string, @CurrentUser('id') reviewer: string) {
    return this.villages.reviewCorrection(id, 'rejected', reviewer);
  }
}
