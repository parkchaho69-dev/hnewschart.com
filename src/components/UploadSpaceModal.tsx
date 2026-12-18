import { ChangeEvent, DragEvent, FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Film,
  Globe,
  Image as ImageIcon,
  Layers,
  Link2,
  LogIn,
  Music,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  X,
  Youtube,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { DEFAULT_UPLOAD_SLOT_1 } from '../data/uploadSpaceDefaults';
import {
  FirestoreUploadSlot,
  UPLOAD_SLOT_CATEGORIES,
  UploadSlotCategory,
  UploadSlotMediaType,
  deleteUploadSlotFromFirestore,
  fetchAllUploadSlotsForAdmin,
  saveUploadSlotToFirestore,
} from '../lib/firebase';

interface UploadSpaceModalProps {
  isOpen: boolean;
  initialSlotNumber?: number;
  onClose: () => void;
  onSlotsUpdated: () => void;
  onOpenIpPolicy?: () => void;
}

const SLOT_NUMBERS = Array.from({ length: 10 }, (_, idx) => idx + 1);
const UPLOAD_CHUNK_BYTES = 2 * 1024 * 1024; // 2 MB chunks
const MAX_UPLOAD_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_UPLOAD_FILE_BYTES = 50 * 1024 * 1024; // 50 MB
const UPLOAD_ACCEPT_ATTR =
  '.png,.jpg,.jpeg,.webp,.gif,.mp4,.m4v,.webm,.mov,.mp3,.wav,.m4a,.ogg,.pdf,.txt,.csv,.md,.json,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.hwp,.hwpx,.zip,image/*,video/*,audio/*,application/pdf';
const IMAGE_ACCEPT_ATTR = '.png,.jpg,.jpeg,.webp,.gif,image/png,image/jpeg,image/webp,image/gif';
const LOCAL_MEDIA_PREFIX = '/api/upload-space/media/';
const LOCAL_MEDIA_REGEX = /^\/api\/upload-space\/media\/([a-zA-Z0-9_-]+\.[a-z0-9]+)$/;
const BLOCKED_SCRIPT_EXT_REGEX =
  /\.(html|htm|xhtml|svg|js|mjs|cjs|ts|exe|dll|bat|cmd|sh|ps1|php|asp|aspx|jsp)$/i;

function createUploadId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `us_${crypto.randomUUID().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  }
  return `us_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function formatFileSize(bytes?: number): string {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function isSafeSlotMediaUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  return /^https?:\/\//i.test(trimmed) || LOCAL_MEDIA_REGEX.test(trimmed);
}

function extractLocalMediaFileName(url: string): string {
  const match = url.trim().match(LOCAL_MEDIA_REGEX);
  return match ? match[1] : '';
}

function formatUploadSlotError(err: unknown, fallback: string): string {
  if (!(err instanceof Error)) return fallback;
  let raw = err.message || '';
  if (raw.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(raw) as { error?: unknown };
      if (typeof parsed.error === 'string' && parsed.error.trim()) {
        raw = parsed.error;
      }
    } catch {
      // Keep original message if not valid JSON
    }
  }
  const lower = raw.toLowerCase();
  if (lower.includes('quota exceeded') || lower.includes('free daily')) {
    return '오늘의 Firebase 무료 사용량 한도를 초과했습니다. 내일 자정(태평양 표준시) 이후 자동 초기화됩니다.';
  }
  if (lower.includes('missing or insufficient permissions') || lower.includes('permission-denied')) {
    return '관리자 권한이 확인되지 않았습니다. 이메일 인증된 관리자 계정(a01063521475@gmail.com)으로 다시 로그인해 주세요.';
  }
  if (lower.includes('offline') || lower.includes('network')) {
    return '네트워크 또는 Firestore 연결이 원활하지 않습니다. 잠시 후 다시 시도해 주세요.';
  }
  return raw || fallback;
}

function extractYouTubeId(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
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
    return /^[a-zA-Z0-9_-]{11}$/.test(candidate) ? candidate : '';
  } catch {
    return '';
  }
}

export function UploadSpaceModal({
  isOpen,
  initialSlotNumber = 1,
  onClose,
  onSlotsUpdated,
  onOpenIpPolicy,
}: UploadSpaceModalProps) {
  const { user, isAdmin, openAuthModal } = useAuth();
  const [slotsByNumber, setSlotsByNumber] = useState<
    Record<number, FirestoreUploadSlot>
  >({});
  const [selectedSlot, setSelectedSlot] = useState<number>(initialSlotNumber);
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);

  // Form state for selected slot
  const [category, setCategory] = useState<UploadSlotCategory>('기획/공지');
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('H뉴스차트 편집부');
  const [body, setBody] = useState('');
  const [mediaType, setMediaType] = useState<UploadSlotMediaType>('none');
  const [imageUrl, setImageUrl] = useState('');
  const [youtubeInput, setYoutubeInput] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileMimeType, setFileMimeType] = useState('');
  const [fileSizeBytes, setFileSizeBytes] = useState(0);
  const [published, setPublished] = useState(true);
  const [rightsConfirmed, setRightsConfirmed] = useState(false);

  const [isUploadingFile, setIsUploadingFile] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isInspectingUrl, setIsInspectingUrl] = useState(false);
  const [imagePreviewError, setImagePreviewError] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const onCloseRef = useRef(onClose);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const populateFormForSlot = useCallback(
    (slotNum: number, map: Record<number, FirestoreUploadSlot>) => {
      const existing = map[slotNum];
      if (existing) {
        setCategory(existing.category);
        setTitle(existing.title);
        setAuthor(existing.author || 'H뉴스차트 편집부');
        setBody(existing.body);
        setMediaType(existing.mediaType);
        setImageUrl(
          existing.mediaType === 'image' || existing.mediaType === 'embed'
            ? existing.imageUrl
            : ''
        );
        setYoutubeInput(
          existing.mediaType === 'youtube' && existing.youtubeId
            ? `https://youtu.be/${existing.youtubeId}`
            : ''
        );
        setLinkUrl(existing.linkUrl);
        setFileUrl(existing.mediaType === 'file' ? existing.fileUrl || '' : '');
        setFileName(existing.mediaType === 'file' ? existing.fileName || '' : '');
        setFileMimeType(
          existing.mediaType === 'file' ? existing.fileMimeType || '' : ''
        );
        setFileSizeBytes(
          existing.mediaType === 'file' ? existing.fileSizeBytes || 0 : 0
        );
        setPublished(existing.published);
        setRightsConfirmed(existing.rightsConfirmed);
      } else {
        setCategory('기획/공지');
        setTitle('');
        setAuthor('H뉴스차트 편집부');
        setBody('');
        setMediaType('none');
        setImageUrl('');
        setYoutubeInput('');
        setLinkUrl('');
        setFileUrl('');
        setFileName('');
        setFileMimeType('');
        setFileSizeBytes(0);
        setPublished(true);
        setRightsConfirmed(false);
      }
      setUploadProgress(0);
      setIsDraggingFile(false);
      setImagePreviewError(false);
      setErrorMsg(null);
      setSuccessMsg(null);
    },
    []
  );

  const loadAllSlots = useCallback(
    async (targetSlotNum: number) => {
      setIsLoadingSlots(true);
      setErrorMsg(null);
      try {
        const [list, stateData] = await Promise.all([
          fetchAllUploadSlotsForAdmin(),
          fetch('/api/upload-space/default-state')
            .then((r) => (r.ok ? r.json() : { defaultSlot1Dismissed: false }))
            .catch(() => ({ defaultSlot1Dismissed: false })),
        ]);
        const nextMap: Record<number, FirestoreUploadSlot> = {};
        for (const item of list) {
          nextMap[item.slotNumber] = item;
        }
        const dismissed = Boolean(
          (stateData as { defaultSlot1Dismissed?: unknown })
            ?.defaultSlot1Dismissed
        );
        if (!dismissed && !nextMap[1]) {
          nextMap[1] = DEFAULT_UPLOAD_SLOT_1;
        }
        setSlotsByNumber(nextMap);
        populateFormForSlot(targetSlotNum, nextMap);
      } catch (err) {
        setErrorMsg(
          formatUploadSlotError(err, '슬롯 목록을 불러오지 못했습니다.')
        );
      } finally {
        setIsLoadingSlots(false);
      }
    },
    [populateFormForSlot]
  );

  useEffect(() => {
    if (!isOpen) return;
    const clampedInitial = Math.min(
      10,
      Math.max(1, Math.trunc(initialSlotNumber || 1))
    );
    setSelectedSlot(clampedInitial);

    if (user && isAdmin) {
      void loadAllSlots(clampedInitial);
    }
  }, [isOpen, initialSlotNumber, user?.uid, isAdmin, loadAllSlots]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSelectSlot = (slotNum: number) => {
    setSelectedSlot(slotNum);
    populateFormForSlot(slotNum, slotsByNumber);
  };

  const parsedYoutubeId =
    mediaType === 'youtube' ? extractYouTubeId(youtubeInput) : '';
  const currentSlotRecord = slotsByNumber[selectedSlot];
  const filledCount = Object.keys(slotsByNumber).length;
  const publishedCount = Object.values(slotsByNumber).filter(
    (s) => s.published
  ).length;

  const deleteLocalMediaIfUnused = async (mediaUrl: string) => {
    const localName = extractLocalMediaFileName(mediaUrl);
    if (!localName || !user) return;
    try {
      const idToken = await user.getIdToken();
      await fetch(`/api/upload-space/media/${encodeURIComponent(localName)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${idToken}` },
      });
    } catch {
      // Non-fatal cleanup
    }
  };

  const markDefaultSlot1Dismissed = async () => {
    if (!user) return;
    try {
      const idToken = await user.getIdToken();
      await fetch('/api/upload-space/default-state', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${idToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ defaultSlot1Dismissed: true }),
      });
    } catch {
      // Non-fatal
    }
  };

  const uploadSlotFile = async (file: File, targetMode: 'file' | 'image' = 'file') => {
    if (!user || isUploadingFile) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    if (file.size <= 0) {
      setErrorMsg('빈 파일은 업로드할 수 없습니다.');
      return;
    }
    if (BLOCKED_SCRIPT_EXT_REGEX.test(file.name)) {
      setErrorMsg('보안상 HTML, SVG, 실행 파일 등은 업로드할 수 없습니다.');
      return;
    }

    const isImageFile =
      targetMode === 'image' ||
      file.type.toLowerCase().startsWith('image/') ||
      /\.(png|jpg|jpeg|webp|gif)$/i.test(file.name);
    if (isImageFile && file.size > MAX_UPLOAD_IMAGE_BYTES) {
      setErrorMsg('이미지 파일은 10MB 이하만 업로드할 수 있습니다.');
      return;
    }
    if (file.size > MAX_UPLOAD_FILE_BYTES) {
      setErrorMsg('첨부 파일 크기는 최대 50MB까지만 업로드할 수 있습니다.');
      return;
    }

    setIsUploadingFile(true);
    setUploadProgress(0);
    try {
      const idToken = await user.getIdToken();
      const uploadId = createUploadId();
      const totalChunks = Math.max(
        1,
        Math.ceil(file.size / UPLOAD_CHUNK_BYTES)
      );
      let finalResult:
        | {
            done?: boolean;
            fileKind?: 'image' | 'video' | 'audio' | 'document';
            storedFileName?: string;
            originalFileName?: string;
            publicUrl?: string;
            mimeType?: string;
            fileSizeBytes?: number;
          }
        | undefined;

      for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex += 1) {
        const start = chunkIndex * UPLOAD_CHUNK_BYTES;
        const end = Math.min(file.size, start + UPLOAD_CHUNK_BYTES);
        const slice = file.slice(start, end);

        const chunkResp = await new Promise<{
          ok?: boolean;
          done?: boolean;
          fileKind?: 'image' | 'video' | 'audio' | 'document';
          storedFileName?: string;
          originalFileName?: string;
          publicUrl?: string;
          mimeType?: string;
          fileSizeBytes?: number;
          error?: string;
        }>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open('POST', '/api/upload-space/upload-chunk');
          xhr.setRequestHeader('Authorization', `Bearer ${idToken}`);
          xhr.setRequestHeader('Content-Type', 'application/octet-stream');
          xhr.setRequestHeader('x-upload-id', uploadId);
          xhr.setRequestHeader('x-chunk-index', String(chunkIndex));
          xhr.setRequestHeader('x-total-chunks', String(totalChunks));
          xhr.setRequestHeader(
            'x-media-mime',
            file.type || 'application/octet-stream'
          );
          xhr.setRequestHeader(
            'x-file-name',
            encodeURIComponent(file.name.slice(0, 180))
          );

          xhr.upload.onprogress = (evt) => {
            if (evt.lengthComputable && evt.total > 0) {
              const overall = Math.min(
                99,
                Math.round(
                  ((chunkIndex + evt.loaded / evt.total) / totalChunks) * 100
                )
              );
              setUploadProgress(overall);
            }
          };

          xhr.onload = () => {
            let parsed: { error?: string } = {};
            try {
              parsed = JSON.parse(xhr.responseText || '{}') as {
                error?: string;
              };
            } catch {
              // Non-JSON error response
            }
            if (xhr.status >= 200 && xhr.status < 300) {
              resolve(parsed);
            } else {
              reject(
                new Error(
                  parsed.error ||
                    (xhr.status === 413
                      ? '업로드 파일이 서버 허용 용량을 초과했습니다.'
                      : `파일 업로드 실패 (HTTP ${xhr.status})`)
                )
              );
            }
          };
          xhr.onerror = () => {
            reject(new Error('네트워크 오류로 파일 업로드에 실패했습니다.'));
          };
          xhr.send(slice);
        });

        if (chunkResp.done) {
          finalResult = chunkResp;
        }
      }

      if (!finalResult?.publicUrl) {
        throw new Error('파일 업로드 응답을 확인하지 못했습니다.');
      }

      if (targetMode === 'image') {
        if (finalResult.fileKind !== 'image') {
          await deleteLocalMediaIfUnused(finalResult.publicUrl);
          throw new Error(
            '이미지 URL 모드에서는 PNG, JPG, WebP, GIF 파일만 업로드할 수 있습니다.'
          );
        }
        if (
          imageUrl &&
          imageUrl.startsWith(LOCAL_MEDIA_PREFIX) &&
          imageUrl !== currentSlotRecord?.imageUrl
        ) {
          void deleteLocalMediaIfUnused(imageUrl);
        }
        setImagePreviewError(false);
        setImageUrl(finalResult.publicUrl);
        setSuccessMsg(
          '이미지 파일이 업로드되었습니다. 아래 저장 버튼을 누르면 슬롯에 반영됩니다.'
        );
      } else {
        if (
          fileUrl &&
          fileUrl.startsWith(LOCAL_MEDIA_PREFIX) &&
          fileUrl !== currentSlotRecord?.fileUrl
        ) {
          void deleteLocalMediaIfUnused(fileUrl);
        }
        setFileUrl(finalResult.publicUrl);
        setFileName(finalResult.originalFileName || file.name);
        setFileMimeType(
          finalResult.mimeType || file.type || 'application/octet-stream'
        );
        setFileSizeBytes(finalResult.fileSizeBytes || file.size);
        setImagePreviewError(false);
        if (!title.trim()) {
          const autoTitle = file.name.replace(/\.[^/.]+$/, '').trim().slice(0, 160);
          if (autoTitle) setTitle(autoTitle);
        }
        setSuccessMsg(
          '파일 업로드가 완료되었습니다. 아래 저장 버튼을 누르면 슬롯에 반영됩니다.'
        );
      }
      setUploadProgress(100);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : '파일 업로드 중 오류가 발생했습니다.'
      );
      setUploadProgress(0);
    } finally {
      setIsUploadingFile(false);
    }
  };

  const handleFileInputChange = (
    e: ChangeEvent<HTMLInputElement>,
    targetMode: 'file' | 'image'
  ) => {
    const selected = e.target.files?.[0];
    e.target.value = '';
    if (selected) {
      void uploadSlotFile(selected, targetMode);
    }
  };

  const handleDropZoneDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) {
      void uploadSlotFile(dropped, 'file');
    }
  };

  const handleRemoveUploadedFile = () => {
    if (
      fileUrl &&
      fileUrl.startsWith(LOCAL_MEDIA_PREFIX) &&
      fileUrl !== currentSlotRecord?.fileUrl
    ) {
      void deleteLocalMediaIfUnused(fileUrl);
    }
    setFileUrl('');
    setFileName('');
    setFileMimeType('');
    setFileSizeBytes(0);
    setUploadProgress(0);
    setImagePreviewError(false);
  };

  const handleInspectEmbedUrl = async () => {
    if (!user || isInspectingUrl) return;
    const raw = linkUrl.trim();
    if (!/^https?:\/\//i.test(raw)) {
      setErrorMsg('먼저 https:// 또는 http://로 시작하는 웹앱 주소를 입력해 주세요.');
      return;
    }
    setIsInspectingUrl(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/upload-space/inspect-url', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${idToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url: raw }),
      });
      const data = (await res.json()) as {
        title?: string;
        description?: string;
        imageUrl?: string;
        linkUrl?: string;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || '웹앱 정보를 불러오지 못했습니다.');
      }
      if (data.title && !title.trim()) setTitle(data.title);
      if (data.description && !body.trim()) setBody(data.description);
      if (data.imageUrl) {
        setImagePreviewError(false);
        setImageUrl(data.imageUrl);
      }
      if (data.linkUrl) setLinkUrl(data.linkUrl);
      setRightsConfirmed(false);
      setSuccessMsg(
        '웹페이지 정보를 불러왔습니다. 가져온 이미지·설명의 저작권·사용 권한을 확인한 뒤 하단 권리 확인에 체크해 주세요.'
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : '웹페이지 정보를 불러오지 못했습니다.'
      );
    } finally {
      setIsInspectingUrl(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!title.trim()) {
      setErrorMsg('제목을 입력해 주세요.');
      return;
    }
    if (isUploadingFile) {
      setErrorMsg('파일 업로드가 완료된 뒤 저장해 주세요.');
      return;
    }
    if (mediaType === 'file' && !isSafeSlotMediaUrl(fileUrl)) {
      setErrorMsg('업로드할 파일을 먼저 첨부하거나 다른 미디어 형식을 선택해 주세요.');
      return;
    }
    if (mediaType === 'image' && !isSafeSlotMediaUrl(imageUrl)) {
      setErrorMsg('이미지 URL(https:// 또는 http://)을 입력하거나 이미지 파일을 업로드해 주세요.');
      return;
    }
    if (mediaType === 'youtube' && !parsedYoutubeId) {
      setErrorMsg('올바른 유튜브 영상 링크 또는 11자리 영상 ID를 입력해 주세요.');
      return;
    }
    if (mediaType === 'embed' && !/^https?:\/\//i.test(linkUrl.trim())) {
      setErrorMsg('임베드할 웹앱/서비스 URL(https:// 또는 http://)을 입력해 주세요.');
      return;
    }
    if (linkUrl.trim() && !/^https?:\/\//i.test(linkUrl.trim())) {
      setErrorMsg('관련 링크 URL은 https:// 또는 http://로 시작해야 합니다.');
      return;
    }
    if (!rightsConfirmed) {
      setErrorMsg(
        '지적재산권 보호 확인에 체크해야 저장·게시할 수 있습니다.'
      );
      return;
    }

    const prevLocalUrls = [
      currentSlotRecord?.fileUrl || '',
      currentSlotRecord?.imageUrl || '',
    ].filter((u) => u.startsWith(LOCAL_MEDIA_PREFIX));

    setIsSaving(true);
    try {
      const saved = await saveUploadSlotToFirestore({
        slotNumber: selectedSlot,
        category,
        title: title.trim(),
        body: body.trim(),
        author: author.trim() || 'H뉴스차트 편집부',
        mediaType,
        imageUrl:
          mediaType === 'image' || mediaType === 'embed' ? imageUrl.trim() : '',
        youtubeId: mediaType === 'youtube' ? parsedYoutubeId : '',
        linkUrl: linkUrl.trim(),
        fileUrl: mediaType === 'file' ? fileUrl.trim() : '',
        fileName: mediaType === 'file' ? fileName.trim() : '',
        fileMimeType: mediaType === 'file' ? fileMimeType.trim() : '',
        fileSizeBytes: mediaType === 'file' ? fileSizeBytes : 0,
        rightsConfirmed: true,
        published,
      });

      const activeSavedLocalUrls = new Set(
        [saved.fileUrl, saved.imageUrl].filter((u) =>
          u.startsWith(LOCAL_MEDIA_PREFIX)
        )
      );
      for (const oldUrl of prevLocalUrls) {
        if (!activeSavedLocalUrls.has(oldUrl)) {
          void deleteLocalMediaIfUnused(oldUrl);
        }
      }

      if (selectedSlot === 1) {
        await markDefaultSlot1Dismissed();
      }

      setSlotsByNumber((prev) => ({
        ...prev,
        [selectedSlot]: saved,
      }));
      setSuccessMsg(
        `${String(selectedSlot).padStart(2, '0')}번 슬롯이 영구 저장되었습니다.`
      );
      onSlotsUpdated();
    } catch (err) {
      setErrorMsg(
        formatUploadSlotError(err, '슬롯 저장 중 오류가 발생했습니다.')
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteSlot = async () => {
    if (!currentSlotRecord || isDeleting) return;
    setIsDeleting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    const localUrlsToDelete = [
      currentSlotRecord.fileUrl || '',
      currentSlotRecord.imageUrl || '',
    ].filter((u) => u.startsWith(LOCAL_MEDIA_PREFIX));
    try {
      await deleteUploadSlotFromFirestore(selectedSlot);
      for (const urlToDelete of localUrlsToDelete) {
        void deleteLocalMediaIfUnused(urlToDelete);
      }
      if (selectedSlot === 1) {
        await markDefaultSlot1Dismissed();
      }
      const nextMap = { ...slotsByNumber };
      delete nextMap[selectedSlot];
      setSlotsByNumber(nextMap);
      populateFormForSlot(selectedSlot, nextMap);
      setSuccessMsg(
        `${String(selectedSlot).padStart(2, '0')}번 슬롯을 비웠습니다.`
      );
      onSlotsUpdated();
    } catch (err) {
      setErrorMsg(
        formatUploadSlotError(err, '슬롯 삭제 중 오류가 발생했습니다.')
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-neutral-950/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-space-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E8F0FE] text-[#1A73E8]">
              <Layers className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="upload-space-modal-title"
                className="text-base font-bold text-neutral-900 sm:text-lg"
              >
                업로드 스페이스 (1~10번 슬롯 관리)
              </h2>
              <p className="text-xs text-neutral-500">
                자체 제작·권리 확보 콘텐츠를 1~10번 슬롯에 영구 저장·업데이트합니다.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="업로드 스페이스 창 닫기"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto px-5 py-5 sm:px-6">
          {!user ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-neutral-200 bg-neutral-50 px-6 py-12 text-center">
              <LogIn className="mb-3 h-8 w-8 text-[#1A73E8]" aria-hidden="true" />
              <p className="text-sm font-bold text-neutral-900">
                관리자 로그인이 필요합니다
              </p>
              <p className="mt-1 text-xs text-neutral-600">
                업로드 스페이스 1~10번 슬롯 편집은 인증된 관리자 계정만 이용할 수 있습니다.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  openAuthModal();
                }}
                className="mt-4 inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#1A73E8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1557B0]"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>관리자 로그인</span>
              </button>
            </div>
          ) : !isAdmin ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-amber-200 bg-amber-50 px-6 py-10 text-center">
              <AlertTriangle className="mb-2 h-8 w-8 text-amber-600" aria-hidden="true" />
              <p className="text-sm font-bold text-amber-900">
                관리자 전용 기능입니다
              </p>
              <p className="mt-1 text-xs text-amber-800">
                현재 로그인된 계정({user.email})에는 업로드 스페이스 편집 권한이 없습니다.
              </p>
            </div>
          ) : (
            <>
              {/* Permanent storage & IP notice */}
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#4285F4]/25 bg-[#E8F0FE]/45 px-4 py-2.5 text-xs text-neutral-700">
                <span className="flex items-center gap-1.5 font-medium text-[#1A73E8]">
                  <Cloud className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    클라우드 DB 영구 저장 · 등록 {filledCount}/10 (공개 {publishedCount}건)
                  </span>
                </span>
                {onOpenIpPolicy && (
                  <button
                    type="button"
                    onClick={onOpenIpPolicy}
                    className="font-semibold text-[#1A73E8] underline underline-offset-2 hover:text-[#1557B0]"
                  >
                    지적재산권 보호정책 보기
                  </button>
                )}
              </div>

              {/* 1-10 Slot Grid Selector */}
              <div className="mb-5">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold text-neutral-800">
                    업데이트할 슬롯 번호 선택 (1 ~ 10)
                  </span>
                  <div className="flex items-center gap-3 text-[11px] text-neutral-500">
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" />
                      공개
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-amber-500" />
                      비공개
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-neutral-300" />
                      비어있음
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
                  {SLOT_NUMBERS.map((num) => {
                    const rec = slotsByNumber[num];
                    const isSelected = selectedSlot === num;
                    const statusDot = rec
                      ? rec.published
                        ? 'bg-emerald-500'
                        : 'bg-amber-500'
                      : 'bg-neutral-300';

                    return (
                      <button
                        key={num}
                        type="button"
                        disabled={isLoadingSlots}
                        onClick={() => handleSelectSlot(num)}
                        title={
                          rec
                            ? `${num}번: ${rec.title} (${rec.published ? '공개' : '비공개'})`
                            : `${num}번 슬롯 (비어 있음)`
                        }
                        className={`relative flex min-h-[42px] flex-col items-center justify-center rounded-lg border text-xs font-bold tabular-nums transition-colors ${
                          isSelected
                            ? 'border-[#1A73E8] bg-[#1A73E8] text-white shadow-sm'
                            : rec
                              ? 'border-neutral-300 bg-neutral-50 text-neutral-900 hover:border-[#4285F4] hover:bg-[#E8F0FE]/40'
                              : 'border-neutral-200 bg-white text-neutral-500 hover:border-neutral-300 hover:bg-neutral-50'
                        }`}
                      >
                        <span>{String(num).padStart(2, '0')}</span>
                        <span
                          className={`mt-0.5 h-1.5 w-1.5 rounded-full ${
                            isSelected ? 'bg-white' : statusDot
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Editor Form for Selected Slot */}
              <form
                onSubmit={(e) => void handleSubmit(e)}
                className="space-y-4 rounded-xl border border-neutral-200 bg-neutral-50/50 p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-7 min-w-[36px] items-center justify-center rounded-md bg-[#1A73E8] px-2 text-xs font-bold text-white tabular-nums">
                      #{String(selectedSlot).padStart(2, '0')}
                    </span>
                    <span className="text-sm font-bold text-neutral-900">
                      {currentSlotRecord
                        ? `${selectedSlot}번 슬롯 수정`
                        : `${selectedSlot}번 슬롯 새로 작성`}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setPublished((prev) => !prev)}
                    className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-semibold transition-colors ${
                      published
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                        : 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                    }`}
                  >
                    {published ? (
                      <>
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>공개 게시</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>임시저장(비공개)</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Category & Author */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="upload-slot-category"
                      className="mb-1 block text-xs font-semibold text-neutral-700"
                    >
                      분류
                    </label>
                    <select
                      id="upload-slot-category"
                      value={category}
                      onChange={(e) =>
                        setCategory(e.target.value as UploadSlotCategory)
                      }
                      className="min-h-[40px] w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm text-neutral-900 focus:border-[#1A73E8] focus:outline-none"
                    >
                      {UPLOAD_SLOT_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="upload-slot-author"
                      className="mb-1 block text-xs font-semibold text-neutral-700"
                    >
                      작성자 / 출처 (최대 60자)
                    </label>
                    <input
                      id="upload-slot-author"
                      type="text"
                      maxLength={60}
                      value={author}
                      onChange={(e) => setAuthor(e.target.value)}
                      placeholder="H뉴스차트 편집부"
                      className="min-h-[40px] w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm text-neutral-900 focus:border-[#1A73E8] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Title */}
                <div>
                  <label
                    htmlFor="upload-slot-title"
                    className="mb-1 block text-xs font-semibold text-neutral-700"
                  >
                    제목 <span className="text-red-500">*</span> (최대 160자)
                  </label>
                  <input
                    id="upload-slot-title"
                    type="text"
                    required
                    maxLength={160}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="예: [직접 분석] 2026년 하반기 주요 경제 일정 체크리스트"
                    className="min-h-[42px] w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm text-neutral-900 focus:border-[#1A73E8] focus:outline-none"
                  />
                </div>

                {/* Body */}
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label
                      htmlFor="upload-slot-body"
                      className="text-xs font-semibold text-neutral-700"
                    >
                      직접 작성 내용 (최대 2,000자)
                    </label>
                    <span className="text-[11px] text-neutral-400 tabular-nums">
                      {body.length} / 2000
                    </span>
                  </div>
                  <textarea
                    id="upload-slot-body"
                    rows={4}
                    maxLength={2000}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    placeholder="직접 작성한 해설, 공지, 브리핑 내용을 입력하세요. (타 언론사 기사 본문 무단 복제 금지)"
                    className="w-full rounded-lg border border-neutral-300 bg-white p-3 text-sm leading-relaxed text-neutral-900 focus:border-[#1A73E8] focus:outline-none"
                  />
                </div>

                {/* Media Type Selector */}
                <div>
                  <span className="mb-1.5 block text-xs font-semibold text-neutral-700">
                    미디어 첨부 (선택 · 권리 확보 자료만 사용)
                  </span>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                    {(
                      [
                        { key: 'none', label: '텍스트만', icon: FileText },
                        { key: 'file', label: '파일 업로드', icon: Upload },
                        { key: 'image', label: '이미지 URL', icon: ImageIcon },
                        { key: 'youtube', label: '유튜브 영상', icon: Youtube },
                        { key: 'embed', label: '웹앱 임베드', icon: Globe },
                      ] as const
                    ).map(({ key, label, icon: Icon }) => {
                      const active = mediaType === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setMediaType(key)}
                          className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border px-2 text-xs font-semibold transition-colors ${
                            active
                              ? 'border-[#1A73E8] bg-[#E8F0FE] text-[#1A73E8]'
                              : 'border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span className="truncate">{label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {mediaType === 'file' && (
                    <div className="mt-2.5 space-y-2.5 rounded-lg border border-[#4285F4]/30 bg-white p-3">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept={UPLOAD_ACCEPT_ATTR}
                        onChange={(e) => handleFileInputChange(e, 'file')}
                        className="hidden"
                      />

                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          if (!isUploadingFile) fileInputRef.current?.click();
                        }}
                        onKeyDown={(e) => {
                          if ((e.key === 'Enter' || e.key === ' ') && !isUploadingFile) {
                            e.preventDefault();
                            fileInputRef.current?.click();
                          }
                        }}
                        onDragOver={(e) => {
                          e.preventDefault();
                          if (!isUploadingFile) setIsDraggingFile(true);
                        }}
                        onDragLeave={() => setIsDraggingFile(false)}
                        onDrop={handleDropZoneDrop}
                        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-5 text-center transition-colors ${
                          isDraggingFile
                            ? 'border-[#1A73E8] bg-[#E8F0FE]/70'
                            : 'border-neutral-300 bg-neutral-50/70 hover:border-[#4285F4] hover:bg-[#E8F0FE]/30'
                        }`}
                      >
                        <Upload
                          className="mb-2 h-6 w-6 text-[#1A73E8]"
                          aria-hidden="true"
                        />
                        <p className="text-xs font-bold text-neutral-800">
                          {isUploadingFile
                            ? `파일 업로드 중... ${uploadProgress}%`
                            : '파일을 여기로 끌어다 놓거나 클릭하여 선택하세요'}
                        </p>
                        <p className="mt-1 text-[11px] leading-relaxed text-neutral-500">
                          이미지(PNG·JPG·WebP·GIF 최대 10MB) · 동영상(MP4·WebM·MOV) · 음성(MP3·WAV·M4A) · 문서(PDF·DOCX·XLSX·PPTX·HWP·TXT·CSV·ZIP 최대 50MB)
                        </p>
                        {isUploadingFile && (
                          <div className="mt-3 h-2 w-full max-w-xs overflow-hidden rounded-full bg-neutral-200">
                            <div
                              className="h-full bg-[#1A73E8] transition-all duration-150"
                              style={{ width: `${uploadProgress}%` }}
                            />
                          </div>
                        )}
                      </div>

                      {fileUrl && (
                        <div className="space-y-2.5 rounded-lg border border-neutral-200 bg-neutral-50 p-3">
                          {fileMimeType.startsWith('image/') && !imagePreviewError && (
                            <div className="overflow-hidden rounded-lg border border-neutral-200 bg-white">
                              <img
                                src={fileUrl}
                                alt={fileName || '업로드 이미지 미리보기'}
                                onError={() => setImagePreviewError(true)}
                                className="max-h-48 w-full object-contain"
                              />
                            </div>
                          )}

                          {fileMimeType.startsWith('video/') && (
                            <video
                              controls
                              playsInline
                              preload="metadata"
                              src={fileUrl}
                              className="max-h-56 w-full rounded-lg bg-black"
                            />
                          )}

                          {fileMimeType.startsWith('audio/') && (
                            <audio controls src={fileUrl} className="w-full" />
                          )}

                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-2">
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E8F0FE] text-[#1A73E8]">
                                {fileMimeType.startsWith('video/') ? (
                                  <Film className="h-4 w-4" aria-hidden="true" />
                                ) : fileMimeType.startsWith('audio/') ? (
                                  <Music className="h-4 w-4" aria-hidden="true" />
                                ) : fileMimeType.startsWith('image/') ? (
                                  <ImageIcon className="h-4 w-4" aria-hidden="true" />
                                ) : (
                                  <FileText className="h-4 w-4" aria-hidden="true" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="truncate text-xs font-bold text-neutral-900">
                                  {fileName || '첨부된 파일'}
                                </p>
                                <p className="text-[11px] text-neutral-500">
                                  {[formatFileSize(fileSizeBytes), fileMimeType]
                                    .filter(Boolean)
                                    .join(' · ')}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <a
                                href={`${fileUrl}?download=1&name=${encodeURIComponent(fileName || 'download')}`}
                                className="inline-flex min-h-[32px] items-center gap-1 rounded-md border border-neutral-200 bg-white px-2.5 text-[11px] font-semibold text-neutral-700 hover:bg-neutral-100"
                              >
                                <Download className="h-3 w-3" aria-hidden="true" />
                                <span>다운로드</span>
                              </a>
                              <button
                                type="button"
                                onClick={handleRemoveUploadedFile}
                                className="inline-flex min-h-[32px] items-center gap-1 rounded-md border border-red-200 bg-white px-2.5 text-[11px] font-semibold text-red-600 hover:bg-red-50"
                              >
                                <Trash2 className="h-3 w-3" aria-hidden="true" />
                                <span>제거</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {mediaType === 'embed' && (
                    <div className="mt-2.5 space-y-2.5 rounded-lg border border-[#4285F4]/30 bg-white p-3">
                      <div>
                        <label
                          htmlFor="upload-slot-embed-url"
                          className="mb-1 block text-xs font-semibold text-neutral-700"
                        >
                          실행·임베드할 웹앱 URL <span className="text-red-500">*</span>
                        </label>
                        <div className="flex flex-col gap-2 sm:flex-row">
                          <input
                            id="upload-slot-embed-url"
                            type="url"
                            maxLength={1024}
                            value={linkUrl}
                            onChange={(e) => setLinkUrl(e.target.value)}
                            placeholder="https://service-397502498371.asia-east1.run.app"
                            className="min-h-[38px] flex-1 rounded-lg border border-neutral-300 bg-white px-3 text-xs text-neutral-900 focus:border-[#1A73E8] focus:outline-none"
                          />
                          <button
                            type="button"
                            disabled={isInspectingUrl}
                            onClick={() => void handleInspectEmbedUrl()}
                            className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#4285F4]/40 bg-[#E8F0FE] px-3 text-xs font-semibold text-[#1A73E8] hover:bg-[#D2E3FC] disabled:opacity-50"
                          >
                            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              {isInspectingUrl
                                ? '불러오는 중...'
                                : '제목·아이콘 자동 불러오기'}
                            </span>
                          </button>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="upload-slot-embed-icon"
                          className="mb-1 block text-xs font-medium text-neutral-600"
                        >
                          카드 대표 아이콘 / 썸네일 URL (선택)
                        </label>
                        <input
                          id="upload-slot-embed-icon"
                          type="url"
                          maxLength={1024}
                          value={imageUrl}
                          onChange={(e) => {
                            setImagePreviewError(false);
                            setImageUrl(e.target.value);
                          }}
                          placeholder="https://.../apple-touch-icon.png"
                          className="min-h-[38px] w-full rounded-lg border border-neutral-300 bg-white px-3 text-xs text-neutral-900 focus:border-[#1A73E8] focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  {mediaType === 'image' && (
                    <div className="mt-2.5 space-y-2">
                      <input
                        ref={imageFileInputRef}
                        type="file"
                        accept={IMAGE_ACCEPT_ATTR}
                        onChange={(e) => handleFileInputChange(e, 'image')}
                        className="hidden"
                      />
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <input
                          type="text"
                          maxLength={1024}
                          value={imageUrl}
                          onChange={(e) => {
                            setImagePreviewError(false);
                            setImageUrl(e.target.value);
                          }}
                          placeholder="https://example.com/my-original-image.jpg 또는 파일 업로드"
                          className="min-h-[40px] flex-1 rounded-lg border border-neutral-300 bg-white px-3 text-sm text-neutral-900 focus:border-[#1A73E8] focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={isUploadingFile}
                          onClick={() => imageFileInputRef.current?.click()}
                          className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#4285F4]/40 bg-[#E8F0FE] px-3 text-xs font-semibold text-[#1A73E8] hover:bg-[#D2E3FC] disabled:opacity-50"
                        >
                          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {isUploadingFile
                              ? `업로드 ${uploadProgress}%`
                              : 'PC에서 이미지 올리기'}
                          </span>
                        </button>
                      </div>
                      {imageUrl.trim() && isSafeSlotMediaUrl(imageUrl.trim()) && (
                        imagePreviewError ? (
                          <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                            이미지 미리보기를 불러오지 못했습니다. 공개 접근 가능한 이미지 URL인지 확인해 주세요.
                          </p>
                        ) : (
                          <div className="overflow-hidden rounded-lg border border-neutral-200 bg-white">
                            <img
                              src={imageUrl.trim()}
                              alt="미리보기"
                              onError={() => setImagePreviewError(true)}
                              className="max-h-44 w-full object-cover"
                            />
                          </div>
                        )
                      )}
                    </div>
                  )}

                  {mediaType === 'youtube' && (
                    <div className="mt-2.5 space-y-2">
                      <input
                        type="text"
                        maxLength={300}
                        value={youtubeInput}
                        onChange={(e) => setYoutubeInput(e.target.value)}
                        placeholder="https://www.youtube.com/watch?v=... 또는 https://youtu.be/..."
                        className="min-h-[40px] w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm text-neutral-900 focus:border-[#1A73E8] focus:outline-none"
                      />
                      {parsedYoutubeId && (
                        <div className="overflow-hidden rounded-lg border border-neutral-200 bg-black">
                          <img
                            src={`https://i.ytimg.com/vi/${parsedYoutubeId}/hqdefault.jpg`}
                            alt="유튜브 썸네일 미리보기"
                            className="max-h-44 w-full object-cover opacity-95"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Reference Link URL */}
                <div>
                  <label
                    htmlFor="upload-slot-link"
                    className="mb-1 flex items-center gap-1 text-xs font-semibold text-neutral-700"
                  >
                    <Link2 className="h-3.5 w-3.5 text-neutral-400" aria-hidden="true" />
                    <span>연결 링크 URL (선택 · 원문 또는 참고 페이지)</span>
                  </label>
                  <input
                    id="upload-slot-link"
                    type="url"
                    maxLength={1024}
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                    placeholder="https://hnewschart.com/..."
                    className="min-h-[40px] w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm text-neutral-900 focus:border-[#1A73E8] focus:outline-none"
                  />
                </div>

                {/* Mandatory IP Protection Confirmation */}
                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs leading-relaxed text-emerald-950">
                  <input
                    type="checkbox"
                    checked={rightsConfirmed}
                    onChange={(e) => setRightsConfirmed(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-emerald-400 text-[#1A73E8] focus:ring-[#1A73E8]"
                  />
                  <span>
                    <strong className="inline-flex items-center gap-1 font-bold text-emerald-900">
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      지적재산권 보호 확인 (필수)
                    </strong>
                    <br />본 슬롯의 글·이미지·영상은 자체 제작물이거나 정당한 이용 허락을 확보한 자료이며, 타 언론사 기사 본문·보도사진 등 타인의 저작권·초상권을 무단 복제·게시하지 않음을 확인합니다.
                  </span>
                </label>

                {errorMsg && (
                  <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {successMsg && (
                  <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-medium text-emerald-800">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{successMsg}</span>
                  </div>
                )}

                {/* Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  {currentSlotRecord ? (
                    <button
                      type="button"
                      disabled={isDeleting || isSaving}
                      onClick={() => void handleDeleteSlot()}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {isDeleting
                          ? '삭제 중...'
                          : `${selectedSlot}번 슬롯 비우기`}
                      </span>
                    </button>
                  ) : (
                    <span className="text-[11px] text-neutral-400">
                      빈 슬롯 · 저장 시 즉시 반영됩니다.
                    </span>
                  )}

                  <div className="flex items-center gap-2">
                    {linkUrl.trim() && /^https?:\/\//i.test(linkUrl.trim()) && (
                      <a
                        href={linkUrl.trim()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
                      >
                        <span>링크 확인</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    )}
                    <button
                      type="submit"
                      disabled={isSaving || isUploadingFile || !rightsConfirmed}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[#1A73E8] px-5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#1557B0] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <span>
                        {isSaving
                          ? '저장 중...'
                          : `${String(selectedSlot).padStart(2, '0')}번 슬롯 저장·업데이트`}
                      </span>
                    </button>
                  </div>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
