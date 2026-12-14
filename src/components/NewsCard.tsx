import { Bookmark } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { formatPublishedAtLocalized } from '../lib/i18n';
import { NewsArticle } from '../types/news';
import { EditorialThumbnail } from './EditorialThumbnail';

interface NewsCardProps {
  article: NewsArticle;
  isSaved: boolean;
  onToggleSave: (id: string) => void;
  onSelect: (article: NewsArticle) => void;
}

export function NewsCard({
  article,
  isSaved,
  onToggleSave,
  onSelect,
}: NewsCardProps) {
  const { lang, t, getTranslatedArticle } = useLanguage();
  const display = getTranslatedArticle(article);

  return (
    <article
      onClick={() => onSelect(article)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(article);
        }
      }}
      tabIndex={0}
      role="button"
      aria-label={`${display.press} : ${display.title}`}
      className="group flex cursor-pointer flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white transition-all duration-150 hover:border-neutral-300 hover:shadow-[0_6px_20px_rgba(17,24,39,0.06)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A73E8]"
    >
      {/* Thumbnail (4:3 editorial ratio) */}
      <EditorialThumbnail
        imageUrl={article.imageUrl}
        artworkType={article.artworkType}
        alt={display.title}
        press={display.press}
        category={t.categories[article.category]}
        className="aspect-[4/3] w-full border-b border-neutral-100"
      />

      {/* Content */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        {/* Press Name & Timestamp (Zero-pill clean inline metadata) */}
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5 text-[13px] text-neutral-500">
            <span className="truncate font-semibold text-neutral-800">
              {display.press}
            </span>
            <span aria-hidden="true">·</span>
            <span className="shrink-0 text-neutral-500">
              {t.categories[article.category]}
            </span>
            <span aria-hidden="true">·</span>
            <time className="shrink-0 tabular-nums text-neutral-400">
              {formatPublishedAtLocalized(
                article.publishedMinutesAgo,
                article.publishedAt,
                lang
              )}
            </time>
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
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#1A73E8] ${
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
        </div>

        {/* Headline */}
        <h2 className="mb-2 line-clamp-2 text-[17px] font-bold leading-[1.45] text-neutral-900 transition-colors duration-150 group-hover:text-[#1A73E8] [text-wrap:balance]">
          {display.title}
        </h2>

        {/* Short Summary */}
        <p className="line-clamp-2 text-[14px] leading-[1.6] text-neutral-600">
          {display.summary}
        </p>
      </div>
    </article>
  );
}
