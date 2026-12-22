import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';

export class SubscribeDto {
  @IsUUID()
  planId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  paymentRef?: string;
}

export class SubscriptionPlanDto {
  @IsString()
  @MaxLength(40)
  code!: string;

  @IsString()
  @MaxLength(100)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  description?: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  priceInr!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  durationDays = 30;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class TogglePlanDto {
  @IsBoolean()
  isActive!: boolean;
}

export class RecordTransactionDto {
  @IsIn(['subscription', 'insurance', 'ad_revenue', 'payout', 'expense'])
  type!: 'subscription' | 'insurance' | 'ad_revenue' | 'payout' | 'expense';

  @Type(() => Number)
  @IsInt()
  @Min(1)
  amountInr!: number;

  @IsOptional()
  @IsIn(['completed', 'pending', 'failed'])
  status?: 'completed' | 'pending' | 'failed';

  @IsOptional()
  @IsString()
  @MaxLength(80)
  reference?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  note?: string;
}
