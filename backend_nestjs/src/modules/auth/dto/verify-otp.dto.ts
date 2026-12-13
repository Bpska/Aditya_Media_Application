import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, Length, Matches } from 'class-validator';

export class VerifyOtpDto {
  @ApiProperty({ example: '+919876543210' })
  @IsString()
  @Matches(/^\+?[1-9]\d{7,14}$/)
  phone!: string;

  @ApiProperty({ example: '123456' })
  @IsString()
  @Length(4, 8)
  code!: string;
  @IsOptional()
  @Matches(/^[a-f0-9]{1,16}$/i)
  androidId?: string;
}

export class AndroidDeviceDto {
  @Matches(/^[a-f0-9]{1,16}$/i)
  androidId!: string;
}
