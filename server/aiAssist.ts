import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { ThinkingLevel, Type } from '@google/genai';
import { getGeminiApiKeys, getGeminiClientForKey } from './keyConfig.ts';

const MODEL_ID = 'gemini-4-hydrogen';
const FALLBACK_MODEL_ID = 'gemini-3.5-flash-lite';
const TTS_CANDIDATE_MODELS = [
  'gemini-3.8-flash-lite-tts',
  'gemini-3.8-flash-tts',
  'gemini-2.5-flash-preview-tts',
] as const;

const PRIMARY_QUOTA_COOLDOWN_MS = 10 * 60 * 1000;
let primaryQuotaCooldownUntil = 0;
const ttsModelCooldownUntil = new Map<string, number>();

function requireGeminiKeys() {
  const keys = getGeminiApiKeys();
  if (keys.length === 0) {
    throw new Error(
      'AI 기능에 필요한 GEMINI_API_KEY가 설정되지 않았습니다. Settings → Secrets에서 확인해 주세요.'
    );
  }
  return keys;
}

function extractJsonText(rawText: string): string {
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }
  return trimmed;
}

function parseGeminiErrorDetails(err: unknown): {
  code?: number;
  status?: string;
  message: string;
} {
  const rawMessage = err instanceof Error ? err.message : String(err ?? '');
  try {
    const parsed = JSON.parse(rawMessage) as {
      error?: { code?: number; status?: string; message?: string };
    };
    if (parsed?.error) {
      return {
        code: parsed.error.code,
        status: parsed.error.status,
        message: parsed.error.message || rawMessage,
      };
    }
  } catch {
    // Plain error string
  }
  const statusCode =
    typeof (err as { status?: unknown })?.status === 'number'
      ? ((err as { status: number }).status)
      : undefined;
  return { code: statusCode, message: rawMessage };
}

function isQuotaError(err: unknown): boolean {
  const details = parseGeminiErrorDetails(err);
  const text = `${details.status ?? ''} ${details.message}`.toUpperCase();
  return (
    details.code === 429 ||
    text.includes('RESOURCE_EXHAUSTED') ||
    text.includes('QUOTA') ||
    text.includes('RATE_LIMIT')
  );
}

function isTransientError(err: unknown): boolean {
  const details = parseGeminiErrorDetails(err);
  const text = details.message.toUpperCase();
  return (
    details.code === 500 ||
    details.code === 502 ||
    details.code === 503 ||
    details.code === 504 ||
    text.includes('UNAVAILABLE') ||
    text.includes('DEADLINE_EXCEEDED') ||
    text.includes('ECONNRESET') ||
    text.includes('ETIMEDOUT') ||
    text.includes('FETCH FAILED')
  );
}

function formatGeminiError(err: unknown, fallbackMessage: string): Error {
  const raw = err instanceof Error ? err.message : '';
  if (
    raw.includes('GEMINI_API_KEY') ||
    raw.includes('헤드라인이 없습니다') ||
    raw.includes('응답이 비어')
  ) {
    return err instanceof Error ? err : new Error(raw || fallbackMessage);
  }

  const details = parseGeminiErrorDetails(err);
  const upper = `${details.status ?? ''} ${details.message}`.toUpperCase();

  if (
    details.code === 429 ||
    upper.includes('RESOURCE_EXHAUSTED') ||
    upper.includes('QUOTA')
  ) {
    return new Error(
      'AI 서비스 호출 한도(429 RESOURCE_EXHAUSTED)를 초과했습니다. 잠시 후 다시 시도하거나 Settings → Secrets에서 유료 API 키를 선택해 주세요.'
    );
  }

  if (
    details.code === 400 ||
    details.code === 403 ||
    upper.includes('API_KEY_INVALID') ||
    upper.includes('PERMISSION_DENIED')
  ) {
    return new Error(
      'GEMINI_API_KEY가 유효하지 않거나 권한이 없습니다. Settings → Secrets에서 API 키를 확인해 주세요.'
    );
  }

  if (details.code === 404 || upper.includes('NOT_FOUND')) {
    return new Error(
      '요청한 AI 모델을 사용할 수 없습니다. 잠시 후 다시 시도해 주세요.'
    );
  }

  return new Error(fallbackMessage);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isKeyAuthError(err: unknown): boolean {
  const details = parseGeminiErrorDetails(err);
  const text = `${details.status ?? ''} ${details.message}`.toUpperCase();
  return (
    details.code === 400 ||
    details.code === 403 ||
    text.includes('API_KEY_INVALID') ||
    text.includes('PERMISSION_DENIED')
  );
}

async function generateJsonWithFallback(params: {
  contents: string | { parts: Array<Record<string, unknown>> };
  systemInstruction: string;
  responseSchema: Record<string, unknown>;
}): Promise<string> {
  const keys = requireGeminiKeys();
  const now = Date.now();
  const candidateModels =
    now < primaryQuotaCooldownUntil
      ? [FALLBACK_MODEL_ID, MODEL_ID]
      : [MODEL_ID, FALLBACK_MODEL_ID];

  let lastError: unknown;

  for (const { slot, apiKey } of keys) {
    const ai = getGeminiClientForKey(apiKey);
    for (const model of candidateModels) {
      const thinkingLevel =
        model === FALLBACK_MODEL_ID ? ThinkingLevel.MINIMAL : ThinkingLevel.LOW;

      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          const response = await ai.models.generateContent({
            model,
            contents: params.contents as never,
            config: {
              thinkingConfig: { thinkingLevel },
              systemInstruction: params.systemInstruction,
              responseMimeType: 'application/json',
              responseSchema: params.responseSchema as never,
            },
          });
          return extractJsonText(response.text ?? '{}');
        } catch (err) {
          lastError = err;
          if (isQuotaError(err)) {
            if (slot === 'primary' && model === MODEL_ID) {
              primaryQuotaCooldownUntil = Date.now() + PRIMARY_QUOTA_COOLDOWN_MS;
            }
            break; // Try next model or backup key
          }
          if (isKeyAuthError(err)) {
            break; // Fail over to backup key if available
          }
          if (isTransientError(err) && attempt === 0) {
            await sleep(450);
            continue;
          }
          throw err;
        }
      }
    }
  }

  throw lastError;
}

export interface AdCopyAiInput {
  mediaType: 'image' | 'video' | 'youtube';
  promptHint?: string;
  youtubeTitle?: string;
  youtubeAuthor?: string;
  fileName?: string;
  linkUrl?: string;
  imageInlineData?: {
    mimeType: string;
    base64Data: string;
  };
}

export interface AdCopyAiOutput {
  title: string;
  advertiser: string;
  description: string;
  ctaText: string;
  tags: string[];
}

export async function generateAdCopyWithAi(
  input: AdCopyAiInput
): Promise<AdCopyAiOutput> {

  const contextLines = [
    `미디어 유형: ${
      input.mediaType === 'youtube'
        ? '유튜브 영상'
        : input.mediaType === 'video'
          ? '업로드 동영상'
          : '배너 이미지'
    }`,
  ];
  if (input.youtubeTitle) {
    contextLines.push(`유튜브 영상 제목: ${input.youtubeTitle}`);
  }
  if (input.youtubeAuthor) {
    contextLines.push(`유튜브 채널명: ${input.youtubeAuthor}`);
  }
  if (input.fileName) {
    contextLines.push(`업로드 파일명: ${input.fileName}`);
  }
  if (input.linkUrl) {
    contextLines.push(`연결 링크: ${input.linkUrl}`);
  }
  if (input.promptHint) {
    contextLines.push(`운영자 요청 메모: ${input.promptHint}`);
  }

  const promptText =
    `당신은 한국 종합 뉴스 포털 'H뉴스차트'의 디지털 광고·영상 콘텐츠 에디터입니다.\n` +
    `아래 정보를 바탕으로 독자의 시선을 끌면서도 신뢰감 있는 스폰서 배너/영상 소개 문구를 한국어로 작성하세요.\n` +
    `- title: 40자 이내의 간결하고 매력적인 제목\n` +
    `- advertiser: 브랜드 또는 채널명 (15자 이내)\n` +
    `- description: 핵심 가치를 전달하는 1~2문장 설명 (100자 이내)\n` +
    `- ctaText: 클릭을 유도하는 짧은 버튼 문구 (예: 지금 확인하기, 영상 보기, 자세히 알아보기)\n` +
    `- tags: 관련 해시태그 키워드 3~4개 (# 기호 없이 단어만)\n\n` +
    contextLines.join('\n');

  const contents = input.imageInlineData
    ? {
        parts: [
          {
            inlineData: {
              mimeType: input.imageInlineData.mimeType,
              data: input.imageInlineData.base64Data,
            },
          },
          { text: promptText },
        ],
      }
    : promptText;

  try {
    const rawText = await generateJsonWithFallback({
      contents,
      systemInstruction:
        'Return only valid JSON matching the requested schema. Keep copy concise, natural Korean, and free of exaggerated spam claims.',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          advertiser: { type: Type.STRING },
          description: { type: Type.STRING },
          ctaText: { type: Type.STRING },
          tags: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ['title', 'advertiser', 'description', 'ctaText', 'tags'],
      },
    });
    const parsed = JSON.parse(rawText) as Partial<AdCopyAiOutput>;

    const title =
      typeof parsed.title === 'string' && parsed.title.trim()
        ? parsed.title.trim().slice(0, 120)
        : input.youtubeTitle || 'H뉴스차트 추천 스폰서';
    const advertiser =
      typeof parsed.advertiser === 'string' && parsed.advertiser.trim()
        ? parsed.advertiser.trim().slice(0, 60)
        : input.youtubeAuthor || 'SPONSOR';
    const description =
      typeof parsed.description === 'string'
        ? parsed.description.trim().slice(0, 240)
        : '';
    const ctaText =
      typeof parsed.ctaText === 'string' && parsed.ctaText.trim()
        ? parsed.ctaText.trim().slice(0, 32)
        : '자세히 보기';
    const tags = Array.isArray(parsed.tags)
      ? parsed.tags
          .filter((t): t is string => typeof t === 'string')
          .map((t) => t.replace(/^#+/, '').trim())
          .filter(Boolean)
          .slice(0, 5)
      : [];

    return { title, advertiser, description, ctaText, tags };
  } catch (err) {
    throw formatGeminiError(err, 'AI 광고 문구 생성 중 오류가 발생했습니다.');
  }
}

export interface ArticleBriefAiInput {
  id: string;
  targetLang: string;
  title: string;
  summary: string;
  category: string;
  press: string;
  content: string[];
}

export interface ArticleBriefAiOutput {
  headlineInsight: string;
  bullets: string[];
  keywords: string[];
}

const LANGUAGE_LABEL_MAP: Record<string, string> = {
  ko: 'Korean',
  en: 'English',
  ja: 'Japanese',
  zh: 'Simplified Chinese',
  es: 'Spanish',
  fr: 'French',
  de: 'German',
  vi: 'Vietnamese',
};

const briefCache = new Map<string, ArticleBriefAiOutput>();

export async function generateArticleBriefWithAi(
  input: ArticleBriefAiInput
): Promise<ArticleBriefAiOutput> {
  const digest = crypto
    .createHash('sha256')
    .update(JSON.stringify({ t: input.title, c: input.category, p: input.press }))
    .digest('hex')
    .slice(0, 16);
  const cacheKey = `${input.targetLang}:${input.id}:${digest}`;

  const cached = briefCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const langName = LANGUAGE_LABEL_MAP[input.targetLang] || 'Korean';

  try {
    const rawText = await generateJsonWithFallback({
      contents:
        `Provide a brief, original topic guide in ${langName} based strictly on the news headline metadata below (do NOT copy or fabricate third-party article body quotes).\n` +
        `- headlineInsight: One concise sentence explaining what topic this headline covers and why readers may want to open the original publisher link.\n` +
        `- bullets: Exactly 3 short reading-guide points (e.g., key topic focus, sector context, what to check in the original article) without inventing unverified facts.\n` +
        `- keywords: 3 to 4 short key terms extracted from the headline topic.\n\n` +
        `Category: ${input.category}\n` +
        `Press: ${input.press}\n` +
        `Headline: ${input.title}`,
      systemInstruction:
        'You are a copyright-compliant news index guide. Produce brief original topic orientation strictly from the headline metadata without reproducing third-party article text or inventing facts. Return valid JSON only.',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          headlineInsight: { type: Type.STRING },
          bullets: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          keywords: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ['headlineInsight', 'bullets', 'keywords'],
      },
    });

    const parsed = JSON.parse(rawText) as Partial<ArticleBriefAiOutput>;

    const fallbackGuide = `${input.press} · ${input.category} 헤드라인 안내`;
    const result: ArticleBriefAiOutput = {
      headlineInsight:
        typeof parsed.headlineInsight === 'string' && parsed.headlineInsight.trim()
          ? parsed.headlineInsight.trim()
          : fallbackGuide,
      bullets: Array.isArray(parsed.bullets)
        ? parsed.bullets
            .filter((b): b is string => typeof b === 'string' && b.trim().length > 0)
            .slice(0, 3)
        : [fallbackGuide],
      keywords: Array.isArray(parsed.keywords)
        ? parsed.keywords
            .filter((k): k is string => typeof k === 'string' && k.trim().length > 0)
            .slice(0, 4)
        : [input.category],
    };

    if (briefCache.size >= 400) {
      const oldest = briefCache.keys().next().value;
      if (oldest) briefCache.delete(oldest);
    }
    briefCache.set(cacheKey, result);
    return result;
  } catch (err) {
    throw formatGeminiError(
      err,
      'AI 기사 요약을 생성하는 중 오류가 발생했습니다.'
    );
  }
}

export interface LiveHeadlineItem {
  category: string;
  press: string;
  title: string;
}

export interface LiveThreeLineBriefInput {
  category: string;
  targetLang: string;
  headlines: LiveHeadlineItem[];
  forceRefresh?: boolean;
}

export interface LiveThreeLineBriefOutput {
  briefing: string;
  keywords: string[];
  generatedAt: string;
}

const LIVE_BRIEF_TTL_MS = 20 * 60 * 1000;
const LIVE_BRIEF_FORCE_MIN_INTERVAL_MS = 90 * 1000;
const LIVE_BRIEF_CACHE_PATH = path.resolve(
  process.cwd(),
  '.data',
  'live-brief-cache.json'
);

interface LiveBriefCacheEntry {
  data: LiveThreeLineBriefOutput;
  expiresAt: number;
  savedAt: number;
}

const liveBriefCache = new Map<string, LiveBriefCacheEntry>();
const liveBriefInFlight = new Map<string, Promise<LiveThreeLineBriefOutput>>();
let liveBriefDiskLoaded = false;

function ensureLiveBriefCacheLoaded(): void {
  if (liveBriefDiskLoaded) return;
  liveBriefDiskLoaded = true;
  try {
    if (!fs.existsSync(LIVE_BRIEF_CACHE_PATH)) return;
    const raw = fs.readFileSync(LIVE_BRIEF_CACHE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Record<string, LiveBriefCacheEntry>;
    const now = Date.now();
    for (const [k, entry] of Object.entries(parsed)) {
      if (
        k.startsWith('v2-100ch:') &&
        entry?.data?.briefing &&
        typeof entry.expiresAt === 'number' &&
        entry.expiresAt > now
      ) {
        liveBriefCache.set(k, entry);
      }
    }
  } catch {
    // Ignore malformed disk cache
  }
}

function persistLiveBriefCache(): void {
  try {
    const dir = path.dirname(LIVE_BRIEF_CACHE_PATH);
    fs.mkdirSync(dir, { recursive: true });
    const now = Date.now();
    const serializable: Record<string, LiveBriefCacheEntry> = {};
    for (const [k, entry] of liveBriefCache.entries()) {
      if (entry.expiresAt > now) {
        serializable[k] = entry;
      }
    }
    fs.writeFileSync(
      LIVE_BRIEF_CACHE_PATH,
      JSON.stringify(serializable, null, 2),
      'utf8'
    );
  } catch {
    // Ignore disk write failure in read-only environments
  }
}

function clampBriefingTo100Chars(raw: string): string {
  const clean = raw
    .replace(/^["'“”]+|["'“”]+$/g, '')
    .replace(/\*\*/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (clean.length <= 100) return clean;

  const sliced = clean.slice(0, 100);
  const lastPeriod = sliced.lastIndexOf('.');
  if (lastPeriod >= 55) {
    return sliced.slice(0, lastPeriod + 1).trim();
  }
  const lastSpace = sliced.lastIndexOf(' ');
  if (lastSpace >= 55) {
    return `${sliced.slice(0, lastSpace).trimEnd()}`.slice(0, 100);
  }
  return `${clean.slice(0, 99)}…`;
}

export async function generateLiveThreeLineSummaryWithAi(
  input: LiveThreeLineBriefInput
): Promise<LiveThreeLineBriefOutput> {
  ensureLiveBriefCacheLoaded();

  const normalizedHeadlines = input.headlines
    .filter((h) => h.title.trim().length > 0)
    .slice(0, 21);

  if (normalizedHeadlines.length === 0) {
    throw new Error('실시간 브리핑할 헤드라인이 없습니다.');
  }

  const digest = crypto
    .createHash('sha256')
    .update(
      normalizedHeadlines.map((h) => `${h.category}|${h.title}`).join('\n')
    )
    .digest('hex')
    .slice(0, 16);

  const cacheKey = `v2-100ch:${input.targetLang}:${input.category}:${digest}`;
  const now = Date.now();
  const cached = liveBriefCache.get(cacheKey);

  if (cached && cached.expiresAt > now) {
    if (!input.forceRefresh) {
      return cached.data;
    }
    // Prevent rapid repeated refreshes on identical headlines from burning API quota
    if (now - cached.savedAt < LIVE_BRIEF_FORCE_MIN_INTERVAL_MS) {
      return cached.data;
    }
  }

  const existingPromise = liveBriefInFlight.get(cacheKey);
  if (existingPromise) {
    return existingPromise;
  }

  const task = (async (): Promise<LiveThreeLineBriefOutput> => {
    const langName = LANGUAGE_LABEL_MAP[input.targetLang] || 'Korean';

    const headlineListText = normalizedHeadlines
      .map((item, idx) => `${idx + 1}. [${item.category} / ${item.press}] ${item.title}`)
      .join('\n');

    try {
      const rawText = await generateJsonWithFallback({
        contents:
          `Synthesize the current live news headlines below into ONE crisp real-time AI briefing in ${langName} for the "${input.category}" section.\n\n` +
          `Strict Requirements:\n` +
          `- briefing: ONE concise, natural, complete sentence summarizing the top real-time trend for "${input.category}" strictly within 100 characters (aim for 65 to 95 characters including spaces, NEVER exceed 100 characters). Do NOT use bullet points, line breaks, or numbered 3-line lists. Ground strictly in the provided headlines without inventing unstated facts or copying full headlines verbatim.\n` +
          `- keywords: 4 to 5 concise trending keywords (no # prefix).\n\n` +
          `Live Headlines:\n${headlineListText}`,
        systemInstruction:
          'You are the real-time briefing editor for HNewsChart. Produce one single-sentence trend briefing strictly under 100 characters (including spaces) grounded in public headlines. Return valid JSON only.',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            briefing: { type: Type.STRING },
            keywords: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: ['briefing', 'keywords'],
        },
      });

      const parsed = JSON.parse(rawText) as {
        briefing?: unknown;
        keywords?: unknown;
      };

      const rawBriefing =
        typeof parsed.briefing === 'string' ? parsed.briefing.trim() : '';
      const briefing = clampBriefingTo100Chars(rawBriefing);

      if (!briefing) {
        throw new Error('실시간 AI 브리핑 응답이 비어 있습니다.');
      }

      const keywords = Array.isArray(parsed.keywords)
        ? parsed.keywords
            .filter((k): k is string => typeof k === 'string' && k.trim().length > 0)
            .map((k) => k.replace(/^#+/, '').trim().slice(0, 20))
            .filter(Boolean)
            .slice(0, 5)
        : [];

      const generatedAt = new Date().toISOString();
      const result: LiveThreeLineBriefOutput = {
        briefing,
        keywords,
        generatedAt,
      };

      if (liveBriefCache.size >= 120) {
        const oldestKey = liveBriefCache.keys().next().value;
        if (oldestKey) liveBriefCache.delete(oldestKey);
      }
      const savedAt = Date.now();
      liveBriefCache.set(cacheKey, {
        data: result,
        expiresAt: savedAt + LIVE_BRIEF_TTL_MS,
        savedAt,
      });
      persistLiveBriefCache();

      return result;
    } catch (err) {
      throw formatGeminiError(
        err,
        '실시간 AI 브리핑을 불러오는 중 오류가 발생했습니다.'
      );
    }
  })();

  liveBriefInFlight.set(cacheKey, task);
  try {
    return await task;
  } finally {
    liveBriefInFlight.delete(cacheKey);
  }
}

export type NewsAnchorVoiceName =
  | 'Kore'
  | 'Charon'
  | 'Fenrir'
  | 'Puck'
  | 'Zephyr';

export const ALLOWED_ANCHOR_VOICES = new Set<NewsAnchorVoiceName>([
  'Kore',
  'Charon',
  'Fenrir',
  'Puck',
  'Zephyr',
]);

export interface NewsVideoTtsSegmentInput {
  id: string;
  text: string;
}

export interface NewsVideoTtsSegmentOutput {
  id: string;
  audioBase64: string;
  mimeType: string;
}

const TTS_CACHE_TTL_MS = 60 * 60 * 1000;
const TTS_DISK_CACHE_DIR = path.resolve(process.cwd(), '.data', 'tts-cache');
const ttsSegmentCache = new Map<
  string,
  { audioBase64: string; mimeType: string; expiresAt: number }
>();

function readTtsDiskCache(
  key: string
): { audioBase64: string; mimeType: string } | null {
  try {
    const filePath = path.resolve(TTS_DISK_CACHE_DIR, `${key}.json`);
    if (!filePath.startsWith(TTS_DISK_CACHE_DIR + path.sep)) return null;
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw) as {
      audioBase64?: string;
      mimeType?: string;
      expiresAt?: number;
    };
    if (
      typeof parsed.audioBase64 === 'string' &&
      parsed.audioBase64 &&
      typeof parsed.expiresAt === 'number' &&
      parsed.expiresAt > Date.now()
    ) {
      return {
        audioBase64: parsed.audioBase64,
        mimeType: parsed.mimeType || 'audio/wav',
      };
    }
    return null;
  } catch {
    return null;
  }
}

function writeTtsDiskCache(
  key: string,
  entry: { audioBase64: string; mimeType: string; expiresAt: number }
): void {
  try {
    fs.mkdirSync(TTS_DISK_CACHE_DIR, { recursive: true });
    const filePath = path.resolve(TTS_DISK_CACHE_DIR, `${key}.json`);
    if (!filePath.startsWith(TTS_DISK_CACHE_DIR + path.sep)) return;
    fs.writeFileSync(filePath, JSON.stringify(entry), 'utf8');
  } catch {
    // Ignore disk write failure
  }
}

async function synthesizeSingleBroadcastLine(
  text: string,
  voiceName: NewsAnchorVoiceName,
  lang: string
): Promise<{ audioBase64: string; mimeType: string }> {
  const cleanText = text.trim().slice(0, 320);
  const key = crypto
    .createHash('sha256')
    .update(`${voiceName}|${lang}|${cleanText}`)
    .digest('hex')
    .slice(0, 24);

  const now = Date.now();
  const cached = ttsSegmentCache.get(key);
  if (cached && cached.expiresAt > now) {
    return { audioBase64: cached.audioBase64, mimeType: cached.mimeType };
  }

  const diskCached = readTtsDiskCache(key);
  if (diskCached) {
    ttsSegmentCache.set(key, {
      ...diskCached,
      expiresAt: now + TTS_CACHE_TTL_MS,
    });
    return diskCached;
  }

  const keys = requireGeminiKeys();
  const style =
    lang === 'ko'
      ? 'Poised, warm, intelligent late-30s Korean female narrator, crisp articulation and clear broadcast cadence'
      : 'Poised, warm and clear multilingual narrator, crisp articulation and natural broadcast cadence';

  const activeModels = [
    ...TTS_CANDIDATE_MODELS.filter(
      (m) => (ttsModelCooldownUntil.get(m) ?? 0) <= now
    ),
    ...TTS_CANDIDATE_MODELS.filter(
      (m) => (ttsModelCooldownUntil.get(m) ?? 0) > now
    ),
  ];

  let lastError: unknown;

  for (const { slot, apiKey } of keys) {
    const ttsAi = getGeminiClientForKey(apiKey, { apiVersion: 'v1beta' });
    for (const model of activeModels) {
      const usesSpeechMetadata = model.startsWith('gemini-3.8-');
      const partsPayload = usesSpeechMetadata
        ? [{ text: cleanText, speechMetadata: { style } }]
        : [{ text: cleanText }];

      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          const response = await ttsAi.models.generateContent({
            model,
            contents: [
              {
                role: 'user',
                parts: partsPayload as never,
              },
            ],
            config: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName },
                },
              },
            },
          });

          const inlinePart =
            response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
          const audioBase64 = inlinePart?.data;
          const mimeType = inlinePart?.mimeType || 'audio/wav';

          if (!audioBase64) {
            throw new Error('내레이션 음성을 생성하지 못했습니다.');
          }

          const entry = {
            audioBase64,
            mimeType,
            expiresAt: Date.now() + TTS_CACHE_TTL_MS,
          };
          if (ttsSegmentCache.size >= 60) {
            const oldest = ttsSegmentCache.keys().next().value;
            if (oldest) ttsSegmentCache.delete(oldest);
          }
          ttsSegmentCache.set(key, entry);
          writeTtsDiskCache(key, entry);

          return { audioBase64, mimeType };
        } catch (err) {
          lastError = err;
          if (isQuotaError(err)) {
            if (slot === 'primary') {
              ttsModelCooldownUntil.set(
                model,
                Date.now() + PRIMARY_QUOTA_COOLDOWN_MS
              );
            }
            break; // Immediately fall back to next TTS model or backup key
          }
          if (isTransientError(err) && attempt === 0) {
            await sleep(450);
            continue;
          }
          break;
        }
      }
    }
  }

  throw formatGeminiError(
    lastError,
    '내레이션 음성을 생성하는 중 오류가 발생했습니다.'
  );
}

export async function generateNewsVideoTtsWithAi(input: {
  segments: NewsVideoTtsSegmentInput[];
  voiceName: NewsAnchorVoiceName;
  lang: string;
}): Promise<NewsVideoTtsSegmentOutput[]> {
  const validSegments = input.segments
    .filter((s) => s.text.trim().length > 0)
    .slice(0, 6);

  if (validSegments.length === 0) {
    throw new Error('음성으로 변환할 내레이션 문장이 없습니다.');
  }

  const results: NewsVideoTtsSegmentOutput[] = [];
  const batchSize = 2;
  for (let i = 0; i < validSegments.length; i += batchSize) {
    const batch = validSegments.slice(i, i + batchSize);
    const batchResults = await Promise.all(
      batch.map(async (seg) => {
        const audio = await synthesizeSingleBroadcastLine(
          seg.text,
          input.voiceName,
          input.lang
        );
        return {
          id: seg.id,
          audioBase64: audio.audioBase64,
          mimeType: audio.mimeType,
        };
      })
    );
    results.push(...batchResults);
  }

  return results;
}

export interface AdSubtitleTranslateCue {
  index: number;
  text: string;
}

export interface AdSubtitleTranslateInput {
  adId: string;
  targetLang: string;
  title: string;
  advertiser: string;
  description: string;
  ctaText: string;
  tags: string[];
  cues: AdSubtitleTranslateCue[];
}

export interface AdSubtitleTranslateOutput {
  targetLang: string;
  title: string;
  advertiser: string;
  description: string;
  ctaText: string;
  tags: string[];
  cues: AdSubtitleTranslateCue[];
}

const AD_TRANSLATE_CACHE_PATH = path.resolve(
  process.cwd(),
  '.data',
  'ad-subtitle-cache.json'
);
const adTranslateCache = new Map<string, AdSubtitleTranslateOutput>();
let adTranslateDiskLoaded = false;

function ensureAdTranslateCacheLoaded(): void {
  if (adTranslateDiskLoaded) return;
  adTranslateDiskLoaded = true;
  try {
    if (!fs.existsSync(AD_TRANSLATE_CACHE_PATH)) return;
    const raw = fs.readFileSync(AD_TRANSLATE_CACHE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Record<string, AdSubtitleTranslateOutput>;
    for (const [k, entry] of Object.entries(parsed)) {
      if (entry && typeof entry.title === 'string' && Array.isArray(entry.cues)) {
        adTranslateCache.set(k, entry);
      }
    }
  } catch {
    // Ignore malformed cache
  }
}

function persistAdTranslateCache(): void {
  try {
    fs.mkdirSync(path.dirname(AD_TRANSLATE_CACHE_PATH), { recursive: true });
    const obj: Record<string, AdSubtitleTranslateOutput> = {};
    for (const [k, v] of adTranslateCache.entries()) {
      obj[k] = v;
    }
    fs.writeFileSync(
      AD_TRANSLATE_CACHE_PATH,
      JSON.stringify(obj, null, 2),
      'utf8'
    );
  } catch {
    // Ignore write failure
  }
}

export async function translateSponsorAdWithAi(
  input: AdSubtitleTranslateInput
): Promise<AdSubtitleTranslateOutput> {
  ensureAdTranslateCacheLoaded();

  const targetLang = LANGUAGE_LABEL_MAP[input.targetLang]
    ? input.targetLang
    : 'en';
  const langName = LANGUAGE_LABEL_MAP[targetLang] || 'English';

  const cleanCues = input.cues
    .filter((c) => Number.isInteger(c.index) && typeof c.text === 'string' && c.text.trim())
    .slice(0, 80)
    .map((c) => ({ index: c.index, text: c.text.trim().slice(0, 300) }));

  const digest = crypto
    .createHash('sha256')
    .update(
      JSON.stringify({
        adId: input.adId,
        targetLang,
        title: input.title,
        advertiser: input.advertiser,
        description: input.description,
        ctaText: input.ctaText,
        tags: input.tags,
        cues: cleanCues,
      })
    )
    .digest('hex')
    .slice(0, 20);

  const cacheKey = `${targetLang}:${digest}`;
  const cached = adTranslateCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  try {
    const rawText = await generateJsonWithFallback({
      contents:
        `Translate the following sponsor video/ad metadata and timed subtitle cues naturally into ${langName}.\n` +
        `- Keep brand names recognizable while translating descriptive words cleanly into natural ${langName}.\n` +
        `- Preserve every cue's exact "index" number and keep subtitle lines concise and natural to read on screen.\n\n` +
        JSON.stringify({
          title: input.title,
          advertiser: input.advertiser,
          description: input.description,
          ctaText: input.ctaText,
          tags: input.tags,
          cues: cleanCues,
        }),
      systemInstruction:
        'You are a professional subtitle & digital media translator. Translate concisely and accurately into the requested language and return valid JSON only matching the schema.',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          advertiser: { type: Type.STRING },
          description: { type: Type.STRING },
          ctaText: { type: Type.STRING },
          tags: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          cues: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                index: { type: Type.INTEGER },
                text: { type: Type.STRING },
              },
              required: ['index', 'text'],
            },
          },
        },
        required: ['title', 'advertiser', 'description', 'ctaText', 'tags', 'cues'],
      },
    });

    const parsed = JSON.parse(rawText) as Partial<AdSubtitleTranslateOutput>;
    const cueMap = new Map<number, string>();
    if (Array.isArray(parsed.cues)) {
      for (const item of parsed.cues) {
        if (
          item &&
          typeof item.index === 'number' &&
          typeof item.text === 'string' &&
          item.text.trim()
        ) {
          cueMap.set(item.index, item.text.trim().slice(0, 320));
        }
      }
    }

    const result: AdSubtitleTranslateOutput = {
      targetLang,
      title:
        typeof parsed.title === 'string' && parsed.title.trim()
          ? parsed.title.trim().slice(0, 160)
          : input.title,
      advertiser:
        typeof parsed.advertiser === 'string' && parsed.advertiser.trim()
          ? parsed.advertiser.trim().slice(0, 80)
          : input.advertiser,
      description:
        typeof parsed.description === 'string'
          ? parsed.description.trim().slice(0, 400)
          : input.description,
      ctaText:
        typeof parsed.ctaText === 'string' && parsed.ctaText.trim()
          ? parsed.ctaText.trim().slice(0, 48)
          : input.ctaText,
      tags: Array.isArray(parsed.tags)
        ? parsed.tags
            .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
            .map((t) => t.replace(/^#+/, '').trim().slice(0, 30))
            .slice(0, 6)
        : input.tags,
      cues: cleanCues.map((c) => ({
        index: c.index,
        text: cueMap.get(c.index) || c.text,
      })),
    };

    if (adTranslateCache.size >= 80) {
      const oldest = adTranslateCache.keys().next().value;
      if (oldest) adTranslateCache.delete(oldest);
    }
    adTranslateCache.set(cacheKey, result);
    persistAdTranslateCache();

    return result;
  } catch (err) {
    throw formatGeminiError(
      err,
      '스폰서 영상 자막 번역 중 오류가 발생했습니다.'
    );
  }
}

function formatVttTimestamp(seconds: number): string {
  const clamped = Math.max(0, seconds);
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = Math.floor(clamped % 60);
  const ms = Math.round((clamped - Math.floor(clamped)) * 1000);
  const p2 = (n: number) => String(n).padStart(2, '0');
  const p3 = (n: number) => String(n).padStart(3, '0');
  return `${p2(hrs)}:${p2(mins)}:${p2(secs)}.${p3(Math.min(999, ms))}`;
}

export async function transcribeAdVideoToVttWithAi(input: {
  audioBase64?: string;
  mimeType?: string;
  title?: string;
  description?: string;
  promptHint?: string;
}): Promise<string> {
  try {
    if (input.audioBase64 && input.mimeType) {
      const keys = requireGeminiKeys();
      const ai = getGeminiClientForKey(keys[0].apiKey);
      try {
        const transcriptRes = await ai.models.generateContent({
          model: 'gemini-3.5-transcribe',
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: input.mimeType,
                  data: input.audioBase64,
                },
              },
              {
                text: 'Transcribe the spoken audio accurately in its original language, keeping natural sentence breaks.',
              },
            ],
          },
        });
        const transcriptText = (transcriptRes.text ?? '').trim();
        if (transcriptText) {
          const sentences = transcriptText
            .split(/(?<=[.!?。？！\n])\s+/)
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 40);
          const cues = sentences.map((text, idx) => ({
            startSec: idx * 4,
            endSec: (idx + 1) * 4,
            text,
          }));
          return (
            'WEBVTT\n\n' +
            cues
              .map(
                (c, idx) =>
                  `${idx + 1}\n${formatVttTimestamp(c.startSec)} --> ${formatVttTimestamp(c.endSec)}\n${c.text}`
              )
              .join('\n\n') +
            '\n'
          );
        }
      } catch {
        // Fall through to structured multimedia transcription via fallback models
      }

      const rawText = await generateJsonWithFallback({
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: input.mimeType,
                data: input.audioBase64,
              },
            },
            {
              text:
                'Transcribe the audio track into concise timed subtitle cues in the original spoken language.\n' +
                '- Return startSec (number), endSec (number, > startSec), and text (short subtitle line).',
            },
          ],
        },
        systemInstruction:
          'You are a video subtitle transcriber. Output valid JSON matching the schema with accurate timed subtitle cues.',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            cues: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  startSec: { type: Type.NUMBER },
                  endSec: { type: Type.NUMBER },
                  text: { type: Type.STRING },
                },
                required: ['startSec', 'endSec', 'text'],
              },
            },
          },
          required: ['cues'],
        },
      });

      const parsed = JSON.parse(rawText) as {
        cues?: Array<{ startSec?: number; endSec?: number; text?: string }>;
      };
      const validCues = Array.isArray(parsed.cues)
        ? parsed.cues
            .filter(
              (c) =>
                typeof c.startSec === 'number' &&
                typeof c.endSec === 'number' &&
                c.endSec > c.startSec &&
                typeof c.text === 'string' &&
                c.text.trim().length > 0
            )
            .slice(0, 60)
        : [];
      if (validCues.length > 0) {
        return (
          'WEBVTT\n\n' +
          validCues
            .map(
              (c, idx) =>
                `${idx + 1}\n${formatVttTimestamp(c.startSec!)} --> ${formatVttTimestamp(c.endSec!)}\n${c.text!.trim()}`
            )
            .join('\n\n') +
          '\n'
        );
      }
    }

    throw new Error('영상에서 추출할 음성 트랙 또는 자막 소스가 없습니다.');
  } catch (err) {
    throw formatGeminiError(
      err,
      '영상 자막 추출 중 오류가 발생했습니다.'
    );
  }
}

export interface AiSearchHeadlineInput {
  id: string;
  category: string;
  press: string;
  title: string;
}

export interface AiSearchInput {
  query: string;
  targetLang?: string;
  headlines?: AiSearchHeadlineInput[];
}

export interface AiSearchSourceCitation {
  url: string;
  title?: string;
}

export interface AiSearchOutput {
  query: string;
  correctedQuery: string | null;
  correctionReason: string | null;
  answer: string;
  matchedDomains: string[];
  matchedArticleIds: string[];
  relatedKeywords: string[];
  sources: AiSearchSourceCitation[];
  generatedAt: string;
  cacheHit?: boolean;
}

const AI_SEARCH_CACHE_TTL_MS = 30 * 60 * 1000;
const aiSearchCache = new Map<
  string,
  { data: AiSearchOutput; expiresAt: number }
>();
const aiSearchInFlight = new Map<string, Promise<AiSearchOutput>>();

const SEARCH_LANGUAGE_NAMES: Record<string, string> = {
  ko: '한국어 (Korean)',
  en: 'English',
  ja: '日本語 (Japanese)',
  zh: '中文 (Chinese)',
  es: 'Español (Spanish)',
  fr: 'Français (French)',
  de: 'Deutsch (German)',
  vi: 'Tiếng Việt (Vietnamese)',
};

function sanitizeCitationUrl(rawUrl: string | undefined): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function parseLabeledSearchResponse(
  rawText: string,
  validHeadlineIds: Set<string>
): Omit<AiSearchOutput, 'query' | 'sources' | 'generatedAt'> {
  const cleaned = rawText.replace(/\r\n/g, '\n').trim();
  const lines = cleaned.split('\n');

  const buckets: Record<string, string[]> = {
    CORRECTED_QUERY: [],
    CORRECTION_REASON: [],
    ANSWER: [],
    MATCHED_DOMAINS: [],
    MATCHED_ARTICLE_IDS: [],
    RELATED_KEYWORDS: [],
  };

  let currentKey: keyof typeof buckets | null = null;
  const tagRegex =
    /^(?:\*\*|[-*]\s*)*(CORRECTED_QUERY|CORRECTION_REASON|ANSWER|MATCHED_DOMAINS|MATCHED_ARTICLE_IDS|RELATED_KEYWORDS)(?:\*\*)?\s*:\s*(.*)$/i;

  for (const line of lines) {
    const match = line.trim().match(tagRegex);
    if (match) {
      currentKey = match[1].toUpperCase() as keyof typeof buckets;
      const remainder = match[2].replace(/^\*\*\s*/, '').trim();
      if (remainder) buckets[currentKey].push(remainder);
    } else if (currentKey) {
      const trimmedLine = line.trim();
      if (trimmedLine) buckets[currentKey].push(trimmedLine);
    }
  }

  const normalizeNone = (val: string): string | null => {
    const stripMd = val.replace(/^`+|`+$/g, '').replace(/^\*+|\*+$/g, '').trim();
    if (!stripMd || /^none$/i.test(stripMd) || stripMd === '없음' || stripMd === '-') {
      return null;
    }
    return stripMd;
  };

  const correctedQuery = normalizeNone(buckets.CORRECTED_QUERY.join(' '));
  const correctionReason = correctedQuery
    ? normalizeNone(buckets.CORRECTION_REASON.join(' '))
    : null;

  const rawAnswer = buckets.ANSWER.join(' ').trim();
  const answer =
    normalizeNone(rawAnswer) ||
    cleaned
      .replace(tagRegex, '')
      .slice(0, 600)
      .trim();

  const rawDomains = normalizeNone(buckets.MATCHED_DOMAINS.join(',')) || '';
  const matchedDomains = Array.from(
    new Set(
      rawDomains
        .split(/[,\s|]+/)
        .map((d) =>
          d
            .trim()
            .toLowerCase()
            .replace(/^https?:\/\//, '')
            .replace(/^www\./, '')
            .replace(/\/.*$/, '')
            .replace(/[.,;:`'"]+$/, '')
        )
        .filter((d) => /^[a-z0-9.-]+\.[a-z]{2,}$/.test(d))
    )
  ).slice(0, 6);

  const rawArticleIds = normalizeNone(buckets.MATCHED_ARTICLE_IDS.join(',')) || '';
  const matchedArticleIds = Array.from(
    new Set(
      rawArticleIds
        .split(/[,\s|]+/)
        .map((id) => id.trim().replace(/[`'"]/g, ''))
        .filter((id) => id && validHeadlineIds.has(id))
    )
  ).slice(0, 5);

  const rawKeywords = normalizeNone(buckets.RELATED_KEYWORDS.join('|')) || '';
  const relatedKeywords = Array.from(
    new Set(
      rawKeywords
        .split(/[|,\n]+/)
        .map((k) => k.replace(/^#+/, '').trim().slice(0, 28))
        .filter((k) => k && !/^none$/i.test(k))
    )
  ).slice(0, 4);

  return {
    correctedQuery: correctedQuery ? correctedQuery.slice(0, 80) : null,
    correctionReason: correctionReason ? correctionReason.slice(0, 180) : null,
    answer: answer.slice(0, 800),
    matchedDomains,
    matchedArticleIds,
    relatedKeywords,
  };
}

function buildAiSearchCacheKey(input: AiSearchInput): {
  query: string;
  targetLang: string;
  headlines: AiSearchHeadlineInput[];
  cacheKey: string;
} {
  const query = input.query.trim().slice(0, 160);
  const targetLang = (input.targetLang || 'ko').trim().toLowerCase();
  const headlines = (input.headlines || []).slice(0, 20);
  const headlineSignature = headlines
    .slice(0, 6)
    .map((h) => h.id)
    .join(',');

  const cacheKey = crypto
    .createHash('sha256')
    .update(`${targetLang}|${query.toLowerCase()}|${headlineSignature}`)
    .digest('hex')
    .slice(0, 24);

  return { query, targetLang, headlines, cacheKey };
}

export function peekAiSearchCache(input: AiSearchInput): AiSearchOutput | null {
  const { cacheKey } = buildAiSearchCacheKey(input);
  const cached = aiSearchCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return { ...cached.data, cacheHit: true };
  }
  return null;
}

export async function searchWithAi(
  input: AiSearchInput
): Promise<AiSearchOutput> {
  const { query, targetLang, headlines, cacheKey } =
    buildAiSearchCacheKey(input);
  if (!query) {
    throw new Error('검색어를 입력해 주세요.');
  }

  const langLabel = SEARCH_LANGUAGE_NAMES[targetLang] || '한국어 (Korean)';

  const now = Date.now();
  const cached = aiSearchCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    return { ...cached.data, cacheHit: true };
  }

  const existingTask = aiSearchInFlight.get(cacheKey);
  if (existingTask) {
    return existingTask;
  }

  const task = (async (): Promise<AiSearchOutput> => {
    try {
      const keys = requireGeminiKeys();
      const validHeadlineIds = new Set(headlines.map((h) => h.id));
      const headlinesBlock =
        headlines.length > 0
          ? headlines
              .map((h) => `- [${h.id}] (${h.category} · ${h.press}) ${h.title}`)
              .join('\n')
          : '(현재 로드된 실시간 헤드라인 없음)';

      const systemInstruction =
        `You are the AI smart search assistant for HNewsChart (H뉴스차트), a Korean & global news portal directory.\n` +
        `- Respond ONLY using the 6 labeled lines specified below.\n` +
        `- Always write ANSWER, CORRECTION_REASON, and RELATED_KEYWORDS in ${langLabel}.\n` +
        `- If the query has a likely typo or spelling confusion (e.g., "NEVER" instead of "NAVER", "yosun" instead of "조선일보", Korean/English QWERTY typo), provide CORRECTED_QUERY and a brief CORRECTION_REASON.\n` +
        `- Use Google Search grounding to verify recent news, companies, portals, or media domains.\n` +
        `- Never copy third-party full article bodies or long verbatim quotes; write concise factual summaries.`;

      const promptText =
        `User Search Query: "${query}"\n\n` +
        `Live HNewsChart Headlines:\n${headlinesBlock}\n\n` +
        `Output strictly in this labeled format:\n` +
        `CORRECTED_QUERY: <single corrected keyword/brand if typo/ambiguity detected, otherwise NONE>\n` +
        `CORRECTION_REASON: <1 short sentence in ${langLabel} explaining the suggestion, otherwise NONE>\n` +
        `ANSWER: <2-4 concise, factual, grounded sentences in ${langLabel} addressing the query>\n` +
        `MATCHED_DOMAINS: <comma-separated official media/portal domains such as yna.co.kr, chosun.com, mk.co.kr, reuters.com, naver.com if relevant, otherwise NONE>\n` +
        `MATCHED_ARTICLE_IDS: <comma-separated matching IDs from Live HNewsChart Headlines above if relevant, otherwise NONE>\n` +
        `RELATED_KEYWORDS: <3 to 4 concise follow-up search keywords in ${langLabel} separated by |>`;

      const candidateModels =
        Date.now() < primaryQuotaCooldownUntil
          ? [FALLBACK_MODEL_ID, MODEL_ID]
          : [MODEL_ID, FALLBACK_MODEL_ID];

      let lastError: unknown;
      let rawText = '';
      const sourcesByUrl = new Map<string, AiSearchSourceCitation>();

      outer: for (const { slot, apiKey } of keys) {
        const ai = getGeminiClientForKey(apiKey);
        for (const model of candidateModels) {
          for (let attempt = 0; attempt < 2; attempt += 1) {
            try {
              const interaction = await ai.interactions.create(
                {
                  model,
                  input: promptText,
                  system_instruction: systemInstruction,
                  tools: [{ type: 'google_search' }],
                  store: false,
                },
                {
                  timeout_ms: 25000,
                  retries: { strategy: 'none' },
                }
              );

              rawText = (interaction.output_text || '').trim();

              for (const step of interaction.steps ?? []) {
                if (step.type === 'model_output') {
                  for (const block of step.content ?? []) {
                    if (block.type === 'text') {
                      if (!rawText && block.text) {
                        rawText = block.text.trim();
                      }
                      for (const ann of block.annotations ?? []) {
                        if (ann.type === 'url_citation' && ann.url) {
                          const cleanUrl = sanitizeCitationUrl(ann.url);
                          if (cleanUrl && !sourcesByUrl.has(cleanUrl)) {
                            sourcesByUrl.set(cleanUrl, {
                              url: cleanUrl,
                              title: ann.title?.trim() || undefined,
                            });
                          }
                        }
                      }
                    }
                  }
                }
              }

              if (rawText) {
                break outer;
              }
            } catch (err) {
              lastError = err;
              if (isQuotaError(err)) {
                if (slot === 'primary' && model === MODEL_ID) {
                  primaryQuotaCooldownUntil =
                    Date.now() + PRIMARY_QUOTA_COOLDOWN_MS;
                }
                break;
              }
              if (isKeyAuthError(err)) {
                break;
              }
              if (isTransientError(err) && attempt === 0) {
                await sleep(450);
                continue;
              }
              throw err;
            }
          }
        }
      }

      if (!rawText) {
        if (lastError) throw lastError;
        throw new Error('AI 검색 응답이 비어 있습니다.');
      }

      const parsed = parseLabeledSearchResponse(rawText, validHeadlineIds);
      if (!parsed.answer) {
        throw new Error('AI 검색 요약 결과를 생성하지 못했습니다.');
      }

      const output: AiSearchOutput = {
        query,
        ...parsed,
        sources: Array.from(sourcesByUrl.values()).slice(0, 6),
        generatedAt: new Date().toISOString(),
      };

      if (aiSearchCache.size >= 150) {
        const oldestKey = aiSearchCache.keys().next().value;
        if (oldestKey) aiSearchCache.delete(oldestKey);
      }
      aiSearchCache.set(cacheKey, {
        data: output,
        expiresAt: Date.now() + AI_SEARCH_CACHE_TTL_MS,
      });

      return output;
    } catch (err) {
      throw formatGeminiError(
        err,
        'AI 스마트 검색 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.'
      );
    }
  })();

  aiSearchInFlight.set(cacheKey, task);
  try {
    return await task;
  } finally {
    aiSearchInFlight.delete(cacheKey);
  }
}
