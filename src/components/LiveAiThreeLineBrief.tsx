import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { NEWS_CATEGORIES } from '../data/news';
import { TOTAL_OFFICIAL_PRESS_COUNT } from '../data/pressDomains';
import { NewsCategory } from '../types/news';

export interface LiveBriefData {
  category: string;
  lang: string;
  articleCount: number;
  briefing: string;
  keywords: string[];
  generatedAt: string;
}

interface LiveAiThreeLineBriefProps {
  category: NewsCategory;
  categoryPressCount?: number;
  refreshSignal?: { seq: number; force: boolean };
  onSelectCategory?: (category: NewsCategory) => void;
  onSelectKeyword: (keyword: string) => void;
  onBriefLoaded?: (brief: LiveBriefData) => void;
}

const CLIENT_BRIEF_TTL_MS = 3 * 60 * 1000;

function formatBriefTime(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  const hh = String(dt.getHours()).padStart(2, '0');
  const mm = String(dt.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function LiveAiThreeLineBrief({
  category,
  categoryPressCount,
  refreshSignal,
  onSelectCategory,
  onSelectKeyword,
  onBriefLoaded,
}: LiveAiThreeLineBriefProps) {
  const { lang, t } = useLanguage();
  const [brief, setBrief] = useState<LiveBriefData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clientCacheRef = useRef(
    new Map<string, { data: LiveBriefData; cachedAt: number }>()
  );
  const lastSeqRef = useRef<number>(refreshSignal?.seq ?? 0);
  const onBriefLoadedRef = useRef(onBriefLoaded);
  onBriefLoadedRef.current = onBriefLoaded;

  const fetchBrief = useCallback(
    async (force: boolean, signal?: AbortSignal, hasCachedDisplay = false) => {
      const cacheKey = `${lang}:${category}`;
      if (force || hasCachedDisplay) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setError(null);

      try {
        const params = new URLSearchParams({
          category,
          lang,
        });
        if (force) params.set('refresh', '1');

        const res = await fetch(`/api/ai/live-brief?${params.toString()}`, {
          signal,
        });
        const payload = (await res.json()) as Partial<LiveBriefData> & {
          ok?: boolean;
          error?: string;
        };

        if (
          !res.ok ||
          !payload.ok ||
          typeof payload.briefing !== 'string' ||
          !payload.briefing.trim()
        ) {
          throw new Error(
            payload.error ||
              (lang === 'ko'
                ? '실시간 AI 브리핑을 불러오지 못했습니다.'
                : 'Failed to load the real-time AI briefing.')
          );
        }

        const nextBrief: LiveBriefData = {
          category: payload.category || category,
          lang: payload.lang || lang,
          articleCount:
            typeof payload.articleCount === 'number' ? payload.articleCount : 0,
          briefing: payload.briefing.trim().slice(0, 100),
          keywords: Array.isArray(payload.keywords)
            ? payload.keywords.slice(0, 5)
            : [],
          generatedAt: payload.generatedAt || new Date().toISOString(),
        };

        clientCacheRef.current.set(cacheKey, {
          data: nextBrief,
          cachedAt: Date.now(),
        });
        setBrief(nextBrief);
        onBriefLoadedRef.current?.(nextBrief);
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
        setError(
          err instanceof Error
            ? err.message
            : lang === 'ko'
              ? '실시간 AI 브리핑 요청 중 오류가 발생했습니다.'
              : 'Error requesting live AI briefing.'
        );
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [category, lang]
  );

  useEffect(() => {
    const currentSeq = refreshSignal?.seq ?? 0;
    const seqChanged = currentSeq !== lastSeqRef.current;
    const force = seqChanged && Boolean(refreshSignal?.force);
    lastSeqRef.current = currentSeq;

    const cacheKey = `${lang}:${category}`;
    const cached = clientCacheRef.current.get(cacheKey);
    const now = Date.now();

    if (cached && cached.data.category === category && cached.data.lang === lang) {
      setBrief(cached.data);
      setIsLoading(false);
      if (!seqChanged && now - cached.cachedAt < CLIENT_BRIEF_TTL_MS) {
        setError(null);
        return;
      }
      const controller = new AbortController();
      void fetchBrief(force, controller.signal, true);
      return () => controller.abort();
    }

    const controller = new AbortController();
    void fetchBrief(force, controller.signal, false);
    return () => controller.abort();
  }, [category, lang, refreshSignal?.seq, refreshSignal?.force, fetchBrief]);

  const timeLabel = brief?.generatedAt ? formatBriefTime(brief.generatedAt) : '';
  const hasVisibleBrief = Boolean(
    brief && brief.briefing && brief.category === category
  );

  return (
    <section
      aria-label={lang === 'ko' ? '실시간 AI 브리핑' : 'Real-Time AI Briefing'}
      className="mb-6 rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6"
    >
      {/* Clean Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 pb-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-2">
            <h2 className="text-base font-bold text-neutral-900 sm:text-lg">
              {lang === 'ko' ? '실시간 AI 브리핑' : 'Real-Time AI Briefing'}
            </h2>
            <span className="text-xs font-medium text-neutral-500 tabular-nums">
              {t.categories[category]}
              {typeof categoryPressCount === 'number'
                ? lang === 'ko'
                  ? ` · 전체 ${TOTAL_OFFICIAL_PRESS_COUNT}개 중 ${categoryPressCount}개 언론사`
                  : ` · ${categoryPressCount} of ${TOTAL_OFFICIAL_PRESS_COUNT} outlets`
                : ''}
              {timeLabel ? ` · ${timeLabel} ${lang === 'ko' ? '기준' : 'KST'}` : ''}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {onSelectCategory && (
            <div
              role="group"
              aria-label={
                lang === 'ko' ? '분야별 AI 브리핑 선택' : 'Select AI Briefing Sector'
              }
              className="flex items-center gap-1 rounded-lg bg-neutral-100 p-1"
            >
              {NEWS_CATEGORIES.map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => onSelectCategory(cat)}
                    className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-white font-bold text-[#1A73E8] shadow-sm'
                        : 'text-neutral-600 hover:text-neutral-900'
                    }`}
                  >
                    {t.categories[cat]}
                  </button>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={() => void fetchBrief(true, undefined, hasVisibleBrief)}
            disabled={isLoading || isRefreshing}
            className="flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs font-semibold text-neutral-700 transition-colors hover:border-[#1A73E8] hover:text-[#1A73E8] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{lang === 'ko' ? '실시간 갱신' : 'Live Refresh'}</span>
          </button>
        </div>
      </div>

      {/* Inline error notice when refreshing fails while keeping previous brief visible */}
      {error && hasVisibleBrief && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <AlertCircle
              className="h-3.5 w-3.5 shrink-0 text-amber-600"
              aria-hidden="true"
            />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => void fetchBrief(true, undefined, true)}
            className="shrink-0 whitespace-nowrap rounded-md border border-amber-300 bg-white px-2.5 py-1 font-semibold text-amber-800 hover:bg-amber-50"
          >
            {lang === 'ko' ? '다시 시도' : 'Retry'}
          </button>
        </div>
      )}

      {/* Body: Single 100-Character Real-Time AI Briefing */}
      {isLoading && !hasVisibleBrief ? (
        <div
          aria-label={
            lang === 'ko'
              ? '실시간 AI 브리핑 생성 중'
              : 'Generating live AI briefing'
          }
          className="mt-4 space-y-2 py-1"
        >
          <div className="h-5 w-full animate-pulse rounded bg-neutral-200" />
          <div className="h-5 w-2/3 animate-pulse rounded bg-neutral-100" />
        </div>
      ) : error && !hasVisibleBrief ? (
        <div className="mt-4 flex flex-col items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50/40 px-4 py-3.5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5 text-xs text-red-800">
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
              aria-hidden="true"
            />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => void fetchBrief(true, undefined, false)}
            className="shrink-0 whitespace-nowrap rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
          >
            {lang === 'ko' ? '다시 시도' : 'Retry'}
          </button>
        </div>
      ) : hasVisibleBrief && brief ? (
        <>
          <div className="mt-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-baseline sm:gap-4">
            <p className="min-w-0 flex-1 text-[15px] font-medium leading-[1.7] text-neutral-900 sm:text-base">
              <span className="mr-2 font-bold text-[#1A73E8]">
                [{t.categories[category]}]
              </span>
              <span>{brief.briefing}</span>
            </p>
            <span className="shrink-0 font-mono text-[11px] font-medium text-neutral-400 tabular-nums">
              {brief.briefing.length}/100{lang === 'ko' ? '자' : ' chars'}
            </span>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-3.5 text-xs">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              {brief.keywords.map((kw) => (
                <button
                  key={kw}
                  type="button"
                  onClick={() => onSelectKeyword(kw)}
                  className="font-medium text-neutral-600 transition-colors hover:text-[#1A73E8] hover:underline focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
                >
                  #{kw}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-neutral-400">
              {lang === 'ko'
                ? '분야별 실시간 AI 자체 브리핑(100자 이내) · 타 언론사 본문·사진 미게시'
                : 'Real-time AI briefing within 100 chars by sector · No third-party article bodies or photos'}
            </p>
          </div>
        </>
      ) : null}
    </section>
  );
}
