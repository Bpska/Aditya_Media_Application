import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ShortsService } from './shorts.service';
import { CreateShortDto } from './dto/create-short.dto';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';

@ApiTags('jatra-shorts')
@Controller('shorts')
export class ShortsController {
  constructor(private readonly shorts: ShortsService) {}

  @Public()
  @Get('feed')
  @ApiOperation({ summary: 'Reels feed (returns HLS urls + poster for smooth playback)' })
  feed(@Query() q: PaginationDto) {
    return this.shorts.feed(q.page, q.limit);
  }

  @ApiBearerAuth()
  @Get('my-feed')
  myFeed(@Query() q: PaginationDto, @CurrentUser('id') userId: string) {
    return this.shorts.feed(q.page, q.limit, userId);
  }

  @Public()
  @Get('item/:id')
  item(@Param('id', ParseUUIDPipe) id: string) {
    return this.shorts.item(id);
  }

  @ApiBearerAuth()
  @Get('my-item/:id')
  myItem(@Param('id', ParseUUIDPipe) id: string, @CurrentUser('id') userId: string) {
    return this.shorts.item(id, userId);
  }

  @ApiBearerAuth()
  @Post(':id/like')
  @ApiOperation({ summary: 'Toggle like on a short' })
  like(@Param('id', ParseUUIDPipe) id: string, @CurrentUser('id') userId: string) {
    return this.shorts.toggleLike(id, userId);
  }

  @ApiBearerAuth()
  @Roles('editor', 'admin', 'superadmin')
  @Post()
  create(@Body() dto: CreateShortDto) {
    return this.shorts.create(dto);
  }
}
