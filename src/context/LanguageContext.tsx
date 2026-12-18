import {
  ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  SupportedLanguage,
  UI_MESSAGES,
  UIMessages,
} from '../lib/i18n';
import { NewsArticle } from '../types/news';

const LANG_STORAGE_KEY = 'hnewschart_lang_v1';

interface TranslatedArticleFields {
  title: string;
  summary: string;
  press?: string;
  reporter?: string;
  content?: string[];
  hasFullContent?: boolean;
}

interface LanguageContextValue {
  lang: SupportedLanguage;
  setLang: (lang: SupportedLanguage) => void;
  t: UIMessages;
  isTranslating: boolean;
  translateError: string | null;
  clearTranslateError: () => void;
  getTranslatedArticle: (
    article: NewsArticle,
    overrideLang?: SupportedLanguage
  ) => NewsArticle & {
    isTranslated: boolean;
  };
  ensureArticlesTranslated: (articles: NewsArticle[]) => Promise<void>;
  ensureArticleDetailTranslated: (
    article: NewsArticle,
    overrideLang?: SupportedLanguage
  ) => Promise<void>;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function isSupportedLanguage(val: string | null): val is SupportedLanguage {
  return (
    val === 'ko' ||
    val === 'en' ||
    val === 'ja' ||
    val === 'zh' ||
    val === 'es' ||
    val === 'fr' ||
    val === 'de' ||
    val === 'vi'
  );
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<SupportedLanguage>(() => {
    try {
      const urlLang = new URLSearchParams(window.location.search).get('lang');
      if (isSupportedLanguage(urlLang)) {
        try {
          localStorage.setItem(LANG_STORAGE_KEY, urlLang);
        } catch {
          // Ignore storage write errors
        }
        return urlLang;
      }
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (isSupportedLanguage(saved)) return saved;
    } catch {
      // Ignore storage/URL read errors
    }
    return 'ko';
  });

  const [cacheVersion, setCacheVersion] = useState(0);
  const [isTranslating, setIsTranslating] = useState(false);
  const [translateError, setTranslateError] = useState<string | null>(null);

  const cacheRef = useRef<Map<string, TranslatedArticleFields>>(new Map());
  const pendingRef = useRef<Set<string>>(new Set());
  const activeCountRef = useRef(0);

  const setLang = useCallback((nextLang: SupportedLanguage) => {
    setLangState(nextLang);
    setTranslateError(null);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    } catch {
      // Ignore storage write errors
    }
    try {
      if (window.location.pathname === '/') {
        const params = new URLSearchParams(window.location.search);
        if (nextLang === 'ko') {
          params.delete('lang');
        } else {
          params.set('lang', nextLang);
        }
        const nextSearch = params.toString();
        const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
        window.history.replaceState({}, '', nextUrl);
      }
    } catch {
      // Ignore history API errors
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = `H${UI_MESSAGES[lang].brandSuffix}`;
    try {
      const canonical = document.querySelector('link[rel="canonical"]');
      if (canonical) {
        canonical.setAttribute(
          'href',
          lang === 'ko'
            ? 'https://hnewschart.com/'
            : `https://hnewschart.com/?lang=${lang}`
        );
      }
    } catch {
      // Ignore DOM query errors
    }
  }, [lang]);

  const clearTranslateError = useCallback(() => {
    setTranslateError(null);
  }, []);

  const translateBatchInternal = useCallback(
    async (
      targetLang: SupportedLanguage,
      articles: NewsArticle[],
      includeContent: boolean
    ) => {
      if (targetLang === 'ko' || articles.length === 0) return;

      const missing = articles.filter((article) => {
        const key = `${targetLang}:${article.id}`;
        const existing = cacheRef.current.get(key);
        if (existing && (!includeContent || existing.hasFullContent)) {
          return false;
        }
        const pendingKey = `${key}:batch`;
        return !pendingRef.current.has(pendingKey);
      });

      if (missing.length === 0) return;

      const chunks: NewsArticle[][] = [];
      for (let i = 0; i < missing.length; i += 6) {
        chunks.push(missing.slice(i, i + 6));
      }

      await Promise.all(
        chunks.map(async (chunk) => {
          for (const item of chunk) {
            pendingRef.current.add(`${targetLang}:${item.id}:batch`);
          }

          activeCountRef.current += 1;
          setIsTranslating(true);

          try {
            const response = await fetch('/api/translate', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                targetLang,
                items: chunk.map((a) => ({
                  id: a.id,
                  title: a.title,
                  summary: a.summary,
                  press: a.press,
                  reporter: a.reporter,
                  content: a.content,
                })),
              }),
            });

            const data = (await response.json()) as {
              translations?: Array<{
                id: string;
                title: string;
                summary: string;
                press?: string;
                reporter?: string;
                content?: string[];
              }>;
              error?: string;
            };

            if (!response.ok || !Array.isArray(data.translations)) {
              throw new Error(data.error || '뉴스 번역을 불러오지 못했습니다.');
            }

            for (const tr of data.translations) {
              const key = `${targetLang}:${tr.id}`;
              const prev = cacheRef.current.get(key);
              const hasContent =
                Array.isArray(tr.content) && tr.content.length > 0;
              cacheRef.current.set(key, {
                title: tr.title,
                summary: tr.summary,
                press: tr.press ?? prev?.press,
                reporter: tr.reporter ?? prev?.reporter,
                content: hasContent ? tr.content : prev?.content,
                hasFullContent: hasContent || Boolean(prev?.hasFullContent),
              });
            }
            setCacheVersion((v) => v + 1);
          } catch (err) {
            setTranslateError(
              err instanceof Error
                ? err.message
                : '번역 처리 중 일시적인 오류가 발생했습니다.'
            );
          } finally {
            for (const item of chunk) {
              pendingRef.current.delete(`${targetLang}:${item.id}:batch`);
            }
            activeCountRef.current = Math.max(0, activeCountRef.current - 1);
            if (activeCountRef.current === 0) {
              setIsTranslating(false);
            }
          }
        })
      );
    },
    []
  );

  const ensureArticlesTranslated = useCallback(
    async (articles: NewsArticle[]) => {
      await translateBatchInternal(lang, articles, false);
    },
    [lang, translateBatchInternal]
  );

  const ensureArticleDetailTranslated = useCallback(
    async (article: NewsArticle, overrideLang?: SupportedLanguage) => {
      const targetLang = overrideLang ?? lang;
      await translateBatchInternal(targetLang, [article], true);
    },
    [lang, translateBatchInternal]
  );

  const getTranslatedArticle = useCallback(
    (article: NewsArticle, overrideLang?: SupportedLanguage) => {
      void cacheVersion;
      const targetLang = overrideLang ?? lang;
      if (targetLang === 'ko') {
        return { ...article, isTranslated: false };
      }
      const tr = cacheRef.current.get(`${targetLang}:${article.id}`);
      if (!tr) {
        return { ...article, isTranslated: false };
      }
      return {
        ...article,
        title: tr.title || article.title,
        summary: tr.summary || article.summary,
        press: tr.press || article.press,
        reporter: tr.reporter || article.reporter,
        content:
          tr.content && tr.content.length > 0 ? tr.content : article.content,
        isTranslated: true,
      };
    },
    [lang, cacheVersion]
  );

  return (
    <LanguageContext.Provider
      value={{
        lang,
        setLang,
        t: UI_MESSAGES[lang],
        isTranslating,
        translateError,
        clearTranslateError,
        getTranslatedArticle,
        ensureArticlesTranslated,
        ensureArticleDetailTranslated,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used inside LanguageProvider');
  }
  return ctx;
}
