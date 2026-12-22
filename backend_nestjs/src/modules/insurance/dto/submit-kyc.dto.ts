import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class SubmitKycDto {
  @ApiProperty()
  @IsIn(['silver', 'gold', 'platinum'])
  planId!: 'silver' | 'gold' | 'platinum';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  planName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  yearlyPremium?: number;

  @ApiProperty()
  @IsString()
  @MaxLength(120)
  fullName!: string;

  @ApiProperty()
  @IsString()
  @MinLength(4)
  @MaxLength(20)
  aadhaarNumber!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  team?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(60)
  artistRole?: string;

  @ApiProperty()
  @IsString()
  @MaxLength(120)
  nomineeName!: string;

  @ApiProperty()
  @IsString()
  @MaxLength(60)
  nomineeRelation!: string;

  @ApiProperty()
  @IsBoolean()
  dpdpConsent!: boolean;
}
