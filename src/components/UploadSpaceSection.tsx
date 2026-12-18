import { useEffect, useState } from 'react';
import {
  Download,
  ExternalLink,
  FileText,
  Film,
  Globe,
  Layers,
  MousePointerClick,
  Music,
  Play,
  PlusCircle,
  ShieldCheck,
  X,
  Youtube,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { DEFAULT_UPLOAD_SLOT_1 } from '../data/uploadSpaceDefaults';
import {
  FirestoreUploadSlot,
  fetchPublishedUploadSlots,
} from '../lib/firebase';
import { SupportedLanguage } from '../lib/i18n';

interface UploadSpaceSectionProps {
  refreshKey: number;
  onOpenManager: (slotNumber?: number) => void;
  slots?: FirestoreUploadSlot[];
  isLoading?: boolean;
  onSelectSlot?: (slot: FirestoreUploadSlot) => void;
}

const SECTION_COPY: Record<
  SupportedLanguage,
  {
    boardLabel: string;
    heading: string;
    verifiedBadge: string;
    manageButton: string;
    emptyTitle: string;
    emptyHint: string;
    editSlotShort: (n: string) => string;
    closeDetailAria: string;
    updatedPrefix: string;
    detailSubtitle: string;
    editThisSlot: (n: string) => string;
    footerLabel: string;
    openYoutube: string;
    openLink: string;
    openInNewTab: string;
    downloadFile: string;
  }
> = {
  ko: {
    boardLabel: 'H뉴스차트 업로드 스페이스 · 1~10번 보드',
    heading: '에디터 직접 업로드 콘텐츠',
    verifiedBadge: '자체 제작 · 권리 확인',
    manageButton: '1~10번 업로드 관리',
    emptyTitle: '아직 공개된 업로드 슬롯이 없습니다.',
    emptyHint:
      '우측 상단 1~10번 업로드 관리 버튼을 눌러 직접 작성한 콘텐츠나 권리 확보 자료를 1~10번 슬롯에 등록해 보세요.',
    editSlotShort: (n) => `${n}번 슬롯 수정`,
    closeDetailAria: '상세 창 닫기',
    updatedPrefix: '업데이트',
    detailSubtitle: '자체 제작·권리 확인 콘텐츠',
    editThisSlot: (n) => `이 슬롯(${n}번) 수정하기`,
    footerLabel: 'H뉴스차트 업로드 스페이스',
    openYoutube: '유튜브에서 보기',
    openLink: '관련 페이지 이동',
    openInNewTab: '새 창에서 보기',
    downloadFile: '파일 다운로드',
  },
  en: {
    boardLabel: 'HNewsChart Upload Space · Slots 1–10',
    heading: 'Editor Direct Uploads',
    verifiedBadge: 'Original · Rights Cleared',
    manageButton: 'Manage Slots 1–10',
    emptyTitle: 'No published upload slots yet.',
    emptyHint:
      'Click Manage Slots 1–10 above to publish original editor content or rights-cleared media.',
    editSlotShort: (n) => `Edit Slot #${n}`,
    closeDetailAria: 'Close detail modal',
    updatedPrefix: 'Updated',
    detailSubtitle: 'Original · Rights-cleared content',
    editThisSlot: (n) => `Edit Slot #${n}`,
    footerLabel: 'HNewsChart Upload Space',
    openYoutube: 'Watch on YouTube',
    openLink: 'Open Link',
    openInNewTab: 'Open File',
    downloadFile: 'Download File',
  },
  ja: {
    boardLabel: 'Hニュースチャート アップロードスペース · 1~10番ボード',
    heading: 'エディター直接アップロード',
    verifiedBadge: '独自制作・権利確認済み',
    manageButton: '1~10番スロット管理',
    emptyTitle: '公開中のアップロードスロットはまだありません。',
    emptyHint:
      '右上の「1~10番スロット管理」からオリジナルコンテンツを登録できます。',
    editSlotShort: (n) => `${n}番スロット編集`,
    closeDetailAria: '詳細を閉じる',
    updatedPrefix: '更新',
    detailSubtitle: '独自制作・権利確認済みコンテンツ',
    editThisSlot: (n) => `このスロット(${n}番)を編集`,
    footerLabel: 'H뉴스차트 アップロードスペース',
    openYoutube: 'YouTubeで視聴',
    openLink: '関連ページへ',
    openInNewTab: '新しいタブで開く',
    downloadFile: 'ダウンロード',
  },
  zh: {
    boardLabel: 'H新闻榜 上传空间 · 1~10号展位',
    heading: '编辑直传精选内容',
    verifiedBadge: '原创制作 · 版权确认',
    manageButton: '管理 1~10 号展位',
    emptyTitle: '暂无已发布的直传内容。',
    emptyHint: '点击右上角“管理 1~10 号展位”即可发布原创或已获授权的内容。',
    editSlotShort: (n) => `编辑第 ${n} 号位`,
    closeDetailAria: '关闭详情',
    updatedPrefix: '更新于',
    detailSubtitle: '原创·版权确认内容',
    editThisSlot: (n) => `编辑第 ${n} 号位`,
    footerLabel: 'H新闻榜上传空间',
    openYoutube: '前往 YouTube 观看',
    openLink: '打开相关页面',
    openInNewTab: '在新标签页打开',
    downloadFile: '下载文件',
  },
  de: {
    boardLabel: 'HNewsChart Upload-Bereich · Plätze 1–10',
    heading: 'Direkt-Uploads der Redaktion',
    verifiedBadge: 'Eigenproduktion · Rechte geklärt',
    manageButton: 'Plätze 1–10 verwalten',
    emptyTitle: 'Noch keine veröffentlichten Upload-Plätze.',
    emptyHint:
      'Klicken Sie oben auf „Plätze 1–10 verwalten“, um eigene Inhalte zu veröffentlichen.',
    editSlotShort: (n) => `Platz #${n} bearbeiten`,
    closeDetailAria: 'Detailansicht schließen',
    updatedPrefix: 'Aktualisiert',
    detailSubtitle: 'Eigenproduktion · Rechte geklärt',
    editThisSlot: (n) => `Platz #${n} bearbeiten`,
    footerLabel: 'HNewsChart Upload-Bereich',
    openYoutube: 'Auf YouTube ansehen',
    openLink: 'Link öffnen',
    openInNewTab: 'Datei öffnen',
    downloadFile: 'Herunterladen',
  },
  es: {
    boardLabel: 'Espacio de Carga HNewsChart · Espacios 1–10',
    heading: 'Publicaciones Directas del Editor',
    verifiedBadge: 'Original · Derechos Verificados',
    manageButton: 'Gestionar Espacios 1–10',
    emptyTitle: 'Aún no hay espacios publicados.',
    emptyHint:
      'Haz clic en Gestionar Espacios 1–10 arriba para publicar contenido original.',
    editSlotShort: (n) => `Editar espacio #${n}`,
    closeDetailAria: 'Cerrar detalle',
    updatedPrefix: 'Actualizado',
    detailSubtitle: 'Contenido original · derechos verificados',
    editThisSlot: (n) => `Editar espacio #${n}`,
    footerLabel: 'Espacio de Carga HNewsChart',
    openYoutube: 'Ver en YouTube',
    openLink: 'Abrir enlace',
    openInNewTab: 'Abrir archivo',
    downloadFile: 'Descargar archivo',
  },
  fr: {
    boardLabel: 'Espace Éditeur HNewsChart · Emplacements 1–10',
    heading: 'Publications Directes de la Rédaction',
    verifiedBadge: 'Original · Droits Vérifiés',
    manageButton: 'Gérer les emplacements 1–10',
    emptyTitle: 'Aucun emplacement publié pour le moment.',
    emptyHint:
      'Cliquez sur Gérer les emplacements 1–10 ci-dessus pour publier du contenu original.',
    editSlotShort: (n) => `Modifier l’emplacement #${n}`,
    closeDetailAria: 'Fermer les détails',
    updatedPrefix: 'Mis à jour',
    detailSubtitle: 'Contenu original · droits vérifiés',
    editThisSlot: (n) => `Modifier l’emplacement #${n}`,
    footerLabel: 'Espace Éditeur HNewsChart',
    openYoutube: 'Regarder sur YouTube',
    openLink: 'Ouvrir le lien',
    openInNewTab: 'Ouvrir le fichier',
    downloadFile: 'Télécharger',
  },
  vi: {
    boardLabel: 'Không gian tải lên HNewsChart · Ô 1–10',
    heading: 'Nội dung biên tập viên đăng trực tiếp',
    verifiedBadge: 'Tự sản xuất · Đã xác minh bản quyền',
    manageButton: 'Quản lý ô 1–10',
    emptyTitle: 'Chưa có nội dung nào được xuất bản.',
    emptyHint:
      'Nhấn Quản lý ô 1–10 ở trên để đăng nội dung tự sản xuất hoặc đã có bản quyền.',
    editSlotShort: (n) => `Chỉnh sửa ô #${n}`,
    closeDetailAria: 'Đóng chi tiết',
    updatedPrefix: 'Cập nhật',
    detailSubtitle: 'Nội dung tự sản xuất · Đã xác minh bản quyền',
    editThisSlot: (n) => `Chỉnh sửa ô #${n}`,
    footerLabel: 'Không gian tải lên HNewsChart',
    openYoutube: 'Xem trên YouTube',
    openLink: 'Mở liên kết',
    openInNewTab: 'Mở tệp',
    downloadFile: 'Tải xuống',
  },
};

function formatDateLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}.${mm}.${dd}`;
}

function formatFileSize(bytes?: number): string {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getFileExtensionLabel(fileName?: string, mimeType?: string): string {
  const nameMatch = (fileName || '').match(/\.([a-zA-Z0-9]{1,8})$/);
  if (nameMatch) return nameMatch[1].toUpperCase();
  const cleanMime = (mimeType || '').split(';')[0].trim().toLowerCase();
  if (cleanMime === 'application/pdf') return 'PDF';
  if (cleanMime.startsWith('video/')) return 'VIDEO';
  if (cleanMime.startsWith('audio/')) return 'AUDIO';
  if (cleanMime.startsWith('image/')) return 'IMAGE';
  return 'FILE';
}

function isUploadSpaceVideo(slot: FirestoreUploadSlot): boolean {
  if (slot.mediaType !== 'file' || !slot.fileUrl) return false;
  return (
    slot.fileMimeType.startsWith('video/') ||
    /\.(mp4|m4v|webm|mov)$/i.test(slot.fileName || slot.fileUrl)
  );
}

function isUploadSpaceAudio(slot: FirestoreUploadSlot): boolean {
  if (slot.mediaType !== 'file' || !slot.fileUrl) return false;
  return (
    slot.fileMimeType.startsWith('audio/') ||
    /\.(mp3|wav|m4a|ogg)$/i.test(slot.fileName || slot.fileUrl)
  );
}

function isUploadSpacePdf(slot: FirestoreUploadSlot): boolean {
  if (slot.mediaType !== 'file' || !slot.fileUrl) return false;
  return (
    slot.fileMimeType === 'application/pdf' ||
    /\.pdf$/i.test(slot.fileName || slot.fileUrl)
  );
}

function isUploadSpaceImage(slot: FirestoreUploadSlot): boolean {
  if ((slot.mediaType === 'image' || slot.mediaType === 'embed') && Boolean(slot.imageUrl)) {
    return true;
  }
  if (slot.mediaType === 'file' && Boolean(slot.fileUrl || slot.imageUrl)) {
    return (
      slot.fileMimeType.startsWith('image/') ||
      /\.(png|jpe?g|webp|gif)$/i.test(slot.fileName || slot.fileUrl || slot.imageUrl)
    );
  }
  return false;
}

function buildDownloadUrl(fileUrl: string, fileName?: string): string {
  if (!fileUrl) return '';
  if (fileUrl.startsWith('/api/upload-space/media/')) {
    const sep = fileUrl.includes('?') ? '&' : '?';
    return `${fileUrl}${sep}download=1&name=${encodeURIComponent(fileName || 'download')}`;
  }
  return fileUrl;
}

export function usePublishedUploadSlots(refreshKey: number): {
  slots: FirestoreUploadSlot[];
  isLoading: boolean;
} {
  const [slots, setSlots] = useState<FirestoreUploadSlot[]>([]);
  const [isLoading, setIsLoading] = useState(() => refreshKey >= 0);

  useEffect(() => {
    if (refreshKey < 0) {
      setIsLoading(false);
      return;
    }
    let cancelled = false;
    setIsLoading(true);
    Promise.all([
      fetchPublishedUploadSlots(),
      fetch('/api/upload-space/default-state')
        .then((r) => (r.ok ? r.json() : { defaultSlot1Dismissed: false }))
        .catch(() => ({ defaultSlot1Dismissed: false })),
    ])
      .then(([list, stateData]) => {
        if (!cancelled) {
          const dismissed = Boolean(
            (stateData as { defaultSlot1Dismissed?: unknown })
              ?.defaultSlot1Dismissed
          );
          const merged =
            !dismissed && !list.some((s) => s.slotNumber === 1)
              ? [DEFAULT_UPLOAD_SLOT_1, ...list]
              : list;
          setSlots(merged);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  return { slots, isLoading };
}

interface UploadSpaceSlot2BannerProps {
  slot: FirestoreUploadSlot | null;
  isLoading: boolean;
  onSelectSlot: (slot: FirestoreUploadSlot) => void;
  onOpenManager: (slotNumber: number) => void;
}

export function UploadSpaceSlot2Banner({
  slot,
  isLoading,
  onSelectSlot,
  onOpenManager,
}: UploadSpaceSlot2BannerProps) {
  const { isAdmin } = useAuth();
  const { lang } = useLanguage();
  const copy = SECTION_COPY[lang];
  const [thumbFailed, setThumbFailed] = useState(false);

  useEffect(() => {
    setThumbFailed(false);
  }, [slot?.id, slot?.imageUrl, slot?.fileUrl, slot?.youtubeId]);

  if (isLoading && !slot) {
    if (!isAdmin) return null;
    return (
      <div className="border-b border-neutral-200/80 bg-[#F8F9FA]">
        <div className="mx-auto w-full max-w-[1200px] px-4 py-2.5 sm:px-6">
          <div className="h-[74px] animate-pulse rounded-xl border border-neutral-200 bg-white" />
        </div>
      </div>
    );
  }

  if (!slot) {
    if (!isAdmin) return null;
    return (
      <div className="border-b border-neutral-200/80 bg-[#F8F9FA]">
        <div className="mx-auto w-full max-w-[1200px] px-4 py-2.5 sm:px-6">
          <div className="flex h-[76px] items-center justify-between gap-3 rounded-xl border border-dashed border-neutral-300 bg-white px-3.5 py-2 sm:h-[78px]">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-[56px] w-[156px] shrink-0 items-center justify-center gap-2.5 rounded-lg border border-neutral-200 bg-gradient-to-br from-white via-[#F8FAFC] to-[#EEF4FF] sm:w-[196px]">
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1A73E8] text-lg font-black text-white shadow-sm sm:h-10 sm:w-10 sm:text-xl"
                  aria-hidden="true"
                >
                  H
                </span>
                <span className="text-[16px] font-extrabold tracking-tight text-neutral-900 sm:text-lg">
                  뉴스차트
                </span>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-neutral-500">
                  <span className="font-bold text-[#1A73E8] tabular-nums">#02</span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">
                    {lang === 'ko'
                      ? '업로드 스페이스 2번 슬롯'
                      : 'Upload Space Slot #02'}
                  </span>
                </div>
                <p className="truncate text-[13px] font-bold text-neutral-800">
                  {lang === 'ko'
                    ? '2번 슬롯이 비어 있습니다. 검색창 아래 고정 노출할 콘텐츠를 등록해 보세요.'
                    : 'Slot #02 is empty. Add content to pin right below the search bar.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onOpenManager(2)}
              className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1A73E8] px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#1557B0] focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
            >
              <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{lang === 'ko' ? '2번 슬롯 등록' : 'Add Slot #02'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isSlotImg = isUploadSpaceImage(slot);
  const isSlotVideo = isUploadSpaceVideo(slot);
  const isSlotAudio = isUploadSpaceAudio(slot);
  const isFileNonImage =
    slot.mediaType === 'file' && Boolean(slot.fileUrl) && !isSlotImg;
  const hasThumbnail =
    !thumbFailed &&
    (isSlotImg || (slot.mediaType === 'youtube' && Boolean(slot.youtubeId)));
  const thumbSrc =
    slot.mediaType === 'youtube'
      ? `https://i.ytimg.com/vi/${slot.youtubeId}/hqdefault.jpg`
      : slot.imageUrl || slot.fileUrl;
  const showBrandCover =
    slot.mediaType !== 'youtube' && !isSlotVideo;

  return (
    <div className="border-b border-neutral-200/80 bg-[#F8F9FA]">
      <div className="mx-auto w-full max-w-[1200px] px-4 py-2.5 sm:px-6">
        <article
          onClick={() => onSelectSlot(slot)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelectSlot(slot);
            }
          }}
          tabIndex={0}
          role="button"
          className="group flex h-[76px] w-full cursor-pointer items-stretch overflow-hidden rounded-xl border border-neutral-200 bg-white transition-all duration-150 hover:border-[#4285F4] hover:shadow-[0_4px_14px_rgba(17,24,39,0.06)] focus-visible:outline-2 focus-visible:outline-[#1A73E8] sm:h-[78px]"
        >
          {/* Compact Left Media / Brand Cover sized to match Market Indices slot card height */}
          {showBrandCover ? (
            <div className="relative flex w-[156px] shrink-0 items-center justify-center border-r border-neutral-100 bg-gradient-to-br from-white via-[#F8FAFC] to-[#EEF4FF] px-3 sm:w-[196px]">
              <div className="flex items-center gap-2.5 transition-transform duration-200 group-hover:scale-[1.03]">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1A73E8] text-xl font-black text-white shadow-sm sm:h-11 sm:w-11 sm:text-[22px]"
                  aria-hidden="true"
                >
                  H
                </span>
                <span className="text-[17px] font-extrabold tracking-tight text-neutral-900 sm:text-[19px]">
                  뉴스차트
                </span>
              </div>
              <span className="absolute top-1.5 left-1.5 rounded bg-neutral-900/80 px-1.5 py-0.5 text-[9px] font-bold text-white tabular-nums">
                #02
              </span>
            </div>
          ) : hasThumbnail ? (
            <div className="relative h-full w-[156px] shrink-0 overflow-hidden border-r border-neutral-100 bg-neutral-100 sm:w-[196px]">
              <img
                src={thumbSrc}
                alt={slot.title}
                onError={() => setThumbFailed(true)}
                className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
              />
              {slot.mediaType === 'youtube' && (
                <span className="absolute right-1.5 bottom-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/75 text-white">
                  <Play className="ml-0.5 h-3 w-3 fill-current" aria-hidden="true" />
                </span>
              )}
              <span className="absolute top-1.5 left-1.5 rounded bg-neutral-900/80 px-1.5 py-0.5 text-[9px] font-bold text-white tabular-nums">
                #02
              </span>
            </div>
          ) : isFileNonImage ? (
            <div className="relative flex w-[132px] shrink-0 items-center justify-center border-r border-neutral-100 bg-gradient-to-br from-slate-100 via-[#E8F0FE]/60 to-slate-50 px-2 sm:w-[164px]">
              <div className="flex items-center gap-1.5 text-[#1A73E8]">
                {isSlotVideo ? (
                  <Film className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : isSlotAudio ? (
                  <Music className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span className="text-[11px] font-bold">
                  {getFileExtensionLabel(
                    slot.fileName || slot.fileUrl,
                    slot.fileMimeType
                  )}
                </span>
              </div>
              <span className="absolute top-1.5 left-1.5 rounded bg-neutral-900/80 px-1.5 py-0.5 text-[9px] font-bold text-white tabular-nums">
                #02
              </span>
            </div>
          ) : null}

          {/* Center 3-line Content matching MarketIndicesBar density */}
          <div className="flex min-w-0 flex-1 flex-col justify-center px-3.5 py-2 sm:px-4">
            <div className="flex items-center gap-1.5 text-[11px] text-neutral-500">
              <span className="truncate font-semibold text-neutral-700">
                {slot.category} · {slot.author}
              </span>
              <span aria-hidden="true" className="hidden text-neutral-300 sm:inline">
                ·
              </span>
              <span className="hidden shrink-0 text-neutral-400 tabular-nums sm:inline">
                {formatDateLabel(slot.updatedAt)}
              </span>
            </div>

            <h2 className="mt-0.5 truncate text-[13px] font-bold leading-snug text-neutral-900 transition-colors group-hover:text-[#1A73E8] sm:text-sm">
              {slot.title}
            </h2>

            {slot.body && (
              <p className="mt-0.5 truncate text-[11px] text-neutral-500">
                {slot.body}
              </p>
            )}
          </div>

          {/* Right Click-Arrow Icon & Optional Admin Edit */}
          <div className="flex shrink-0 items-center gap-2 pr-3 sm:pr-4">
            {isAdmin && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenManager(2);
                }}
                className="hidden whitespace-nowrap rounded-md border border-neutral-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1A73E8] transition-colors hover:border-[#4285F4] hover:bg-[#E8F0FE]/50 sm:inline-flex"
              >
                {copy.editSlotShort('02')}
              </button>
            )}
            <span
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#1A73E8] text-white shadow-sm transition-transform duration-150 group-hover:scale-105"
              aria-hidden="true"
            >
              <MousePointerClick className="h-4 w-4" />
            </span>
          </div>
        </article>
      </div>
    </div>
  );
}

interface UploadSpaceDetailModalProps {
  activeSlot: FirestoreUploadSlot | null;
  onClose: () => void;
  onOpenManager: (slotNumber: number) => void;
}

export function UploadSpaceDetailModal({
  activeSlot,
  onClose,
  onOpenManager,
}: UploadSpaceDetailModalProps) {
  const { isAdmin } = useAuth();
  const { lang } = useLanguage();
  const copy = SECTION_COPY[lang];
  const [failedThumbIds, setFailedThumbIds] = useState<Record<string, boolean>>(
    {}
  );

  useEffect(() => {
    if (!activeSlot) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [activeSlot, onClose]);

  if (!activeSlot) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-neutral-950/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-slot-detail-title"
      onClick={onClose}
    >
      <div
        className={`flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl ${
          activeSlot.mediaType === 'embed' ? 'max-w-5xl' : 'max-w-2xl'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-3.5 sm:px-6">
          <div className="flex items-center gap-2 text-xs text-neutral-600">
            <span className="rounded bg-[#E8F0FE] px-2 py-0.5 font-bold text-[#1A73E8] tabular-nums">
              #{String(activeSlot.slotNumber).padStart(2, '0')}
            </span>
            <span className="font-semibold text-neutral-800">
              {activeSlot.category}
            </span>
            <span aria-hidden="true">·</span>
            <span>{activeSlot.author}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.closeDetailAria}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-6 sm:px-7">
          <h2
            id="upload-slot-detail-title"
            className="font-serif text-xl font-bold leading-snug text-neutral-900 sm:text-2xl"
          >
            {activeSlot.title}
          </h2>
          <p className="mt-2 text-xs text-neutral-400 tabular-nums">
            {copy.updatedPrefix} {formatDateLabel(activeSlot.updatedAt)} ·{' '}
            {copy.detailSubtitle}
          </p>

          {activeSlot.mediaType === 'embed' && activeSlot.linkUrl && (
            <div className="my-5 overflow-hidden rounded-xl border border-neutral-200 bg-neutral-950 shadow-inner">
              <div className="flex items-center justify-between border-b border-neutral-800 bg-neutral-900 px-3.5 py-2 text-[11px] text-neutral-300">
                <span className="flex items-center gap-1.5 truncate font-mono">
                  <Globe className="h-3.5 w-3.5 shrink-0 text-sky-400" aria-hidden="true" />
                  <span className="truncate">{activeSlot.linkUrl}</span>
                </span>
                <a
                  href={activeSlot.linkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 font-semibold text-sky-400 hover:underline"
                >
                  <span>{lang === 'ko' ? '새 창에서 크게 열기' : 'Open Fullscreen'}</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
              <iframe
                key={activeSlot.linkUrl}
                src={activeSlot.linkUrl}
                title={activeSlot.title}
                referrerPolicy="strict-origin-when-cross-origin"
                allow="camera; clipboard-read; clipboard-write; fullscreen"
                className="h-[62vh] min-h-[420px] w-full border-0 bg-neutral-950"
              />
            </div>
          )}

          {activeSlot.mediaType === 'youtube' && activeSlot.youtubeId && (
            <div className="my-5 aspect-video w-full overflow-hidden rounded-xl border border-neutral-200 bg-black">
              <iframe
                key={activeSlot.youtubeId}
                src={`https://www.youtube-nocookie.com/embed/${activeSlot.youtubeId}?rel=0&playsinline=1&cc_load_policy=0`}
                title={activeSlot.title}
                referrerPolicy="strict-origin-when-cross-origin"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full"
              />
            </div>
          )}

          {(activeSlot.mediaType === 'image' ||
            (activeSlot.mediaType === 'file' && isUploadSpaceImage(activeSlot))) &&
            (activeSlot.imageUrl || activeSlot.fileUrl) &&
            !failedThumbIds[`modal-${activeSlot.id}`] && (
              <div className="my-5 overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50">
                <img
                  src={activeSlot.imageUrl || activeSlot.fileUrl}
                  alt={activeSlot.title}
                  onError={() =>
                    setFailedThumbIds((prev) => ({
                      ...prev,
                      [`modal-${activeSlot.id}`]: true,
                    }))
                  }
                  className="max-h-[420px] w-full object-contain"
                />
              </div>
            )}

          {activeSlot.mediaType === 'file' && activeSlot.fileUrl && (
            <>
              {isUploadSpaceVideo(activeSlot) && (
                <div className="my-5 overflow-hidden rounded-xl border border-neutral-200 bg-black">
                  <video
                    key={activeSlot.fileUrl}
                    controls
                    playsInline
                    preload="metadata"
                    src={activeSlot.fileUrl}
                    className="max-h-[440px] w-full"
                  />
                </div>
              )}

              {isUploadSpaceAudio(activeSlot) && (
                <div className="my-5 rounded-xl border border-neutral-200 bg-neutral-50 p-4">
                  <audio
                    key={activeSlot.fileUrl}
                    controls
                    src={activeSlot.fileUrl}
                    className="w-full"
                  />
                </div>
              )}

              {isUploadSpacePdf(activeSlot) && (
                <div className="my-5 overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50">
                  <iframe
                    key={activeSlot.fileUrl}
                    src={activeSlot.fileUrl}
                    title={activeSlot.fileName || activeSlot.title}
                    className="h-[460px] w-full border-0 bg-neutral-50"
                  />
                </div>
              )}

              <div className="my-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E8F0FE] text-[#1A73E8]">
                    {isUploadSpaceVideo(activeSlot) ? (
                      <Film className="h-4 w-4" aria-hidden="true" />
                    ) : isUploadSpaceAudio(activeSlot) ? (
                      <Music className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <FileText className="h-4 w-4" aria-hidden="true" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-neutral-900">
                      {activeSlot.fileName || activeSlot.title}
                    </p>
                    <p className="text-[11px] text-neutral-500">
                      {[
                        getFileExtensionLabel(
                          activeSlot.fileName || activeSlot.fileUrl,
                          activeSlot.fileMimeType
                        ),
                        formatFileSize(activeSlot.fileSizeBytes),
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(isUploadSpaceImage(activeSlot) ||
                    isUploadSpaceVideo(activeSlot) ||
                    isUploadSpaceAudio(activeSlot) ||
                    isUploadSpacePdf(activeSlot)) && (
                    <a
                      href={activeSlot.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-100"
                    >
                      <span>{copy.openInNewTab}</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                  <a
                    href={buildDownloadUrl(
                      activeSlot.fileUrl,
                      activeSlot.fileName
                    )}
                    download={activeSlot.fileName || undefined}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-[#1A73E8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1557B0]"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{copy.downloadFile}</span>
                  </a>
                </div>
              </div>
            </>
          )}

          {activeSlot.body && (
            <div className="mt-4 whitespace-pre-line text-[15px] leading-[1.8] text-neutral-700">
              {activeSlot.body}
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 pt-4">
            {isAdmin ? (
              <button
                type="button"
                onClick={() => {
                  const num = activeSlot.slotNumber;
                  onClose();
                  onOpenManager(num);
                }}
                className="text-xs font-semibold text-[#1A73E8] hover:underline"
              >
                {copy.editThisSlot(
                  String(activeSlot.slotNumber).padStart(2, '0')
                )}
              </button>
            ) : (
              <span className="text-xs text-neutral-500">
                {copy.footerLabel}
              </span>
            )}

            <div className="flex flex-wrap items-center gap-2">
              {activeSlot.mediaType === 'youtube' &&
                activeSlot.youtubeId && (
                  <a
                    href={`https://www.youtube.com/watch?v=${activeSlot.youtubeId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3.5 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
                  >
                    <Youtube
                      className="h-4 w-4 text-red-600"
                      aria-hidden="true"
                    />
                    <span>{copy.openYoutube}</span>
                  </a>
                )}

              {activeSlot.linkUrl && (
                <a
                  href={activeSlot.linkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#1A73E8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1557B0]"
                >
                  <span>{copy.openLink}</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function UploadSpaceSection({
  refreshKey,
  onOpenManager,
  slots: controlledSlots,
  isLoading: controlledIsLoading,
  onSelectSlot,
}: UploadSpaceSectionProps) {
  const { isAdmin } = useAuth();
  const { lang } = useLanguage();
  const copy = SECTION_COPY[lang];
  const internalState = usePublishedUploadSlots(
    controlledSlots === undefined ? refreshKey : -1
  );
  const slots = controlledSlots ?? internalState.slots;
  const isLoading =
    controlledSlots !== undefined
      ? Boolean(controlledIsLoading)
      : internalState.isLoading;
  const [internalActiveSlot, setInternalActiveSlot] =
    useState<FirestoreUploadSlot | null>(null);
  const [failedThumbIds, setFailedThumbIds] = useState<Record<string, boolean>>(
    {}
  );

  const openSlotDetail = (slot: FirestoreUploadSlot) => {
    if (onSelectSlot) {
      onSelectSlot(slot);
    } else {
      setInternalActiveSlot(slot);
    }
  };

  useEffect(() => {
    setFailedThumbIds({});
  }, [slots]);

  if (!isLoading && slots.length === 0 && !isAdmin) {
    return null;
  }

  const gridColsClass =
    slots.length === 1
      ? 'grid-cols-1'
      : slots.length === 2
        ? 'grid-cols-1 sm:grid-cols-2'
        : slots.length === 3
          ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
          : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';

  const isSingleFeatured = slots.length === 1;

  return (
    <>
      <section
        aria-label={copy.heading}
        className="mt-10 rounded-2xl border border-neutral-200 bg-white p-5 sm:p-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1A73E8]">
              <Layers className="h-4 w-4" aria-hidden="true" />
              <span>{copy.boardLabel}</span>
            </div>
            <h2 className="mt-1 font-serif text-lg font-bold text-neutral-900 sm:text-xl">
              {copy.heading}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.verifiedBadge}</span>
            </span>

            {isAdmin && (
              <button
                type="button"
                onClick={() => onOpenManager(1)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#1A73E8] px-3.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#1557B0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A73E8]"
              >
                <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copy.manageButton}</span>
              </button>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 gap-4 pt-5 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-36 animate-pulse rounded-xl border border-neutral-100 bg-neutral-50"
              />
            ))}
          </div>
        ) : slots.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <p className="text-sm font-semibold text-neutral-700">
              {copy.emptyTitle}
            </p>
            <p className="mt-1 text-xs text-neutral-500">{copy.emptyHint}</p>
          </div>
        ) : (
          <div className={`mt-5 grid gap-4 ${gridColsClass}`}>
            {slots.map((slot) => {
              const isEmbed = slot.mediaType === 'embed' && Boolean(slot.linkUrl);
              const isSlotImg = isUploadSpaceImage(slot);
              const isSlotVideo = isUploadSpaceVideo(slot);
              const isSlotAudio = isUploadSpaceAudio(slot);
              const isFileNonImage =
                slot.mediaType === 'file' && Boolean(slot.fileUrl) && !isSlotImg;
              const hasThumbnail =
                !failedThumbIds[slot.id] &&
                (isSlotImg || (slot.mediaType === 'youtube' && Boolean(slot.youtubeId)));

              const thumbSrc =
                slot.mediaType === 'youtube'
                  ? `https://i.ytimg.com/vi/${slot.youtubeId}/hqdefault.jpg`
                  : slot.imageUrl || slot.fileUrl;
              const fileExtLabel = getFileExtensionLabel(
                slot.fileName || slot.fileUrl,
                slot.fileMimeType
              );

              const isSlot2BrandCover =
                slot.slotNumber === 2 &&
                slot.mediaType !== 'youtube' &&
                !isSlotVideo;

              return (
                <article
                  key={slot.id}
                  onClick={() => openSlotDetail(slot)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openSlotDetail(slot);
                    }
                  }}
                  tabIndex={0}
                  role="button"
                  className={`group flex cursor-pointer overflow-hidden rounded-xl border border-neutral-200 bg-white transition-all duration-150 hover:border-[#4285F4] hover:shadow-[0_6px_20px_rgba(17,24,39,0.06)] focus-visible:outline-2 focus-visible:outline-[#1A73E8] ${
                    isSingleFeatured &&
                    (hasThumbnail || isEmbed || isFileNonImage || isSlot2BrandCover)
                      ? 'flex-col sm:flex-row'
                      : 'flex-col'
                  }`}
                >
                  {isSlot2BrandCover ? (
                    <div
                      className={`relative flex aspect-[16/9] items-center justify-center overflow-hidden bg-gradient-to-br from-white via-[#F8FAFC] to-[#EEF4FF] px-4 ${
                        isSingleFeatured
                          ? 'w-full border-b border-neutral-100 sm:w-[320px] sm:shrink-0 sm:border-r sm:border-b-0'
                          : 'w-full border-b border-neutral-100'
                      }`}
                    >
                      <div className="flex items-center gap-3 transition-transform duration-300 group-hover:scale-[1.03]">
                        <span
                          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#1A73E8] text-2xl font-black text-white shadow-sm sm:h-14 sm:w-14 sm:text-[28px]"
                          aria-hidden="true"
                        >
                          H
                        </span>
                        <span className="text-2xl font-extrabold tracking-tight text-neutral-900 sm:text-[28px]">
                          뉴스차트
                        </span>
                      </div>

                      <span
                        className="absolute right-2.5 bottom-2.5 inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#1A73E8] text-white shadow transition-transform duration-150 group-hover:scale-105"
                        aria-hidden="true"
                      >
                        <MousePointerClick className="h-4 w-4" />
                      </span>
                      <span className="absolute top-2.5 left-2.5 rounded bg-neutral-900/80 px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                        #{String(slot.slotNumber).padStart(2, '0')}
                      </span>
                    </div>
                  ) : hasThumbnail || isEmbed || isFileNonImage ? (
                    <div
                      className={`relative aspect-[16/9] overflow-hidden ${
                        isEmbed
                          ? 'flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-[#1e293b]'
                          : isFileNonImage
                            ? 'flex items-center justify-center bg-gradient-to-br from-slate-100 via-[#E8F0FE]/60 to-slate-50 px-4'
                            : 'bg-neutral-100'
                      } ${
                        isSingleFeatured
                          ? 'w-full border-b border-neutral-100 sm:w-[320px] sm:shrink-0 sm:border-r sm:border-b-0'
                          : 'w-full border-b border-neutral-100'
                      }`}
                    >
                      {hasThumbnail ? (
                        <img
                          src={thumbSrc}
                          alt={slot.title}
                          loading="lazy"
                          onError={() =>
                            setFailedThumbIds((prev) => ({
                              ...prev,
                              [slot.id]: true,
                            }))
                          }
                          className={
                            isEmbed
                              ? 'h-24 w-24 rounded-2xl object-contain shadow-lg ring-1 ring-white/15 transition-transform duration-300 group-hover:scale-105'
                              : 'h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]'
                          }
                        />
                      ) : isEmbed ? (
                        <div className="flex flex-col items-center gap-1.5 text-slate-200">
                          <Globe className="h-9 w-9 text-sky-400" aria-hidden="true" />
                          <span className="max-w-[220px] truncate text-[11px] font-medium text-slate-300">
                            {slot.linkUrl.replace(/^https?:\/\//i, '')}
                          </span>
                        </div>
                      ) : (
                        <div className="flex max-w-full flex-col items-center gap-2 text-center">
                          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#1A73E8] shadow-sm ring-1 ring-[#4285F4]/25">
                            {isSlotVideo ? (
                              <Film className="h-5 w-5" aria-hidden="true" />
                            ) : isSlotAudio ? (
                              <Music className="h-5 w-5" aria-hidden="true" />
                            ) : (
                              <FileText className="h-5 w-5" aria-hidden="true" />
                            )}
                          </div>
                          <div className="max-w-[240px] space-y-0.5">
                            <p className="truncate text-xs font-bold text-neutral-800">
                              {slot.fileName || slot.title}
                            </p>
                            <p className="text-[11px] font-semibold text-[#1A73E8]">
                              {[fileExtLabel, formatFileSize(slot.fileSizeBytes)]
                                .filter(Boolean)
                                .join(' · ')}
                            </p>
                          </div>
                        </div>
                      )}
                      {slot.mediaType === 'youtube' && (
                        <span className="absolute right-2.5 bottom-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-black/75 text-white">
                          <Play
                            className="ml-0.5 h-3.5 w-3.5 fill-current"
                            aria-hidden="true"
                          />
                        </span>
                      )}
                      {isSlotVideo && (
                        <span className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-md bg-neutral-900/80 px-2 py-1 text-[11px] font-bold text-white">
                          <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                          <span>VIDEO</span>
                        </span>
                      )}
                      {isEmbed &&
                        (slot.slotNumber === 2 ? (
                          <span
                            className="absolute right-2.5 bottom-2.5 inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#1A73E8] text-white shadow transition-transform duration-150 group-hover:scale-105"
                            aria-hidden="true"
                          >
                            <MousePointerClick className="h-4 w-4" />
                          </span>
                        ) : (
                          <span className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-md bg-[#1A73E8] px-2 py-1 text-[11px] font-bold text-white shadow">
                            <Globe className="h-3 w-3" aria-hidden="true" />
                            <span>
                              {lang === 'ko' ? '앱 실행' : 'Launch App'}
                            </span>
                          </span>
                        ))}
                      <span className="absolute top-2.5 left-2.5 rounded bg-neutral-900/80 px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                        #{String(slot.slotNumber).padStart(2, '0')}
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between border-b border-neutral-100 bg-neutral-50/70 px-4 py-2.5">
                      <span className="text-xs font-bold text-[#1A73E8] tabular-nums">
                        #{String(slot.slotNumber).padStart(2, '0')}
                      </span>
                      <span className="text-[11px] font-medium text-neutral-500">
                        {slot.category}
                      </span>
                    </div>
                  )}

                  <div className="flex flex-1 flex-col p-4 sm:p-5">
                    <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] text-neutral-500">
                      <span className="truncate font-semibold text-neutral-700">
                        {slot.category} · {slot.author}
                      </span>
                      <span className="shrink-0 tabular-nums text-neutral-400">
                        {formatDateLabel(slot.updatedAt)}
                      </span>
                    </div>

                    <h3
                      className={`font-bold leading-snug text-neutral-900 transition-colors group-hover:text-[#1A73E8] ${
                        isSingleFeatured
                          ? 'text-base sm:text-lg'
                          : 'line-clamp-2 text-[15px]'
                      }`}
                    >
                      {slot.title}
                    </h3>

                    {slot.body && (
                      <p
                        className={`mt-1.5 leading-relaxed text-neutral-600 ${
                          isSingleFeatured
                            ? 'line-clamp-3 text-sm'
                            : 'line-clamp-2 text-xs'
                        }`}
                      >
                        {slot.body}
                      </p>
                    )}

                    {slot.mediaType === 'file' && slot.fileName && (
                      <div className="mt-2.5 inline-flex max-w-full items-center gap-1.5 self-start rounded-md border border-neutral-200 bg-neutral-50 px-2 py-1 text-[11px] text-neutral-600">
                        <Download className="h-3 w-3 shrink-0 text-[#1A73E8]" aria-hidden="true" />
                        <span className="truncate">{slot.fileName}</span>
                        {slot.fileSizeBytes > 0 && (
                          <span className="shrink-0 text-neutral-400 tabular-nums">
                            ({formatFileSize(slot.fileSizeBytes)})
                          </span>
                        )}
                      </div>
                    )}

                    {isAdmin && (
                      <div className="mt-auto pt-3">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenManager(slot.slotNumber);
                          }}
                          className="text-[11px] font-semibold text-[#1A73E8] hover:underline"
                        >
                          {copy.editSlotShort(
                            String(slot.slotNumber).padStart(2, '0')
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {!onSelectSlot && (
        <UploadSpaceDetailModal
          activeSlot={internalActiveSlot}
          onClose={() => setInternalActiveSlot(null)}
          onOpenManager={(slotNum) => onOpenManager(slotNum)}
        />
      )}
    </>
  );
}
