import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AdminListDto } from '../admin/dto/admin.dto';
import { FinanceService } from './finance.service';
import {
  RecordTransactionDto,
  SubscribeDto,
  SubscriptionPlanDto,
  TogglePlanDto,
} from './dto/finance.dto';

@ApiTags('finance')
@Controller()
export class FinanceController {
  constructor(private readonly finance: FinanceService) {}

  @Public()
  @Get('finance/plans')
  plans() {
    return this.finance.activePlans();
  }

  @ApiBearerAuth()
  @Get('finance/my-subscription')
  mySub(@CurrentUser('id') userId: string) {
    return this.finance.mySubscription(userId);
  }

  @ApiBearerAuth()
  @Post('finance/subscribe')
  subscribe(@CurrentUser('id') userId: string, @Body() dto: SubscribeDto) {
    return this.finance.subscribe(userId, dto);
  }

  @ApiBearerAuth()
  @Roles('admin', 'superadmin')
  @Get('admin/subscriptions')
  adminSubscriptions(@Query() q: AdminListDto) {
    return this.finance.adminSubscriptions(q);
  }

  @ApiBearerAuth()
  @Roles('admin', 'superadmin')
  @Post('admin/subscriptions/plans')
  createPlan(@Body() dto: SubscriptionPlanDto) {
    return this.finance.createPlan(dto);
  }

  @ApiBearerAuth()
  @Roles('admin', 'superadmin')
  @Patch('admin/subscriptions/plans/:id')
  togglePlan(@Param('id', ParseUUIDPipe) id: string, @Body() dto: TogglePlanDto) {
    return this.finance.togglePlan(id, dto.isActive);
  }

  @ApiBearerAuth()
  @Roles('admin', 'superadmin')
  @Get('admin/finance/summary')
  summary() {
    return this.finance.financeSummary();
  }

  @ApiBearerAuth()
  @Roles('admin', 'superadmin')
  @Get('admin/finance/transactions')
  transactions(@Query() q: AdminListDto) {
    return this.finance.transactions(q);
  }

  @ApiBearerAuth()
  @Roles('admin', 'superadmin')
  @Post('admin/finance/transactions')
  record(@Body() dto: RecordTransactionDto) {
    return this.finance.recordTransaction(dto);
  }
}
