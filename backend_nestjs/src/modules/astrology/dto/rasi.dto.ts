import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsOptional, IsString } from 'class-validator';
import { Language } from '@prisma/client';

export class RasiDto {
  @ApiProperty({ example: 'Mesha' })
  @IsString()
  rasi!: string;

  @ApiProperty({ example: '2026-11-24' })
  @IsDateString()
  date!: string;

  @ApiPropertyOptional({ enum: Language, default: Language.od })
  @IsOptional()
  @IsEnum(Language)
  language?: Language;

  @ApiProperty()
  @IsString()
  prediction!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  luckyNumber?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  luckyColor?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  luckyStar?: string;
}
