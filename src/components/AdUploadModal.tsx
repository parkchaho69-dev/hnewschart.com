import { ChangeEvent, DragEvent, FormEvent, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Captions,
  CheckCircle2,
  Cloud,
  ExternalLink,
  Film,
  ImagePlus,
  Link2,
  LogIn,
  Megaphone,
  Sparkles,
  Trash2,
  Upload,
  X,
  Youtube,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  deleteSiteAdFromFirestore,
  fetchSiteAdFromFirestore,
  saveSiteAdToFirestore,
} from '../lib/firebase';

export type AdMediaType = 'image' | 'video' | 'youtube';

export interface PublicAdRecord {
  id: string;
  mediaType?: AdMediaType;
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

interface AdUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdUpdated: () => void;
}

type UploadSourceMode = 'file' | 'youtube' | 'external-image';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
const UPLOAD_CHUNK_BYTES = 2 * 1024 * 1024; // 2 MB per chunk to bypass proxy body limits

const ALLOWED_IMAGE_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
]);

const ALLOWED_VIDEO_MIMES = new Set([
  'video/mp4',
  'video/x-m4v',
  'video/webm',
  'video/quicktime',
]);

const EXT_TO_UPLOAD_MIME: Record<string, string> = {
  mp4: 'video/mp4',
  m4v: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
};

function inferMediaMime(file: File): string {
  const rawMime = file.type.split(';')[0].trim().toLowerCase();
  if (rawMime === 'video/x-m4v') return 'video/mp4';
  if (rawMime === 'image/jpg') return 'image/jpeg';
  if (ALLOWED_IMAGE_MIMES.has(rawMime) || ALLOWED_VIDEO_MIMES.has(rawMime)) {
    return rawMime;
  }
  const extMatch = file.name.toLowerCase().match(/\.([a-z0-9]+)$/);
  if (extMatch && EXT_TO_UPLOAD_MIME[extMatch[1]]) {
    return EXT_TO_UPLOAD_MIME[extMatch[1]];
  }
  return '';
}

function createUploadId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `ul_${crypto.randomUUID().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  }
  return `ul_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function extractClientYouTubeId(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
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

function formatBytes(bytes?: number): string {
  if (!bytes || !Number.isFinite(bytes)) return '';
  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function isExternalVideoUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!/^https?:\/\//i.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return /\.(mp4|m4v|webm|mov)$/i.test(parsed.pathname);
  } catch {
    return false;
  }
}

export function AdUploadModal({
  isOpen,
  onClose,
  onAdUpdated,
}: AdUploadModalProps) {
  const { user, isAdmin, isSigningIn, signInWithGoogle } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const subtitleFileInputRef = useRef<HTMLInputElement>(null);

  const [sourceMode, setSourceMode] = useState<UploadSourceMode>('youtube');
  const [mediaType, setMediaType] = useState<AdMediaType>('youtube');

  const [isLoadingExisting, setIsLoadingExisting] = useState(false);
  const [isUploadingFile, setIsUploadingFile] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isFetchingYoutube, setIsFetchingYoutube] = useState(false);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [isExtractingSubtitles, setIsExtractingSubtitles] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const [hasExistingAd, setHasExistingAd] = useState(false);
  const [title, setTitle] = useState('');
  const [advertiser, setAdvertiser] = useState('');
  const [description, setDescription] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [ctaText, setCtaText] = useState('자세히 보기');
  const [tagsInput, setTagsInput] = useState('');
  const [subtitlesVtt, setSubtitlesVtt] = useState('');
  const [active, setActive] = useState(true);
  const [aiPromptHint, setAiPromptHint] = useState('');

  // Uploaded file state
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [uploadedOriginalName, setUploadedOriginalName] = useState('');
  const [uploadedPublicUrl, setUploadedPublicUrl] = useState('');
  const [uploadedMimeType, setUploadedMimeType] = useState('');
  const [uploadedSizeBytes, setUploadedSizeBytes] = useState<number | undefined>(
    undefined
  );
  const [localImageDataUrl, setLocalImageDataUrl] = useState('');

  // YouTube state
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [youtubeId, setYoutubeId] = useState('');
  const [youtubeAuthor, setYoutubeAuthor] = useState('');

  // External image URL state
  const [externalImageUrl, setExternalImageUrl] = useState('');
  const [removeMedia, setRemoveMedia] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || !user || !isAdmin) return;
    let cancelled = false;

    const loadCurrent = async () => {
      setIsLoadingExisting(true);
      setErrorMsg(null);
      setSuccessMsg(null);
      setConfirmDelete(false);
      setUploadProgress(0);
      try {
        const [firestoreResult, apiResult] = await Promise.allSettled([
          fetchSiteAdFromFirestore(),
          (async (): Promise<PublicAdRecord | null> => {
            const idToken = await user.getIdToken();
            const res = await fetch('/api/admin/ads', {
              headers: { Authorization: `Bearer ${idToken}` },
            });
            if (!res.ok) return null;
            const data = (await res.json()) as { ad?: PublicAdRecord | null };
            return data.ad || null;
          })(),
        ]);
        if (cancelled) return;

        const fsAd =
          firestoreResult.status === 'fulfilled' ? firestoreResult.value : null;
        const apiAd = apiResult.status === 'fulfilled' ? apiResult.value : null;

        let ad: PublicAdRecord | null = null;
        if (fsAd && apiAd) {
          const fsTime = Date.parse(fsAd.updatedAt || '') || 0;
          const apiTime = Date.parse(apiAd.updatedAt || '') || 0;
          ad = fsTime >= apiTime ? fsAd : apiAd;
        } else {
          ad = fsAd || apiAd;
        }

        if (ad) {
          const loadedType: AdMediaType =
            ad.mediaType === 'video' || ad.mediaType === 'youtube'
              ? ad.mediaType
              : 'image';

          setHasExistingAd(true);
          setMediaType(loadedType);
          setTitle(ad.title || '');
          setAdvertiser(ad.advertiser || '');
          setDescription(ad.description || '');
          setLinkUrl(ad.linkUrl || '');
          setCtaText(ad.ctaText || '자세히 보기');
          setTagsInput(Array.isArray(ad.tags) ? ad.tags.join(', ') : '');
          setSubtitlesVtt(apiAd?.subtitlesVtt || ad.subtitlesVtt || '');
          setActive(ad.active !== false);
          setRemoveMedia(false);
          setLocalImageDataUrl('');

          if (loadedType === 'youtube' && ad.youtubeId) {
            setSourceMode('youtube');
            setYoutubeId(ad.youtubeId);
            setYoutubeUrl(`https://www.youtube.com/watch?v=${ad.youtubeId}`);
            setYoutubeAuthor(ad.advertiser || '');
            setUploadedFileName('');
            setUploadedPublicUrl('');
            setExternalImageUrl('');
          } else if (
            loadedType === 'video' &&
            ad.videoUrl &&
            /^https?:\/\//i.test(ad.videoUrl) &&
            !ad.imageFileName
          ) {
            setSourceMode('external-image');
            setExternalImageUrl(ad.videoUrl);
            setUploadedFileName('');
            setUploadedPublicUrl('');
            setYoutubeId('');
            setYoutubeUrl('');
          } else if (loadedType === 'video' && ad.videoUrl) {
            setSourceMode('file');
            setUploadedFileName(ad.imageFileName || '');
            setUploadedOriginalName(ad.imageFileName || '업로드 동영상');
            setUploadedPublicUrl(ad.videoUrl);
            setUploadedMimeType(ad.mimeType || 'video/mp4');
            setUploadedSizeBytes(ad.fileSizeBytes);
            setYoutubeId('');
            setYoutubeUrl('');
            setExternalImageUrl('');
          } else if (
            ad.imageUrl &&
            /^https?:\/\//i.test(ad.imageUrl) &&
            !ad.imageFileName
          ) {
            setSourceMode('external-image');
            setExternalImageUrl(ad.imageUrl);
            setUploadedFileName('');
            setUploadedPublicUrl('');
            setYoutubeId('');
            setYoutubeUrl('');
          } else if (ad.imageUrl || ad.imageFileName) {
            setSourceMode('file');
            setUploadedFileName(ad.imageFileName || '');
            setUploadedOriginalName(ad.imageFileName || '배너 이미지');
            setUploadedPublicUrl(ad.imageUrl || '');
            setUploadedMimeType(ad.mimeType || 'image/png');
            setUploadedSizeBytes(ad.fileSizeBytes);
            setYoutubeId('');
            setYoutubeUrl('');
            setExternalImageUrl('');
          } else {
            setSourceMode('external-image');
            setExternalImageUrl('');
            setUploadedFileName('');
            setUploadedPublicUrl('');
            setYoutubeId('');
            setYoutubeUrl('');
          }
        } else {
          setHasExistingAd(false);
          setSourceMode('youtube');
          setMediaType('youtube');
          setTitle('');
          setAdvertiser('');
          setDescription('');
          setLinkUrl('');
          setCtaText('자세히 보기');
          setTagsInput('');
          setSubtitlesVtt('');
          setActive(true);
          setUploadedFileName('');
          setUploadedOriginalName('');
          setUploadedPublicUrl('');
          setUploadedMimeType('');
          setUploadedSizeBytes(undefined);
          setLocalImageDataUrl('');
          setYoutubeUrl('');
          setYoutubeId('');
          setYoutubeAuthor('');
          setExternalImageUrl('');
          setRemoveMedia(false);
        }
      } catch {
        // Keep editable empty form
      } finally {
        if (!cancelled) setIsLoadingExisting(false);
      }
    };

    void loadCurrent();
    return () => {
      cancelled = true;
    };
  }, [isOpen, user, isAdmin]);

  if (!isOpen) return null;

  const uploadBinaryFile = async (file: File) => {
    if (!user || !isAdmin) return;

    const mime = inferMediaMime(file);
    const isVideo = ALLOWED_VIDEO_MIMES.has(mime);
    const isImage = ALLOWED_IMAGE_MIMES.has(mime);

    if (!isVideo && !isImage) {
      setErrorMsg(
        '동영상(MP4·WebM·MOV) 또는 이미지(PNG·JPG·WebP·GIF) 파일만 업로드할 수 있습니다.'
      );
      return;
    }

    if (file.size <= 0) {
      setErrorMsg('빈 파일은 업로드할 수 없습니다.');
      return;
    }

    if (isImage && file.size > MAX_IMAGE_BYTES) {
      setErrorMsg('이미지 파일 용량은 5MB 이하만 업로드할 수 있습니다.');
      return;
    }
    if (isVideo && file.size > MAX_VIDEO_BYTES) {
      setErrorMsg('동영상 파일 용량은 50MB 이하만 업로드할 수 있습니다.');
      return;
    }

    setErrorMsg(null);
    setSuccessMsg(null);
    setIsUploadingFile(true);
    setUploadProgress(0);

    if (isImage) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setLocalImageDataUrl(reader.result);
        }
      };
      reader.readAsDataURL(file);
    } else {
      setLocalImageDataUrl('');
    }

    try {
      const uploadId = createUploadId();
      const totalChunks = Math.max(1, Math.ceil(file.size / UPLOAD_CHUNK_BYTES));

      let finalResult: {
        mediaType: 'image' | 'video';
        fileName: string;
        publicUrl: string;
        mimeType: string;
        fileSizeBytes: number;
      } | null = null;

      for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex += 1) {
        const start = chunkIndex * UPLOAD_CHUNK_BYTES;
        const end = Math.min(file.size, start + UPLOAD_CHUNK_BYTES);
        const chunkBlob = file.slice(start, end);
        const idToken = await user.getIdToken();

        const chunkRes = await new Promise<{
          ok?: boolean;
          done?: boolean;
          mediaType?: 'image' | 'video';
          fileName?: string;
          publicUrl?: string;
          mimeType?: string;
          fileSizeBytes?: number;
          error?: string;
        }>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open('POST', '/api/admin/ads/upload-chunk');
          xhr.setRequestHeader('Authorization', `Bearer ${idToken}`);
          xhr.setRequestHeader('Content-Type', 'application/octet-stream');
          xhr.setRequestHeader('x-upload-id', uploadId);
          xhr.setRequestHeader('x-chunk-index', String(chunkIndex));
          xhr.setRequestHeader('x-total-chunks', String(totalChunks));
          xhr.setRequestHeader('x-media-mime', mime);

          xhr.upload.onprogress = (evt) => {
            if (evt.lengthComputable && evt.total > 0) {
              const overallRatio = (chunkIndex + evt.loaded / evt.total) / totalChunks;
              setUploadProgress(Math.min(99, Math.round(overallRatio * 100)));
            }
          };

          xhr.onload = () => {
            let parsed: {
              ok?: boolean;
              done?: boolean;
              mediaType?: 'image' | 'video';
              fileName?: string;
              publicUrl?: string;
              mimeType?: string;
              fileSizeBytes?: number;
              error?: string;
            } | null = null;

            try {
              parsed = JSON.parse(xhr.responseText || '{}');
            } catch {
              parsed = null;
            }

            if (xhr.status >= 200 && xhr.status < 300 && parsed?.ok) {
              resolve(parsed);
              return;
            }

            if (parsed?.error) {
              reject(new Error(parsed.error));
              return;
            }

            if (xhr.status === 413) {
              reject(
                new Error(
                  '요청 용량 제한(HTTP 413)이 초과되었습니다. 더 작은 파일로 다시 시도해 주세요.'
                )
              );
              return;
            }

            reject(
              new Error(
                `파일 업로드 중 서버 오류가 발생했습니다. (HTTP ${xhr.status || 0})`
              )
            );
          };

          xhr.onerror = () => {
            reject(new Error('네트워크 오류로 업로드가 중단되었습니다.'));
          };

          xhr.send(chunkBlob);
        });

        if (chunkIndex === totalChunks - 1) {
          if (!chunkRes.done || !chunkRes.fileName || !chunkRes.publicUrl) {
            throw new Error('서버에서 업로드 파일 조합을 완료하지 못했습니다.');
          }
          finalResult = {
            mediaType: chunkRes.mediaType === 'video' ? 'video' : 'image',
            fileName: chunkRes.fileName,
            publicUrl: chunkRes.publicUrl,
            mimeType: chunkRes.mimeType || mime,
            fileSizeBytes: chunkRes.fileSizeBytes || file.size,
          };
        }
      }

      if (!finalResult) {
        throw new Error('업로드 결과를 확인하지 못했습니다.');
      }

      setSourceMode('file');
      setMediaType(finalResult.mediaType);
      setUploadedFileName(finalResult.fileName);
      setUploadedOriginalName(file.name);
      setUploadedPublicUrl(finalResult.publicUrl);
      setUploadedMimeType(finalResult.mimeType);
      setUploadedSizeBytes(finalResult.fileSizeBytes);
      setYoutubeId('');
      setYoutubeUrl('');
      setExternalImageUrl('');
      setRemoveMedia(false);
      setUploadProgress(100);
      if (!title.trim()) {
        const baseName = file.name.replace(/\.[^.]+$/, '');
        setTitle(baseName.slice(0, 100));
      }
      setSuccessMsg(
        `${finalResult.mediaType === 'video' ? '동영상' : '이미지'} 업로드가 완료되었습니다. 아래 저장 버튼을 눌러 페이지에 게시하세요.`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : '파일 업로드 중 오류가 발생했습니다.'
      );
      setUploadProgress(0);
    } finally {
      setIsUploadingFile(false);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void uploadBinaryFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void uploadBinaryFile(file);
    }
  };

  const handleFetchYoutubeMeta = async (rawInput?: string) => {
    const urlToCheck = (rawInput ?? youtubeUrl).trim();
    const parsedId = extractClientYouTubeId(urlToCheck);
    if (!parsedId) {
      setErrorMsg(
        '유효한 유튜브 링크(youtube.com/watch?v=..., youtu.be/..., Shorts)를 입력해 주세요.'
      );
      return;
    }

    setErrorMsg(null);
    setSuccessMsg(null);
    setMediaType('youtube');
    setYoutubeId(parsedId);
    setRemoveMedia(false);

    if (!user || !isAdmin) return;
    setIsFetchingYoutube(true);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch(
        `/api/admin/ads/youtube-meta?url=${encodeURIComponent(urlToCheck)}`,
        {
          headers: { Authorization: `Bearer ${idToken}` },
        }
      );
      if (res.ok) {
        const meta = (await res.json()) as {
          youtubeId: string;
          title?: string;
          authorName?: string;
        };
        if (meta.title && !title.trim()) {
          setTitle(meta.title.slice(0, 120));
        }
        if (meta.authorName) {
          setYoutubeAuthor(meta.authorName);
          if (!advertiser.trim()) {
            setAdvertiser(meta.authorName.slice(0, 60));
          }
        }
        if (!linkUrl.trim()) {
          setLinkUrl(`https://www.youtube.com/watch?v=${parsedId}`);
        }
      }
    } catch {
      // Keep parsed youtubeId even if oEmbed lookup times out
    } finally {
      setIsFetchingYoutube(false);
    }
  };

  const handleAiAutoGenerate = async () => {
    if (!user || !isAdmin) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsGeneratingAi(true);

    try {
      const idToken = await user.getIdToken();
      const currentType: AdMediaType =
        sourceMode === 'youtube'
          ? 'youtube'
          : mediaType === 'video'
            ? 'video'
            : 'image';

      const res = await fetch('/api/admin/ads/ai-assist', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${idToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          mediaType: currentType,
          promptHint: aiPromptHint.trim(),
          youtubeTitle: currentType === 'youtube' ? title.trim() : undefined,
          youtubeAuthor:
            currentType === 'youtube'
              ? youtubeAuthor || advertiser.trim()
              : undefined,
          fileName: uploadedOriginalName || uploadedFileName,
          uploadedFileName:
            currentType === 'image' && uploadedFileName
              ? uploadedFileName
              : undefined,
          linkUrl: linkUrl.trim(),
          imageDataUrl:
            currentType === 'image' && localImageDataUrl
              ? localImageDataUrl
              : undefined,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        suggestion?: {
          title: string;
          advertiser: string;
          description: string;
          ctaText: string;
          tags: string[];
        };
        error?: string;
      };

      if (!res.ok || !data.suggestion) {
        throw new Error(data.error || 'AI 문구 생성에 실패했습니다.');
      }

      setTitle(data.suggestion.title);
      setAdvertiser(data.suggestion.advertiser);
      setDescription(data.suggestion.description);
      setCtaText(data.suggestion.ctaText);
      if (data.suggestion.tags.length > 0) {
        setTagsInput(data.suggestion.tags.join(', '));
      }
      setSuccessMsg('AI가 제목·광고주·설명·추천 태그를 자동 작성했습니다.');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'AI 자동 작성 중 오류가 발생했습니다.'
      );
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const handleSubtitleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 200 * 1024) {
      setErrorMsg('자막 파일(.srt, .vtt, .txt)은 200KB 이하만 불러올 수 있습니다.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSubtitlesVtt(reader.result.slice(0, 15000));
        setSuccessMsg(`자막 파일(${file.name})을 불러왔습니다. 저장 후 번역 자막이 활성화됩니다.`);
      }
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleAiExtractSubtitles = async () => {
    if (!user || !isAdmin) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsExtractingSubtitles(true);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/admin/ads/ai-subtitles', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${idToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          uploadedFileName: uploadedFileName || undefined,
          title: title.trim() || undefined,
          description: description.trim() || undefined,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        subtitlesVtt?: string;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.subtitlesVtt) {
        throw new Error(data.error || 'AI 영상 자막 추출에 실패했습니다.');
      }
      setSubtitlesVtt(data.subtitlesVtt.slice(0, 15000));
      setSuccessMsg('AI가 동영상 음성에서 시간대별 자막(WebVTT)을 추출했습니다.');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'AI 영상 자막 추출 중 오류가 발생했습니다.'
      );
    } finally {
      setIsExtractingSubtitles(false);
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin) return;

    setErrorMsg(null);
    setSuccessMsg(null);

    const externalUrlTrimmed = externalImageUrl.trim();
    const externalIsVideo =
      sourceMode === 'external-image' && isExternalVideoUrl(externalUrlTrimmed);

    const effectiveMediaType: AdMediaType =
      sourceMode === 'youtube'
        ? 'youtube'
        : sourceMode === 'external-image'
          ? externalIsVideo
            ? 'video'
            : 'image'
          : mediaType;

    const parsedYoutubeId =
      effectiveMediaType === 'youtube'
        ? extractClientYouTubeId(youtubeUrl || youtubeId)
        : null;

    if (effectiveMediaType === 'youtube' && !parsedYoutubeId) {
      setErrorMsg('유튜브 영상 링크를 입력하고 불러오기를 눌러 주세요.');
      return;
    }

    if (
      sourceMode === 'external-image' &&
      externalUrlTrimmed &&
      !/^https?:\/\//i.test(externalUrlTrimmed)
    ) {
      setErrorMsg('외부 미디어 URL은 https:// 또는 http://로 시작해야 합니다.');
      return;
    }

    if (
      effectiveMediaType !== 'youtube' &&
      !uploadedFileName &&
      !uploadedPublicUrl &&
      !externalUrlTrimmed &&
      !title.trim()
    ) {
      setErrorMsg('미디어 링크·파일을 입력하거나 광고 제목을 입력해 주세요.');
      return;
    }

    setIsSaving(true);
    try {
      const parsedTags = tagsInput
        .split(',')
        .map((item) => item.replace(/^#+/, '').trim())
        .filter(Boolean)
        .slice(0, 6);

      const isPermanentCloudMode =
        sourceMode === 'youtube' || sourceMode === 'external-image';

      if (isPermanentCloudMode) {
        await saveSiteAdToFirestore({
          mediaType: effectiveMediaType,
          title: title.trim() || (effectiveMediaType === 'youtube' ? '추천 영상' : '스폰서 콘텐츠'),
          advertiser: advertiser.trim(),
          description: description.trim(),
          imageUrl:
            sourceMode === 'external-image' && !externalIsVideo && !removeMedia
              ? externalUrlTrimmed
              : '',
          videoUrl:
            sourceMode === 'external-image' && externalIsVideo && !removeMedia
              ? externalUrlTrimmed
              : '',
          youtubeId:
            sourceMode === 'youtube' && parsedYoutubeId ? parsedYoutubeId : '',
          linkUrl: linkUrl.trim(),
          ctaText: ctaText.trim() || '자세히 보기',
          tags: parsedTags,
          active,
        });

        // Sync to container API cache (required for subtitlesVtt & video persistence)
        try {
          const idToken = await user.getIdToken();
          await fetch('/api/admin/ads', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${idToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              mediaType: effectiveMediaType,
              title: title.trim(),
              advertiser: advertiser.trim(),
              description: description.trim(),
              linkUrl: linkUrl.trim(),
              ctaText: ctaText.trim(),
              tags: parsedTags,
              subtitlesVtt: subtitlesVtt.trim(),
              active,
              externalImageUrl:
                sourceMode === 'external-image' && externalUrlTrimmed
                  ? externalUrlTrimmed
                  : undefined,
              youtubeUrl:
                sourceMode === 'youtube'
                  ? (youtubeUrl.trim() || parsedYoutubeId || undefined)
                  : undefined,
              removeMedia,
            }),
          });
        } catch {
          // Permanent Firestore record is already saved
        }

        setHasExistingAd(true);
        setRemoveMedia(false);
        setSuccessMsg(
          '클라우드 DB(Firestore)에 영구 저장되었습니다. 재배포·서버 재시작 후에도 유지됩니다.'
        );
        onAdUpdated();
        return;
      }

      const idToken = await user.getIdToken();
      const res = await fetch('/api/admin/ads', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${idToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          mediaType: effectiveMediaType,
          title: title.trim(),
          advertiser: advertiser.trim(),
          description: description.trim(),
          linkUrl: linkUrl.trim(),
          ctaText: ctaText.trim(),
          tags: parsedTags,
          subtitlesVtt: subtitlesVtt.trim(),
          active,
          uploadedFileName:
            sourceMode === 'file' && uploadedFileName
              ? uploadedFileName
              : undefined,
          removeMedia,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ad?: PublicAdRecord;
        error?: string;
      };

      if (!res.ok || !data.ad) {
        throw new Error(data.error || '광고를 저장하지 못했습니다.');
      }

      setHasExistingAd(true);
      setRemoveMedia(false);
      setSuccessMsg(
        '파일 광고가 게시되었습니다. (※ 직접 파일 업로드는 서버 재배포 시 초기화될 수 있어, 영구 게시는 유튜브·외부 URL 탭을 권장합니다.)'
      );
      onAdUpdated();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : '저장 중 오류가 발생했습니다.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!user || !isAdmin) return;
    setIsDeleting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const [fsDel, apiDel] = await Promise.allSettled([
        deleteSiteAdFromFirestore(),
        (async () => {
          const idToken = await user.getIdToken();
          const res = await fetch('/api/admin/ads', {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${idToken}` },
          });
          if (!res.ok) {
            const data = (await res.json().catch(() => ({}))) as {
              error?: string;
            };
            throw new Error(data.error || '서버 광고 삭제에 실패했습니다.');
          }
        })(),
      ]);

      if (fsDel.status === 'rejected' && apiDel.status === 'rejected') {
        throw fsDel.reason instanceof Error
          ? fsDel.reason
          : new Error('삭제하지 못했습니다.');
      }

      setHasExistingAd(false);
      setSourceMode('youtube');
      setMediaType('youtube');
      setTitle('');
      setAdvertiser('');
      setDescription('');
      setLinkUrl('');
      setCtaText('자세히 보기');
      setTagsInput('');
      setSubtitlesVtt('');
      setUploadedFileName('');
      setUploadedOriginalName('');
      setUploadedPublicUrl('');
      setLocalImageDataUrl('');
      setYoutubeUrl('');
      setYoutubeId('');
      setExternalImageUrl('');
      setConfirmDelete(false);
      setSuccessMsg('등록된 광고·미디어 콘텐츠를 완전히 삭제했습니다.');
      onAdUpdated();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : '삭제 중 오류가 발생했습니다.'
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const externalTrimmedPreview = externalImageUrl.trim();
  const externalPreviewIsVideo =
    sourceMode === 'external-image' && isExternalVideoUrl(externalTrimmedPreview);

  const activeYoutubeId =
    sourceMode === 'youtube'
      ? youtubeId || extractClientYouTubeId(youtubeUrl) || ''
      : '';
  const activeVideoPreview = removeMedia
    ? ''
    : externalPreviewIsVideo
      ? externalTrimmedPreview
      : sourceMode === 'file' && mediaType === 'video'
        ? uploadedPublicUrl
        : '';
  const activeImagePreview = removeMedia
    ? ''
    : sourceMode === 'external-image' && !externalPreviewIsVideo
      ? externalTrimmedPreview
      : sourceMode === 'file' && mediaType === 'image'
        ? localImageDataUrl || uploadedPublicUrl
        : '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-neutral-950/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ad-upload-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4 sm:px-7">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E8F0FE] text-[#1A73E8]">
              <Megaphone className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="ad-upload-modal-title"
                className="text-base font-bold text-neutral-900"
              >
                동영상 · 유튜브 · 광고 배너 업로드 (AI 지원)
              </h2>
              <p className="text-xs text-neutral-500">
                동영상(MP4·WebM·MOV 50MB)·이미지 업로드 및 유튜브 링크를 지원합니다.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="업로드 창 닫기"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-5 sm:px-7">
          {!user ? (
            <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-6 text-center">
              <p className="text-sm font-semibold text-neutral-900">
                관리자 로그인 후 동영상·광고 파일을 업로드할 수 있습니다.
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-neutral-500">
                운영자 계정으로 인증되면 유튜브 방식의 동영상 업로드, 유튜브 URL 연동, AI 자동 제목·설명 작성 기능을 이용할 수 있습니다.
              </p>
              <button
                type="button"
                disabled={isSigningIn}
                onClick={() => void signInWithGoogle()}
                className="mt-4 inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#1A73E8] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1557B0] disabled:opacity-50"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>
                  {isSigningIn ? '로그인 중...' : 'Google 관리자 로그인'}
                </span>
              </button>
            </div>
          ) : !isAdmin ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-6 text-center">
              <p className="text-sm font-semibold text-neutral-900">
                관리자 권한이 없는 계정입니다.
              </p>
              <p className="mt-1.5 text-xs text-neutral-600">
                현재 로그인 계정: <span className="font-medium">{user.email}</span>
              </p>
              <p className="mt-1 text-xs text-neutral-500">
                상단에서 로그아웃 후 운영자 관리자 계정으로 다시 로그인해 주세요.
              </p>
            </div>
          ) : isLoadingExisting ? (
            <div className="py-12 text-center text-sm text-neutral-500">
              업로드 정보를 불러오는 중입니다...
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-5">
              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#C5221F]"
                >
                  {errorMsg}
                </div>
              )}

              {successMsg && (
                <div
                  role="status"
                  className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{successMsg}</span>
                </div>
              )}

              {/* Source Mode Selector */}
              <div
                role="tablist"
                aria-label="미디어 업로드 방식"
                className="grid grid-cols-3 gap-1.5 rounded-xl border border-neutral-200 bg-neutral-100 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={sourceMode === 'youtube'}
                  onClick={() => {
                    setSourceMode('youtube');
                    setMediaType('youtube');
                  }}
                  className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors ${
                    sourceMode === 'youtube'
                      ? 'bg-white text-[#1A73E8] shadow-sm'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  <Youtube className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">유튜브 (영구)</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={sourceMode === 'external-image'}
                  onClick={() => {
                    setSourceMode('external-image');
                    setMediaType(
                      isExternalVideoUrl(externalImageUrl) ? 'video' : 'image'
                    );
                  }}
                  className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors ${
                    sourceMode === 'external-image'
                      ? 'bg-white text-[#1A73E8] shadow-sm'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  <Link2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">외부 URL (영구)</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={sourceMode === 'file'}
                  onClick={() => setSourceMode('file')}
                  className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors ${
                    sourceMode === 'file'
                      ? 'bg-white text-[#1A73E8] shadow-sm'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  <Film className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">파일 업로드 (임시)</span>
                </button>
              </div>

              {/* Mode 1: Direct Video/Image File Upload */}
              {sourceMode === 'file' && (
                <div className="space-y-3">
                  <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-[11px] leading-relaxed text-amber-900">
                    <AlertTriangle
                      className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
                      aria-hidden="true"
                    />
                    <p>
                      <strong className="font-semibold">임시 저장 안내:</strong>{' '}
                      PC/모바일 직접 파일 업로드는 서버 임시 디스크에 저장되어{' '}
                      <strong className="font-semibold">
                        앱 재배포·시크릿 변경·장시간 유휴 재시작 시 자동 초기화
                      </strong>
                      될 수 있습니다. 광고를 영구 유지하려면{' '}
                      <strong className="font-semibold">유튜브 (영구)</strong>{' '}
                      또는{' '}
                      <strong className="font-semibold">외부 URL (영구)</strong>{' '}
                      탭을 이용해 주세요.
                    </p>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-neutral-800">
                      동영상 또는 이미지 파일 선택
                    </span>
                    {(uploadedPublicUrl || localImageDataUrl) && (
                      <button
                        type="button"
                        onClick={() => {
                          setUploadedFileName('');
                          setUploadedOriginalName('');
                          setUploadedPublicUrl('');
                          setUploadedSizeBytes(undefined);
                          setLocalImageDataUrl('');
                          setRemoveMedia(true);
                          setUploadProgress(0);
                        }}
                        className="text-xs font-medium text-neutral-500 hover:text-[#C5221F] hover:underline"
                      >
                        파일 비우기
                      </button>
                    )}
                  </div>

                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    onClick={() => {
                      if (!isUploadingFile) fileInputRef.current?.click();
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (
                        !isUploadingFile &&
                        (e.key === 'Enter' || e.key === ' ')
                      ) {
                        e.preventDefault();
                        fileInputRef.current?.click();
                      }
                    }}
                    className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 py-6 text-center transition-colors ${
                      isDragging
                        ? 'border-[#1A73E8] bg-[#E8F0FE]/60'
                        : 'border-neutral-300 bg-neutral-50/70 hover:border-[#4285F4] hover:bg-[#E8F0FE]/25'
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="video/mp4,video/x-m4v,video/webm,video/quicktime,.mp4,.m4v,.webm,.mov,image/png,image/jpeg,image/webp,image/gif"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    <div className="mb-2.5 flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#1A73E8] shadow-sm">
                      <ImagePlus className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <p className="text-xs font-semibold text-neutral-800">
                      {isUploadingFile
                        ? `서버로 업로드 중입니다... (${uploadProgress}%)`
                        : uploadedOriginalName
                          ? `업로드됨: ${uploadedOriginalName}${
                              uploadedSizeBytes
                                ? ` (${formatBytes(uploadedSizeBytes)})`
                                : ''
                            }`
                          : '동영상이나 이미지 파일을 끌어다 놓거나 클릭해 선택하세요'}
                    </p>
                    <p className="mt-1 text-[11px] text-neutral-500">
                      동영상: MP4, WebM, MOV (최대 50MB) · 이미지: PNG, JPG, WebP, GIF (최대 5MB)
                    </p>

                    {isUploadingFile && (
                      <div className="mt-3 w-full max-w-xs overflow-hidden rounded-full bg-neutral-200">
                        <div
                          className="h-2 bg-[#1A73E8] transition-all duration-150"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Mode 2: YouTube URL (Permanent Firestore) */}
              {sourceMode === 'youtube' && (
                <div className="rounded-xl border border-neutral-200 bg-neutral-50/60 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="ad-youtube-url-input"
                      className="block text-xs font-semibold text-neutral-800"
                    >
                      유튜브 영상 또는 Shorts 주소 입력
                    </label>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                      <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
                      클라우드 영구 저장
                    </span>
                  </div>
                  <div className="mt-2 flex gap-2">
                    <input
                      id="ad-youtube-url-input"
                      type="url"
                      value={youtubeUrl}
                      onChange={(e) => setYoutubeUrl(e.target.value)}
                      placeholder="https://www.youtube.com/watch?v=... 또는 https://youtu.be/..."
                      className="min-w-0 flex-1 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#4285F4] focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={isFetchingYoutube}
                      onClick={() => void handleFetchYoutubeMeta()}
                      className="shrink-0 whitespace-nowrap rounded-lg bg-[#1A73E8] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1557B0] disabled:opacity-50"
                    >
                      {isFetchingYoutube ? '불러오는 중...' : '영상 불러오기'}
                    </button>
                  </div>
                  <p className="mt-1.5 text-[11px] text-neutral-500">
                    유튜브(일부 공개 영상 포함) 주소는 클라우드 DB에 영구 저장되어 재배포·서버 재시작 후에도 절대 사라지지 않습니다.
                  </p>
                </div>
              )}

              {/* Mode 3: External Image / Video URL (Permanent Firestore) */}
              {sourceMode === 'external-image' && (
                <div className="rounded-xl border border-neutral-200 bg-neutral-50/60 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="ad-external-image-url"
                      className="block text-xs font-semibold text-neutral-800"
                    >
                      외부 배너 이미지 또는 동영상 URL
                    </label>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                      <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
                      클라우드 영구 저장
                    </span>
                  </div>
                  <input
                    id="ad-external-image-url"
                    type="url"
                    value={externalImageUrl}
                    onChange={(e) => {
                      const nextVal = e.target.value;
                      setExternalImageUrl(nextVal);
                      setMediaType(isExternalVideoUrl(nextVal) ? 'video' : 'image');
                      setRemoveMedia(false);
                    }}
                    placeholder="https://example.com/banner.png 또는 https://.../promo.mp4"
                    className="mt-2 w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#4285F4] focus:outline-none"
                  />
                  <p className="mt-1.5 text-[11px] text-neutral-500">
                    이미지(PNG·JPG·WebP·GIF) 및 동영상(.mp4·.webm·.mov) 외부 링크를 클라우드 DB에 영구 저장합니다.
                  </p>
                </div>
              )}

              {/* Gemini AI Auto-Generation Assistant */}
              <div className="rounded-xl border border-[#4285F4]/30 bg-[#E8F0FE]/35 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Sparkles
                      className="h-4 w-4 text-[#1A73E8]"
                      aria-hidden="true"
                    />
                    <span className="text-xs font-bold text-neutral-900">
                      AI 제목 · 설명 · 태그 자동 작성
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={isGeneratingAi}
                    onClick={() => void handleAiAutoGenerate()}
                    className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-lg bg-[#1A73E8] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1557B0] disabled:opacity-50"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {isGeneratingAi ? 'AI 작성 중...' : 'AI 자동 생성'}
                    </span>
                  </button>
                </div>
                <input
                  type="text"
                  maxLength={200}
                  value={aiPromptHint}
                  onChange={(e) => setAiPromptHint(e.target.value)}
                  placeholder="AI에게 전달할 간단한 키워드/요청 메모 (선택, 예: 신제품 AI 노트북 런칭 영상)"
                  className="mt-2.5 w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-[#4285F4] focus:outline-none"
                />
              </div>

              {/* Metadata Inputs */}
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="ad-advertiser-input"
                    className="block text-xs font-semibold text-neutral-800"
                  >
                    채널명 / 광고주
                  </label>
                  <input
                    id="ad-advertiser-input"
                    type="text"
                    maxLength={60}
                    value={advertiser}
                    onChange={(e) => setAdvertiser(e.target.value)}
                    placeholder="예: H뉴스차트 공식 채널"
                    className="mt-1 w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#4285F4] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ad-title-input"
                    className="block text-xs font-semibold text-neutral-800"
                  >
                    제목 (필수 또는 파일명 자동 입력)
                  </label>
                  <input
                    id="ad-title-input"
                    type="text"
                    maxLength={120}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="예: 2026 글로벌 시장 전망 스페셜 브리핑"
                    className="mt-1 w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#4285F4] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="ad-desc-input"
                  className="block text-xs font-semibold text-neutral-800"
                >
                  설명 (선택)
                </label>
                <textarea
                  id="ad-desc-input"
                  rows={2}
                  maxLength={240}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="시청자·독자에게 보여줄 영상 또는 광고 설명을 입력하세요"
                  className="mt-1 w-full resize-none rounded-lg border border-neutral-200 px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#4285F4] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="ad-link-input"
                    className="block text-xs font-semibold text-neutral-800"
                  >
                    연결 링크 URL (선택)
                  </label>
                  <input
                    id="ad-link-input"
                    type="url"
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                    placeholder="https://hnewschart.com/..."
                    className="mt-1 w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#4285F4] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ad-cta-input"
                    className="block text-xs font-semibold text-neutral-800"
                  >
                    버튼 문구
                  </label>
                  <input
                    id="ad-cta-input"
                    type="text"
                    maxLength={32}
                    value={ctaText}
                    onChange={(e) => setCtaText(e.target.value)}
                    placeholder="자세히 보기"
                    className="mt-1 w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#4285F4] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="ad-tags-input"
                  className="block text-xs font-semibold text-neutral-800"
                >
                  태그 (쉼표로 구분, 선택)
                </label>
                <input
                  id="ad-tags-input"
                  type="text"
                  maxLength={120}
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="예: 경제전망, AI트렌드, 뉴스브리핑"
                  className="mt-1 w-full rounded-lg border border-neutral-200 px-3 py-2 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-[#4285F4] focus:outline-none"
                />
              </div>

              {/* Translated Subtitles Input / File / AI Extraction */}
              <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Captions
                      className="h-4 w-4 text-[#1A73E8]"
                      aria-hidden="true"
                    />
                    <label
                      htmlFor="ad-subtitles-vtt"
                      className="text-xs font-bold text-neutral-900"
                    >
                      스폰서 내레이션 · 영상 자막 (SRT · WebVTT · 번역 자막 지원)
                    </label>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <input
                      ref={subtitleFileInputRef}
                      type="file"
                      accept=".vtt,.srt,.txt,text/vtt,text/plain"
                      onChange={handleSubtitleFileChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => subtitleFileInputRef.current?.click()}
                      className="rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-neutral-700 hover:border-[#4285F4] hover:text-[#1A73E8]"
                    >
                      SRT/VTT 불러오기
                    </button>
                    {sourceMode === 'file' &&
                      mediaType === 'video' &&
                      uploadedFileName && (
                        <button
                          type="button"
                          disabled={isExtractingSubtitles}
                          onClick={() => void handleAiExtractSubtitles()}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#1A73E8] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#1557B0] disabled:opacity-50"
                        >
                          <Sparkles className="h-3 w-3" aria-hidden="true" />
                          <span>
                            {isExtractingSubtitles
                              ? '음성 추출 중...'
                              : 'AI 영상 자막 추출'}
                          </span>
                        </button>
                      )}
                  </div>
                </div>
                <textarea
                  id="ad-subtitles-vtt"
                  rows={3}
                  maxLength={15000}
                  value={subtitlesVtt}
                  onChange={(e) => setSubtitlesVtt(e.target.value)}
                  placeholder={`WEBVTT 또는 [00:00~00:05] 자막 내용을 입력하거나 SRT/VTT 파일을 올려 주세요.\n비워 두어도 시청자가 번역 자막을 켜면 제목·설명·유튜브 CC 번역 자막이 제공됩니다.`}
                  className="mt-2 w-full resize-y rounded-lg border border-neutral-200 bg-white px-3 py-2 font-mono text-[11px] leading-relaxed text-neutral-900 placeholder:text-neutral-400 focus:border-[#4285F4] focus:outline-none"
                />
              </div>

              {/* Active toggle (YouTube visibility style) */}
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3">
                <div>
                  <span className="text-xs font-semibold text-neutral-900">
                    공개 상태 (메인 페이지 즉시 노출)
                  </span>
                  <p className="text-[11px] text-neutral-500">
                    비공개로 전환하면 업로드한 콘텐츠가 저장된 상태로 메인 화면에서만 숨겨집니다.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="h-4 w-4 accent-[#1A73E8]"
                />
              </label>

              {/* Live Preview */}
              {(activeYoutubeId ||
                activeVideoPreview ||
                activeImagePreview ||
                title.trim()) && (
                <div>
                  <div className="mb-1.5 text-[11px] font-semibold text-neutral-500">
                    실제 노출 미리보기
                  </div>
                  <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
                    {activeYoutubeId ? (
                      <div className="relative aspect-video w-full border-b border-neutral-100 bg-black">
                        <iframe
                          src={`https://www.youtube-nocookie.com/embed/${activeYoutubeId}?rel=0&playsinline=1`}
                          title={title || 'YouTube preview'}
                          referrerPolicy="strict-origin-when-cross-origin"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                          className="h-full w-full"
                        />
                      </div>
                    ) : activeVideoPreview ? (
                      <div className="relative border-b border-neutral-100 bg-black">
                        <video
                          key={activeVideoPreview}
                          src={activeVideoPreview}
                          controls
                          muted
                          playsInline
                          preload="auto"
                          className="max-h-[260px] w-full"
                        />
                      </div>
                    ) : activeImagePreview ? (
                      <div className="relative max-h-[180px] w-full overflow-hidden border-b border-neutral-100 bg-neutral-50">
                        <img
                          src={activeImagePreview}
                          alt={title || '배너 미리보기'}
                          className="max-h-[180px] w-full object-cover"
                        />
                        <span className="absolute top-2.5 left-2.5 border border-neutral-200 bg-white/95 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-neutral-600">
                          AD
                        </span>
                      </div>
                    ) : null}

                    <div className="flex flex-col justify-between gap-3 px-4 py-3 sm:flex-row sm:items-center">
                      <div className="min-w-0">
                        <div className="text-[11px] font-medium text-neutral-500">
                          AD · {advertiser.trim() || 'SPONSOR'}
                        </div>
                        <p className="truncate text-sm font-bold text-neutral-900">
                          {title.trim() || '스폰서 콘텐츠'}
                        </p>
                        {description.trim() && (
                          <p className="mt-0.5 line-clamp-2 text-xs text-neutral-600">
                            {description.trim()}
                          </p>
                        )}
                      </div>
                      {linkUrl.trim() && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-semibold text-[#1A73E8]">
                          <span>{ctaText.trim() || '자세히 보기'}</span>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-4">
                <div>
                  {hasExistingAd &&
                    (confirmDelete ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => void handleDelete()}
                          className="min-h-[38px] rounded-lg bg-[#C5221F] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                        >
                          {isDeleting ? '삭제 중...' : '삭제 확인'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(false)}
                          className="min-h-[38px] rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-600 hover:bg-neutral-50"
                        >
                          취소
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(true)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-[#C5221F] hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>콘텐츠 삭제</span>
                      </button>
                    ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="min-h-[40px] rounded-lg border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
                  >
                    닫기
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving || isUploadingFile}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#1A73E8] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1557B0] disabled:opacity-50"
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isSaving ? '게시 중...' : '업로드 게시 저장'}</span>
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
