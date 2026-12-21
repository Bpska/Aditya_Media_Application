import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';
import { Language } from '@prisma/client';

export class CreateShortDto {
  @ApiProperty()
  @IsUUID()
  videoMediaId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  caption?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  troupeId?: string;

  @ApiPropertyOptional({ enum: Language, default: Language.od })
  @IsOptional()
  @IsEnum(Language)
  language?: Language;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  posterUrl?: string;
}
