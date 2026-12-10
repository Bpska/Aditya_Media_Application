import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length, Matches } from 'class-validator';

export class ApplyReferralDto {
  @ApiProperty({ example: 'ADM7K4QX' })
  @IsString()
  @Length(6, 12)
  @Matches(/^[A-Za-z0-9]+$/)
  code!: string;
}
