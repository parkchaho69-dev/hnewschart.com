import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export type UploadSpaceFileKind = 'image' | 'video' | 'audio' | 'document';

export const MAX_UPLOAD_SPACE_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_UPLOAD_SPACE_FILE_BYTES = 50 * 1024 * 1024; // 50 MB

const ALLOWED_EXTENSIONS: Record<
  string,
  { kind: UploadSpaceFileKind; mimeType: string; inlineSafe: boolean }
> = {
  png: { kind: 'image', mimeType: 'image/png', inlineSafe: true },
  jpg: { kind: 'image', mimeType: 'image/jpeg', inlineSafe: true },
  jpeg: { kind: 'image', mimeType: 'image/jpeg', inlineSafe: true },
  webp: { kind: 'image', mimeType: 'image/webp', inlineSafe: true },
  gif: { kind: 'image', mimeType: 'image/gif', inlineSafe: true },
  mp4: { kind: 'video', mimeType: 'video/mp4', inlineSafe: true },
  m4v: { kind: 'video', mimeType: 'video/mp4', inlineSafe: true },
  webm: { kind: 'video', mimeType: 'video/webm', inlineSafe: true },
  mov: { kind: 'video', mimeType: 'video/quicktime', inlineSafe: true },
  mp3: { kind: 'audio', mimeType: 'audio/mpeg', inlineSafe: true },
  wav: { kind: 'audio', mimeType: 'audio/wav', inlineSafe: true },
  m4a: { kind: 'audio', mimeType: 'audio/mp4', inlineSafe: true },
  ogg: { kind: 'audio', mimeType: 'audio/ogg', inlineSafe: true },
  pdf: { kind: 'document', mimeType: 'application/pdf', inlineSafe: true },
  txt: { kind: 'document', mimeType: 'text/plain; charset=utf-8', inlineSafe: false },
  csv: { kind: 'document', mimeType: 'text/csv; charset=utf-8', inlineSafe: false },
  md: { kind: 'document', mimeType: 'text/markdown; charset=utf-8', inlineSafe: false },
  json: { kind: 'document', mimeType: 'application/json; charset=utf-8', inlineSafe: false },
  doc: { kind: 'document', mimeType: 'application/msword', inlineSafe: false },
  docx: {
    kind: 'document',
    mimeType:
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    inlineSafe: false,
  },
  xls: { kind: 'document', mimeType: 'application/vnd.ms-excel', inlineSafe: false },
  xlsx: {
    kind: 'document',
    mimeType:
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    inlineSafe: false,
  },
  ppt: {
    kind: 'document',
    mimeType: 'application/vnd.ms-powerpoint',
    inlineSafe: false,
  },
  pptx: {
    kind: 'document',
    mimeType:
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    inlineSafe: false,
  },
  hwp: { kind: 'document', mimeType: 'application/x-hwp', inlineSafe: false },
  hwpx: { kind: 'document', mimeType: 'application/haansofthwpx', inlineSafe: false },
  zip: { kind: 'document', mimeType: 'application/zip', inlineSafe: false },
};

const MIME_TO_DEFAULT_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'video/mp4': 'mp4',
  'video/x-m4v': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/ogg': 'ogg',
  'application/pdf': 'pdf',
  'text/plain': 'txt',
  'text/csv': 'csv',
  'text/markdown': 'md',
  'application/json': 'json',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.ms-excel': 'xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/vnd.ms-powerpoint': 'ppt',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
  'application/x-hwp': 'hwp',
  'application/haansofthwpx': 'hwpx',
  'application/zip': 'zip',
  'application/x-zip-compressed': 'zip',
};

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
  hintedExt?: string
): 'mp4' | 'webm' | 'mov' | null {
  if (buf.length < 16) return null;
  if (
    buf[0] === 0x1a &&
    buf[1] === 0x45 &&
    buf[2] === 0xdf &&
    buf[3] === 0xa3
  ) {
    return 'webm';
  }
  if (buf.toString('ascii', 4, 8) === 'ftyp') {
    const brand = buf.toString('ascii', 8, 12);
    if (brand === 'qt  ' || hintedExt === 'mov') {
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
      // Ignore cleanup failures
    }
  }
  return originalSize;
}

function sanitizeOriginalName(rawName: string, fallbackExt: string): string {
  const base = path
    .basename(rawName || '')
    .replace(/[\u0000-\u001f<>:"/\\|?*]+/g, '_')
    .trim()
    .slice(0, 160);
  return base || `upload.${fallbackExt}`;
}

export class UploadSpaceMediaStore {
  private readonly dataDir: string;
  private readonly uploadsDir: string;
  private readonly chunksDir: string;

  constructor(baseDir: string) {
    this.dataDir = path.resolve(baseDir, '.data');
    this.uploadsDir = path.resolve(this.dataDir, 'upload-space-media');
    this.chunksDir = path.resolve(this.dataDir, 'upload-space-chunks');

    if (
      !this.uploadsDir.startsWith(this.dataDir + path.sep) ||
      !this.chunksDir.startsWith(this.dataDir + path.sep)
    ) {
      throw new Error('Invalid upload space storage path');
    }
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

  private resolveExtension(originalFileName: string, mimeType: string): string {
    const extMatch = originalFileName.toLowerCase().match(/\.([a-z0-9]{1,8})$/);
    if (extMatch && ALLOWED_EXTENSIONS[extMatch[1]]) {
      return extMatch[1] === 'jpeg' ? 'jpg' : extMatch[1] === 'm4v' ? 'mp4' : extMatch[1];
    }
    const cleanMime = mimeType.split(';')[0].trim().toLowerCase();
    if (cleanMime && MIME_TO_DEFAULT_EXT[cleanMime]) {
      return MIME_TO_DEFAULT_EXT[cleanMime];
    }
    return '';
  }

  saveUploadedBuffer(params: {
    buffer: Buffer;
    originalFileName: string;
    mimeType: string;
  }): {
    fileKind: UploadSpaceFileKind;
    storedFileName: string;
    originalFileName: string;
    publicUrl: string;
    mimeType: string;
    fileSizeBytes: number;
  } {
    const { buffer, originalFileName, mimeType } = params;
    if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
      throw new Error('빈 파일은 업로드할 수 없습니다.');
    }

    const ext = this.resolveExtension(originalFileName, mimeType);
    const spec = ext ? ALLOWED_EXTENSIONS[ext] : undefined;
    if (!spec) {
      throw new Error(
        '지원하지 않는 파일 형식입니다. 이미지(PNG·JPG·WebP·GIF), 영상(MP4·WebM·MOV), 음성(MP3·WAV·M4A), 문서(PDF·TXT·CSV·DOCX·XLSX·PPTX·HWP·ZIP) 파일만 업로드할 수 있습니다.'
      );
    }

    let finalExt = ext;
    if (spec.kind === 'image') {
      if (buffer.length > MAX_UPLOAD_SPACE_IMAGE_BYTES) {
        throw new Error('이미지 파일은 10MB 이하만 업로드할 수 있습니다.');
      }
      const detectedImg = detectImageTypeFromBuffer(buffer);
      if (!detectedImg) {
        throw new Error('유효한 이미지 파일이 아닙니다. 다른 파일을 선택해 주세요.');
      }
      finalExt = detectedImg;
    } else if (spec.kind === 'video') {
      if (buffer.length > MAX_UPLOAD_SPACE_FILE_BYTES) {
        throw new Error('동영상 파일은 50MB 이하만 업로드할 수 있습니다.');
      }
      const detectedVideo = detectVideoTypeFromBuffer(buffer, ext);
      if (!detectedVideo) {
        throw new Error('유효한 MP4, WebM 또는 MOV 동영상 파일이 아닙니다.');
      }
      finalExt = detectedVideo;
    } else {
      if (buffer.length > MAX_UPLOAD_SPACE_FILE_BYTES) {
        throw new Error('첨부 파일 크기는 50MB 이하만 업로드할 수 있습니다.');
      }
      if (finalExt === 'pdf' && buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
        throw new Error('유효한 PDF 문서 파일이 아닙니다.');
      }
    }

    const finalSpec = ALLOWED_EXTENSIONS[finalExt] || spec;
    fs.mkdirSync(this.uploadsDir, { recursive: true });
    const storedFileName = `us-${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${finalExt}`;
    const targetPath = path.resolve(this.uploadsDir, storedFileName);
    if (!targetPath.startsWith(this.uploadsDir + path.sep)) {
      throw new Error('잘못된 파일 저장 경로입니다.');
    }

    fs.writeFileSync(targetPath, buffer);
    let finalSize = buffer.length;
    if (
      finalSpec.kind === 'video' &&
      (finalExt === 'mp4' || finalExt === 'webm' || finalExt === 'mov')
    ) {
      finalSize = remuxVideoForBrowserStreaming(targetPath, finalExt);
    }

    return {
      fileKind: finalSpec.kind,
      storedFileName,
      originalFileName: sanitizeOriginalName(originalFileName, finalExt),
      publicUrl: `/api/upload-space/media/${storedFileName}`,
      mimeType: finalSpec.mimeType.split(';')[0],
      fileSizeBytes: finalSize,
    };
  }

  saveUploadChunk(params: {
    uploadId: string;
    chunkIndex: number;
    totalChunks: number;
    originalFileName: string;
    mimeType: string;
    chunkBuffer: Buffer;
  }):
    | { done: false; receivedChunk: number }
    | {
        done: true;
        fileKind: UploadSpaceFileKind;
        storedFileName: string;
        originalFileName: string;
        publicUrl: string;
        mimeType: string;
        fileSizeBytes: number;
      } {
    const {
      uploadId,
      chunkIndex,
      totalChunks,
      originalFileName,
      mimeType,
      chunkBuffer,
    } = params;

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
        if (totalSize > MAX_UPLOAD_SPACE_FILE_BYTES) {
          throw new Error('전체 파일 크기는 50MB 이하여야 합니다.');
        }
        partBuffers.push(partBuf);
      }

      const assembled = Buffer.concat(partBuffers, totalSize);
      const saved = this.saveUploadedBuffer({
        buffer: assembled,
        originalFileName,
        mimeType,
      });
      return { done: true, ...saved };
    } finally {
      try {
        fs.rmSync(sessionDir, { recursive: true, force: true });
      } catch {
        // Ignore temp dir cleanup errors
      }
    }
  }

  resolveMediaFilePath(fileName: string): {
    filePath: string;
    mimeType: string;
    size: number;
    inlineSafe: boolean;
    ext: string;
  } | null {
    const match = fileName.match(/^([a-zA-Z0-9_-]+)\.([a-z0-9]{1,8})$/);
    if (!match) return null;
    const ext = match[2].toLowerCase();
    const spec = ALLOWED_EXTENSIONS[ext];
    if (!spec) return null;

    const targetPath = path.resolve(this.uploadsDir, fileName);
    if (!targetPath.startsWith(this.uploadsDir + path.sep)) return null;
    if (!fs.existsSync(targetPath)) return null;
    const stat = fs.statSync(targetPath);
    if (!stat.isFile()) return null;

    return {
      filePath: targetPath,
      mimeType: spec.mimeType,
      size: stat.size,
      inlineSafe: spec.inlineSafe,
      ext,
    };
  }

  deleteMediaFile(fileName: string): boolean {
    if (!/^[a-zA-Z0-9_-]+\.[a-z0-9]{1,8}$/.test(fileName)) {
      return false;
    }
    const targetPath = path.resolve(this.uploadsDir, fileName);
    if (!targetPath.startsWith(this.uploadsDir + path.sep)) return false;
    try {
      if (fs.existsSync(targetPath)) {
        fs.unlinkSync(targetPath);
        return true;
      }
    } catch {
      // Ignore cleanup errors
    }
    return false;
  }
}
