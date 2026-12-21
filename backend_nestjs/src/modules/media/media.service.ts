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
    if (bytes.length < 16 || bytes.length > 20 * 1024 * 1024) {
      throw new BadRequestException('Choose an image up to 20 MB');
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

    const scaleMap: Record<string, { filter: string; maxWidth: number }> = {
      '720p': { filter: "scale='min(1280,iw)':-2", maxWidth: 1280 },
      '1080p': { filter: "scale='min(1920,iw)':-2", maxWidth: 1920 },
      '2k': { filter: "scale='min(2560,iw)':-2", maxWidth: 2560 },
      '4k': { filter: "scale='min(3840,iw)':-2", maxWidth: 3840 },
    };
    const target = scaleMap[(quality ?? '').toLowerCase()] ?? scaleMap['1080p'];

    await fs.mkdir(VIDEOS_DIR, { recursive: true });
    const id = randomUUID();
    const outPath = join(VIDEOS_DIR, `${id}.mp4`);
    let compressed = false;
    let durationSec: number | null = null;

    try {
      let canFastCopy = false;
      try {
        const { stdout } = await execFileAsync(
          'ffprobe',
          [
            '-v', 'error',
            '-show_entries', 'stream=codec_type,codec_name,width:format=duration',
            '-of', 'json',
            file.path,
          ],
          { timeout: 10_000 },
        );
        const info = JSON.parse(stdout || '{}') as {
          streams?: { codec_type?: string; codec_name?: string; width?: number }[];
          format?: { duration?: string };
        };
        const v = info.streams?.find((s) => s.codec_type === 'video');
        const a = info.streams?.find((s) => s.codec_type === 'audio');
        const dur = Number(info.format?.duration);
        if (Number.isFinite(dur) && dur > 0) durationSec = Math.round(dur);
        canFastCopy =
          v?.codec_name === 'h264' &&
          (v.width ?? 0) <= target.maxWidth &&
          (!a || a.codec_name === 'aac') &&
          file.size <= 25 * 1024 * 1024;
      } catch {
        // Proceed to standard transcode if ffprobe fails.
      }

      const args = canFastCopy
        ? ['-y', '-i', file.path, '-c', 'copy', '-movflags', '+faststart', outPath]
        : [
            '-y',
            '-i', file.path,
            '-vcodec', 'libx264',
            '-crf', '28',
            '-preset', 'ultrafast',
            '-threads', '0',
            '-vf', target.filter,
            '-acodec', 'aac',
            '-b:a', '96k',
            '-movflags', '+faststart',
            outPath,
          ];

      await execFileAsync('ffmpeg', args, { timeout: 180_000 });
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
        durationSec,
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
