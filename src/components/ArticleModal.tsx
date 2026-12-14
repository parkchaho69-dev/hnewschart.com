import { useEffect, useState } from 'react';
import { Bookmark, ExternalLink, Languages, Sparkles, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import {
  LANGUAGE_OPTIONS,
  SupportedLanguage,
  formatPublishedAtLocalized,
} from '../lib/i18n';
import { NewsArticle } from '../types/news';
import { EditorialThumbnail } from './EditorialThumbnail';
import { KakaoBadgeIcon } from './KakaoShareModal';

type ReaderFontSize = 'small' | 'medium' | 'large';

const FONT_SIZE_STORAGE_KEY = 'hnewschart_reader_font_size';

const FONT_SIZE_OPTIONS: Array<{
  key: ReaderFontSize;
  titleClass: string;
  summaryClass: string;
  bodyClass: string;
}> = [
  {
    key: 'small',
    titleClass: 'text-lg sm:text-[22px]',
    summaryClass: 'text-[13.5px] leading-[1.7]',
    bodyClass: 'text-[13.5px] leading-[1.75]',
  },
  {
    key: 'medium',
    titleClass: 'text-xl sm:text-[26px]',
    summaryClass: 'text-[15px] leading-[1.7]',
    bodyClass: 'text-[15px] leading-[1.8]',
  },
  {
    key: 'large',
    titleClass: 'text-2xl sm:text-[30px]',
    summaryClass: 'text-[17px] leading-[1.75]',
    bodyClass: 'text-[18px] leading-[1.85]',
  },
];

interface ArticleModalProps {
  article: NewsArticle | null;
  isSaved: boolean;
  onToggleSave: (article: NewsArticle) => void;
  onShareKakao: (
    article: NewsArticle,
    translatedTitle?: string,
    translatedSummary?: string
  ) => void;
  onClose: () => void;
}

interface ArticleAiBrief {
  headlineInsight: string;
  bullets: string[];
  keywords: string[];
}

function getSafeExternalUrl(rawUrl?: string): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function ArticleModal({
  article,
  isSaved,
  onToggleSave,
  onShareKakao,
  onClose,
}: ArticleModalProps) {
  const {
    lang,
    t,
    isTranslating,
    getTranslatedArticle,
    ensureArticleDetailTranslated,
  } = useLanguage();
  const [showOriginal, setShowOriginal] = useState(false);
  const [articleLang, setArticleLang] = useState<SupportedLanguage>(lang);
  const [aiBrief, setAiBrief] = useState<ArticleAiBrief | null>(null);
  const [isBriefLoading, setIsBriefLoading] = useState(false);
  const [briefError, setBriefError] = useState<string | null>(null);

  const [fontSize, setFontSize] = useState<ReaderFontSize>(() => {
    try {
      const stored = localStorage.getItem(FONT_SIZE_STORAGE_KEY);
      if (stored === 'small' || stored === 'medium' || stored === 'large') {
        return stored;
      }
    } catch {
      // Ignore storage read errors
    }
    return 'medium';
  });

  useEffect(() => {
    try {
      localStorage.setItem(FONT_SIZE_STORAGE_KEY, fontSize);
    } catch {
      // Ignore storage write errors
    }
  }, [fontSize]);

  useEffect(() => {
    setArticleLang(lang);
    setShowOriginal(false);
    setAiBrief(null);
    setBriefError(null);
  }, [article?.id, lang]);

  useEffect(() => {
    if (article && articleLang !== 'ko') {
      void ensureArticleDetailTranslated(article, articleLang);
    }
  }, [article, articleLang, ensureArticleDetailTranslated]);

  useEffect(() => {
    if (!article) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [article, onClose]);

  if (!article) return null;

  const safeUrl = getSafeExternalUrl(article.url);
  const activeScale =
    FONT_SIZE_OPTIONS.find((opt) => opt.key === fontSize) ??
    FONT_SIZE_OPTIONS[1];

  const effectiveLang: SupportedLanguage = showOriginal ? 'ko' : articleLang;
  const translated = getTranslatedArticle(article, articleLang);
  const viewArticle =
    effectiveLang === 'ko' ? article : translated;

  const handleRequestAiBrief = async () => {
    if (isBriefLoading) return;
    setIsBriefLoading(true);
    setBriefError(null);
    try {
      const res = await fetch('/api/ai/article-brief', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: article.id,
          targetLang: effectiveLang,
          title: article.title,
          summary: '',
          category: article.category,
          press: article.press,
          content: [],
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        brief?: ArticleAiBrief;
        error?: string;
      };
      if (!res.ok || !data.brief) {
        throw new Error(data.error || 'AI 요약을 생성하지 못했습니다.');
      }
      setAiBrief(data.brief);
    } catch (err) {
      setBriefError(
        err instanceof Error ? err.message : 'AI 요약 중 오류가 발생했습니다.'
      );
    } finally {
      setIsBriefLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-neutral-950/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-article-title"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Action Bar */}
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-3.5 sm:px-7">
          <div className="flex items-center gap-2 text-sm text-neutral-600">
            <span className="font-bold text-neutral-900">
              {viewArticle.press}
            </span>
            <span aria-hidden="true">·</span>
            <span>{t.categories[article.category]}</span>
          </div>

          <div className="flex items-center gap-2">
            {articleLang !== 'ko' && (
              <button
                type="button"
                onClick={() => setShowOriginal((prev) => !prev)}
                className="flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700 transition-colors hover:border-[#4285F4] hover:text-[#1A73E8]"
              >
                <Languages className="h-3.5 w-3.5 text-[#1A73E8]" aria-hidden="true" />
                <span>
                  {showOriginal ? t.showTranslatedToggle : t.showOriginalToggle}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                onShareKakao(article, viewArticle.title, viewArticle.summary)
              }
              aria-label={t.kakaoShareAria}
              className="flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#E5CE00] bg-[#FEE500] px-3 py-1.5 text-sm font-bold text-[#191919] transition-colors duration-150 hover:bg-[#F5DC00] focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
            >
              <KakaoBadgeIcon className="h-4 w-4" />
              <span>{t.kakaoShareButton}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleSave(article)}
              aria-pressed={isSaved}
              className={`flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#1A73E8] ${
                isSaved
                  ? 'border-[#1A73E8] bg-[#E8F0FE] text-[#1A73E8]'
                  : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
              }`}
            >
              <Bookmark
                className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`}
                aria-hidden="true"
              />
              <span>{isSaved ? t.savedAction : t.saveAction}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label={t.closeArticleAria}
              className="flex h-10 w-10 items-center justify-center rounded-lg text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Scrollable Article Content */}
        <div className="overflow-y-auto px-5 py-6 sm:px-7 sm:py-7">
          {articleLang !== 'ko' && !showOriginal && isTranslating && !translated.isTranslated && (
            <p className="mb-3 text-xs font-medium text-[#1A73E8]">
              {t.translatingArticleHint}
            </p>
          )}

          <h2
            id="modal-article-title"
            className={`font-serif font-bold leading-[1.45] text-neutral-900 transition-all duration-150 [text-wrap:balance] ${activeScale.titleClass}`}
          >
            {viewArticle.title}
          </h2>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 pb-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
              <span>{viewArticle.reporter || article.reporter}</span>
              <span aria-hidden="true">·</span>
              <time className="tabular-nums">
                {t.publishedPrefix}{' '}
                {formatPublishedAtLocalized(
                  article.publishedMinutesAgo,
                  article.publishedAt,
                  effectiveLang
                )}
              </time>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="flex min-h-[32px] items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700">
                <Languages
                  className="h-3.5 w-3.5 shrink-0 text-[#1A73E8]"
                  aria-hidden="true"
                />
                <span className="sr-only">{t.articleTranslateLabel}</span>
                <select
                  aria-label={t.articleTranslateLabel}
                  value={articleLang}
                  onChange={(e) => {
                    setShowOriginal(false);
                    setArticleLang(e.target.value as SupportedLanguage);
                  }}
                  className="cursor-pointer bg-transparent text-xs font-medium text-neutral-700 focus:outline-none"
                >
                  {LANGUAGE_OPTIONS.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              <div
                role="group"
                aria-label={t.fontSizeAria}
                className="flex shrink-0 items-center rounded-lg border border-neutral-200 bg-neutral-100 p-0.5"
              >
                {FONT_SIZE_OPTIONS.map((option) => {
                  const isSelected = fontSize === option.key;
                  return (
                    <button
                      key={option.key}
                      type="button"
                      onClick={() => setFontSize(option.key)}
                      aria-pressed={isSelected}
                      className={`min-h-[30px] shrink-0 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#1A73E8] ${
                        isSelected
                          ? 'bg-white font-semibold text-[#1A73E8] shadow-sm'
                          : 'text-neutral-600 hover:text-neutral-900'
                      }`}
                    >
                      {t.fontSizes[option.key]}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="my-5 overflow-hidden rounded-xl border border-neutral-200">
            <EditorialThumbnail
              imageUrl={article.imageUrl}
              artworkType={article.artworkType}
              alt={viewArticle.title}
              press={viewArticle.press}
              category={t.categories[article.category]}
              className="aspect-[16/10] w-full"
            />
          </div>

          <div className="mb-5">
            {!aiBrief ? (
              <button
                type="button"
                disabled={isBriefLoading}
                onClick={() => void handleRequestAiBrief()}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-[#4285F4]/40 bg-[#E8F0FE]/60 px-3.5 py-1.5 text-xs font-semibold text-[#1A73E8] transition-colors hover:border-[#4285F4] hover:bg-[#E8F0FE] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {isBriefLoading ? t.aiBriefLoading : t.aiBriefButton}
                </span>
              </button>
            ) : (
              <div className="rounded-xl border border-[#4285F4]/30 bg-[#E8F0FE]/35 p-4">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#1A73E8]">
                  <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{t.aiBriefTitle}</span>
                </div>
                <p className="mt-1.5 text-sm font-semibold leading-relaxed text-neutral-900">
                  {aiBrief.headlineInsight}
                </p>
                <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-neutral-700">
                  {aiBrief.bullets.map((bullet, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#1A73E8]" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
                {aiBrief.keywords.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 border-t border-[#4285F4]/15 pt-2.5 text-[11px] font-medium text-[#1A73E8]">
                    {aiBrief.keywords.map((kw) => (
                      <span key={kw}>#{kw}</span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {briefError && (
              <p className="mt-2 text-xs font-medium text-[#C5221F]">
                {briefError}
              </p>
            )}
          </div>

          <div
            className={`rounded-xl border border-neutral-200 bg-neutral-50/80 p-4 text-neutral-700 ${activeScale.bodyClass}`}
          >
            <p>
              {lang === 'ko'
                ? `${viewArticle.press}에서 보도한 ${t.categories[article.category]} 분야 기사입니다. 저작권 보호를 위해 타 언론사의 보도사진 및 기사 본문·발췌문은 게시하지 않으며, 제목·언론사 출처 및 원문 직접 링크만 제공합니다.`
                : `Published by ${viewArticle.press} in ${t.categories[article.category]}. To respect publisher copyright, HNewsChart does not display third-party article text or press photos—please open the original publisher link below to read the full story.`}
            </p>
          </div>

          {safeUrl && (
            <div className="mt-7 flex items-center justify-between border-t border-neutral-200 pt-5">
              <span className="text-xs text-neutral-500">
                {t.sourcePrefix}: {viewArticle.press}
              </span>
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#1A73E8] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1557B0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A73E8]"
              >
                <span>{t.openOriginalSource}</span>
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
