import { Transform } from 'class-transformer';
import { IsBoolean, IsInt, IsNotEmpty, IsString, Max, MaxLength, Min } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class InsurancePlanDto {
  @Transform(trim) @IsString() @IsNotEmpty() @MaxLength(100) nameEnglish!: string;
  @Transform(trim) @IsString() @IsNotEmpty() @MaxLength(100) nameOdia!: string;
  @IsInt() @Min(1) @Max(1000000) yearlyPremium!: number;
  @IsInt() @Min(1) @Max(1000000000) coverAmount!: number;
  @Transform(trim) @IsString() @IsNotEmpty() @MaxLength(300) description!: string;
  @IsBoolean() isPopular!: boolean;
  @IsBoolean() isPublished!: boolean;
  @IsInt() @Min(0) @Max(100) sortOrder!: number;
}
