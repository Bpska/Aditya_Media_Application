import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString } from 'class-validator';

export class VillageCorrectionDto {
  @ApiProperty({ enum: ['name', 'pin', 'policeStation', 'block', 'district'] })
  @IsIn(['name', 'pin', 'policeStation', 'block', 'district'])
  field!: string;

  @ApiProperty()
  @IsString()
  suggested!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  note?: string;
}
