import type { MediaType } from '@prisma/client';

const MIB = 1024 * 1024;
export const SIGNATURE_BYTES = 4096;
export const MEDIA_SIZE_LIMITS = { image: 20 * MIB, audio: 100 * MIB, video: 1024 * MIB };

type MediaSignature = { contentType: string; extension: string; demuxer?: string };

function isoMediaBrand(bytes: Buffer): string | undefined {
  for (let offset = 0; offset + 12 <= bytes.length;) {
    const size = bytes.readUInt32BE(offset);
    const box = bytes.toString('ascii', offset + 4, offset + 8);
    if (box === 'ftyp' && size >= 16 && offset + size <= bytes.length) {
      return bytes.toString('ascii', offset + 8, offset + 12);
    }
    if (!['free', 'skip', 'wide'].includes(box) || size < 8) return;
    offset += size;
  }
}

export function identifyMedia(type: MediaType, bytes: Buffer): MediaSignature | undefined {
  if (bytes.length < 12) return;
  const riff = bytes.toString('ascii', 0, 4) === 'RIFF';
  const riffType = riff ? bytes.toString('ascii', 8, 12) : '';
  if (type === 'image') {
    if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
      return { contentType: 'image/png', extension: 'png' };
    }
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
      return { contentType: 'image/jpeg', extension: 'jpg' };
    }
    if (riffType === 'WEBP') return { contentType: 'image/webp', extension: 'webp' };
    return;
  }

  const brand = isoMediaBrand(bytes);
  const audioBrand = brand === 'M4A ' || brand === 'M4B ';
  if (type === 'audio') {
    if (audioBrand) return { contentType: 'audio/mp4', extension: 'm4a' };
    if (riffType === 'WAVE') return { contentType: 'audio/wav', extension: 'wav' };
    if (bytes.toString('ascii', 0, 4) === 'OggS')
      return { contentType: 'audio/ogg', extension: 'ogg' };
    if (bytes.toString('ascii', 0, 4) === 'fLaC')
      return { contentType: 'audio/flac', extension: 'flac' };
    if (
      bytes.toString('ascii', 0, 3) === 'ID3' ||
      (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0 && (bytes[1] & 0x06) !== 0)
    ) {
      return { contentType: 'audio/mpeg', extension: 'mp3' };
    }
    return;
  }

  if (
    brand &&
    !audioBrand &&
    /^(isom|iso[2-9]|mp4[12]|avc[13]|dash|M4V |qt {2}|3g[p2].|MSNV|hvc1|hev1|av01)$/.test(brand)
  ) {
    const quickTime = brand === 'qt  ';
    return {
      contentType: quickTime ? 'video/quicktime' : 'video/mp4',
      extension: quickTime ? 'mov' : 'mp4',
      demuxer: 'mov',
    };
  }
  if (
    !brand &&
    ['moov', 'mdat', 'wide'].includes(bytes.toString('ascii', 4, 8)) &&
    bytes.readUInt32BE(0) >= 8
  ) {
    return { contentType: 'video/quicktime', extension: 'mov', demuxer: 'mov' };
  }
  if (riffType === 'AVI ')
    return { contentType: 'video/x-msvideo', extension: 'avi', demuxer: 'avi' };
  if (bytes.readUInt32BE(0) === 0x1a45dfa3) {
    const documentType = bytes.indexOf(Buffer.from([0x42, 0x82]), 4);
    if (documentType < 0) return;
    const length = bytes[documentType + 2] & 0x7f;
    const doc = bytes.toString('ascii', documentType + 3, documentType + 3 + length);
    if (doc === 'webm')
      return { contentType: 'video/webm', extension: 'webm', demuxer: 'matroska' };
    if (doc === 'matroska')
      return { contentType: 'video/x-matroska', extension: 'mkv', demuxer: 'matroska' };
  }
}
