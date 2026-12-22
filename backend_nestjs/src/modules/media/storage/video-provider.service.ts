import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Readable } from 'node:stream';
import { StorageService } from './storage.service';

type VideoStatus =
  { state: 'processing' | 'failed' } | { state: 'ready'; hlsUrl: string; posterUrl: string | null };

@Injectable()
export class VideoProviderService {
  constructor(
    private readonly config: ConfigService,
    private readonly storage: StorageService,
  ) {}

  configuredProvider() {
    const provider = this.config.get<string>('storage.videoCdnProvider');
    if (provider === 'cloudflare' || provider === 'bunny') {
      this.connection(provider);
      return provider;
    }
    throw new ServiceUnavailableException(
      'Cloud video processing is unavailable. Use direct video upload.',
    );
  }

  private connection(provider: string): { url: string; headers: Record<string, string> } {
    if (provider === 'cloudflare') {
      const account = this.config.get<string>('storage.cloudflare.accountId');
      const token = this.config.get<string>('storage.cloudflare.apiToken');
      if (account && token) {
        return {
          url: `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(account)}/stream`,
          headers: { Authorization: `Bearer ${token}` },
        };
      }
    }
    if (provider === 'bunny') {
      const library = this.config.get<string>('storage.bunny.libraryId');
      const key = this.config.get<string>('storage.bunny.apiKey');
      if (library && key) {
        return {
          url: `https://video.bunnycdn.com/library/${encodeURIComponent(library)}/videos`,
          headers: { AccessKey: key },
        };
      }
    }
    throw new ServiceUnavailableException('Cloud video processing is unavailable');
  }

  async submit(provider: string, snapshotKey: string, assetId: string) {
    const { url, headers } = this.connection(provider);
    const jsonHeaders = { ...headers, 'Content-Type': 'application/json' };
    if (provider === 'cloudflare') {
      const response = await fetch(`${url}/copy`, {
        method: 'POST',
        headers: jsonHeaders,
        redirect: 'error',
        signal: AbortSignal.timeout(30_000),
        body: JSON.stringify({
          url: await this.storage.signedRead(snapshotKey),
          meta: { name: assetId },
        }),
      });
      if (!response.ok) throw new Error('Cloudflare rejected the transcode request');
      const { result } = (await response.json()) as { result?: { uid?: string } };
      if (!result?.uid) throw new Error('Cloudflare did not return a video ID');
      return result.uid;
    }

    const created = await fetch(url, {
      method: 'POST',
      headers: jsonHeaders,
      redirect: 'error',
      signal: AbortSignal.timeout(30_000),
      body: JSON.stringify({ title: assetId }),
    });
    if (!created.ok) throw new Error('Bunny rejected the transcode request');
    const { guid } = (await created.json()) as { guid?: string };
    if (!guid) throw new Error('Bunny did not return a video ID');

    const signal = AbortSignal.timeout(8 * 60_000);
    const object = await this.storage.openVideo(snapshotKey, signal);
    if (!(object.Body instanceof Readable) || !object.ContentLength) {
      if (object.Body instanceof Readable) object.Body.destroy();
      throw new Error('Staged video is unavailable');
    }
    try {
      const request: RequestInit & { duplex: 'half' } = {
        method: 'PUT',
        redirect: 'error',
        signal,
        duplex: 'half',
        headers: {
          ...headers,
          'Content-Type': 'application/octet-stream',
          'Content-Length': String(object.ContentLength),
        },
        body: Readable.toWeb(object.Body) as ReadableStream,
      };
      const uploaded = await fetch(`${url}/${encodeURIComponent(guid)}`, request);
      if (!uploaded.ok) throw new Error('Bunny rejected the video upload');
    } finally {
      object.Body.destroy();
    }
    return guid;
  }

  async status(provider: string, providerId: string): Promise<VideoStatus> {
    const { url, headers } = this.connection(provider);
    const response = await fetch(`${url}/${encodeURIComponent(providerId)}`, {
      headers,
      redirect: 'error',
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) throw new Error('Video processing status is unavailable');
    if (provider === 'cloudflare') {
      const { result } = (await response.json()) as {
        result?: {
          readyToStream?: boolean;
          status?: { state?: string };
          playback?: { hls?: string };
          thumbnail?: string;
        };
      };
      if (result?.status?.state === 'error') return { state: 'failed' };
      const hlsUrl = this.playbackUrl(result?.playback?.hls);
      if (result?.readyToStream && hlsUrl) {
        return { state: 'ready', hlsUrl, posterUrl: this.playbackUrl(result.thumbnail) };
      }
    } else {
      const video = (await response.json()) as {
        status?: number;
        playlistUrl?: string;
        thumbnailUrl?: string;
        availableResolutions?: string;
      };
      if (video.status === 5 || video.status === 6) return { state: 'failed' };
      const hlsUrl = this.playbackUrl(video.playlistUrl);
      if (video.availableResolutions && hlsUrl) {
        return { state: 'ready', hlsUrl, posterUrl: this.playbackUrl(video.thumbnailUrl) };
      }
      const pullZone = this.config.get<string>('storage.bunny.pullZone');
      if (video.availableResolutions && pullZone && /^[a-z0-9-]+$/i.test(pullZone)) {
        const playback = `https://${pullZone}.b-cdn.net/${encodeURIComponent(providerId)}`;
        return {
          state: 'ready',
          hlsUrl: `${playback}/playlist.m3u8`,
          posterUrl: `${playback}/thumbnail.jpg`,
        };
      }
    }
    return { state: 'processing' };
  }

  private playbackUrl(value?: string) {
    const url = value && URL.parse(value);
    return url && url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  }
}
