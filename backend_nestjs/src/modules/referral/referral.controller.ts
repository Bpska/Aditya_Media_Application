import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ReferralService } from './referral.service';
import { ApplyReferralDto } from './dto/apply-referral.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('referral')
@ApiBearerAuth()
@Controller('referral')
export class ReferralController {
  constructor(private readonly referral: ReferralService) {}

  @Get('me')
  @ApiOperation({ summary: 'My referral code, share link and stats' })
  me(@CurrentUser('id') userId: string) {
    return this.referral.me(userId);
  }

  @Post('apply')
  @ApiOperation({ summary: "Apply a friend's referral code (once, within 7 days of signup)" })
  apply(@CurrentUser('id') userId: string, @Body() dto: ApplyReferralDto) {
    return this.referral.apply(userId, dto.code);
  }

  @Roles('admin', 'superadmin')
  @Get('leaderboard')
  @ApiOperation({ summary: 'Top referrers (admin)' })
  leaderboard() {
    return this.referral.leaderboard();
  }
}
