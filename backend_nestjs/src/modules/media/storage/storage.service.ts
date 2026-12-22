import {
  BadRequestException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  CopyObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
  S3ServiceException,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import type { MediaType } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';
import { identifyMedia, MEDIA_SIZE_LIMITS, SIGNATURE_BYTES } from '../media-signatures';

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private s3?: S3Client;

  constructor(private readonly config: ConfigService) {}

  private client(): S3Client {
    if (this.s3) return this.s3;
    const accessKeyId = this.config.get<string>('storage.accessKeyId');
    const secretAccessKey = this.config.get<string>('storage.secretAccessKey');
    if (!accessKeyId || !secretAccessKey)
      throw new ServiceUnavailableException('Upload storage is unavailable');
    this.s3 = new S3Client({
      region: this.config.get<string>('storage.region') ?? 'auto',
      endpoint: this.config.get<string>('storage.endpoint') || undefined,
      credentials: { accessKeyId, secretAccessKey },
      // A presigned PUT does not have the caller's upload bytes when it is signed.
      requestChecksumCalculation: 'WHEN_REQUIRED',
      forcePathStyle: this.config.get<string>('storage.provider') === 'r2',
    });
    return this.s3;
  }

  private bucket(key: string): string {
    const bucket =
      (key.startsWith('staging/') && this.config.get<string>('storage.stagingBucket')) ||
      this.config.get<string>('storage.bucket');
    if (!bucket) throw new ServiceUnavailableException('Upload storage is unavailable');
    return bucket;
  }

  async createSignedUpload() {
    if (
      this.config.get<string>('env') === 'production' &&
      !this.config.get<string>('storage.stagingBucket')
    ) {
      throw new ServiceUnavailableException('Private upload staging is unavailable');
    }
    const key = `staging/uploads/${randomUUID()}`;
    const command = new PutObjectCommand({ Bucket: this.bucket(key), Key: key });
    return { key, uploadUrl: await getSignedUrl(this.client(), command, { expiresIn: 600 }) };
  }

  async verifyUpload(key: string, type: MediaType) {
    const object = { Bucket: this.bucket(key), Key: key };
    try {
      const { ContentLength: size, ETag: etag } = await this.client().send(
        new HeadObjectCommand(object),
        {
          abortSignal: AbortSignal.timeout(10_000),
        },
      );
      if (!etag)
        throw new ServiceUnavailableException('Upload storage did not report an object version');
      if (!size || size > MEDIA_SIZE_LIMITS[type]) {
        await this.removeObject(key, etag);
        throw new BadRequestException('Uploaded file size is outside the allowed range');
      }

      const response = await this.client().send(
        new GetObjectCommand({
          ...object,
          IfMatch: etag,
          Range: `bytes=0-${SIGNATURE_BYTES - 1}`,
        }),
        { abortSignal: AbortSignal.timeout(10_000) },
      );
      if (!(response.Body instanceof Readable))
        throw new ServiceUnavailableException('Uploaded file is unavailable');
      const bytes = Buffer.alloc(SIGNATURE_BYTES);
      let length = 0;
      for await (const chunk of response.Body) {
        length += Buffer.from(chunk).copy(bytes, length);
        if (length === bytes.length) break;
      }
      const signature = identifyMedia(type, bytes.subarray(0, length));
      if (!signature) {
        await this.removeObject(key, etag);
        throw new BadRequestException('Uploaded file does not match a supported format');
      }
      return { ...signature, etag, size };
    } catch (error) {
      if (
        error instanceof S3ServiceException &&
        [404, 412].includes(error.$metadata.httpStatusCode ?? 0)
      ) {
        throw new BadRequestException('Upload the file fully before completing it');
      }
      throw error;
    }
  }

  async copyVerified(sourceKey: string, etag: string, targetKey: string, contentType: string) {
    const source = [this.bucket(sourceKey), ...sourceKey.split('/')]
      .map(encodeURIComponent)
      .join('/');
    await this.client().send(
      new CopyObjectCommand({
        Bucket: this.bucket(targetKey),
        Key: targetKey,
        CopySource: source,
        CopySourceIfMatch: etag,
        ContentType: contentType,
        MetadataDirective: 'REPLACE',
      }),
      { abortSignal: AbortSignal.timeout(120_000) },
    );
  }

  async removeObject(key: string, etag?: string) {
    try {
      await this.client().send(
        new DeleteObjectCommand({
          Bucket: this.bucket(key),
          Key: key,
          IfMatch: etag,
        }),
        { abortSignal: AbortSignal.timeout(10_000) },
      );
    } catch {
      this.logger.warn('Could not remove staged media from storage');
    }
  }

  publicUrl(key: string) {
    const base = this.config.get<string>('storage.publicUrl')?.replace(/\/+$/, '');
    const url = base ? URL.parse(base) : null;
    if (url?.protocol !== 'https:' || url.username || url.password || url.search || url.hash) {
      throw new ServiceUnavailableException('Public media storage is unavailable');
    }
    return `${base}/${key}`;
  }

  signedRead(key: string) {
    return getSignedUrl(
      this.client(),
      new GetObjectCommand({ Bucket: this.bucket(key), Key: key }),
      {
        expiresIn: 3600,
      },
    );
  }

  openVideo(key: string, signal: AbortSignal) {
    return this.client().send(new GetObjectCommand({ Bucket: this.bucket(key), Key: key }), {
      abortSignal: signal,
    });
  }
}
