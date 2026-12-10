import { MediaType } from '@prisma/client';
import { IsBase64, IsEnum, IsOptional, IsString, IsUrl, MaxLength } from 'class-validator';

export class VideoLinkDto {
  @IsUrl({ protocols: ['https'], require_protocol: true })
  @MaxLength(2048)
  url!: string;

  @IsOptional()
  @IsUrl({ protocols: ['https'], require_protocol: true })
  @MaxLength(2048)
  posterUrl?: string;
}

export class UploadImageDto {
  @IsString()
  @MaxLength(140)
  filename!: string;

  @IsBase64()
  @MaxLength(888_000)
  data!: string;
}

export class CreateUploadUrlDto {
  @IsEnum(MediaType)
  type!: MediaType;

  @IsString()
  @MaxLength(200)
  filename!: string;
}
