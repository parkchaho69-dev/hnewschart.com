import { useMemo } from 'react';
import { ArrowUpRight, Globe } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { NEWS_CATEGORIES } from '../data/news';
import {
  OFFICIAL_PRESS_DOMAINS,
  PressDomainEntry,
  TOTAL_OFFICIAL_PRESS_COUNT,
} from '../data/pressDomains';
import { ArticleSectionCategory, NewsCategory } from '../types/news';

const SECTION_CATEGORIES: ArticleSectionCategory[] = [
  '정치',
  '경제',
  'IT/과학',
  '사회',
];

interface PressDomainsDirectoryProps {
  activeCategory: NewsCategory;
  searchQuery: string;
  categoryCounts: Record<NewsCategory, number>;
  onSelectCategory: (category: NewsCategory) => void;
}

function DomainCardLink({ entry }: { entry: PressDomainEntry }) {
  return (
    <li>
      <a
        href={`https://${entry.domain}`}
        target="_blank"
        rel="noopener noreferrer"
        title={`${entry.name} (${entry.domain})`}
        className="group flex min-h-[48px] items-center justify-between gap-2 rounded-lg border border-neutral-200 bg-neutral-50/50 px-3 py-2 text-neutral-800 transition-colors hover:border-[#1A73E8] hover:bg-[#E8F0FE]/45 hover:text-[#1A73E8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A73E8]"
      >
        <span className="flex min-w-0 items-center gap-2">
          <Globe
            className="h-3.5 w-3.5 shrink-0 text-neutral-400 transition-colors group-hover:text-[#1A73E8]"
            aria-hidden="true"
          />
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-xs font-semibold text-neutral-900 group-hover:text-[#1A73E8]">
              {entry.name}
            </span>
            <span className="truncate font-mono text-[11px] text-neutral-500">
              {entry.domain}
            </span>
          </span>
        </span>
        <ArrowUpRight
          className="h-3.5 w-3.5 shrink-0 text-neutral-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#1A73E8]"
          aria-hidden="true"
        />
      </a>
    </li>
  );
}

export function PressDomainsDirectory({
  activeCategory,
  searchQuery,
  categoryCounts,
  onSelectCategory,
}: PressDomainsDirectoryProps) {
  const { lang, t } = useLanguage();
  const q = searchQuery.trim().toLowerCase();

  const matchesQuery = (entry: PressDomainEntry) => {
    if (!q) return true;
    return (
      entry.domain.toLowerCase().includes(q) ||
      entry.name.toLowerCase().includes(q)
    );
  };

  const filteredByCategory = useMemo(() => {
    const groups: Record<ArticleSectionCategory, PressDomainEntry[]> = {
      정치: [],
      경제: [],
      'IT/과학': [],
      사회: [],
    };
    for (const entry of OFFICIAL_PRESS_DOMAINS) {
      if (!matchesQuery(entry)) continue;
      for (const cat of entry.categories) {
        groups[cat].push(entry);
      }
    }
    return groups;
  }, [q]);

  const visibleFlatList = useMemo(() => {
    return OFFICIAL_PRESS_DOMAINS.filter((entry) => {
      if (
        activeCategory !== '전체' &&
        !entry.categories.includes(activeCategory)
      ) {
        return false;
      }
      return matchesQuery(entry);
    });
  }, [activeCategory, q]);

  const sectorsToRender: ArticleSectionCategory[] =
    activeCategory === '전체'
      ? SECTION_CATEGORIES
      : [activeCategory];

  return (
    <section
      aria-label={lang === 'ko' ? '전체 언론사 도메인' : 'All Press Domains'}
      className="mb-8 rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6"
    >
      {/* Header + 57 Total Sector Summary */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 pb-4">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <h2 className="text-base font-bold text-neutral-900 sm:text-lg">
            {lang === 'ko'
              ? `전체 ${TOTAL_OFFICIAL_PRESS_COUNT}개 언론사 분야별 도메인`
              : `All ${TOTAL_OFFICIAL_PRESS_COUNT} Press Domains by Sector`}
          </h2>
          <span className="text-xs font-medium text-neutral-500 tabular-nums">
            {lang === 'ko'
              ? `전체 ${TOTAL_OFFICIAL_PRESS_COUNT}개 중 ${t.categories[activeCategory]} ${visibleFlatList.length}개 표시`
              : `Showing ${visibleFlatList.length} of ${TOTAL_OFFICIAL_PRESS_COUNT} (${t.categories[activeCategory]})`}
          </span>
        </div>

        <div
          role="group"
          aria-label={lang === 'ko' ? '분야별 언론사 보기' : 'Filter domains by sector'}
          className="flex flex-wrap items-center gap-1 rounded-lg bg-neutral-100 p-1"
        >
          {NEWS_CATEGORIES.map((cat) => {
            const isActive = activeCategory === cat;
            const count = categoryCounts[cat] ?? 0;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onSelectCategory(cat)}
                className={`flex items-center gap-1 whitespace-nowrap rounded-md px-2.5 py-1 text-xs transition-colors ${
                  isActive
                    ? 'bg-white font-bold text-[#1A73E8] shadow-sm'
                    : 'font-medium text-neutral-600 hover:text-neutral-900'
                }`}
              >
                <span>{t.categories[cat]}</span>
                <span
                  className={`tabular-nums ${
                    isActive ? 'text-[#1A73E8]' : 'text-neutral-400'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {visibleFlatList.length === 0 ? (
        <p className="py-8 text-center text-sm text-neutral-500">
          {lang === 'ko'
            ? '일치하는 언론사 도메인이 없습니다.'
            : 'No matching press domains found.'}
        </p>
      ) : (
        <div className="space-y-6">
          {sectorsToRender.map((sector) => {
            const items = filteredByCategory[sector];
            if (items.length === 0) return null;

            return (
              <div
                key={sector}
                className="border-t border-neutral-100 pt-4 first:border-t-0 first:pt-0"
              >
                <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                  <div className="flex items-baseline gap-2">
                    <h3 className="text-sm font-bold text-neutral-900">
                      {t.categories[sector]}
                    </h3>
                    <span className="text-xs font-medium text-neutral-500 tabular-nums">
                      {lang === 'ko'
                        ? `전체 ${TOTAL_OFFICIAL_PRESS_COUNT}개 중 ${items.length}개 언론사`
                        : `${items.length} of ${TOTAL_OFFICIAL_PRESS_COUNT} outlets`}
                    </span>
                  </div>
                  {activeCategory === '전체' && (
                    <button
                      type="button"
                      onClick={() => onSelectCategory(sector)}
                      className="text-xs font-semibold text-[#1A73E8] hover:underline"
                    >
                      {lang === 'ko'
                        ? `${t.categories[sector]} AI 브리핑 · 도메인만 보기`
                        : `Focus ${t.categories[sector]}`}
                    </button>
                  )}
                </div>

                <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {items.map((entry) => (
                    <DomainCardLink key={`${sector}-${entry.domain}`} entry={entry} />
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}

      <p className="mt-5 border-t border-neutral-100 pt-3.5 text-[11px] text-neutral-400">
        {lang === 'ko'
          ? '저작권 보호를 위해 각 언론사 공식 도메인 및 바로가기 링크만 표시하며, 분야별 중복 취재 언론사는 해당 분야마다 함께 안내됩니다.'
          : 'Official publisher domains and direct links only for copyright protection; multi-beat outlets appear under each relevant sector.'}
      </p>
    </section>
  );
}
