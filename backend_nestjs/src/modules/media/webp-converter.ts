import { spawn } from 'node:child_process';

export interface WebpConversionResult {
  bytes: Buffer;
  contentType: string;
  converted: boolean;
}

/**
 * Automatically converts uploaded JPEG/PNG photos to optimized WebP (#6) using
 * ffmpeg (`libwebp`), downscaling oversized images above 1920px width while
 * preserving aspect ratio. Gracefully falls back to the original verified bytes
 * if already WebP or if ffmpeg is unavailable in a minimal local environment.
 */
export async function convertImageToWebp(
  inputBytes: Buffer,
  originalContentType: string,
): Promise<WebpConversionResult> {
  if (originalContentType === 'image/webp') {
    return { bytes: inputBytes, contentType: 'image/webp', converted: false };
  }

  return new Promise<WebpConversionResult>((resolve) => {
    const chunks: Buffer[] = [];
    let settled = false;
    const finish = (result: WebpConversionResult) => {
      if (!settled) {
        settled = true;
        resolve(result);
      }
    };

    let proc;
    try {
      proc = spawn(
        'ffmpeg',
        [
          '-hide_banner',
          '-loglevel',
          'error',
          '-i',
          'pipe:0',
          '-frames:v',
          '1',
          '-vf',
          "scale='min(1920,iw)':-2",
          '-c:v',
          'libwebp',
          '-quality',
          '82',
          '-compression_level',
          '4',
          '-f',
          'webp',
          'pipe:1',
        ],
        { stdio: ['pipe', 'pipe', 'ignore'] },
      );
    } catch {
      return finish({ bytes: inputBytes, contentType: originalContentType, converted: false });
    }

    const timer = setTimeout(() => {
      proc.kill('SIGKILL');
      finish({ bytes: inputBytes, contentType: originalContentType, converted: false });
    }, 8_000);

    proc.stdout.on('data', (chunk: Buffer) => chunks.push(chunk));
    proc.on('error', () => {
      clearTimeout(timer);
      finish({ bytes: inputBytes, contentType: originalContentType, converted: false });
    });
    proc.on('close', (code) => {
      clearTimeout(timer);
      const out = Buffer.concat(chunks);
      // Verify RIFF....WEBP magic header and non-empty output
      if (
        code === 0 &&
        out.length > 24 &&
        out.subarray(0, 4).toString('ascii') === 'RIFF' &&
        out.subarray(8, 12).toString('ascii') === 'WEBP'
      ) {
        finish({ bytes: out, contentType: 'image/webp', converted: true });
      } else {
        finish({ bytes: inputBytes, contentType: originalContentType, converted: false });
      }
    });

    proc.stdin.on('error', () => undefined);
    proc.stdin.end(inputBytes);
  });
}
