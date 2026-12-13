import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEmail, IsEnum, IsIn, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';
import { Language } from '@prisma/client';

export class UpdateUserDto {
  @IsOptional() @IsBoolean() darkThemeEnabled?: boolean;
  @IsOptional() @IsBoolean() nightModeEnabled?: boolean;
  @IsOptional() @IsBoolean() notificationsEnabled?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(80)
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEmail()
  @MaxLength(160)
  email?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(6)
  @MaxLength(100)
  password?: string;

  @ApiPropertyOptional({ enum: ['male', 'female'] })
  @IsOptional()
  @IsIn(['male', 'female'])
  gender?: 'male' | 'female';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  avatarUrl?: string;

  @ApiPropertyOptional({ enum: Language })
  @IsOptional()
  @IsEnum(Language)
  languagePref?: Language;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  myRasi?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  myVillageId?: string;
}
