import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { IsString, MaxLength } from 'class-validator';

class BroadcastBodyDto {
  @IsString() @MaxLength(100) title!: string;
  @IsString() @MaxLength(400) body!: string;
}
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { NotificationsService } from './notifications.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';

@ApiTags('notifications')
@ApiBearerAuth()
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  mine(@CurrentUser('id') userId: string, @Query() q: PaginationDto) {
    return this.notifications.listForUser(userId, q.page, q.limit);
  }

  @Get('unread-count')
  unreadCount(@CurrentUser('id') userId: string) {
    return this.notifications.unreadCount(userId);
  }

  @Patch('read-all')
  markAllRead(@CurrentUser('id') userId: string) {
    return this.notifications.markAllRead(userId);
  }

  @Patch(':id/read')
  markRead(@Param('id', ParseUUIDPipe) id: string, @CurrentUser('id') userId: string) {
    return this.notifications.markRead(id, userId);
  }

  @Roles('admin', 'superadmin')
  @Post('broadcast')
  @ApiOperation({ summary: 'Send a push/broadcast notification to all users' })
  broadcast(@Body() dto: BroadcastBodyDto) {
    return this.notifications.broadcast(dto.title, dto.body);
  }
}
