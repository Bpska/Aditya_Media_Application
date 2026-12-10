import { Module } from '@nestjs/common';
import { InsuranceController, InsurancePlansAdminController } from './insurance.controller';
import { InsuranceService } from './insurance.service';

@Module({
  controllers: [InsuranceController, InsurancePlansAdminController],
  providers: [InsuranceService],
})
export class InsuranceModule {}
