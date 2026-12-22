import { Body, Controller, Delete, Get, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { PushService } from '../notifications/push/push.service';
import { IsIn, IsOptional, IsString } from 'class-validator';
import { Throttle } from '@nestjs/throttler';
import { ChangePasswordDto, SetPasswordDto } from './dto/password.dto';

class DeviceTokenDto {
  @IsString() token!: string;
  @IsOptional() @IsIn(['android', 'ios']) platform?: 'android' | 'ios';
}

@ApiTags('users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(
    private readonly users: UsersService,
    private readonly push: PushService,
  ) {}

  @Get('me')
  @ApiOperation({ summary: 'Get the current user profile' })
  me(@CurrentUser('id') id: string) {
    return this.users.findById(id);
  }

  @Get('me/followed-troupes')
  followedTroupes(@CurrentUser('id') id: string) {
    return this.users.followedTroupes(id);
  }

  @Patch('me')
  @ApiOperation({ summary: 'Update the current user profile' })
  updateMe(@CurrentUser('id') id: string, @Body() dto: UpdateUserDto) {
    return this.users.update(id, dto);
  }

  @Post('me/password/setup')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  setPassword(
    @CurrentUser('id') id: string,
    @CurrentUser('sessionId') sessionId: string,
    @Body() dto: SetPasswordDto,
  ) {
    return this.users.setPassword(id, sessionId, dto.newPassword);
  }

  @Post('me/password/change')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  changePassword(
    @CurrentUser('id') id: string,
    @CurrentUser('sessionId') sessionId: string,
    @Body() dto: ChangePasswordDto,
  ) {
    return this.users.changePassword(id, sessionId, dto);
  }

  @Delete('me')
  @ApiOperation({ summary: 'Delete my account and data (Play Store requirement)' })
  deleteMe(@CurrentUser('id') id: string) {
    return this.users.softDelete(id);
  }

  @Get()
  @Roles('admin', 'superadmin')
  @ApiOperation({ summary: 'List users (admin)' })
  list(@Query() q: PaginationDto) {
    return this.users.list(q.page, q.limit);
  }

  @Post('me/device-token')
  @ApiOperation({ summary: 'Register an FCM device token for push notifications' })
  registerDeviceToken(@CurrentUser('id') id: string, @Body() dto: DeviceTokenDto) {
    return this.push.registerToken(id, dto.token, dto.platform);
  }
}
