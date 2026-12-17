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

export interface MarketsPayload {
  indices: MarketIndexItem[];
  updatedAt: string;
}

const CACHE_TTL_MS = 60_000;
let cachedMarkets: { payload: MarketsPayload; fetchedAt: number } | null = null;

interface NaverIndexItem {
  itemCode?: string;
  closePrice?: string;
  compareToPreviousClosePrice?: string;
  fluctuationsRatio?: string;
  compareToPreviousPrice?: { name?: string };
  marketStatus?: string;
}

interface YahooChartResponse {
  chart?: {
    result?: Array<{
      meta?: {
        symbol?: string;
        currency?: string;
        regularMarketPrice?: number;
        regularMarketChangePercent?: number;
        regularMarketDayHigh?: number;
        regularMarketDayLow?: number;
        regularMarketTime?: number;
        chartPreviousClose?: number;
      };
      indicators?: {
        quote?: Array<{
          close?: Array<number | null>;
        }>;
      };
    }>;
  };
}

function parseKoreanNumber(raw: string | undefined): number {
  if (!raw) return Number.NaN;
  return Number(raw.replace(/,/g, '').trim());
}

async function fetchNaverDomesticIndices(): Promise<Map<string, NaverIndexItem>> {
  const result = new Map<string, NaverIndexItem>();
  try {
    const response = await fetch(
      'https://polling.finance.naver.com/api/realtime/domestic/index/KOSPI,KOSDAQ',
      {
        signal: AbortSignal.timeout(4500),
        headers: {
          'User-Agent': 'Mozilla/5.0',
          Accept: 'application/json',
        },
      }
    );
    if (!response.ok) return result;
    const data = (await response.json()) as { datas?: NaverIndexItem[] };
    for (const entry of data.datas ?? []) {
      if (entry.itemCode) {
        result.set(entry.itemCode, entry);
      }
    }
  } catch {
    // Fallback to Yahoo Finance values if Naver polling endpoint times out
  }
  return result;
}

interface YahooQuoteData {
  price: number;
  change: number;
  changePercent: number;
  previousClose: number;
  dayHigh?: number;
  dayLow?: number;
  currency: string;
  sparkline: number[];
  updatedAt: string;
}

async function fetchYahooIndex(symbol: string): Promise<YahooQuoteData | null> {
  try {
    const encoded = encodeURIComponent(symbol);
    const response = await fetch(
      `https://query1.finance.yahoo.com/v8/finance/chart/${encoded}?interval=1d&range=7d`,
      {
        signal: AbortSignal.timeout(4500),
        headers: {
          'User-Agent': 'Mozilla/5.0',
          Accept: 'application/json',
        },
      }
    );
    if (!response.ok) return null;
    const data = (await response.json()) as YahooChartResponse;
    const entry = data.chart?.result?.[0];
    const meta = entry?.meta;
    if (!meta || typeof meta.regularMarketPrice !== 'number') return null;

    const price = meta.regularMarketPrice;
    const rawPct =
      typeof meta.regularMarketChangePercent === 'number'
        ? meta.regularMarketChangePercent
        : 0;
    const closes = (entry?.indicators?.quote?.[0]?.close ?? []).filter(
      (v): v is number => typeof v === 'number' && Number.isFinite(v)
    );

    const previousClose =
      rawPct !== -100
        ? price / (1 + rawPct / 100)
        : (meta.chartPreviousClose ?? price);
    const change = price - previousClose;

    const sparkline = closes.length >= 2 ? closes : [previousClose, price];
    const marketTime =
      typeof meta.regularMarketTime === 'number'
        ? new Date(meta.regularMarketTime * 1000).toISOString()
        : new Date().toISOString();

    return {
      price,
      change,
      changePercent: rawPct,
      previousClose,
      dayHigh:
        typeof meta.regularMarketDayHigh === 'number'
          ? meta.regularMarketDayHigh
          : undefined,
      dayLow:
        typeof meta.regularMarketDayLow === 'number'
          ? meta.regularMarketDayLow
          : undefined,
      currency: meta.currency || 'USD',
      sparkline,
      updatedAt: marketTime,
    };
  } catch {
    return null;
  }
}

function buildDomesticItem(params: {
  id: 'kospi' | 'kosdaq';
  symbol: string;
  searchKeyword: string;
  naver?: NaverIndexItem;
  yahoo: YahooQuoteData | null;
}): MarketIndexItem | null {
  const { id, symbol, searchKeyword, naver, yahoo } = params;

  if (naver) {
    const price = parseKoreanNumber(naver.closePrice);
    const absChange = parseKoreanNumber(naver.compareToPreviousClosePrice);
    const absPct = parseKoreanNumber(naver.fluctuationsRatio);
    const dirName = naver.compareToPreviousPrice?.name;

    if (Number.isFinite(price) && price > 0) {
      const sign =
        dirName === 'FALLING' || dirName === 'LOWER_LIMIT'
          ? -1
          : dirName === 'RISING' || dirName === 'UPPER_LIMIT'
            ? 1
            : 0;
      const change = Number.isFinite(absChange) ? Math.abs(absChange) * sign : 0;
      const changePercent = Number.isFinite(absPct) ? Math.abs(absPct) * sign : 0;
      const direction: MarketIndexItem['direction'] =
        sign > 0 ? 'up' : sign < 0 ? 'down' : 'flat';
      const previousClose = price - change;
      const sparkline =
        yahoo && yahoo.sparkline.length >= 2
          ? [...yahoo.sparkline.slice(0, -1), price]
          : [previousClose, price];

      return {
        id,
        symbol,
        currency: 'KRW',
        price,
        change,
        changePercent,
        direction,
        marketState: naver.marketStatus === 'OPEN' ? 'open' : 'closed',
        previousClose,
        dayHigh: yahoo?.dayHigh,
        dayLow: yahoo?.dayLow,
        sparkline,
        searchKeyword,
        updatedAt: yahoo?.updatedAt ?? new Date().toISOString(),
      };
    }
  }

  if (!yahoo) return null;
  const direction: MarketIndexItem['direction'] =
    yahoo.change > 0.005 ? 'up' : yahoo.change < -0.005 ? 'down' : 'flat';

  return {
    id,
    symbol,
    currency: 'KRW',
    price: yahoo.price,
    change: yahoo.change,
    changePercent: yahoo.changePercent,
    direction,
    marketState: 'closed',
    previousClose: yahoo.previousClose,
    dayHigh: yahoo.dayHigh,
    dayLow: yahoo.dayLow,
    sparkline: yahoo.sparkline,
    searchKeyword,
    updatedAt: yahoo.updatedAt,
  };
}

function buildYahooItem(params: {
  id: MarketIndexId;
  symbol: string;
  searchKeyword: string;
  yahoo: YahooQuoteData | null;
}): MarketIndexItem | null {
  const { id, symbol, searchKeyword, yahoo } = params;
  if (!yahoo) return null;
  const direction: MarketIndexItem['direction'] =
    yahoo.change > 0.005 ? 'up' : yahoo.change < -0.005 ? 'down' : 'flat';

  return {
    id,
    symbol,
    currency: yahoo.currency,
    price: yahoo.price,
    change: yahoo.change,
    changePercent: yahoo.changePercent,
    direction,
    marketState: 'closed',
    previousClose: yahoo.previousClose,
    dayHigh: yahoo.dayHigh,
    dayLow: yahoo.dayLow,
    sparkline: yahoo.sparkline,
    searchKeyword,
    updatedAt: yahoo.updatedAt,
  };
}

export async function loadLiveMarkets(
  forceRefresh = false
): Promise<MarketsPayload> {
  const now = Date.now();
  if (
    !forceRefresh &&
    cachedMarkets &&
    now - cachedMarkets.fetchedAt < CACHE_TTL_MS &&
    cachedMarkets.payload.indices.length > 0
  ) {
    return cachedMarkets.payload;
  }

  const [naverMap, ks11, kq11, ixic, gspc, dji, krwx] = await Promise.all([
    fetchNaverDomesticIndices(),
    fetchYahooIndex('^KS11'),
    fetchYahooIndex('^KQ11'),
    fetchYahooIndex('^IXIC'),
    fetchYahooIndex('^GSPC'),
    fetchYahooIndex('^DJI'),
    fetchYahooIndex('KRW=X'),
  ]);

  const candidates = [
    buildDomesticItem({
      id: 'kospi',
      symbol: 'KOSPI',
      searchKeyword: '코스피',
      naver: naverMap.get('KOSPI'),
      yahoo: ks11,
    }),
    buildDomesticItem({
      id: 'kosdaq',
      symbol: 'KOSDAQ',
      searchKeyword: '코스닥',
      naver: naverMap.get('KOSDAQ'),
      yahoo: kq11,
    }),
    buildYahooItem({
      id: 'nasdaq',
      symbol: 'NASDAQ',
      searchKeyword: '나스닥',
      yahoo: ixic,
    }),
    buildYahooItem({
      id: 'sp500',
      symbol: 'S&P 500',
      searchKeyword: '증시',
      yahoo: gspc,
    }),
    buildYahooItem({
      id: 'dow',
      symbol: 'DOW',
      searchKeyword: '뉴욕증시',
      yahoo: dji,
    }),
    buildYahooItem({
      id: 'usdkrw',
      symbol: 'USD/KRW',
      searchKeyword: '환율',
      yahoo: krwx,
    }),
  ];

  const indices = candidates.filter(
    (item): item is MarketIndexItem => item !== null
  );

  if (indices.length > 0) {
    const payload: MarketsPayload = {
      indices,
      updatedAt: new Date(now).toISOString(),
    };
    cachedMarkets = { payload, fetchedAt: now };
    return payload;
  }

  if (cachedMarkets) {
    return cachedMarkets.payload;
  }

  throw new Error('실시간 증시 지수 데이터를 불러오지 못했습니다.');
}

let cachedUsdKrwQuote: { rate: number; fetchedAt: number } | null = null;
const USD_KRW_TTL_MS = 5 * 60_000;

export async function getLatestUsdKrwRate(): Promise<number | null> {
  const fromMarkets = cachedMarkets?.payload.indices.find(
    (item) => item.id === 'usdkrw'
  )?.price;
  if (typeof fromMarkets === 'number' && Number.isFinite(fromMarkets) && fromMarkets > 0) {
    cachedUsdKrwQuote = { rate: fromMarkets, fetchedAt: Date.now() };
    return fromMarkets;
  }

  if (
    cachedUsdKrwQuote &&
    Date.now() - cachedUsdKrwQuote.fetchedAt < USD_KRW_TTL_MS
  ) {
    return cachedUsdKrwQuote.rate;
  }

  const yahoo = await fetchYahooIndex('KRW=X');
  if (yahoo && Number.isFinite(yahoo.price) && yahoo.price > 0) {
    cachedUsdKrwQuote = { rate: yahoo.price, fetchedAt: Date.now() };
    return yahoo.price;
  }

  return cachedUsdKrwQuote?.rate ?? null;
}

