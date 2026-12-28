import { randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MediaType, Prisma } from '@prisma/client';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import { PrismaService } from '../../common/prisma/prisma.service';
import { skip } from '../../common/utils/pagination';
import { identifyMedia, MEDIA_SIZE_LIMITS } from './media-signatures';
import { convertImageToWebp } from './webp-converter';
import { StorageService } from './storage/storage.service';
import { VideoProviderService } from './storage/video-provider.service';
import { transcodeVideo } from './video-upload';

const VIDEOS_DIR = resolve(process.cwd(), 'uploads', 'videos');
const playbackSelect = {
  id: true,
  type: true,
  status: true,
  cdnUrl: true,
  hlsUrl: true,
  posterUrl: true,
  durationSec: true,
  width: true,
  height: true,
  sizeBytes: true,
} satisfies Prisma.MediaAssetSelect;
type Playback = Prisma.MediaAssetGetPayload<{ select: typeof playbackSelect }>;

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);
  private activeTranscodes = 0;

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly videoProvider: VideoProviderService,
    private readonly config: ConfigService,
  ) {}

  async images(page: number, limit: number) {
    const where = { type: MediaType.image, status: 'ready' as const, cdnUrl: { not: null } };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.mediaAsset.findMany({
        where,
        take: limit,
        skip: skip(page, limit),
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        select: { id: true, cdnUrl: true, originalUrl: true, sizeBytes: true, createdAt: true },
      }),
      this.prisma.mediaAsset.count({ where }),
    ]);
    return { items, total, page, limit };
  }

  async uploadImage(userId: string, filename: string, data: string) {
    const rawBytes = Buffer.from(data, 'base64');
    if (rawBytes.length < 16 || rawBytes.length > MEDIA_SIZE_LIMITS.image) {
      throw new BadRequestException('Choose an image up to 20 MB');
    }
    const detectedType = identifyMedia('image', rawBytes)?.contentType;
    if (!detectedType) throw new BadRequestException('Choose a PNG, JPEG or WebP image');

    // Automatically convert uploaded JPEG/PNG photos to optimized WebP (#6)
    const { bytes, contentType, converted } = await convertImageToWebp(rawBytes, detectedType);
    const cleanName = filename.trim() || 'Image';
    const normalizedName = converted
      ? cleanName.replace(/\.(?:jpe?g|png)$/i, '') + '.webp'
      : cleanName;

    const id = randomUUID();
    return this.prisma.mediaAsset.create({
      data: {
        id,
        type: 'image',
        status: 'ready',
        uploadedBy: userId,
        originalUrl: normalizedName,
        cdnUrl: '/media/' + id + '/image',
        sizeBytes: bytes.length,
        image: { create: { bytes: Uint8Array.from(bytes), contentType } },
      },
      select: { id: true, cdnUrl: true, originalUrl: true, sizeBytes: true, createdAt: true },
    });
  }

  async readImage(id: string) {
    const image = await this.prisma.mediaImage.findFirst({
      where: { assetId: id, asset: { status: 'ready' } },
    });
    if (!image) throw new NotFoundException('Image not found');
    return image;
  }

  async deleteImage(id: string) {
    const asset = await this.prisma.mediaAsset.findFirst({
      where: { id, type: MediaType.image },
      select: { id: true },
    });
    if (!asset) throw new NotFoundException('Image not found');
    await this.prisma.$transaction([
      this.prisma.article.updateMany({ where: { coverMediaId: id }, data: { coverMediaId: null } }),
      this.prisma.mediaAsset.delete({ where: { id } }),
    ]);
    return { deleted: true, id };
  }

  async videoLink(userId: string, source: string, posterUrl?: string) {
    const url = new URL(source);
    if (
      !this.httpsUrl(source) ||
      !/\.(mp4|m3u8|webm)$/i.test(url.pathname) ||
      (posterUrl && !this.imageUrl(posterUrl))
    ) {
      throw new BadRequestException('Enter a public HTTPS MP4, WebM or HLS playback URL');
    }
    return this.prisma.mediaAsset.create({
      data: {
        type: 'video',
        status: 'ready',
        uploadedBy: userId,
        originalUrl: source,
        cdnUrl: source,
        hlsUrl: source,
        posterUrl,
      },
      select: { id: true },
    });
  }

  async uploadDirectVideo(userId: string, file: { path: string } | undefined, quality?: string) {
    if (!file) throw new BadRequestException('Choose a video file to upload');
    if (this.activeTranscodes >= 2) {
      await this.removeFile(file.path);
      throw new ServiceUnavailableException('Video processing is busy. Try again shortly.');
    }
    this.activeTranscodes++;
    const id = randomUUID();
    const outPath = join(VIDEOS_DIR, id + '.mp4');
    let saved = false;
    try {
      await fs.mkdir(VIDEOS_DIR, { recursive: true });
      const { sourceSize, durationSec } = await transcodeVideo(file.path, outPath, quality);
      const { size } = await fs.stat(outPath);
      if (!size || size > MEDIA_SIZE_LIMITS.video)
        throw new BadRequestException('Processed video exceeds the size limit');
      const prefix = this.config.get<string>('apiPrefix') ?? 'api/v1';
      const playbackUrl = '/' + prefix + '/media/' + id + '/video';

      await this.prisma.mediaAsset.create({
        data: {
          id,
          type: 'video',
          status: 'ready',
          uploadedBy: userId,
          originalUrl: outPath,
          cdnUrl: playbackUrl,
          hlsUrl: playbackUrl,
          durationSec,
          sizeBytes: size,
        },
      });
      saved = true;
      return {
        id,
        cdnUrl: playbackUrl,
        hlsUrl: playbackUrl,
        originalBytes: sourceSize,
        compressedBytes: size,
        compressed: true,
      };
    } finally {
      try {
        await this.removeFile(file.path);
        if (!saved) await this.removeFile(outPath);
      } finally {
        this.activeTranscodes--;
      }
    }
  }

  private async removeFile(path: string) {
    try {
      await fs.unlink(path);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT')
        this.logger.warn('Could not remove a staged video file');
    }
  }

  async resolveVideoPath(id: string): Promise<string> {
    const asset = await this.prisma.mediaAsset.findFirst({
      where: { id, type: 'video', status: 'ready' },
      select: { originalUrl: true },
    });
    if (!asset?.originalUrl || !isAbsolute(asset.originalUrl))
      throw new NotFoundException('Video not found');
    try {
      const [root, filePath] = await Promise.all([
        fs.realpath(VIDEOS_DIR),
        fs.realpath(asset.originalUrl),
      ]);
      const fromRoot = relative(root, filePath);
      if (
        !fromRoot ||
        fromRoot === '..' ||
        fromRoot.startsWith('..' + sep) ||
        isAbsolute(fromRoot) ||
        !(await fs.stat(filePath)).isFile()
      ) {
        throw new NotFoundException('Video file unavailable');
      }
      return filePath;
    } catch {
      throw new NotFoundException('Video file unavailable');
    }
  }

  async createUploadUrl(userId: string, type: MediaType) {
    if (type === 'video') this.videoProvider.configuredProvider();
    const { key, uploadUrl } = await this.storage.createSignedUpload();
    const asset = await this.prisma.mediaAsset.create({
      data: { type, status: 'pending', originalUrl: key, uploadedBy: userId },
      select: { id: true },
    });
    return { assetId: asset.id, uploadUrl, key };
  }

  private uploadScope(actor: AuthUser): Prisma.MediaAssetWhereInput {
    if (actor.role === 'editor') return { uploadedBy: actor.id };
    if (actor.role === 'admin' || actor.role === 'superadmin') return {};
    throw new ForbiddenException();
  }

  async uploadStatus(id: string, actor: AuthUser) {
    const asset = await this.prisma.mediaAsset.findFirst({
      where: { id, ...this.uploadScope(actor) },
      select: playbackSelect,
    });
    if (!asset) throw new NotFoundException('Media not found');
    return asset.status === 'ready'
      ? this.playback(asset)
      : { id: asset.id, type: asset.type, status: asset.status };
  }

  async completeUpload(id: string, actor: AuthUser) {
    const scope = this.uploadScope(actor);
    const asset = await this.prisma.mediaAsset.findFirst({
      where: { id, ...scope },
      select: { id: true, type: true, status: true, originalUrl: true },
    });
    if (!asset) throw new NotFoundException('Media not found');
    if (asset.status !== 'pending') return this.uploadStatus(id, actor);
    if (!asset.originalUrl) throw new BadRequestException('Missing staged upload');
    const source = asset.originalUrl;
    const provider = asset.type === 'video' ? this.videoProvider.configuredProvider() : null;
    const verified = await this.storage.verifyUpload(source, asset.type);
    const pending = { id, ...scope, status: 'pending' as const, originalUrl: source };
    if (provider) {
      await this.prisma.$transaction(async (tx) => {
        const claimed = await tx.mediaAsset.updateMany({
          where: pending,
          data: { status: 'processing', sizeBytes: verified.size },
        });
        if (!claimed.count) return;
        await tx.mediaTranscodeJob.create({
          data: {
            assetId: id,
            sourceKey: source,
            sourceEtag: verified.etag,
            extension: verified.extension,
            contentType: verified.contentType,
            provider,
          },
        });
      });
    } else {
      const key = 'media/' + randomUUID() + '.' + verified.extension;
      const cdnUrl = this.storage.publicUrl(key);
      let saved = false;
      try {
        await this.storage.copyVerified(source, verified.etag, key, verified.contentType);
        const result = await this.prisma.mediaAsset.updateMany({
          where: pending,
          data: { status: 'ready', originalUrl: key, cdnUrl, sizeBytes: verified.size },
        });
        saved = result.count === 1;
      } finally {
        if (saved) await this.storage.removeObject(source, verified.etag);
        else await this.storage.removeObject(key);
      }
    }
    return this.uploadStatus(id, actor);
  }

  async get(id: string) {
    const asset = await this.prisma.mediaAsset.findFirst({
      where: { id, status: 'ready' },
      select: playbackSelect,
    });
    if (!asset) throw new NotFoundException('Media not found');
    return this.playback(asset);
  }

  private httpsUrl(value: string | null) {
    if (!value) return null;
    try {
      const url = new URL(value);
      if (url.protocol === 'https:' && !url.username && !url.password) return value;
    } catch {
      return null;
    }
    return null;
  }

  private playback(asset: Playback) {
    const prefix = this.config.get<string>('apiPrefix') ?? 'api/v1';
    const imagePath = '/media/' + asset.id + '/image';
    const videoPath = '/' + prefix + '/media/' + asset.id + '/video';
    return {
      ...asset,
      cdnUrl:
        asset.cdnUrl === imagePath || asset.cdnUrl === videoPath
          ? asset.cdnUrl
          : this.httpsUrl(asset.cdnUrl),
      hlsUrl: asset.hlsUrl === videoPath ? videoPath : this.httpsUrl(asset.hlsUrl),
      posterUrl: this.imageUrl(asset.posterUrl),
    };
  }

  private imageUrl(value: string | null) {
    return value && /^\/media\/[0-9a-f-]{36}\/image$/i.test(value) ? value : this.httpsUrl(value);
  }
}
