import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { AdminService } from './admin.service';
import {
  AdjustPointsDto,
  AdminArticleListDto,
  AdminListDto,
  HideCommentDto,
  SetUserStatusDto,
} from './dto/admin.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

class SetArticleStatusDto {
  @IsIn(['draft', 'scheduled', 'published', 'archived']) status!:
    'draft' | 'scheduled' | 'published' | 'archived';
}

class SetInsuranceStatusDto {
  @IsIn(['pending', 'active', 'rejected']) status!: 'pending' | 'active' | 'rejected';
}

@ApiTags('admin')
@ApiBearerAuth()
@Controller('admin')
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Roles('editor', 'admin', 'superadmin')
  @Get('stats')
  stats() {
    return this.admin.stats();
  }

  @Roles('editor', 'admin', 'superadmin')
  @Get('articles')
  articles(@Query() q: AdminArticleListDto) {
    return this.admin.articles(q);
  }

  @Roles('admin', 'superadmin')
  @Patch('articles/:id/status')
  articleStatus(
    @CurrentUser('id') actor: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetArticleStatusDto,
  ) {
    return this.admin.setArticleStatus(actor, id, dto.status);
  }

  @Roles('admin', 'superadmin')
  @Get('users')
  users(@Query() q: AdminListDto) {
    return this.admin.users(q);
  }

  @Roles('admin', 'superadmin')
  @Get('streaks')
  streaks(@Query() q: AdminListDto) {
    return this.admin.streaks(q);
  }

  @Roles('admin', 'superadmin')
  @Get('insurance')
  insurance(@Query() q: AdminListDto) {
    return this.admin.insurance(q);
  }

  @Roles('admin', 'superadmin')
  @Patch('insurance/:id/status')
  insuranceStatus(
    @CurrentUser('id') actor: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetInsuranceStatusDto,
  ) {
    return this.admin.setInsuranceStatus(actor, id, dto.status);
  }

  @Roles('admin', 'superadmin')
  @Patch('users/:id/status')
  userStatus(
    @CurrentUser('id') actor: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetUserStatusDto,
  ) {
    return this.admin.setUserStatus(actor, id, dto.status);
  }

  @Roles('admin', 'superadmin')
  @Patch('users/:id/points')
  userPoints(
    @CurrentUser('id') actor: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AdjustPointsDto,
  ) {
    return this.admin.adjustPoints(actor, id, dto);
  }

  @Roles('admin', 'superadmin')
  @Get('comments')
  comments(@Query() q: AdminListDto) {
    return this.admin.comments(q);
  }

  @Roles('admin', 'superadmin')
  @Patch('comments/:id')
  hide(
    @CurrentUser('id') actor: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: HideCommentDto,
  ) {
    return this.admin.hideComment(actor, id, dto.isHidden);
  }

  @Roles('superadmin')
  @Get('audit')
  audit(@Query() q: AdminListDto) {
    return this.admin.auditLog(q);
  }
}
