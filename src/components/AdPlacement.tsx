import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Captions,
  ExternalLink,
  Languages,
  Megaphone,
  RotateCcw,
  Square,
  Upload,
  Volume2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  ADSENSE_CLIENT_ID,
  ADSENSE_MAIN_SLOT_ID,
  isValidAdSenseClientId,
} from '../lib/adsense';
import { fetchSiteAdFromFirestore } from '../lib/firebase';
import {
  SUBTITLE_LANGUAGE_LABELS,
  SubtitleCue,
  SubtitleLanguageOption,
  parseSubtitleCues,
} from '../lib/subtitles';
import type { PublicAdRecord } from './AdUploadModal';

interface AdPlacementProps {
  slotId?: string;
  variant?: 'horizontal' | 'inline';
  compact?: boolean;
  refreshKey?: number;
  onOpenPartnerInfo: () => void;
  onOpenAdUpload: () => void;
}

interface TranslatedAdPayload {
  targetLang: string;
  title: string;
  advertiser: string;
  description: string;
  ctaText: string;
  tags: string[];
  cues: Array<{ index: number; text: string }>;
}

interface NarrationAudioSegment {
  id: string;
  audioBase64: string;
  mimeType: string;
}

const SUBTITLE_OPTIONS: SubtitleLanguageOption[] = [
  'original',
  'ko',
  'en',
  'ja',
  'zh',
  'es',
  'fr',
  'de',
  'vi',
];

function formatCueClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mm = String(Math.floor(safe / 60)).padStart(2, '0');
  const ss = String(safe % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function sanitizePublicLink(raw?: string): string | undefined {
  if (!raw) return undefined;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

function sanitizeAdImageSrc(raw?: string): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (/^\/api\/ads\/media\/[a-zA-Z0-9_-]+\.(png|jpg|webp|gif)$/.test(trimmed)) {
    return trimmed;
  }
  return sanitizePublicLink(trimmed);
}

function sanitizeAdVideoSrc(raw?: string): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (/^\/api\/ads\/media\/[a-zA-Z0-9_-]+\.(mp4|webm|mov)$/.test(trimmed)) {
    return trimmed;
  }
  return sanitizePublicLink(trimmed);
}

function sanitizeYouTubeId(raw?: string): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  return /^[a-zA-Z0-9_-]{11}$/.test(trimmed) ? trimmed : undefined;
}

export function AdPlacement({
  slotId = '',
  variant = 'horizontal',
  compact = false,
  refreshKey = 0,
  onOpenPartnerInfo,
  onOpenAdUpload,
}: AdPlacementProps) {
  const { isAdmin } = useAuth();
  const { lang, t } = useLanguage();
  const adRef = useRef<HTMLModElement | null>(null);
  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const pushedSlotRef = useRef<string | null>(null);
  const translationCacheRef = useRef<Map<string, TranslatedAdPayload>>(new Map());
  const narrationTtsCacheRef = useRef<Map<string, NarrationAudioSegment[]>>(
    new Map()
  );
  const narrationAudioRef = useRef<HTMLAudioElement | null>(null);
  const narrationCancelRef = useRef(0);

  const [customAd, setCustomAd] = useState<PublicAdRecord | null>(null);
  const [adLoaded, setAdLoaded] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [retryNonce, setRetryNonce] = useState(0);

  // Subtitle & translation state
  const [subtitlesEnabled, setSubtitlesEnabled] = useState(true);
  const [subtitleLang, setSubtitleLang] = useState<SubtitleLanguageOption>(
    lang === 'ko' ? 'original' : lang
  );
  const [translatedAd, setTranslatedAd] = useState<TranslatedAdPayload | null>(
    null
  );
  const [isTranslatingSubtitles, setIsTranslatingSubtitles] = useState(false);
  const [subtitleError, setSubtitleError] = useState<string | null>(null);
  const [videoTimeSec, setVideoTimeSec] = useState(0);

  // Synchronized narration audio + live cue highlight state
  const [isGeneratingNarration, setIsGeneratingNarration] = useState(false);
  const [isPlayingNarration, setIsPlayingNarration] = useState(false);
  const [activeNarrationIndex, setActiveNarrationIndex] = useState<number | null>(
    null
  );
  const [narrationError, setNarrationError] = useState<string | null>(null);
  const [showAllCues, setShowAllCues] = useState(false);

  const stopNarration = useCallback(() => {
    narrationCancelRef.current += 1;
    if (narrationAudioRef.current) {
      narrationAudioRef.current.pause();
      narrationAudioRef.current.src = '';
      narrationAudioRef.current = null;
    }
    setIsPlayingNarration(false);
    setIsGeneratingNarration(false);
    setActiveNarrationIndex(null);
  }, []);

  useEffect(() => {
    return () => {
      stopNarration();
    };
  }, [stopNarration]);

  // Sync default subtitle language when site language changes
  useEffect(() => {
    setSubtitleLang(lang === 'ko' ? 'original' : lang);
  }, [lang]);

  // Stop active narration if ad or subtitle language changes
  useEffect(() => {
    stopNarration();
    setNarrationError(null);
  }, [customAd?.id, customAd?.updatedAt, subtitleLang, stopNarration]);

  const loadCustomAd = useCallback(async () => {
    try {
      const [firestoreResult, serverResult] = await Promise.allSettled([
        fetchSiteAdFromFirestore(),
        fetch('/api/ads', { cache: 'no-store' }).then(async (res) => {
          if (!res.ok) return null;
          const data = (await res.json()) as { ad?: PublicAdRecord | null };
          return data.ad ?? null;
        }),
      ]);

      const firestoreAd =
        firestoreResult.status === 'fulfilled' ? firestoreResult.value : null;
      const serverAd =
        serverResult.status === 'fulfilled' ? serverResult.value : null;

      let chosen: PublicAdRecord | null = null;
      if (firestoreAd && serverAd) {
        const fsTime = Date.parse(firestoreAd.updatedAt || '') || 0;
        const srvTime = Date.parse(serverAd.updatedAt || '') || 0;
        const base = srvTime > fsTime ? serverAd : firestoreAd;
        chosen = {
          ...base,
          subtitlesVtt: serverAd.subtitlesVtt,
        };
      } else {
        chosen = firestoreAd || serverAd;
      }

      setCustomAd(chosen);
      setVideoError(false);
      setVideoTimeSec(0);
    } catch {
      // Fall back silently to AdSense or default sponsor slot
    } finally {
      setAdLoaded(true);
    }
  }, []);

  useEffect(() => {
    void loadCustomAd();
  }, [loadCustomAd, refreshKey]);

  const originalCues = useMemo<SubtitleCue[]>(() => {
    if (!customAd?.subtitlesVtt) return [];
    return parseSubtitleCues(customAd.subtitlesVtt);
  }, [customAd?.subtitlesVtt]);

  // Request AI subtitle & sponsor card translation when subtitlesEnabled and non-original lang selected
  useEffect(() => {
    if (!customAd || !customAd.active) {
      setTranslatedAd(null);
      return;
    }

    if (!subtitlesEnabled || subtitleLang === 'original') {
      setTranslatedAd(null);
      setSubtitleError(null);
      setIsTranslatingSubtitles(false);
      return;
    }

    const cacheKey = `${customAd.id}:${customAd.updatedAt}:${subtitleLang}:${originalCues.length}:${customAd.title}`;
    const cached = translationCacheRef.current.get(cacheKey);
    if (cached) {
      setTranslatedAd(cached);
      setSubtitleError(null);
      setIsTranslatingSubtitles(false);
      return;
    }

    const controller = new AbortController();
    setIsTranslatingSubtitles(true);
    setSubtitleError(null);

    fetch('/api/ads/translate-subtitles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        adId: customAd.id,
        targetLang: subtitleLang,
        title: customAd.title || '',
        advertiser: customAd.advertiser || 'SPONSOR',
        description: customAd.description || '',
        ctaText: customAd.ctaText || '자세히 보기',
        tags: Array.isArray(customAd.tags) ? customAd.tags : [],
        cues: originalCues.map((c, index) => ({ index, text: c.text })),
      }),
    })
      .then(async (res) => {
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          translated?: TranslatedAdPayload;
          error?: string;
        };
        if (!res.ok || !data.ok || !data.translated) {
          throw new Error(data.error || '자막 번역을 불러오지 못했습니다.');
        }
        translationCacheRef.current.set(cacheKey, data.translated);
        setTranslatedAd(data.translated);
      })
      .catch((err) => {
        if ((err as { name?: string })?.name === 'AbortError') return;
        setSubtitleError(
          err instanceof Error ? err.message : '자막 번역 요청에 실패했습니다.'
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsTranslatingSubtitles(false);
        }
      });

    return () => controller.abort();
  }, [customAd, subtitlesEnabled, subtitleLang, originalCues]);

  const activeCues = useMemo<SubtitleCue[]>(() => {
    if (originalCues.length === 0) return [];
    if (!translatedAd || subtitleLang === 'original') {
      return originalCues;
    }
    const cueTextMap = new Map<number, string>();
    for (const c of translatedAd.cues) {
      cueTextMap.set(c.index, c.text);
    }
    return originalCues.map((cue, idx) => ({
      ...cue,
      text: cueTextMap.get(idx) || cue.text,
    }));
  }, [originalCues, translatedAd, subtitleLang]);

  const resolvedSlotId = (slotId || ADSENSE_MAIN_SLOT_ID).trim();
  const hasRealAdSense = Boolean(
    isValidAdSenseClientId(ADSENSE_CLIENT_ID) && resolvedSlotId
  );

  useEffect(() => {
    if (!adLoaded || customAd || !hasRealAdSense || !adRef.current) return;
    if (pushedSlotRef.current === resolvedSlotId) return;

    try {
      const win = window as unknown as { adsbygoogle?: unknown[] };
      win.adsbygoogle = win.adsbygoogle || [];
      win.adsbygoogle.push({});
      pushedSlotRef.current = resolvedSlotId;
    } catch {
      // Ignore AdSense push errors when blocked by ad blockers
    }
  }, [adLoaded, customAd, hasRealAdSense, resolvedSlotId]);

  if (customAd && customAd.active) {
    const mediaType =
      customAd.mediaType === 'video' || customAd.mediaType === 'youtube'
        ? customAd.mediaType
        : 'image';
    const safeYoutubeId =
      mediaType === 'youtube' ? sanitizeYouTubeId(customAd.youtubeId) : undefined;
    const safeVideo =
      mediaType === 'video' ? sanitizeAdVideoSrc(customAd.videoUrl) : undefined;
    const safeImage =
      mediaType === 'image' ? sanitizeAdImageSrc(customAd.imageUrl) : undefined;
    const safeLink = sanitizePublicLink(customAd.linkUrl);

    const isUsingTranslation =
      subtitlesEnabled && subtitleLang !== 'original' && Boolean(translatedAd);

    const displayTitle =
      (isUsingTranslation ? translatedAd?.title : customAd.title) ||
      t.adSponsoredLabel;
    const displayAdvertiser =
      (isUsingTranslation ? translatedAd?.advertiser : customAd.advertiser) ||
      'SPONSOR';
    const displayDescription = isUsingTranslation
      ? translatedAd?.description || ''
      : customAd.description || '';
    const displayCta =
      (isUsingTranslation ? translatedAd?.ctaText : customAd.ctaText) ||
      t.adOpenLinkCta;
    const displayTags = isUsingTranslation
      ? translatedAd?.tags || []
      : Array.isArray(customAd.tags)
        ? customAd.tags
        : [];

    const badgeLabel =
      mediaType === 'youtube'
        ? t.adYoutubeLabel
        : mediaType === 'video'
          ? t.adVideoLabel
          : t.adSponsoredLabel;

    // Build synchronized narration cues (from timed SRT/VTT cues OR sponsor headline/description sentences)
    const narrationCues: SubtitleCue[] = (() => {
      if (activeCues.length > 0) return activeCues;
      const lines: string[] = [];
      if (displayTitle.trim()) lines.push(displayTitle.trim());
      if (displayDescription.trim()) {
        const splitDesc = displayDescription
          .split(/(?<=[.!?。？！])\s+/)
          .map((s) => s.trim())
          .filter((s) => s.length > 0 && s !== displayTitle.trim());
        for (const s of splitDesc) {
          lines.push(s);
        }
      }
      return lines.map((text, idx) => ({
        startSec: idx * 4,
        endSec: (idx + 1) * 4,
        text,
      }));
    })();

    const activeVideoCueIndex =
      activeCues.length > 0
        ? activeCues.findIndex(
            (c) => videoTimeSec >= c.startSec && videoTimeSec <= c.endSec
          )
        : -1;

    const currentSubtitleIndex =
      activeNarrationIndex !== null
        ? activeNarrationIndex
        : activeVideoCueIndex >= 0
          ? activeVideoCueIndex
          : 0;

    const currentNarrationText =
      narrationCues[currentSubtitleIndex]?.text ||
      displayDescription ||
      displayTitle;

    const isVideoOrYoutube = Boolean(safeYoutubeId || safeVideo);

    const handleToggleNarrationPlayback = async () => {
      if (isPlayingNarration || isGeneratingNarration) {
        stopNarration();
        return;
      }
      if (narrationCues.length === 0) return;

      setSubtitlesEnabled(true);
      setNarrationError(null);
      const token = narrationCancelRef.current + 1;
      narrationCancelRef.current = token;

      const ttsLang = subtitleLang === 'original' ? lang : subtitleLang;
      const segmentsPayload = narrationCues.slice(0, 6).map((c, idx) => ({
        id: `nar-${idx}`,
        text: c.text,
      }));
      const cacheKey = `${customAd.id}:${customAd.updatedAt}:${ttsLang}:${segmentsPayload
        .map((s) => s.text)
        .join('|')}`;

      try {
        let audioSegments = narrationTtsCacheRef.current.get(cacheKey);
        if (!audioSegments) {
          setIsGeneratingNarration(true);
          const res = await fetch('/api/ads/narration-tts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              lang: ttsLang,
              segments: segmentsPayload,
            }),
          });
          const data = (await res.json().catch(() => ({}))) as {
            ok?: boolean;
            segments?: NarrationAudioSegment[];
            error?: string;
          };
          if (narrationCancelRef.current !== token) return;
          if (!res.ok || !data.ok || !Array.isArray(data.segments) || data.segments.length === 0) {
            throw new Error(data.error || '내레이션 음성을 불러오지 못했습니다.');
          }
          audioSegments = data.segments;
          narrationTtsCacheRef.current.set(cacheKey, audioSegments);
        }

        if (narrationCancelRef.current !== token) return;
        setIsGeneratingNarration(false);
        setIsPlayingNarration(true);

        for (let idx = 0; idx < audioSegments.length; idx += 1) {
          if (narrationCancelRef.current !== token) break;
          const seg = audioSegments[idx];
          setActiveNarrationIndex(idx);

          await new Promise<void>((resolve, reject) => {
            const audio = new Audio(
              `data:${seg.mimeType || 'audio/wav'};base64,${seg.audioBase64}`
            );
            narrationAudioRef.current = audio;
            audio.onended = () => resolve();
            audio.onerror = () => reject(new Error('내레이션 음성 재생 오류'));
            audio.play().catch(reject);
          });
        }

        if (narrationCancelRef.current === token) {
          setIsPlayingNarration(false);
          setActiveNarrationIndex(null);
          narrationAudioRef.current = null;
        }
      } catch (err) {
        if (narrationCancelRef.current !== token) return;
        setIsGeneratingNarration(false);
        setIsPlayingNarration(false);
        setActiveNarrationIndex(null);
        setNarrationError(
          err instanceof Error
            ? err.message
            : '내레이션 음성을 재생할 수 없습니다.'
        );
      }
    };

    if (compact) {
      const thumbSrc =
        safeImage ||
        (safeYoutubeId
          ? `https://img.youtube.com/vi/${safeYoutubeId}/hqdefault.jpg`
          : undefined);

      return (
        <aside
          aria-label={t.adAriaLabel}
          className="my-0 overflow-hidden rounded-xl border border-neutral-200 bg-white"
        >
          <div className="flex flex-col items-stretch justify-between gap-2.5 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              {thumbSrc ? (
                safeLink ? (
                  <a
                    href={safeLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="relative h-[64px] w-24 shrink-0 overflow-hidden border-r border-neutral-100 bg-neutral-100 sm:w-32"
                  >
                    <img
                      src={thumbSrc}
                      alt={displayTitle}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute top-1.5 left-1.5 rounded border border-neutral-200 bg-white/95 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-neutral-700">
                      AD
                    </span>
                  </a>
                ) : (
                  <div className="relative h-[64px] w-24 shrink-0 overflow-hidden border-r border-neutral-100 bg-neutral-100 sm:w-32">
                    <img
                      src={thumbSrc}
                      alt={displayTitle}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute top-1.5 left-1.5 rounded border border-neutral-200 bg-white/95 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-neutral-700">
                      AD
                    </span>
                  </div>
                )
              ) : (
                <div className="ml-3 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#E8F0FE] text-[#1A73E8]">
                  <Megaphone className="h-4 w-4" aria-hidden="true" />
                </div>
              )}

              <div className={`min-w-0 flex-1 py-2 ${thumbSrc ? 'pr-2' : ''}`}>
                <div className="flex items-center gap-1.5 text-[11px] text-neutral-500">
                  <span className="rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-neutral-700">
                    AD
                  </span>
                  <span className="truncate font-medium text-neutral-600">
                    {displayAdvertiser}
                  </span>
                  {badgeLabel && (
                    <span className="hidden text-neutral-400 sm:inline">
                      · {badgeLabel}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 truncate text-xs font-bold text-neutral-900 sm:text-sm">
                  {displayTitle}
                </p>
                {displayDescription && (
                  <p className="truncate text-[11px] text-neutral-500">
                    {displayDescription}
                  </p>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 px-3 pb-2.5 sm:py-2 sm:pr-4">
              {safeLink && (
                <a
                  href={safeLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1A73E8] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1557B0] focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
                >
                  <span>{displayCta}</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
              {isAdmin && (
                <button
                  type="button"
                  onClick={onOpenAdUpload}
                  className="inline-flex min-h-[34px] shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-neutral-700 transition-colors hover:border-[#4285F4] hover:text-[#1A73E8]"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.adEditCta}</span>
                </button>
              )}
            </div>
          </div>
        </aside>
      );
    }

    return (
      <aside
        aria-label={t.adAriaLabel}
        className="my-8 overflow-hidden rounded-xl border border-neutral-200 bg-white"
      >
        {safeYoutubeId ? (
          <div className="relative aspect-video max-h-[380px] w-full border-b border-neutral-100 bg-black">
            <iframe
              key={safeYoutubeId}
              src={`https://www.youtube-nocookie.com/embed/${safeYoutubeId}?rel=0&playsinline=1&cc_load_policy=0`}
              title={displayTitle}
              referrerPolicy="strict-origin-when-cross-origin"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="h-full w-full"
            />
            <span className="pointer-events-none absolute top-3 left-3 border border-neutral-200 bg-white/95 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-neutral-600">
              AD
            </span>
          </div>
        ) : safeVideo ? (
          <div className="relative border-b border-neutral-100 bg-black">
            {videoError ? (
              <div className="flex min-h-[200px] flex-col items-center justify-center gap-3 px-4 py-8 text-center text-white">
                <p className="text-xs text-neutral-300">
                  동영상을 불러오지 못했습니다. 다시 재생하거나 새 탭에서 열어 주세요.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setVideoError(false);
                      setRetryNonce((n) => n + 1);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A73E8] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1557B0]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>다시 재생</span>
                  </button>
                  <a
                    href={safeVideo}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-600 px-3.5 py-1.5 text-xs font-semibold text-neutral-200 hover:bg-neutral-800"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>동영상 직접 열기</span>
                  </a>
                </div>
              </div>
            ) : (
              <video
                ref={videoElRef}
                key={`${safeVideo}-${customAd.updatedAt}-${retryNonce}`}
                src={retryNonce > 0 ? `${safeVideo}?v=${retryNonce}` : safeVideo}
                controls
                autoPlay
                muted
                loop
                playsInline
                preload="auto"
                onTimeUpdate={(e) =>
                  setVideoTimeSec(e.currentTarget.currentTime || 0)
                }
                onCanPlay={() => setVideoError(false)}
                onError={() => setVideoError(true)}
                className="max-h-[380px] w-full"
              />
            )}
            <span className="pointer-events-none absolute top-3 left-3 border border-neutral-200 bg-white/95 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-neutral-600">
              AD
            </span>
          </div>
        ) : (
          safeImage &&
          (safeLink ? (
            <a
              href={safeLink}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative block w-full overflow-hidden border-b border-neutral-100 bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1A73E8]"
            >
              <img
                src={safeImage}
                alt={displayTitle}
                className="max-h-[220px] w-full object-cover transition-transform duration-200 group-hover:scale-[1.01]"
              />
              <span className="absolute top-3 left-3 border border-neutral-200 bg-white/95 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-neutral-600">
                AD
              </span>
            </a>
          ) : (
            <div className="relative w-full overflow-hidden border-b border-neutral-100 bg-neutral-50">
              <img
                src={safeImage}
                alt={displayTitle}
                className="max-h-[220px] w-full object-cover"
              />
              <span className="absolute top-3 left-3 border border-neutral-200 bg-white/95 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-neutral-600">
                AD
              </span>
            </div>
          ))
        )}

        {/* Dedicated Narration Subtitle Display Bar (Full wrapping text + cue progress) */}
        {subtitlesEnabled && (
          <div
            aria-live="polite"
            className="border-b border-neutral-100 bg-neutral-900 px-5 py-3 text-white sm:px-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-2.5 text-xs">
              <div className="flex min-w-0 flex-1 items-start gap-2.5">
                <Captions
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#8AB4F8]"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="font-bold text-[#8AB4F8]">
                      내레이션 자막
                    </span>
                    <span className="text-neutral-400">
                      · {SUBTITLE_LANGUAGE_LABELS[subtitleLang]}
                    </span>
                    {isPlayingNarration && activeNarrationIndex !== null && (
                      <span className="font-mono text-emerald-300 tabular-nums">
                        · 재생 중 ({activeNarrationIndex + 1}/
                        {Math.min(6, narrationCues.length)})
                      </span>
                    )}
                  </div>
                  <p className="mt-1 whitespace-normal break-words text-[13px] font-medium leading-relaxed text-neutral-100 sm:text-sm">
                    {isTranslatingSubtitles
                      ? '번역 자막을 생성하는 중...'
                      : subtitleError
                        ? subtitleError
                        : currentNarrationText}
                  </p>
                  {narrationError && (
                    <p className="mt-1 text-[11px] text-amber-300">
                      {narrationError}
                    </p>
                  )}
                </div>
              </div>

              {narrationCues.length > 1 && (
                <button
                  type="button"
                  onClick={() => setShowAllCues((prev) => !prev)}
                  className="shrink-0 whitespace-nowrap rounded-md border border-neutral-700 bg-neutral-800 px-2.5 py-1 text-[11px] font-medium text-neutral-200 transition-colors hover:border-neutral-500 hover:text-white"
                >
                  {showAllCues
                    ? '자막 접기'
                    : `전체 자막 (${narrationCues.length})`}
                </button>
              )}
            </div>

            {showAllCues && narrationCues.length > 1 && (
              <div className="mt-2.5 max-h-36 space-y-1 overflow-y-auto border-t border-neutral-800 pt-2">
                {narrationCues.map((cue, idx) => {
                  const isActive = idx === currentSubtitleIndex;
                  return (
                    <button
                      key={`${cue.startSec}-${idx}`}
                      type="button"
                      onClick={() => {
                        if (videoElRef.current && safeVideo) {
                          videoElRef.current.currentTime = cue.startSec;
                          setVideoTimeSec(cue.startSec);
                          void videoElRef.current.play().catch(() => {});
                        }
                      }}
                      className={`flex w-full items-start gap-2.5 rounded-md px-2 py-1 text-left text-xs transition-colors ${
                        isActive
                          ? 'bg-[#1A73E8]/25 font-semibold text-white'
                          : 'text-neutral-300 hover:bg-neutral-800'
                      }`}
                    >
                      <span className="shrink-0 font-mono text-[11px] text-[#8AB4F8] tabular-nums">
                        {formatCueClock(cue.startSec)}
                      </span>
                      <span className="min-w-0 flex-1 whitespace-normal break-words leading-snug">
                        {cue.text}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div className="flex flex-col items-start justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center sm:px-6">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
              <span className="font-semibold text-neutral-700">
                {badgeLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span className="truncate font-medium text-neutral-600">
                {displayAdvertiser}
              </span>
              {isTranslatingSubtitles && (
                <span className="text-[11px] font-medium text-[#1A73E8]">
                  · 번역 중...
                </span>
              )}
            </div>
            <p className="mt-0.5 text-sm font-bold text-neutral-900">
              {displayTitle}
            </p>
            {displayDescription && (
              <p className="mt-0.5 text-xs text-neutral-600">
                {displayDescription}
              </p>
            )}
            {displayTags.length > 0 && (
              <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-medium text-[#1A73E8]">
                {displayTags.map((tag) => (
                  <span key={tag}>#{tag}</span>
                ))}
              </div>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {/* Narration Voice Playback + Subtitle Controls */}
            <button
              type="button"
              onClick={() => void handleToggleNarrationPlayback()}
              className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[#1A73E8] ${
                isPlayingNarration || isGeneratingNarration
                  ? 'border-[#1A73E8] bg-[#E8F0FE] text-[#1A73E8]'
                  : 'border-neutral-200 bg-white text-neutral-700 hover:border-[#4285F4] hover:text-[#1A73E8]'
              }`}
            >
              {isPlayingNarration ? (
                <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {isGeneratingNarration
                  ? '음성 준비 중...'
                  : isPlayingNarration
                    ? '내레이션 정지'
                    : '내레이션 듣기'}
              </span>
            </button>

            <div className="flex items-center gap-1 rounded-lg border border-neutral-200 bg-neutral-50 p-1">
              <button
                type="button"
                aria-pressed={subtitlesEnabled}
                onClick={() => setSubtitlesEnabled((prev) => !prev)}
                className={`inline-flex min-h-[30px] items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[#1A73E8] ${
                  subtitlesEnabled
                    ? 'bg-[#1A73E8] text-white'
                    : 'text-neutral-600 hover:bg-white hover:text-neutral-900'
                }`}
              >
                <Captions className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isVideoOrYoutube ? '내레이션 자막' : '번역 자막'}</span>
              </button>

              <div className="flex items-center gap-1 pl-1">
                <Languages
                  className="h-3.5 w-3.5 shrink-0 text-neutral-500"
                  aria-hidden="true"
                />
                <select
                  aria-label="스폰서 번역 자막 언어 선택"
                  value={subtitleLang}
                  onChange={(e) => {
                    const nextLang = e.target.value as SubtitleLanguageOption;
                    setSubtitleLang(nextLang);
                    setSubtitlesEnabled(true);
                  }}
                  className="cursor-pointer bg-transparent pr-1 text-xs font-medium text-neutral-700 focus:outline-none"
                >
                  {SUBTITLE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {SUBTITLE_LANGUAGE_LABELS[opt]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {safeLink && (
              <a
                href={safeLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1A73E8] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1557B0] focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
              >
                <span>{displayCta}</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
            {isAdmin && (
              <button
                type="button"
                onClick={onOpenAdUpload}
                className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-neutral-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-neutral-700 transition-colors hover:border-[#4285F4] hover:text-[#1A73E8] focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.adEditCta}</span>
              </button>
            )}
          </div>
        </div>
      </aside>
    );
  }

  if (hasRealAdSense) {
    return (
      <aside
        aria-label={t.adAriaLabel}
        className={
          compact
            ? 'my-0 overflow-hidden rounded-xl border border-neutral-200 bg-white px-3 py-2 text-center'
            : 'my-8 overflow-hidden rounded-xl border border-neutral-200 bg-white p-3 text-center'
        }
      >
        <div className="mb-1 flex items-center justify-between px-1 text-[11px] font-medium tracking-wider text-neutral-400">
          <span>AD</span>
          {isAdmin && (
            <button
              type="button"
              onClick={onOpenAdUpload}
              className="font-semibold text-[#1A73E8] hover:underline"
            >
              {t.adUploadCta}
            </button>
          )}
        </div>
        <ins
          ref={adRef}
          className={
            compact
              ? 'adsbygoogle block min-h-[60px] max-h-[90px] w-full'
              : 'adsbygoogle block min-h-[90px] w-full'
          }
          data-ad-client={ADSENSE_CLIENT_ID}
          data-ad-slot={resolvedSlotId}
          data-ad-format={variant === 'horizontal' ? 'horizontal' : 'auto'}
          data-full-width-responsive="true"
        />
      </aside>
    );
  }

  if (compact) {
    return (
      <aside
        aria-label={t.adAriaLabel}
        className="my-0 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-dashed border-neutral-300 bg-white/95 px-4 py-2.5"
      >
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span className="inline-flex shrink-0 items-center gap-1 rounded border border-[#4285F4]/30 bg-[#E8F0FE] px-2 py-0.5 text-[10px] font-bold tracking-wider text-[#1A73E8]">
            AD
          </span>
          <p className="truncate text-xs font-medium text-neutral-700 sm:text-[13px]">
            <span className="font-semibold text-neutral-900">{t.adSlotBadge}</span>
            <span aria-hidden="true" className="mx-1.5 text-neutral-300">
              ·
            </span>
            <span>{t.adSlotDesc}</span>
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onOpenAdUpload}
            className="inline-flex min-h-[32px] shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-[#4285F4]/40 bg-[#E8F0FE]/70 px-3 py-1 text-xs font-semibold text-[#1A73E8] transition-colors hover:border-[#4285F4] hover:bg-[#E8F0FE] focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
          >
            <Upload className="h-3 w-3" aria-hidden="true" />
            <span>{t.adUploadCta}</span>
          </button>

          <button
            type="button"
            onClick={onOpenPartnerInfo}
            className="min-h-[32px] shrink-0 whitespace-nowrap rounded-lg border border-neutral-200 bg-white px-3 py-1 text-xs font-semibold text-neutral-700 transition-colors hover:border-[#4285F4] hover:text-[#1A73E8] focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
          >
            {t.adSlotCta}
          </button>
        </div>
      </aside>
    );
  }

  return (
    <aside
      aria-label={t.adAriaLabel}
      className="my-8 flex flex-col items-start justify-between gap-4 rounded-xl border border-dashed border-neutral-300 bg-white/80 px-5 py-4 sm:flex-row sm:items-center sm:px-6"
    >
      <div className="flex items-start gap-3.5 sm:items-center">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#E8F0FE] text-[#1A73E8]">
          <Megaphone className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <div className="flex items-center gap-2 text-xs text-neutral-500">
            <span className="font-semibold text-neutral-700">{t.adSlotBadge}</span>
            <span aria-hidden="true">·</span>
            <span>{t.adSlotSub}</span>
          </div>
          <p className="mt-0.5 text-sm font-medium text-neutral-800">
            {t.adSlotDesc}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onOpenAdUpload}
          className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#4285F4]/40 bg-[#E8F0FE]/70 px-3.5 py-1.5 text-xs font-semibold text-[#1A73E8] transition-colors hover:border-[#4285F4] hover:bg-[#E8F0FE] focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
        >
          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t.adUploadCta}</span>
        </button>

        <button
          type="button"
          onClick={onOpenPartnerInfo}
          className="min-h-[38px] shrink-0 whitespace-nowrap rounded-lg border border-neutral-200 bg-white px-4 py-1.5 text-xs font-semibold text-neutral-700 transition-colors hover:border-[#4285F4] hover:text-[#1A73E8] focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
        >
          {t.adSlotCta}
        </button>
      </div>
    </aside>
  );
}
