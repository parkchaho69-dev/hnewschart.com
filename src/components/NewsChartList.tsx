import { Bookmark } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { formatPublishedAtLocalized } from '../lib/i18n';
import { NewsArticle } from '../types/news';
import { EditorialThumbnail } from './EditorialThumbnail';

interface NewsChartListProps {
  articles: NewsArticle[];
  savedIds: string[];
  onToggleSave: (id: string) => void;
  onSelectArticle: (article: NewsArticle) => void;
}

export function NewsChartList({
  articles,
  savedIds,
  onToggleSave,
  onSelectArticle,
}: NewsChartListProps) {
  const { lang, t, getTranslatedArticle } = useLanguage();

  return (
    <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
      <ol className="divide-y divide-neutral-100">
        {articles.map((article, index) => {
          const display = getTranslatedArticle(article);
          const rank = index + 1;
          const isSaved = savedIds.includes(article.id);
          const isTopThree = rank <= 3;

          return (
            <li key={article.id}>
              <article
                onClick={() => onSelectArticle(article)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectArticle(article);
                  }
                }}
                tabIndex={0}
                role="button"
                aria-label={`${rank} ${display.press} : ${display.title}`}
                className="group flex cursor-pointer items-start gap-4 p-4 transition-colors duration-150 hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1A73E8] sm:items-center sm:gap-5 sm:px-6 sm:py-4"
              >
                <span
                  className={`w-7 shrink-0 pt-1 text-lg font-bold tabular-nums sm:pt-0 sm:text-xl ${
                    isTopThree ? 'text-[#1A73E8]' : 'text-neutral-400'
                  }`}
                >
                  {String(rank).padStart(2, '0')}
                </span>

                <EditorialThumbnail
                  imageUrl={article.imageUrl}
                  artworkType={article.artworkType}
                  alt={display.title}
                  press={display.press}
                  category={t.categories[article.category]}
                  className="aspect-[4/3] w-24 shrink-0 rounded-lg border border-neutral-100 sm:w-32"
                />

                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex items-center gap-1.5 text-xs text-neutral-500">
                    <span className="font-semibold text-neutral-800">
                      {display.press}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{t.categories[article.category]}</span>
                    <span aria-hidden="true">·</span>
                    <time className="tabular-nums text-neutral-400">
                      {formatPublishedAtLocalized(
                        article.publishedMinutesAgo,
                        article.publishedAt,
                        lang
                      )}
                    </time>
                  </div>

                  <h2 className="line-clamp-2 text-[15px] font-bold leading-snug text-neutral-900 transition-colors duration-150 group-hover:text-[#1A73E8] sm:text-[17px]">
                    {display.title}
                  </h2>

                  <p className="mt-1 hidden line-clamp-1 text-sm text-neutral-600 sm:block">
                    {display.summary}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleSave(article.id);
                  }}
                  onKeyDown={(e) => e.stopPropagation()}
                  aria-label={isSaved ? t.savedAction : t.saveAction}
                  aria-pressed={isSaved}
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#1A73E8] ${
                    isSaved
                      ? 'bg-[#E8F0FE] text-[#1A73E8]'
                      : 'text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700'
                  }`}
                >
                  <Bookmark
                    className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`}
                    aria-hidden="true"
                  />
                </button>
              </article>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
