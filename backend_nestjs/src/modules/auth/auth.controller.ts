import { Body, Controller, Post, Put, HttpCode, HttpStatus } from '@nestjs/common';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { RequestOtpDto } from './dto/request-otp.dto';
import { AndroidDeviceDto, VerifyOtpDto } from './dto/verify-otp.dto';
import { RefreshDto } from './dto/refresh.dto';
import { PasswordLoginDto, StaffOtpDto } from './dto/password-login.dto';
import { Public } from '../../common/decorators/public.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

class RequestPasswordResetDto {
  @IsEmail()
  @MaxLength(160)
  email!: string;
}

class ConfirmPasswordResetDto {
  @IsString()
  @MinLength(32)
  @MaxLength(128)
  token!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(72)
  newPassword!: string;
}

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Throttle({ default: { limit: 100, ttl: 60_000 } })
  @Post('otp/request')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Request an OTP for a phone number' })
  requestOtp(@Body() dto: RequestOtpDto) {
    return this.auth.requestOtp(dto.phone, dto.channel ?? 'whatsapp');
  }

  @Public()
  @Throttle({ default: { limit: 100, ttl: 60_000 } })
  @Post('otp/verify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify OTP and sign in (creates user on first login)' })
  verifyOtp(@Body() dto: VerifyOtpDto) {
    return this.auth.verifyOtp(dto.phone, dto.code, dto.androidId, {
      name: dto.name,
      email: dto.email,
      gender: dto.gender,
      password: dto.password,
    });
  }

  @Public()
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Sign in or start staff verification with email and password' })
  login(@Body() dto: PasswordLoginDto) {
    return this.auth.loginWithPassword(dto.email, dto.password, dto.androidId, dto.staffOnly);
  }

  @Public()
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @Post('login/verify')
  @HttpCode(HttpStatus.OK)
  verifyStaffLogin(@Body() dto: StaffOtpDto) {
    return this.auth.verifyStaffOtp(dto.challengeId, dto.code, dto.androidId);
  }

  @Public()
  @Throttle({ default: { limit: 100, ttl: 60_000 } })
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rotate the refresh token for a new access token' })
  refresh(@Body() dto: RefreshDto) {
    return this.auth.refresh(dto.refreshToken);
  }

  @ApiBearerAuth()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('phone/change/request')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Request an OTP to verify a new mobile number' })
  requestPhoneChange(@CurrentUser('id') userId: string, @Body() dto: RequestOtpDto) {
    return this.auth.requestPhoneChange(userId, dto.phone);
  }

  @ApiBearerAuth()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('phone/change/verify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify OTP and update mobile number for the current user' })
  verifyPhoneChange(@CurrentUser('id') userId: string, @Body() dto: VerifyOtpDto) {
    return this.auth.verifyPhoneChange(userId, dto.phone, dto.code);
  }

  @ApiBearerAuth()
  @Put('android-device')
  linkAndroidDevice(@CurrentUser('id') userId: string, @Body() dto: AndroidDeviceDto) {
    return this.auth.linkAndroidDevice(userId, dto.androidId);
  }

  @ApiBearerAuth()
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Revoke all sessions for the current user' })
  logout(@CurrentUser('id') userId: string, @CurrentUser('sessionId') sessionId: string) {
    return this.auth.logout(userId, sessionId);
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('logout/refresh')
  @HttpCode(HttpStatus.OK)
  logoutWithRefresh(@Body() dto: RefreshDto) {
    return this.auth.logoutWithRefresh(dto.refreshToken);
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('password-reset/request')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Request a single-use password reset token' })
  requestPasswordReset(@Body() dto: RequestPasswordResetDto) {
    return this.auth.requestPasswordReset(dto.email);
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('password-reset/confirm')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Consume a single-use password reset token once' })
  confirmPasswordReset(@Body() dto: ConfirmPasswordResetDto) {
    return this.auth.confirmPasswordReset(dto.token, dto.newPassword);
  }
}
