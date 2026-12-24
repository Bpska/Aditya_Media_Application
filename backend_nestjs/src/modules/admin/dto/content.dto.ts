import { Type } from 'class-transformer';
import {
  Allow,
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  Max,
  ValidateNested,
} from 'class-validator';

export class CreatePollDto {
  @IsString() @MaxLength(300) question!: string;
  @IsArray() @ArrayMinSize(2) @ArrayMaxSize(8) @IsString({ each: true }) options!: string[];
  @IsOptional() @IsDateString() closesAt?: string;
}
export class SetPollActiveDto {
  @IsBoolean() isActive!: boolean;
}

export class QuizCategoryDto {
  @IsString() @MaxLength(100) name!: string;
  @IsOptional() @IsString() @MaxLength(300) description?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(999) sortOrder?: number;
  @IsOptional() @IsBoolean() isActive?: boolean;
}

export class CreateQuizDto {
  @IsOptional() @IsUUID() categoryId?: string | null;
  @IsString() @MaxLength(300) question!: string;
  @IsArray() @ArrayMinSize(2) @ArrayMaxSize(6) @IsString({ each: true }) options!: string[];
  @Type(() => Number) @IsInt() @Min(0) @Max(5) answerIndex!: number;
  @Type(() => Number) @IsInt() @Min(1) @Max(100) points = 10;
  @IsDateString() forDate!: string;
  @IsOptional() @IsDateString() scheduledAt?: string | null;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(999) sortOrder?: number;
  @IsOptional() @IsBoolean() isPublished?: boolean;
}

export class RasiRowDto {
  @IsString() rasi!: string;
  @IsString() prediction!: string;
  @IsOptional() @IsString() luckyNumber?: string;
  @IsOptional() @IsString() luckyColor?: string;
  @IsOptional() @IsString() luckyStar?: string;
}
export class SaveAstrologyDto {
  @IsDateString() date!: string;
  @IsIn(['od', 'en', 'hi']) language!: 'od' | 'en' | 'hi';
  @IsArray()
  @ArrayMaxSize(12)
  @ValidateNested({ each: true })
  @Type(() => RasiRowDto)
  rows!: RasiRowDto[];
}

export class VillageDto {
  @IsString() @MaxLength(120) name!: string;
  @IsString() @MaxLength(120) district!: string;
  @IsOptional() @IsString() pin?: string;
  @IsOptional() @IsString() policeStation?: string;
  @IsOptional() @IsString() block?: string;
  @IsOptional() @IsNumber() latitude?: number;
  @IsOptional() @IsNumber() longitude?: number;
}

export class SettingDto {
  @Allow() value!: unknown;
}

export class SetRoleDto {
  @IsIn(['user', 'editor', 'admin']) role!: 'user' | 'editor' | 'admin';
}
export class PromoteDto {
  @IsString() phone!: string;
  @IsIn(['editor', 'admin']) role!: 'editor' | 'admin';
}

export class BroadcastDto {
  @IsString() @MaxLength(100) title!: string;
  @IsString() @MaxLength(400) body!: string;
}

export class PanchangDto {
  @IsDateString() date!: string;
  @IsOptional() @IsString() tithi?: string;
  @IsOptional() @IsString() nakshatra?: string;
  @IsOptional() @IsString() sunrise?: string;
  @IsOptional() @IsString() sunset?: string;
  @IsOptional() @IsString() festival?: string;
}

export class EventDto {
  @IsString() @MaxLength(200) title!: string;
  @IsOptional() @IsString() @MaxLength(80) category?: string;
  @IsOptional() @IsString() @MaxLength(600) description?: string;
  @IsOptional() @IsString() district?: string;
  @IsOptional() @IsString() venue?: string;
  @IsDateString() startsAt!: string;
  @IsOptional() @IsDateString() endsAt?: string;
}

export class TroupeDto {
  @IsString() @MaxLength(150) name!: string;
  @IsOptional() @IsString() district?: string;
  @IsOptional() @IsString() avatarUrl?: string;
  @IsOptional() @IsBoolean() isVerified?: boolean;
}

export class RewardDto {
  @IsString() @MaxLength(150) title!: string;
  @IsOptional() @IsString() description?: string;
  @Type(() => Number) @IsInt() @Min(1) costPoints!: number;
  @Type(() => Number) @IsInt() @Min(0) stock = 0;
  @IsOptional() @IsBoolean() isActive?: boolean;
}

export class GreetingTemplateDto {
  @IsString() @MaxLength(40) key!: string;
  @IsString() @MaxLength(80) label!: string;
  @IsString() @MaxLength(200) greeting!: string;
  @IsOptional() @IsString() @MaxLength(2048) imageUrl?: string | null;
  @IsOptional() @IsBoolean() isActive?: boolean;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) sortOrder?: number;
}

export class LegalPageDto {
  @IsIn(['en', 'od', 'hi']) language!: 'en' | 'od' | 'hi';
  @IsString() @MaxLength(150) title!: string;
  @IsString() @MaxLength(50000) bodyHtml!: string;
}
