import { useMemo } from 'react';
import { BookOpenCheck, Search } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { SupportedLanguage } from '../lib/i18n';
import { NewsArticle, NewsCategory } from '../types/news';

interface DailyBriefingProps {
  articles: NewsArticle[];
  activeCategory: NewsCategory;
  onSelectKeyword: (keyword: string) => void;
}

const KO_STOP_WORDS = new Set([
  '오늘',
  '내일',
  '이번',
  '올해',
  '내년',
  '지난',
  '관련',
  '대한',
  '위한',
  '통해',
  '따른',
  '억원',
  '만원',
  '대통령',
  '정부',
  '기자',
  '뉴스',
  '속보',
  '단독',
  '종합',
  '발표',
  '추진',
  '확대',
  '강화',
  '개최',
  '논의',
  '예정',
  '전망',
  '가능성',
  '가운데',
  '국내',
  '최대',
  '역대',
  '이상',
  '이하',
  '모두',
  '다시',
  '계속',
]);

const LATIN_STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'from',
  'that',
  'this',
  'into',
  'over',
  'after',
  'amid',
  'will',
  'says',
  'said',
  'more',
  'than',
  'have',
  'has',
  'are',
  'was',
  'were',
  'been',
  'new',
  'news',
  'today',
  'los',
  'las',
  'del',
  'por',
  'para',
  'con',
  'una',
  'les',
  'des',
  'pour',
  'dans',
  'sur',
  'avec',
  'une',
  'der',
  'die',
  'das',
  'und',
  'für',
  'mit',
  'von',
  'bei',
  'của',
  'cho',
  'các',
  'với',
  'trong',
  'những',
]);

function extractTitleTokens(title: string, lang: SupportedLanguage): string[] {
  if (lang === 'ko') {
    return title
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .split(/\s+/)
      .map((w) => w.trim())
      .filter(
        (w) =>
          w.length >= 2 &&
          w.length <= 8 &&
          !KO_STOP_WORDS.has(w) &&
          !/^\d+$/.test(w)
      );
  }

  if (lang === 'ja' || lang === 'zh') {
    const matches = title.match(
      /[\p{Script=Han}\p{Script=Katakana}A-Za-z0-9]{2,6}/gu
    );
    return (matches ?? []).filter((w) => !/^\d+$/.test(w));
  }

  return title
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter(
      (w) =>
        w.length >= 3 &&
        w.length <= 14 &&
        !LATIN_STOP_WORDS.has(w.toLowerCase()) &&
        !/^\d+$/.test(w)
    );
}

export function DailyBriefing({
  articles,
  activeCategory,
  onSelectKeyword,
}: DailyBriefingProps) {
  const { lang, t, getTranslatedArticle } = useLanguage();

  const trendingKeywords = useMemo(() => {
    const counts = new Map<string, { label: string; count: number }>();

    for (const article of articles) {
      const display = getTranslatedArticle(article);
      const words = extractTitleTokens(display.title, lang);
      const seenInTitle = new Set<string>();

      for (const word of words) {
        const key = word.toLowerCase();
        if (seenInTitle.has(key)) continue;
        seenInTitle.add(key);

        const existing = counts.get(key);
        if (existing) {
          existing.count += 1;
        } else {
          counts.set(key, { label: word, count: 1 });
        }
      }
    }

    return Array.from(counts.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 6)
      .map((entry) => ({ word: entry.label, count: entry.count }));
  }, [articles, lang, getTranslatedArticle]);

  const uniquePressCount = useMemo(() => {
    return new Set(articles.map((a) => a.press)).size;
  }, [articles]);

  const topHeadlines = useMemo(() => articles.slice(0, 3), [articles]);

  if (articles.length === 0) return null;

  return (
    <section
      aria-label={t.briefingTag}
      className="mt-10 rounded-2xl border border-neutral-200 bg-white p-5 sm:p-7"
    >
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
        {/* Left: Original Editorial Synthesis */}
        <div className="max-w-2xl flex-1">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-[#1A73E8]">
            <BookOpenCheck className="h-4 w-4" aria-hidden="true" />
            <span>{t.briefingTag}</span>
          </div>

          <h2 className="font-serif text-lg font-bold text-neutral-900 sm:text-xl">
            {activeCategory === '전체'
              ? t.briefingHeadingAll
              : `${t.categories[activeCategory]}${t.briefingHeadingCategorySuffix}`}
          </h2>

          <p className="mt-2 text-sm leading-[1.7] text-neutral-600">
            {t.briefingFocus[activeCategory]} {t.briefingMetaPrefix}
            <span className="font-semibold text-neutral-800 tabular-nums">
              {uniquePressCount}
            </span>
            {t.briefingMetaOutletsSuffix}
            <span className="font-semibold text-neutral-800 tabular-nums">
              {articles.length}
            </span>
            {t.briefingMetaArticlesSuffix}
          </p>

          {topHeadlines.length > 0 && (
            <ul className="mt-4 space-y-2 border-t border-neutral-100 pt-4 text-[13px] text-neutral-700">
              {topHeadlines.map((item, idx) => {
                const display = getTranslatedArticle(item);
                return (
                  <li key={item.id} className="flex items-baseline gap-2">
                    <span className="shrink-0 font-bold text-[#1A73E8] tabular-nums">
                      0{idx + 1}.
                    </span>
                    <span className="line-clamp-1 font-medium text-neutral-800">
                      {display.title}
                    </span>
                    <span className="shrink-0 text-xs text-neutral-400">
                      ({display.press})
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Right: Interactive Live Keyword Index */}
        {trendingKeywords.length > 0 && (
          <div className="w-full border-t border-neutral-100 pt-5 lg:w-80 lg:shrink-0 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-7">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-neutral-900">
                {t.trendingKeywordsTitle}
              </h3>
              <span className="text-xs text-neutral-400">
                {t.trendingKeywordsHint}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {trendingKeywords.map(({ word, count }) => (
                <button
                  key={word}
                  type="button"
                  onClick={() => {
                    onSelectKeyword(word);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="group flex min-h-[38px] items-center justify-between gap-2 rounded-lg border border-neutral-200 bg-neutral-50/70 px-3 py-1.5 text-left text-[13px] transition-colors duration-150 hover:border-[#4285F4] hover:bg-[#E8F0FE]/60 focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
                >
                  <span className="flex min-w-0 items-center gap-1.5 font-medium text-neutral-800 group-hover:text-[#1A73E8]">
                    <Search
                      className="h-3 w-3 shrink-0 text-neutral-400 group-hover:text-[#1A73E8]"
                      aria-hidden="true"
                    />
                    <span className="truncate">{word}</span>
                  </span>
                  <span className="shrink-0 text-xs text-neutral-400 tabular-nums">
                    {count}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
