import { useEffect, useState } from 'react';
import { Check, Copy, Link2, Share2, X } from 'lucide-react';
import {
  KakaoSharePayload,
  canUseNativeShare,
  formatKakaoMessageText,
  getConfiguredKakaoKey,
  triggerKakaoSdkShare,
} from '../lib/kakaoShare';

interface KakaoShareModalProps {
  payload: KakaoSharePayload | null;
  onClose: () => void;
}

export function KakaoBadgeIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 3C6.477 3 2 6.463 2 10.736c0 2.742 1.819 5.15 4.557 6.517-.2.746-.726 2.707-.83 3.128-.128.519.19.512.4.372.165-.11 2.619-1.778 3.681-2.502.712.104 1.445.16 2.192.16 5.523 0 10-3.463 10-7.675C22 6.463 17.523 3 12 3z" />
    </svg>
  );
}

export function KakaoShareModal({ payload, onClose }: KakaoShareModalProps) {
  const [copiedMode, setCopiedMode] = useState<'message' | 'url' | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLaunchingSdk, setIsLaunchingSdk] = useState(false);

  const hasKakaoKey = Boolean(getConfiguredKakaoKey());
  const nativeShareAvailable = canUseNativeShare();

  useEffect(() => {
    if (!payload) return;
    setCopiedMode(null);
    setStatusMessage(null);
    setErrorMessage(null);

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
  }, [payload, onClose]);

  if (!payload) return null;

  const copyText = async (text: string, mode: 'message' | 'url') => {
    setErrorMessage(null);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMode(mode);
      setStatusMessage(
        mode === 'message'
          ? '공유 메시지와 링크를 복사했습니다. 카카오톡 채팅창에 붙여넣기(Ctrl+V) 하세요.'
          : '페이지 주소를 복사했습니다. 카카오톡 채팅창에 붙여넣기 하세요.'
      );
    } catch {
      try {
        const area = document.createElement('textarea');
        area.value = text;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        document.execCommand('copy');
        document.body.removeChild(area);
        setCopiedMode(mode);
        setStatusMessage(
          mode === 'message'
            ? '공유 메시지와 링크를 복사했습니다. 카카오톡 채팅창에 붙여넣기 하세요.'
            : '페이지 주소를 복사했습니다.'
        );
      } catch {
        setErrorMessage('클립보드 복사에 실패했습니다. 아래 주소를 직접 선택해 복사해 주세요.');
      }
    }
  };

  const handleKakaoSdkClick = async () => {
    setErrorMessage(null);
    setStatusMessage(null);
    setIsLaunchingSdk(true);
    try {
      const ok = await triggerKakaoSdkShare(payload);
      if (!ok) {
        setErrorMessage(
          '카카오톡 SDK 실행에 실패했습니다. 아래 메시지 복사로 카카오톡에 바로 공유해 주세요.'
        );
      }
    } catch {
      setErrorMessage(
        '카카오톡 공유 창을 열지 못했습니다. 아래 메시지 복사를 이용해 주세요.'
      );
    } finally {
      setIsLaunchingSdk(false);
    }
  };

  const handleNativeShare = async () => {
    if (!nativeShareAvailable) return;
    setErrorMessage(null);
    try {
      await navigator.share({
        title: payload.title,
        text: formatKakaoMessageText(payload),
        url: payload.url,
      });
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setErrorMessage('모바일 공유 창을 열지 못했습니다. 아래 메시지 복사를 이용해 주세요.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-neutral-950/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="kakao-share-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FEE500] text-[#191919]">
              <KakaoBadgeIcon className="h-4 w-4" />
            </span>
            <div>
              <h2
                id="kakao-share-modal-title"
                className="text-base font-bold text-neutral-900"
              >
                카카오톡으로 공유하기
              </h2>
              <p className="text-xs text-neutral-500">
                {payload.kind === 'article'
                  ? '선택한 뉴스 기사 링크를 카카오톡으로 보냅니다.'
                  : 'H뉴스차트 실시간 뉴스 포털을 지인에게 공유합니다.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="공유 창 닫기"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto px-5 py-5">
          {/* Kakao Link Card Preview */}
          <div className="overflow-hidden rounded-xl border border-neutral-200 bg-[#F8F9FA]">
            {payload.imageUrl && (
              <div className="max-h-[150px] w-full overflow-hidden border-b border-neutral-200 bg-neutral-100">
                <img
                  src={payload.imageUrl}
                  alt={payload.title}
                  className="max-h-[150px] w-full object-cover"
                />
              </div>
            )}
            <div className="p-3.5">
              {payload.badge && (
                <div className="text-[11px] font-semibold text-[#1A73E8]">
                  {payload.badge}
                </div>
              )}
              <p className="mt-0.5 line-clamp-2 text-sm font-bold text-neutral-900">
                {payload.title}
              </p>
              <p className="mt-1 line-clamp-2 whitespace-pre-line text-xs leading-relaxed text-neutral-600">
                {payload.description}
              </p>
              <div className="mt-2 truncate border-t border-neutral-200 pt-2 text-[11px] text-neutral-400">
                {payload.url}
              </div>
            </div>
          </div>

          {statusMessage && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800"
            >
              <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{statusMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#C5221F]"
            >
              {errorMessage}
            </div>
          )}

          <div className="space-y-2.5">
            {hasKakaoKey && (
              <button
                type="button"
                disabled={isLaunchingSdk}
                onClick={() => void handleKakaoSdkClick()}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#FEE500] px-4 py-2.5 text-sm font-bold text-[#191919] transition-colors hover:bg-[#F5DC00] disabled:opacity-60"
              >
                <KakaoBadgeIcon className="h-4 w-4" />
                <span>
                  {isLaunchingSdk ? '카카오톡 연결 중...' : '카카오톡 앱으로 바로 보내기'}
                </span>
              </button>
            )}

            {nativeShareAvailable && (
              <button
                type="button"
                onClick={() => void handleNativeShare()}
                className={`flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold transition-colors ${
                  hasKakaoKey
                    ? 'border border-neutral-200 bg-white text-neutral-800 hover:bg-neutral-50'
                    : 'bg-[#FEE500] text-[#191919] hover:bg-[#F5DC00]'
                }`}
              >
                <Share2 className="h-4 w-4" aria-hidden="true" />
                <span>공유 창 열기 (카카오톡 선택)</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => void copyText(formatKakaoMessageText(payload), 'message')}
              className={`flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold transition-colors ${
                !hasKakaoKey && !nativeShareAvailable
                  ? 'bg-[#FEE500] text-[#191919] hover:bg-[#F5DC00]'
                  : 'border border-neutral-200 bg-white text-neutral-800 hover:border-[#4285F4] hover:text-[#1A73E8]'
              }`}
            >
              {copiedMode === 'message' ? (
                <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {copiedMode === 'message'
                  ? '복사됨 · 카톡 채팅방에 붙여넣기 하세요'
                  : '카톡 메시지 + 링크 복사하기'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => void copyText(payload.url, 'url')}
              className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-700 transition-colors hover:bg-neutral-50"
            >
              {copiedMode === 'url' ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              ) : (
                <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{copiedMode === 'url' ? '주소 복사 완료' : '링크 주소만 복사'}</span>
            </button>
          </div>

          <p className="text-[11px] leading-relaxed text-neutral-500">
            저작권 보호를 위해 타 언론사 사진 및 기사 본문·요약문은 포함하지 않고 제목·출처·링크만 공유됩니다.
          </p>
        </div>
      </div>
    </div>
  );
}
