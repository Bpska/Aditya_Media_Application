import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'crypto';

/**
 * STORAGE_PROVIDER=s3|r2 uses this S3-compatible client (AWS S3 or Cloudflare R2,
 * which speaks the S3 API — set STORAGE_ENDPOINT for R2).
 * VIDEO_CDN_PROVIDER=bunny|cloudflare requests HLS transcode from the chosen service.
 * Both fall back to a local placeholder URL when unconfigured, so dev keeps working
 * without real credentials.
 */
@Injectable()
export class StorageService {
  private readonly logger = new Logger('StorageService');
  private s3: S3Client | null = null;

  constructor(private readonly config: ConfigService) {}

  private client(): S3Client {
    if (this.s3) return this.s3;
    this.s3 = new S3Client({
      region: this.config.get<string>('storage.region') ?? 'auto',
      endpoint: this.config.get<string>('storage.endpoint') || undefined,
      credentials: {
        accessKeyId: this.config.get<string>('storage.accessKeyId') ?? '',
        secretAccessKey: this.config.get<string>('storage.secretAccessKey') ?? '',
      },
      forcePathStyle: this.config.get<string>('storage.provider') === 'r2',
    });
    return this.s3;
  }

  private configured(): boolean {
    return !!(this.config.get<string>('storage.accessKeyId') && this.config.get<string>('storage.bucket'));
  }

  async createSignedUpload(filename: string): Promise<{ key: string; uploadUrl: string }> {
    const key = `${new Date().getFullYear()}/${randomUUID()}-${filename}`;
    if (!this.configured()) {
      this.logger.warn('Storage not configured (STORAGE_ACCESS_KEY_ID); returning a placeholder upload URL');
      return { key, uploadUrl: `${this.config.get<string>('storage.publicUrl')}/_upload/${key}` };
    }
    const bucket = this.config.get<string>('storage.bucket')!;
    const command = new PutObjectCommand({ Bucket: bucket, Key: key });
    const uploadUrl = await getSignedUrl(this.client(), command, { expiresIn: 600 });
    return { key, uploadUrl };
  }

  publicUrl(key: string): string {
    const base = this.config.get<string>('storage.publicUrl');
    return base ? `${base}/${key}` : key;
  }

  async requestHlsTranscode(key: string): Promise<{ hlsUrl: string; posterUrl: string }> {
    const videoCdn = this.config.get<string>('storage.videoCdnProvider') ?? 'none';
    if (videoCdn === 'bunny') return this.bunnyTranscode(key);
    if (videoCdn === 'cloudflare') return this.cloudflareTranscode(key);

    this.logger.warn(`VIDEO_CDN_PROVIDER "${videoCdn}" not configured; returning a placeholder playback URL`);
    const base = this.config.get<string>('storage.publicUrl');
    return { hlsUrl: `${base}/hls/${key}/playlist.m3u8`, posterUrl: `${base}/hls/${key}/poster.jpg` };
  }

  /** Bunny.net Stream: create a video, the caller uploads the source, Bunny serves HLS. */
  private async bunnyTranscode(key: string): Promise<{ hlsUrl: string; posterUrl: string }> {
    const libraryId = this.config.get<string>('storage.bunny.libraryId');
    const apiKey = this.config.get<string>('storage.bunny.apiKey');
    const pullZone = this.config.get<string>('storage.bunny.pullZone');
    if (!libraryId || !apiKey) throw new Error('Bunny Stream not configured (STORAGE_BUNNY_LIBRARY_ID / STORAGE_BUNNY_API_KEY)');

    const res = await fetch(`https://video.bunnycdn.com/library/${libraryId}/videos`, {
      method: 'POST',
      headers: { AccessKey: apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: key }),
    });
    if (!res.ok) throw new Error(`Bunny create-video failed: ${res.status}`);
    const video = (await res.json()) as { guid: string };
    return {
      hlsUrl: `https://${pullZone}.b-cdn.net/${video.guid}/playlist.m3u8`,
      posterUrl: `https://${pullZone}.b-cdn.net/${video.guid}/thumbnail.jpg`,
    };
  }

  /** Cloudflare Stream: direct creator upload; webhook later confirms "ready". */
  private async cloudflareTranscode(key: string): Promise<{ hlsUrl: string; posterUrl: string }> {
    const accountId = this.config.get<string>('storage.cloudflare.accountId');
    const token = this.config.get<string>('storage.cloudflare.apiToken');
    if (!accountId || !token) throw new Error('Cloudflare Stream not configured (STORAGE_CF_ACCOUNT_ID / STORAGE_CF_API_TOKEN)');

    const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/stream/copy`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: this.publicUrl(key) }),
    });
    if (!res.ok) throw new Error(`Cloudflare Stream failed: ${res.status}`);
    const data = (await res.json()) as { result: { uid: string } };
    const uid = data.result.uid;
    return {
      hlsUrl: `https://videodelivery.net/${uid}/manifest/video.m3u8`,
      posterUrl: `https://videodelivery.net/${uid}/thumbnails/thumbnail.jpg`,
    };
  }
}
