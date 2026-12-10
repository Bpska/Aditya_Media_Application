import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';
import { Transform } from 'class-transformer';
import { Language } from '@prisma/client';
import { PaginationDto } from '../../../common/dto/pagination.dto';

export class QueryArticleDto extends PaginationDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @IsOptional() @IsIn(['blog', 'post']) kind?: 'blog' | 'post';
  @IsOptional() @IsIn(['latest', 'popular']) sort?: 'latest' | 'popular';

  @ApiPropertyOptional({ enum: Language })
  @IsOptional()
  @IsEnum(Language)
  language?: Language;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  breaking?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;
}
