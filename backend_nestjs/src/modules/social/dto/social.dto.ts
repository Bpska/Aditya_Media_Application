import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';
import { IsInt, Min, Max } from 'class-validator';

export class CreateCommentDto {
  @IsString() @MaxLength(1000) body!: string;
  @IsOptional() @IsUUID() parentId?: string;
}

export class ListCommentsDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) limit = 20;
}
