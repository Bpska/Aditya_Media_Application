import { randomUUID } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';

const execFileAsync = promisify(execFile);
const VIDEOS_DIR = resolve(process.cwd(), 'uploads', 'videos');
const MAX_VIDEO_BYTES = 1024 * 1024 * 1024; // 1 GB
import { MediaType } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { skip } from '../../common/utils/pagination';
import { StorageService } from './storage/storage.service';

@Injectable()
export class MediaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  async images(page: number, limit: number) {
    const where = { type: MediaType.image, status: 'ready' as const, cdnUrl: { not: null } };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.mediaAsset.findMany({
        where, take: limit, skip: skip(page, limit), orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        select: { id: true, cdnUrl: true, originalUrl: true, sizeBytes: true, createdAt: true },
      }),
      this.prisma.mediaAsset.count({ where }),
    ]);
    return { items, total, page, limit };
  }

  uploadImage(userId: string, filename: string, data: string) {
    const bytes = Buffer.from(data, 'base64');
    if (bytes.length < 16 || bytes.length > 650 * 1024) {
      throw new BadRequestException('Choose an image up to 650 KB');
    }
    const contentType =
      bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ? 'image/png'
      : bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255])) ? 'image/jpeg'
      : bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP' ? 'image/webp'
      : null;
    if (!contentType) throw new BadRequestException('Choose a PNG, JPEG or WebP image');
    const id = randomUUID();
    return this.prisma.mediaAsset.create({
      data: {
        id, type: 'image', status: 'ready', uploadedBy: userId,
        originalUrl: filename.trim() || 'Image', cdnUrl: '/media/' + id + '/image', sizeBytes: bytes.length,
        image: { create: { bytes: Uint8Array.from(bytes), contentType } },
      },
      select: { id: true, cdnUrl: true, originalUrl: true, sizeBytes: true, createdAt: true },
    });
  }

  async readImage(id: string) {
    const image = await this.prisma.mediaImage.findFirst({ where: { assetId: id, asset: { status: 'ready' } } });
    if (!image) throw new NotFoundException('Image not found');
    return image;
  }

  async videoLink(userId: string, source: string, posterUrl?: string) {
    const url = new URL(source);
    if (url.username || url.password || !/\.(mp4|m3u8|webm)$/i.test(url.pathname)) {
      throw new BadRequestException('Enter a public HTTPS MP4, WebM or HLS playback URL');
    }
    return this.prisma.mediaAsset.create({ data: {
      type: 'video', status: 'ready', uploadedBy: userId,
      originalUrl: source, cdnUrl: source, hlsUrl: source, posterUrl,
    }, select: { id: true } });
  }

  async uploadDirectVideo(
    userId: string,
    file: { originalname: string; mimetype: string; size: number; path: string },
    quality?: string,
  ) {
    if (!file) throw new BadRequestException('Choose a video file to upload');
    if (file.size > MAX_VIDEO_BYTES) {
      await fs.unlink(file.path).catch(() => undefined);
      throw new BadRequestException('Video exceeds 1 GB limit');
    }

    const scaleMap: Record<string, string> = {
      '720p': "scale='min(1280,iw)':-2",
      '1080p': "scale='min(1920,iw)':-2",
      '2k': "scale='min(2560,iw)':-2",
      '4k': "scale='min(3840,iw)':-2",
    };
    const scaleFilter = scaleMap[(quality ?? '').toLowerCase()] ?? "scale='min(1920,iw)':-2";

    await fs.mkdir(VIDEOS_DIR, { recursive: true });
    const id = randomUUID();
    const outPath = join(VIDEOS_DIR, `${id}.mp4`);
    let compressed = false;

    try {
      await execFileAsync(
        'ffmpeg',
        [
          '-y',
          '-i', file.path,
          '-vcodec', 'libx264',
          '-crf', '28',
          '-preset', 'veryfast',
          '-vf', scaleFilter,
          '-acodec', 'aac',
          '-b:a', '96k',
          '-movflags', '+faststart',
          outPath,
        ],
        { timeout: 180_000 },
      );
      await fs.unlink(file.path).catch(() => undefined);
      compressed = true;
    } catch (err) {
      Logger.warn(`ffmpeg compression skipped, saving original: ${(err as Error).message}`, 'MediaService');
      const fallbackPath = join(VIDEOS_DIR, `${id}${extname(file.originalname) || '.mp4'}`);
      await fs.rename(file.path, fallbackPath);
    }

    const finalPath = compressed ? outPath : join(VIDEOS_DIR, `${id}${extname(file.originalname) || '.mp4'}`);
    const stat = await fs.stat(finalPath);
    const playbackUrl = `/api/v1/media/${id}/video`;

    await this.prisma.mediaAsset.create({
      data: {
        id,
        type: 'video',
        status: 'ready',
        uploadedBy: userId,
        originalUrl: finalPath,
        cdnUrl: playbackUrl,
        hlsUrl: playbackUrl,
        sizeBytes: stat.size,
      },
    });

    return {
      id,
      cdnUrl: playbackUrl,
      hlsUrl: playbackUrl,
      originalBytes: file.size,
      compressedBytes: stat.size,
      compressed,
    };
  }

  async resolveVideoPath(id: string): Promise<string> {
    const asset = await this.prisma.mediaAsset.findFirst({
      where: { id, type: 'video', status: 'ready' },
      select: { originalUrl: true },
    });
    if (!asset?.originalUrl) throw new NotFoundException('Video not found');
    const filePath = resolve(asset.originalUrl);
    if (!filePath.startsWith(VIDEOS_DIR)) throw new NotFoundException('Video file unavailable');
    await fs.access(filePath).catch(() => {
      throw new NotFoundException('Video file missing on disk');
    });
    return filePath;
  }

  async createUploadUrl(userId: string, type: MediaType, filename: string) {
    const { key, uploadUrl } = await this.storage.createSignedUpload(filename);
    const asset = await this.prisma.mediaAsset.create({
      data: { type, status: 'pending', originalUrl: key, uploadedBy: userId },
    });
    return { assetId: asset.id, uploadUrl, key };
  }

  async completeUpload(id: string) {
    const asset = await this.prisma.mediaAsset.findUnique({ where: { id } });
    if (!asset) throw new NotFoundException('Media not found');

    if (asset.type === 'video') {
      // Hand off to the video CDN (Bunny/Cloudflare Stream/Mux) for HLS transcode.
      // A webhook later patches hlsUrl/posterUrl and sets status = ready.
      const { hlsUrl, posterUrl } = await this.storage.requestHlsTranscode(asset.originalUrl!);
      return this.prisma.mediaAsset.update({
        where: { id },
        data: { status: 'processing', hlsUrl, posterUrl },
      });
    }

    const cdnUrl = this.storage.publicUrl(asset.originalUrl!);
    return this.prisma.mediaAsset.update({ where: { id }, data: { status: 'ready', cdnUrl } });
  }

  async get(id: string) {
    const asset = await this.prisma.mediaAsset.findUnique({ where: { id } });
    if (!asset) throw new NotFoundException('Media not found');
    return asset;
  }
}
