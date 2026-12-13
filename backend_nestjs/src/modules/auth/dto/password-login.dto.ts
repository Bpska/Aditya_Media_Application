import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, Matches, IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

export class PasswordLoginDto {
  @ApiProperty({ example: 'admin@adityamedia.app' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'Admin@123456' })
  @IsString()
  @MinLength(6)
  @MaxLength(128)
  password!: string;
  @IsOptional()
  @Matches(/^[a-f0-9]{1,16}$/i)
  androidId?: string;
}
