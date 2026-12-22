import { Body, Controller, Get, Param, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { InsurancePlanDto } from './dto/insurance-plan.dto';
import { SubmitKycDto } from './dto/submit-kyc.dto';
import { InsuranceService } from './insurance.service';

@ApiTags('insurance')
@ApiBearerAuth()
@Controller('insurance')
export class InsuranceController {
  constructor(private readonly insurance: InsuranceService) {}

  @Public()
  @Get('plans')
  plans() {
    return this.insurance.plans(true);
  }

  @Post('kyc')
  @ApiOperation({ summary: 'Submit Jatra Kalyan Bima KYC application' })
  submitKyc(@CurrentUser('id') userId: string, @Body() dto: SubmitKycDto) {
    return this.insurance.submitKyc(userId, dto);
  }

  @Get('me')
  @ApiOperation({ summary: 'Get current user insurance policy & application status' })
  myPolicies(@CurrentUser('id') userId: string) {
    return this.insurance.myPolicies(userId);
  }
}

@ApiTags('admin insurance')
@ApiBearerAuth()
@Roles('admin', 'superadmin')
@Controller('admin/insurance/plans')
export class InsurancePlansAdminController {
  constructor(private readonly insurance: InsuranceService) {}

  @Get()
  list() {
    return this.insurance.plans(false);
  }

  @Put(':id')
  update(
    @Param('id') id: string,
    @CurrentUser('id') actorId: string,
    @Body() body: InsurancePlanDto,
  ) {
    return this.insurance.updatePlan(id, actorId, body);
  }
}
