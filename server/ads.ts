import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export type AdMediaType = 'image' | 'video' | 'youtube';

export interface CustomAdRecord {
  id: string;
  mediaType: AdMediaType;
  title: string;
  advertiser: string;
  description: string;
  imageUrl: string;
  videoUrl?: string;
  youtubeId?: string;
  imageFileName?: string;
  mimeType?: string;
  fileSizeBytes?: number;
  linkUrl?: string;
  ctaText: string;
  tags?: string[];
  subtitlesVtt?: string;
  active: boolean;
  updatedAt: string;
}

const ALLOWED_IMAGE_MIME_TO_EXT: Record<string, 'png' | 'jpg' | 'webp' | 'gif'> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

const ALLOWED_VIDEO_MIME_TO_EXT: Record<string, 'mp4' | 'webm' | 'mov'> = {
  'video/mp4': 'mp4',
  'video/x-m4v': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
};

const EXT_TO_MIME: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
};

const MAX_AD_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_AD_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB

export function extractYouTubeVideoId(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    let candidate = '';

    if (host === 'youtu.be') {
      candidate = parsed.pathname.split('/').filter(Boolean)[0] || '';
    } else if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      if (parsed.pathname === '/watch') {
        candidate = parsed.searchParams.get('v') || '';
      } else {
        const parts = parsed.pathname.split('/').filter(Boolean);
        if (
          parts.length >= 2 &&
          (parts[0] === 'shorts' ||
            parts[0] === 'embed' ||
            parts[0] === 'live' ||
            parts[0] === 'v')
        ) {
          candidate = parts[1];
        }
      }
    }

    return /^[a-zA-Z0-9_-]{11}$/.test(candidate) ? candidate : null;
  } catch {
    return null;
  }
}

function detectImageTypeFromBuffer(
  buf: Buffer
): 'png' | 'jpg' | 'webp' | 'gif' | null {
  if (buf.length < 12) return null;

  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'png';
  }

  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'jpg';
  }

  if (
    buf[0] === 0x47 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x38 &&
    (buf[4] === 0x37 || buf[4] === 0x39) &&
    buf[5] === 0x61
  ) {
    return 'gif';
  }

  if (
    buf.toString('ascii', 0, 4) === 'RIFF' &&
    buf.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'webp';
  }

  return null;
}

function detectVideoTypeFromBuffer(
  buf: Buffer,
  hintedMime?: string
): 'mp4' | 'webm' | 'mov' | null {
  if (buf.length < 16) return null;

  // WebM / Matroska EBML header: 1A 45 DF A3
  if (
    buf[0] === 0x1a &&
    buf[1] === 0x45 &&
    buf[2] === 0xdf &&
    buf[3] === 0xa3
  ) {
    return 'webm';
  }

  // ISO Base Media File Format: size (4 bytes) + 'ftyp' (bytes 4..8)
  if (buf.toString('ascii', 4, 8) === 'ftyp') {
    const brand = buf.toString('ascii', 8, 12);
    if (brand === 'qt  ' || hintedMime === 'video/quicktime') {
      return 'mov';
    }
    return 'mp4';
  }

  return null;
}

function remuxVideoForBrowserStreaming(
  filePath: string,
  ext: 'mp4' | 'webm' | 'mov'
): number {
  const originalSize = fs.statSync(filePath).size;
  const tmpOut = `${filePath}.remux.${ext}`;
  try {
    const args =
      ext === 'webm'
        ? ['-y', '-v', 'error', '-i', filePath, '-c', 'copy', '-map', '0', tmpOut]
        : [
            '-y',
            '-v',
            'error',
            '-i',
            filePath,
            '-c',
            'copy',
            '-movflags',
            '+faststart',
            tmpOut,
          ];
    execFileSync('ffmpeg', args, { stdio: 'ignore', timeout: 15_000 });
    if (fs.existsSync(tmpOut)) {
      const remuxedSize = fs.statSync(tmpOut).size;
      if (remuxedSize > 0) {
        fs.renameSync(tmpOut, filePath);
        return remuxedSize;
      }
      fs.unlinkSync(tmpOut);
    }
  } catch {
    try {
      if (fs.existsSync(tmpOut)) fs.unlinkSync(tmpOut);
    } catch {
      // Ignore cleanup error
    }
  }
  return originalSize;
}

function webmNeedsHeaderRepair(filePath: string): boolean {
  try {
    const fd = fs.openSync(filePath, 'r');
    const head = Buffer.alloc(64);
    const bytesRead = fs.readSync(fd, head, 0, 64, 0);
    fs.closeSync(fd);
    if (bytesRead < 48) return false;
    // Unknown Matroska Segment length marker written by Chrome MediaRecorder: 01 FF FF FF FF FF FF FF
    return head.includes(Buffer.from([0x01, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff]));
  } catch {
    return false;
  }
}

export class AdStore {
  private readonly dataDir: string;
  private readonly uploadsDir: string;
  private readonly chunksDir: string;
  private readonly filePath: string;
  private currentAd: CustomAdRecord | null = null;

  constructor(baseDir: string) {
    this.dataDir = path.resolve(baseDir, '.data');
    this.uploadsDir = path.resolve(this.dataDir, 'ad-uploads');
    this.chunksDir = path.resolve(this.dataDir, 'ad-chunks');
    const candidatePath = path.resolve(this.dataDir, 'custom-ad.json');

    if (
      !candidatePath.startsWith(this.dataDir + path.sep) ||
      !this.uploadsDir.startsWith(this.dataDir + path.sep) ||
      !this.chunksDir.startsWith(this.dataDir + path.sep)
    ) {
      throw new Error('Invalid ad storage path');
    }

    this.filePath = candidatePath;
    this.loadFromDisk();
  }

  private loadFromDisk(): void {
    try {
      if (!fs.existsSync(this.filePath)) return;
      const raw = fs.readFileSync(this.filePath, 'utf8');
      const parsed = JSON.parse(raw) as unknown;
      if (!parsed || typeof parsed !== 'object') return;
      const rec = parsed as Partial<CustomAdRecord>;
      if (typeof rec.id === 'string' && typeof rec.updatedAt === 'string') {
        const mediaType: AdMediaType =
          rec.mediaType === 'video' || rec.mediaType === 'youtube'
            ? rec.mediaType
            : 'image';
        this.currentAd = {
          id: rec.id,
          mediaType,
          title: typeof rec.title === 'string' ? rec.title : '',
          advertiser: typeof rec.advertiser === 'string' ? rec.advertiser : '',
          description: typeof rec.description === 'string' ? rec.description : '',
          imageUrl: typeof rec.imageUrl === 'string' ? rec.imageUrl : '',
          videoUrl: typeof rec.videoUrl === 'string' ? rec.videoUrl : undefined,
          youtubeId:
            typeof rec.youtubeId === 'string' ? rec.youtubeId : undefined,
          imageFileName:
            typeof rec.imageFileName === 'string' ? rec.imageFileName : undefined,
          mimeType: typeof rec.mimeType === 'string' ? rec.mimeType : undefined,
          fileSizeBytes:
            typeof rec.fileSizeBytes === 'number' ? rec.fileSizeBytes : undefined,
          linkUrl: typeof rec.linkUrl === 'string' ? rec.linkUrl : undefined,
          ctaText: typeof rec.ctaText === 'string' ? rec.ctaText : '',
          tags: Array.isArray(rec.tags)
            ? rec.tags.filter((t): t is string => typeof t === 'string').slice(0, 6)
            : undefined,
          subtitlesVtt:
            typeof rec.subtitlesVtt === 'string'
              ? rec.subtitlesVtt.slice(0, 15000)
              : undefined,
          active: rec.active !== false,
          updatedAt: rec.updatedAt,
        };
        if (
          this.currentAd.mediaType === 'video' &&
          this.currentAd.imageFileName &&
          this.currentAd.imageFileName.endsWith('.webm')
        ) {
          const mediaPath = path.resolve(this.uploadsDir, this.currentAd.imageFileName);
          if (
            mediaPath.startsWith(this.uploadsDir + path.sep) &&
            fs.existsSync(mediaPath) &&
            webmNeedsHeaderRepair(mediaPath)
          ) {
            const updatedSize = remuxVideoForBrowserStreaming(mediaPath, 'webm');
            if (updatedSize !== this.currentAd.fileSizeBytes) {
              this.currentAd.fileSizeBytes = updatedSize;
              this.saveToDisk();
            }
          }
        }
      }
    } catch {
      this.currentAd = null;
    }
  }

  private saveToDisk(): void {
    fs.mkdirSync(this.dataDir, { recursive: true });
    if (!this.currentAd) {
      if (fs.existsSync(this.filePath)) {
        fs.unlinkSync(this.filePath);
      }
      return;
    }

    const tempPath = path.resolve(this.dataDir, 'custom-ad.tmp.json');
    if (!tempPath.startsWith(this.dataDir + path.sep)) return;
    fs.writeFileSync(tempPath, JSON.stringify(this.currentAd, null, 2), 'utf8');
    fs.renameSync(tempPath, this.filePath);
  }

  private deleteMediaFile(fileName?: string): void {
    if (
      !fileName ||
      !/^[a-zA-Z0-9_-]+\.(png|jpg|webp|gif|mp4|webm|mov)$/.test(fileName)
    ) {
      return;
    }
    const targetPath = path.resolve(this.uploadsDir, fileName);
    if (!targetPath.startsWith(this.uploadsDir + path.sep)) return;
    try {
      if (fs.existsSync(targetPath)) {
        fs.unlinkSync(targetPath);
      }
    } catch {
      // Ignore file cleanup failures
    }
  }

  getAd(): CustomAdRecord | null {
    return this.currentAd;
  }

  getActiveAd(): CustomAdRecord | null {
    if (!this.currentAd || !this.currentAd.active) return null;
    return this.currentAd;
  }

  saveUploadedImageFromDataUrl(dataUrl: string): {
    fileName: string;
    publicUrl: string;
    mimeType: string;
    fileSizeBytes: number;
  } {
    const match = dataUrl.match(
      /^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,([A-Za-z0-9+/=]+)$/i
    );
    if (!match) {
      throw new Error('PNG, JPG, WebP, GIF 이미지 파일만 업로드할 수 있습니다.');
    }

    const mime = match[1].toLowerCase();
    const expectedExt = ALLOWED_IMAGE_MIME_TO_EXT[mime];
    if (!expectedExt) {
      throw new Error('지원하지 않는 이미지 형식입니다.');
    }

    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length === 0 || buffer.length > MAX_AD_IMAGE_BYTES) {
      throw new Error('이미지 파일 크기는 5MB 이하여야 합니다.');
    }

    const detectedExt = detectImageTypeFromBuffer(buffer);
    if (!detectedExt) {
      throw new Error('유효한 이미지 파일이 아닙니다. 다른 이미지를 선택해 주세요.');
    }

    fs.mkdirSync(this.uploadsDir, { recursive: true });
    const fileName = `ad-${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${detectedExt}`;
    const targetPath = path.resolve(this.uploadsDir, fileName);
    if (!targetPath.startsWith(this.uploadsDir + path.sep)) {
      throw new Error('잘못된 파일 저장 경로입니다.');
    }

    fs.writeFileSync(targetPath, buffer);
    return {
      fileName,
      publicUrl: `/api/ads/media/${fileName}`,
      mimeType: EXT_TO_MIME[detectedExt] || mime,
      fileSizeBytes: buffer.length,
    };
  }

  saveUploadedMediaBuffer(
    buffer: Buffer,
    contentTypeHeader: string
  ): {
    mediaType: 'image' | 'video';
    fileName: string;
    publicUrl: string;
    mimeType: string;
    fileSizeBytes: number;
  } {
    const mime = contentTypeHeader.split(';')[0].trim().toLowerCase();
    const isImageMime = Boolean(ALLOWED_IMAGE_MIME_TO_EXT[mime]);
    const isVideoMime = Boolean(ALLOWED_VIDEO_MIME_TO_EXT[mime]);

    if (!isImageMime && !isVideoMime) {
      throw new Error(
        '동영상(MP4, WebM, MOV) 또는 이미지(PNG, JPG, WebP, GIF) 파일만 업로드할 수 있습니다.'
      );
    }

    if (buffer.length === 0) {
      throw new Error('빈 파일은 업로드할 수 없습니다.');
    }

    if (isImageMime) {
      if (buffer.length > MAX_AD_IMAGE_BYTES) {
        throw new Error('이미지 파일 크기는 5MB 이하여야 합니다.');
      }
      const imgExt = detectImageTypeFromBuffer(buffer);
      if (!imgExt) {
        throw new Error('유효한 이미지 파일이 아닙니다.');
      }
      fs.mkdirSync(this.uploadsDir, { recursive: true });
      const fileName = `ad-${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${imgExt}`;
      const targetPath = path.resolve(this.uploadsDir, fileName);
      if (!targetPath.startsWith(this.uploadsDir + path.sep)) {
        throw new Error('잘못된 파일 저장 경로입니다.');
      }
      fs.writeFileSync(targetPath, buffer);
      return {
        mediaType: 'image',
        fileName,
        publicUrl: `/api/ads/media/${fileName}`,
        mimeType: EXT_TO_MIME[imgExt],
        fileSizeBytes: buffer.length,
      };
    }

    if (buffer.length > MAX_AD_VIDEO_BYTES) {
      throw new Error('동영상 파일 크기는 50MB 이하여야 합니다.');
    }
    const videoExt = detectVideoTypeFromBuffer(buffer, mime);
    if (!videoExt) {
      throw new Error('유효한 MP4, WebM 또는 MOV 동영상 파일이 아닙니다.');
    }

    fs.mkdirSync(this.uploadsDir, { recursive: true });
    const fileName = `vid-${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${videoExt}`;
    const targetPath = path.resolve(this.uploadsDir, fileName);
    if (!targetPath.startsWith(this.uploadsDir + path.sep)) {
      throw new Error('잘못된 파일 저장 경로입니다.');
    }

    fs.writeFileSync(targetPath, buffer);
    const normalizedSize = remuxVideoForBrowserStreaming(targetPath, videoExt);
    return {
      mediaType: 'video',
      fileName,
      publicUrl: `/api/ads/media/${fileName}`,
      mimeType: EXT_TO_MIME[videoExt],
      fileSizeBytes: normalizedSize,
    };
  }

  resolveMediaFilePath(fileName: string): {
    filePath: string;
    mimeType: string;
    size: number;
  } | null {
    const match = fileName.match(
      /^([a-zA-Z0-9_-]+)\.(png|jpg|webp|gif|mp4|webm|mov)$/
    );
    if (!match) {
      return null;
    }
    const targetPath = path.resolve(this.uploadsDir, fileName);
    if (!targetPath.startsWith(this.uploadsDir + path.sep)) {
      return null;
    }
    if (!fs.existsSync(targetPath)) {
      return null;
    }
    const stat = fs.statSync(targetPath);
    if (!stat.isFile()) return null;
    return {
      filePath: targetPath,
      mimeType: EXT_TO_MIME[match[2]] || 'application/octet-stream',
      size: stat.size,
    };
  }

  private pruneStaleChunks(): void {
    try {
      if (!fs.existsSync(this.chunksDir)) return;
      const now = Date.now();
      for (const entry of fs.readdirSync(this.chunksDir)) {
        const dirPath = path.resolve(this.chunksDir, entry);
        if (!dirPath.startsWith(this.chunksDir + path.sep)) continue;
        const stat = fs.statSync(dirPath);
        if (stat.isDirectory() && now - stat.mtimeMs > 30 * 60_000) {
          fs.rmSync(dirPath, { recursive: true, force: true });
        }
      }
    } catch {
      // Ignore cleanup errors
    }
  }

  saveUploadChunk(params: {
    uploadId: string;
    chunkIndex: number;
    totalChunks: number;
    mimeType: string;
    chunkBuffer: Buffer;
  }):
    | { done: false; receivedChunk: number }
    | {
        done: true;
        mediaType: 'image' | 'video';
        fileName: string;
        publicUrl: string;
        mimeType: string;
        fileSizeBytes: number;
      } {
    const { uploadId, chunkIndex, totalChunks, mimeType, chunkBuffer } = params;

    if (!/^[a-zA-Z0-9_-]{8,64}$/.test(uploadId)) {
      throw new Error('유효하지 않은 업로드 ID입니다.');
    }
    if (
      !Number.isInteger(totalChunks) ||
      totalChunks < 1 ||
      totalChunks > 30 ||
      !Number.isInteger(chunkIndex) ||
      chunkIndex < 0 ||
      chunkIndex >= totalChunks
    ) {
      throw new Error('유효하지 않은 청크 인덱스입니다.');
    }
    if (!Buffer.isBuffer(chunkBuffer) || chunkBuffer.length === 0) {
      throw new Error('업로드된 파일 조각이 비어 있습니다.');
    }
    if (chunkBuffer.length > 4 * 1024 * 1024) {
      throw new Error('청크 크기가 허용 범위(4MB)를 초과했습니다.');
    }

    this.pruneStaleChunks();

    const sessionDir = path.resolve(this.chunksDir, uploadId);
    if (!sessionDir.startsWith(this.chunksDir + path.sep)) {
      throw new Error('잘못된 업로드 경로입니다.');
    }
    fs.mkdirSync(sessionDir, { recursive: true });

    const partPath = path.resolve(sessionDir, `${chunkIndex}.part`);
    if (!partPath.startsWith(sessionDir + path.sep)) {
      throw new Error('잘못된 청크 경로입니다.');
    }
    fs.writeFileSync(partPath, chunkBuffer);

    if (chunkIndex < totalChunks - 1) {
      return { done: false, receivedChunk: chunkIndex };
    }

    try {
      const partBuffers: Buffer[] = [];
      let totalSize = 0;
      for (let i = 0; i < totalChunks; i += 1) {
        const expectedPart = path.resolve(sessionDir, `${i}.part`);
        if (
          !expectedPart.startsWith(sessionDir + path.sep) ||
          !fs.existsSync(expectedPart)
        ) {
          throw new Error(`누락된 파일 조각(#${i + 1})이 있습니다.`);
        }
        const partBuf = fs.readFileSync(expectedPart);
        totalSize += partBuf.length;
        if (totalSize > MAX_AD_VIDEO_BYTES) {
          throw new Error('전체 파일 크기는 50MB 이하여야 합니다.');
        }
        partBuffers.push(partBuf);
      }

      const assembled = Buffer.concat(partBuffers, totalSize);
      const saved = this.saveUploadedMediaBuffer(assembled, mimeType);
      return { done: true, ...saved };
    } finally {
      try {
        fs.rmSync(sessionDir, { recursive: true, force: true });
      } catch {
        // Ignore temp dir cleanup errors
      }
    }
  }

  readImageForAi(fileName: string): {
    mimeType: string;
    base64Data: string;
  } | null {
    const match = fileName.match(/^([a-zA-Z0-9_-]+)\.(png|jpg|webp|gif)$/);
    if (!match) return null;
    const resolved = this.resolveMediaFilePath(fileName);
    if (!resolved || resolved.size > MAX_AD_IMAGE_BYTES) return null;
    const buf = fs.readFileSync(resolved.filePath);
    return {
      mimeType: resolved.mimeType,
      base64Data: buf.toString('base64'),
    };
  }

  extractVideoAudioForAi(fileName: string): {
    mimeType: string;
    base64Data: string;
  } | null {
    const match = fileName.match(/^([a-zA-Z0-9_-]+)\.(mp4|webm|mov)$/);
    if (!match) return null;
    const resolved = this.resolveMediaFilePath(fileName);
    if (!resolved) return null;

    const tmpMp3 = path.join(
      os.tmpdir(),
      `hnews_sub_${crypto.randomBytes(8).toString('hex')}.mp3`
    );
    try {
      execFileSync(
        'ffmpeg',
        [
          '-y',
          '-v',
          'error',
          '-i',
          resolved.filePath,
          '-vn',
          '-ac',
          '1',
          '-ar',
          '16000',
          '-b:a',
          '48k',
          '-t',
          '180',
          '-f',
          'mp3',
          tmpMp3,
        ],
        { stdio: 'ignore', timeout: 25_000 }
      );
      if (!fs.existsSync(tmpMp3)) return null;
      const buf = fs.readFileSync(tmpMp3);
      if (buf.length === 0 || buf.length > 8 * 1024 * 1024) return null;
      return {
        mimeType: 'audio/mp3',
        base64Data: buf.toString('base64'),
      };
    } catch {
      return null;
    } finally {
      try {
        if (fs.existsSync(tmpMp3)) fs.unlinkSync(tmpMp3);
      } catch {
        // Ignore cleanup failure
      }
    }
  }

  upsertAd(next: CustomAdRecord): CustomAdRecord {
    const previousFileName = this.currentAd?.imageFileName;
    if (previousFileName && previousFileName !== next.imageFileName) {
      this.deleteMediaFile(previousFileName);
    }
    this.currentAd = next;
    this.saveToDisk();
    return next;
  }

  deleteAd(): void {
    const previousFileName = this.currentAd?.imageFileName;
    this.currentAd = null;
    this.saveToDisk();
    this.deleteMediaFile(previousFileName);
  }
}
