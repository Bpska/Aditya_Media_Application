import { BadRequestException } from '@nestjs/common';
import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import { promisify } from 'node:util';
import { identifyMedia, MEDIA_SIZE_LIMITS, SIGNATURE_BYTES } from './media-signatures';

const run = promisify(execFile);
const widths = new Map([
  ['720p', 1280],
  ['1080p', 1920],
  ['2k', 2560],
  ['4k', 3840],
]);

export async function transcodeVideo(filePath: string, outPath: string, quality?: string) {
  const input = await fs.open(filePath, 'r');
  let sourceSize: number;
  let signature: ReturnType<typeof identifyMedia>;
  try {
    const stat = await input.stat();
    sourceSize = stat.size;
    if (!stat.isFile() || !sourceSize || sourceSize > MEDIA_SIZE_LIMITS.video) {
      throw new BadRequestException('Choose a video file up to 1 GB');
    }
    const header = Buffer.alloc(SIGNATURE_BYTES);
    const { bytesRead } = await input.read(header, 0, header.length, 0);
    signature = identifyMedia('video', header.subarray(0, bytesRead));
  } finally {
    await input.close();
  }
  if (!signature?.demuxer) throw new BadRequestException('Choose a supported video file');

  const inputOptions = ['-protocol_whitelist', 'file', '-f', signature.demuxer];
  let durationSec: number | null;
  let copy: boolean;
  const maxWidth = widths.get(typeof quality === 'string' ? quality.toLowerCase() : '') ?? 1920;

  try {
    const { stdout } = await run(
      'ffprobe',
      [
        '-v',
        'error',
        ...inputOptions,
        '-show_entries',
        'stream=codec_type,codec_name,width,height:stream_disposition=attached_pic:format=duration',
        '-of',
        'json',
        filePath,
      ],
      { timeout: 15_000, maxBuffer: 256 * 1024 },
    );
    const info = JSON.parse(stdout) as {
      streams?: Array<{
        codec_type?: string;
        codec_name?: string;
        width?: number;
        height?: number;
        disposition?: { attached_pic?: number };
      }>;
      format?: { duration?: string };
    };
    const video = info.streams?.find(
      (stream) => stream.codec_type === 'video' && !stream.disposition?.attached_pic,
    );
    const audio = info.streams?.find((stream) => stream.codec_type === 'audio');
    if (!video?.width || !video.height) throw new Error('No playable video track');
    const duration = Number(info.format?.duration);
    durationSec =
      Number.isFinite(duration) && duration > 0 && duration <= 2_147_483_647
        ? Math.round(duration)
        : null;
    copy =
      video.codec_name === 'h264' &&
      video.width <= maxWidth &&
      (!audio || audio.codec_name === 'aac') &&
      sourceSize <= 25 * 1024 * 1024;
  } catch {
    throw new BadRequestException('Could not read a playable video from this file');
  }

  const encoding = copy
    ? ['-c', 'copy']
    : [
        '-c:v',
        'libx264',
        '-crf',
        '28',
        '-preset',
        'ultrafast',
        '-threads:v',
        '2',
        '-vf',
        `scale='trunc(min(${maxWidth},iw)/2)*2':-2`,
        '-c:a',
        'aac',
        '-b:a',
        '96k',
      ];
  try {
    await run(
      'ffmpeg',
      [
        '-nostdin',
        '-v',
        'error',
        '-xerror',
        '-y',
        '-filter_threads',
        '2',
        ...inputOptions,
        '-threads',
        '2',
        '-i',
        filePath,
        '-map',
        '0:V:0',
        '-map',
        '0:a:0?',
        '-map_metadata',
        '-1',
        '-map_chapters',
        '-1',
        ...encoding,
        '-movflags',
        '+faststart',
        outPath,
      ],
      { timeout: 180_000, maxBuffer: 256 * 1024 },
    );
  } catch {
    throw new BadRequestException('Could not process this video');
  }
  return { sourceSize, durationSec };
}
