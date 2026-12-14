import { useCallback, useEffect, useState } from 'react';
import {
  ChevronRight,
  RefreshCw,
  Search,
  TrendingUp,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { formatUpdatedTimeLocalized } from '../lib/i18n';

export type MarketIndexId =
  | 'kospi'
  | 'kosdaq'
  | 'nasdaq'
  | 'sp500'
  | 'dow'
  | 'usdkrw';

export interface MarketIndexItem {
  id: MarketIndexId;
  symbol: string;
  currency: string;
  price: number;
  change: number;
  changePercent: number;
  direction: 'up' | 'down' | 'flat';
  marketState: 'open' | 'closed';
  previousClose: number;
  dayHigh?: number;
  dayLow?: number;
  sparkline: number[];
  searchKeyword: string;
  updatedAt: string;
}

interface MarketsApiResponse {
  indices: MarketIndexItem[];
  updatedAt: string;
}

interface MarketIndicesBarProps {
  onOpenEconomyNews: () => void;
  onSearchMarketNews: (keyword: string) => void;
}

function formatPrice(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatSignedChange(value: number): string {
  const abs = Math.abs(value).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return value > 0 ? `+${abs}` : value < 0 ? `-${abs}` : abs;
}

function SparklineSvg({
  points,
  strokeColor,
  width = 56,
  height = 20,
}: {
  points: number[];
  strokeColor: string;
  width?: number;
  height?: number;
}) {
  if (points.length < 2) return null;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const padY = 2;
  const innerH = height - padY * 2;

  const coords = points.map((val, idx) => {
    const x = (idx / (points.length - 1)) * width;
    const y = padY + innerH - ((val - min) / span) * innerH;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <polyline
        fill="none"
        stroke={strokeColor}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={coords.join(' ')}
      />
    </svg>
  );
}

export function MarketIndicesBar({
  onOpenEconomyNews,
  onSearchMarketNews,
}: MarketIndicesBarProps) {
  const { lang, t } = useLanguage();
  const [indices, setIndices] = useState<MarketIndexItem[]>([]);
  const [updatedHHMM, setUpdatedHHMM] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [selectedId, setSelectedId] = useState<MarketIndexId | null>(null);

  const fetchMarkets = useCallback(async (forceRefresh = false) => {
    if (forceRefresh) {
      setIsRefreshing(true);
    }
    try {
      const endpoint = forceRefresh ? '/api/markets?refresh=1' : '/api/markets';
      const response = await fetch(endpoint);
      if (!response.ok) {
        throw new Error('Market fetch failed');
      }
      const data = (await response.json()) as MarketsApiResponse;
      if (Array.isArray(data.indices) && data.indices.length > 0) {
        setIndices(data.indices);
        setHasError(false);
        if (data.updatedAt) {
          const dt = new Date(data.updatedAt);
          if (!Number.isNaN(dt.getTime())) {
            const hh = String(dt.getHours()).padStart(2, '0');
            const mm = String(dt.getMinutes()).padStart(2, '0');
            setUpdatedHHMM(`${hh}:${mm}`);
          }
        }
      } else {
        setHasError(true);
      }
    } catch {
      setHasError(true);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void fetchMarkets(false);
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void fetchMarkets(false);
      }
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [fetchMarkets]);

  const getToneColors = (direction: MarketIndexItem['direction']) => {
    if (direction === 'flat') {
      return {
        textClass: 'text-neutral-500',
        strokeHex: '#737373',
        arrow: '–',
      };
    }
    if (lang === 'ko') {
      return direction === 'up'
        ? { textClass: 'text-[#C5221F]', strokeHex: '#C5221F', arrow: '▲' }
        : { textClass: 'text-[#1A73E8]', strokeHex: '#1A73E8', arrow: '▼' };
    }
    return direction === 'up'
      ? { textClass: 'text-[#137333]', strokeHex: '#137333', arrow: '▲' }
      : { textClass: 'text-[#C5221F]', strokeHex: '#C5221F', arrow: '▼' };
  };

  const selectedItem =
    indices.find((item) => item.id === selectedId) ?? null;

  return (
    <section
      aria-label={t.marketBarAria}
      className="mb-5 overflow-hidden rounded-xl border border-neutral-200 bg-white"
    >
      {/* Top Bar Header */}
      <div className="flex items-center justify-between gap-3 border-b border-neutral-100 px-4 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <TrendingUp
            className="h-3.5 w-3.5 shrink-0 text-[#1A73E8]"
            aria-hidden="true"
          />
          <h2 className="truncate text-xs font-bold tracking-tight text-neutral-800">
            {t.marketBarTitle}
          </h2>
          {updatedHHMM && !isLoading && (
            <span className="hidden whitespace-nowrap text-[11px] text-neutral-400 tabular-nums sm:inline">
              · {formatUpdatedTimeLocalized(updatedHHMM, lang)}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => void fetchMarkets(true)}
          disabled={isRefreshing || isLoading}
          aria-label={t.marketRefreshAria}
          className="flex min-h-[28px] shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-medium text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-800 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
        >
          <RefreshCw
            className={`h-3 w-3 ${isRefreshing ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>{t.refreshButton}</span>
        </button>
      </div>

      {/* Content Strip */}
      {isLoading ? (
        <div className="grid grid-cols-2 divide-x divide-y divide-neutral-100 sm:grid-cols-3 lg:grid-cols-6 lg:divide-y-0">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="space-y-1.5 px-3.5 py-3">
              <div className="h-3 w-16 animate-pulse rounded bg-neutral-200" />
              <div className="h-4 w-20 animate-pulse rounded bg-neutral-200" />
              <div className="h-3 w-24 animate-pulse rounded bg-neutral-100" />
            </div>
          ))}
        </div>
      ) : hasError && indices.length === 0 ? (
        <div className="flex items-center justify-between gap-3 px-4 py-3 text-xs text-neutral-500">
          <span>{t.marketErrorLabel}</span>
          <button
            type="button"
            onClick={() => void fetchMarkets(true)}
            className="shrink-0 font-semibold text-[#1A73E8] hover:underline"
          >
            {t.marketRetryLabel}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 divide-x divide-y divide-neutral-100 sm:grid-cols-3 lg:grid-cols-6 lg:divide-y-0">
          {indices.map((item) => {
            const tone = getToneColors(item.direction);
            const isSelected = selectedId === item.id;
            const displayName = t.marketNames[item.id] ?? item.symbol;
            const pctStr = `${item.changePercent > 0 ? '+' : ''}${item.changePercent.toFixed(2)}%`;

            return (
              <button
                key={item.id}
                type="button"
                aria-expanded={isSelected}
                onClick={() =>
                  setSelectedId((prev) => (prev === item.id ? null : item.id))
                }
                className={`group flex flex-col justify-between px-3.5 py-2.5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1A73E8] ${
                  isSelected ? 'bg-[#F3F7FE]' : 'hover:bg-neutral-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-[11px] font-semibold text-neutral-600 group-hover:text-neutral-900">
                    {displayName}
                  </span>
                  <SparklineSvg
                    points={item.sparkline}
                    strokeColor={tone.strokeHex}
                    width={42}
                    height={15}
                  />
                </div>

                <div className="mt-1 text-[15px] font-bold tracking-tight text-neutral-900 tabular-nums">
                  {formatPrice(item.price)}
                </div>

                <div
                  className={`mt-0.5 flex items-center gap-1 whitespace-nowrap text-[11px] font-semibold tabular-nums ${tone.textClass}`}
                >
                  <span aria-hidden="true" className="text-[9px]">
                    {tone.arrow}
                  </span>
                  <span>{formatSignedChange(item.change)}</span>
                  <span>({pctStr})</span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Expanded Inline Detail Panel */}
      {selectedItem && (
        <div className="flex flex-col justify-between gap-4 border-t border-neutral-200 bg-[#F8FAFC] px-4 py-3 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
            <div>
              <span className="font-bold text-neutral-900">
                {t.marketNames[selectedItem.id]}
              </span>
              <span className="ml-1.5 text-neutral-400">
                {selectedItem.symbol} ·{' '}
                {selectedItem.marketState === 'open'
                  ? t.marketOpenLabel
                  : t.marketClosedLabel}
              </span>
            </div>

            <div className="text-neutral-500 tabular-nums">
              <span className="text-neutral-400">{t.marketPrevCloseLabel} </span>
              <span className="font-semibold text-neutral-800">
                {formatPrice(selectedItem.previousClose)}
              </span>
            </div>

            {typeof selectedItem.dayLow === 'number' &&
              typeof selectedItem.dayHigh === 'number' && (
                <div className="text-neutral-500 tabular-nums">
                  <span className="text-neutral-400">
                    {t.marketRangeLabel}{' '}
                  </span>
                  <span className="font-semibold text-neutral-800">
                    {formatPrice(selectedItem.dayLow)} –{' '}
                    {formatPrice(selectedItem.dayHigh)}
                  </span>
                </div>
              )}

            <div className="flex items-center gap-2 text-neutral-400">
              <span>{t.marketTrendLabel}</span>
              <SparklineSvg
                points={selectedItem.sparkline}
                strokeColor={getToneColors(selectedItem.direction).strokeHex}
                width={88}
                height={22}
              />
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onOpenEconomyNews}
              className="flex min-h-[32px] items-center gap-1 whitespace-nowrap rounded-lg border border-neutral-200 bg-white px-3 py-1 text-xs font-semibold text-neutral-700 transition-colors hover:border-[#4285F4] hover:text-[#1A73E8] focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
            >
              <span>{t.marketEconomyNewsBtn}</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onSearchMarketNews(selectedItem.searchKeyword)}
              className="flex min-h-[32px] items-center gap-1 whitespace-nowrap rounded-lg bg-[#1A73E8] px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-[#1557B0] focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
            >
              <Search className="h-3 w-3" aria-hidden="true" />
              <span>{t.marketSearchNewsBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedId(null)}
              aria-label={t.closeButton}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 transition-colors hover:bg-neutral-200/70 hover:text-neutral-700 focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
