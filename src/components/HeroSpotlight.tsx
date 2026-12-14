import { ArrowUpRight, Bookmark, TrendingUp } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { formatPublishedAtLocalized } from '../lib/i18n';
import { NewsArticle } from '../types/news';
import { EditorialThumbnail } from './EditorialThumbnail';

interface HeroSpotlightProps {
  leadArticle: NewsArticle;
  chartArticles: NewsArticle[];
  savedIds: string[];
  onToggleSave: (id: string) => void;
  onSelectArticle: (article: NewsArticle) => void;
  sectionLabel: string;
}

export function HeroSpotlight({
  leadArticle,
  chartArticles,
  savedIds,
  onToggleSave,
  onSelectArticle,
  sectionLabel,
}: HeroSpotlightProps) {
  const { lang, t, getTranslatedArticle } = useLanguage();
  const displayLead = getTranslatedArticle(leadArticle);
  const isLeadSaved = savedIds.includes(leadArticle.id);

  return (
    <section
      aria-label={t.realtimeChartTitle}
      className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch"
    >
      {/* Left 7 cols: Lead Editorial Broadsheet Feature */}
      <article
        onClick={() => onSelectArticle(leadArticle)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelectArticle(leadArticle);
          }
        }}
        tabIndex={0}
        role="button"
        aria-label={displayLead.title}
        className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white transition-all duration-150 hover:border-neutral-300 hover:shadow-[0_8px_28px_rgba(17,24,39,0.06)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A73E8] lg:col-span-7"
      >
        <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-neutral-100">
          <EditorialThumbnail
            imageUrl={leadArticle.imageUrl}
            artworkType={leadArticle.artworkType}
            alt={displayLead.title}
            press={displayLead.press}
            category={t.categories[leadArticle.category]}
            className="h-full w-full"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/45 to-transparent" />
          <div className="absolute bottom-3.5 left-4 flex items-center gap-2 text-xs font-medium text-white/95 sm:left-6">
            <span>
              {sectionLabel} {t.headlineTag}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {leadArticle.readMinutes} {t.readMinutesUnit}
            </span>
          </div>
        </div>

        <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
          <div>
            <div className="mb-2.5 flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-1.5 text-[13px] text-neutral-500">
                <span className="font-semibold text-neutral-900">
                  {displayLead.press}
                </span>
                <span aria-hidden="true">·</span>
                <span>{t.categories[leadArticle.category]}</span>
                <span aria-hidden="true">·</span>
                <time className="tabular-nums text-neutral-400">
                  {formatPublishedAtLocalized(
                    leadArticle.publishedMinutesAgo,
                    leadArticle.publishedAt,
                    lang
                  )}
                </time>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleSave(leadArticle.id);
                }}
                onKeyDown={(e) => e.stopPropagation()}
                aria-label={isLeadSaved ? t.savedAction : t.saveAction}
                aria-pressed={isLeadSaved}
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#1A73E8] ${
                  isLeadSaved
                    ? 'bg-[#E8F0FE] text-[#1A73E8]'
                    : 'text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700'
                }`}
              >
                <Bookmark
                  className={`h-4 w-4 ${isLeadSaved ? 'fill-current' : ''}`}
                  aria-hidden="true"
                />
              </button>
            </div>

            <h2 className="font-serif text-xl font-bold leading-[1.4] text-neutral-900 transition-colors duration-150 group-hover:text-[#1A73E8] sm:text-2xl [text-wrap:balance]">
              {displayLead.title}
            </h2>

            <p className="mt-3 line-clamp-2 text-[15px] leading-[1.65] text-neutral-600">
              {displayLead.summary}
            </p>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-neutral-100 pt-3.5 text-sm">
            <span className="text-xs text-neutral-500">
              {displayLead.reporter || leadArticle.reporter}
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-[#1A73E8] transition-transform duration-150 group-hover:translate-x-0.5">
              {t.readFullArticle}
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
        </div>
      </article>

      {/* Right 5 cols: H뉴스차트 Top 5 Ranked Chart Panel */}
      <aside
        aria-label={t.realtimeChartTitle}
        className="flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white lg:col-span-5"
      >
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-[#1A73E8]" aria-hidden="true" />
            <h2 className="text-[15px] font-bold text-neutral-900">
              {t.realtimeChartTitle}
            </h2>
          </div>
          <span className="text-xs text-neutral-500 tabular-nums">
            {t.topLabel} {chartArticles.length}
          </span>
        </div>

        <ol className="flex flex-1 flex-col divide-y divide-neutral-100">
          {chartArticles.map((article, index) => {
            const display = getTranslatedArticle(article);
            const rank = index + 1;
            const isTopThree = rank <= 3;

            return (
              <li key={article.id} className="flex flex-1">
                <button
                  type="button"
                  onClick={() => onSelectArticle(article)}
                  className="group flex w-full items-start gap-3.5 px-5 py-3.5 text-left transition-colors duration-150 hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1A73E8]"
                >
                  <span
                    className={`mt-0.5 w-6 shrink-0 text-base font-bold tabular-nums ${
                      isTopThree ? 'text-[#1A73E8]' : 'text-neutral-400'
                    }`}
                  >
                    {String(rank).padStart(2, '0')}
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-[14px] font-semibold leading-[1.45] text-neutral-900 transition-colors duration-150 group-hover:text-[#1A73E8]">
                      {display.title}
                    </p>
                    <div className="mt-1 flex items-center gap-1.5 text-xs text-neutral-500">
                      <span className="font-medium text-neutral-700">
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
                  </div>
                </button>
              </li>
            );
          })}
        </ol>
      </aside>
    </section>
  );
}
