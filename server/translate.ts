import crypto from 'node:crypto';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

export type TargetLanguage = 'en' | 'ja' | 'zh' | 'es' | 'fr' | 'de' | 'vi';

const LANGUAGE_NAMES: Record<TargetLanguage, string> = {
  en: 'English',
  ja: 'Japanese',
  zh: 'Simplified Chinese',
  es: 'Spanish',
  fr: 'French',
  de: 'German',
  vi: 'Vietnamese',
};

export interface TranslateArticleInput {
  id: string;
  title: string;
  summary: string;
  content?: string[];
  press?: string;
  reporter?: string;
}

export interface TranslatedArticleOutput {
  id: string;
  title: string;
  summary: string;
  content?: string[];
  press?: string;
  reporter?: string;
}

export const ALLOWED_TARGET_LANGUAGES = new Set<string>(
  Object.keys(LANGUAGE_NAMES)
);

const MAX_CACHE_ENTRIES = 1500;
const translationCache = new Map<string, TranslatedArticleOutput>();

function getCacheKey(lang: TargetLanguage, item: TranslateArticleInput): string {
  const digest = crypto
    .createHash('sha256')
    .update(
      JSON.stringify({
        t: item.title,
        s: item.summary,
        c: item.content ?? [],
        p: item.press ?? '',
        r: item.reporter ?? '',
      })
    )
    .digest('hex')
    .slice(0, 16);
  return `${lang}:${item.id}:${digest}`;
}

function setCacheEntry(key: string, value: TranslatedArticleOutput): void {
  if (translationCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = translationCache.keys().next().value;
    if (oldestKey) {
      translationCache.delete(oldestKey);
    }
  }
  translationCache.set(key, value);
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function translateNewsBatch(params: {
  targetLang: TargetLanguage;
  items: TranslateArticleInput[];
}): Promise<TranslatedArticleOutput[]> {
  const { targetLang, items } = params;
  const resultsById = new Map<string, TranslatedArticleOutput>();
  const missing: TranslateArticleInput[] = [];

  for (const item of items) {
    const cached = translationCache.get(getCacheKey(targetLang, item));
    if (cached) {
      resultsById.set(item.id, cached);
    } else {
      missing.push(item);
    }
  }

  if (missing.length > 0) {
    const ai = getGeminiClient();
    if (!ai) {
      throw new Error(
        '번역 기능에 필요한 GEMINI_API_KEY가 설정되지 않았습니다. Settings → Secrets에서 확인해 주세요.'
      );
    }

    const languageName = LANGUAGE_NAMES[targetLang];
    const promptPayload = missing.map((item) => ({
      id: item.id,
      title: item.title,
      summary: item.summary,
      press: item.press ?? '',
      reporter: item.reporter ?? '',
      content: item.content ?? [],
    }));

    const candidateModels = ['gemini-3.5-flash-lite', 'gemini-4-hydrogen'] as const;
    let rawText = '';
    let lastError: unknown;

    for (const model of candidateModels) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents:
            `Translate the following Korean news items naturally and accurately into ${languageName}. ` +
            `Preserve each item's exact "id", keep journalistic tone, translate press/reporter names into natural ${languageName} equivalents, ` +
            `and keep "content" as a JSON array with the exact same number of paragraphs when non-empty.\n\n` +
            JSON.stringify(promptPayload),
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
            systemInstruction:
              'You are a fast, accurate news wire translator. Return only valid JSON matching the schema.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  title: { type: Type.STRING },
                  summary: { type: Type.STRING },
                  press: { type: Type.STRING },
                  reporter: { type: Type.STRING },
                  content: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                },
                required: ['id', 'title', 'summary'],
              },
            },
          },
        });
        rawText = (response.text ?? '[]')
          .trim()
          .replace(/^```(?:json)?\s*([\s\S]*?)\s*```$/i, '$1')
          .trim();
        break;
      } catch (err) {
        lastError = err;
      }
    }

    if (!rawText) {
      const errMsg =
        lastError instanceof Error ? lastError.message : String(lastError ?? '');
      if (
        errMsg.includes('429') ||
        errMsg.toUpperCase().includes('RESOURCE_EXHAUSTED')
      ) {
        throw new Error(
          'AI 번역 호출 한도(429)를 초과했습니다. 잠시 후 다시 시도해 주세요.'
        );
      }
      throw new Error('번역 요청 처리 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.');
    }

    const parsed = JSON.parse(rawText) as unknown;
    if (!Array.isArray(parsed)) {
      throw new Error('번역 응답 형식이 올바르지 않습니다.');
    }

    const sourceMap = new Map(missing.map((m) => [m.id, m]));
    for (const entry of parsed) {
      if (!entry || typeof entry !== 'object') continue;
      const obj = entry as Record<string, unknown>;
      const id = typeof obj.id === 'string' ? obj.id : '';
      const sourceItem = sourceMap.get(id);
      if (!sourceItem) continue;

      const translated: TranslatedArticleOutput = {
        id,
        title:
          typeof obj.title === 'string' && obj.title.trim()
            ? obj.title.trim()
            : sourceItem.title,
        summary:
          typeof obj.summary === 'string' && obj.summary.trim()
            ? obj.summary.trim()
            : sourceItem.summary,
        press:
          typeof obj.press === 'string' && obj.press.trim()
            ? obj.press.trim()
            : sourceItem.press,
        reporter:
          typeof obj.reporter === 'string' && obj.reporter.trim()
            ? obj.reporter.trim()
            : sourceItem.reporter,
        content:
          Array.isArray(obj.content) && obj.content.length > 0
            ? obj.content.filter((line): line is string => typeof line === 'string')
            : sourceItem.content,
      };

      resultsById.set(id, translated);
      setCacheEntry(getCacheKey(targetLang, sourceItem), translated);
    }
  }

  return items.map(
    (item) =>
      resultsById.get(item.id) ?? {
        id: item.id,
        title: item.title,
        summary: item.summary,
        content: item.content,
        press: item.press,
        reporter: item.reporter,
      }
  );
}
