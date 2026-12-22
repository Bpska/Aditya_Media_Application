import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsOptional,
  Matches,
  IsEmail,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';

export class PasswordLoginDto {
  @ApiProperty({ example: 'admin@adityamedia.app' })
  @IsEmail()
  email!: string;

  @ApiProperty({ writeOnly: true })
  @IsString()
  @MinLength(6)
  @MaxLength(128)
  password!: string;
  @IsOptional()
  @Matches(/^[a-f0-9]{1,16}$/i)
  androidId?: string;

  @IsOptional()
  @IsBoolean()
  staffOnly?: boolean;
}

export class StaffOtpDto {
  @IsUUID()
  challengeId!: string;

  @Matches(/^\d{4,8}$/)
  code!: string;

  @IsOptional()
  @Matches(/^[a-f0-9]{1,16}$/i)
  androidId?: string;
}
