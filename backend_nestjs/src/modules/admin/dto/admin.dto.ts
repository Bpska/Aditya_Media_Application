import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
  MaxLength,
} from 'class-validator';
import { Type } from 'class-transformer';

export class AdminListDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit = 20;
  @IsOptional() @IsString() @MaxLength(100) search?: string;
  @IsOptional() @IsString() status?: string;
}

export class AdminArticleListDto extends AdminListDto {
  @IsOptional() @IsIn(['post', 'blog']) kind?: 'post' | 'blog';
}

export class AdminQuizListDto extends AdminListDto {
  @IsOptional() @IsUUID() categoryId?: string;
  @IsOptional()
  @IsIn(['all', 'published', 'scheduled', 'draft'])
  state?: 'all' | 'published' | 'scheduled' | 'draft';
}

export class SetUserStatusDto {
  @IsIn(['active', 'suspended']) status!: 'active' | 'suspended';
}

export class AdjustPointsDto {
  @Type(() => Number) @IsInt() @Min(-10000) @Max(10000) points!: number;
  @IsString() @MaxLength(200) reason!: string;
}

export class HideCommentDto {
  @IsBoolean() isHidden!: boolean;
}
