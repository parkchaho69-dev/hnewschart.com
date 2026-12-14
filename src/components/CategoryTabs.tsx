import { Globe } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { NEWS_CATEGORIES } from '../data/news';
import { LANGUAGE_OPTIONS, SupportedLanguage } from '../lib/i18n';
import { NewsCategory } from '../types/news';

interface CategoryTabsProps {
  activeCategory: NewsCategory;
  onSelectCategory: (category: NewsCategory) => void;
  categoryCounts: Record<NewsCategory, number>;
}

export function CategoryTabs({
  activeCategory,
  onSelectCategory,
  categoryCounts,
}: CategoryTabsProps) {
  const { lang, setLang, t, isTranslating } = useLanguage();

  return (
    <nav
      aria-label={t.categoryNavAria}
      className="sticky top-0 z-20 border-b border-neutral-200 bg-white/95 backdrop-blur-sm"
    >
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3 px-4 sm:px-6">
        <div
          role="tablist"
          aria-label={t.categoryTablistAria}
          className="no-scrollbar flex min-w-0 flex-1 items-center gap-1 overflow-x-auto sm:gap-2"
        >
          {NEWS_CATEGORIES.map((category) => {
            const isActive = activeCategory === category;
            const count = categoryCounts[category] ?? 0;

            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectCategory(category)}
                className={`relative flex min-h-[46px] shrink-0 items-center gap-1.5 whitespace-nowrap px-3 text-[14px] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1A73E8] sm:px-4 sm:text-[15px] ${
                  isActive
                    ? 'font-bold text-[#1A73E8]'
                    : 'font-medium text-neutral-600 hover:text-neutral-900'
                }`}
              >
                <span>{t.categories[category]}</span>
                <span
                  className={`text-xs tabular-nums ${
                    isActive ? 'font-semibold text-[#1A73E8]' : 'text-neutral-400'
                  }`}
                >
                  {count}
                </span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute right-2 bottom-0 left-2 h-[3px] rounded-t-sm bg-[#4285F4]"
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <span className="hidden whitespace-nowrap text-xs font-medium text-neutral-500 tabular-nums md:inline">
            {t.sinceLabel}
          </span>

          <div className="flex items-center gap-1.5">
            {isTranslating && lang !== 'ko' && (
              <span className="hidden whitespace-nowrap text-[11px] font-medium text-[#1A73E8] sm:inline">
                {t.translatingLabel}
              </span>
            )}
            <label htmlFor="site-language-select" className="sr-only">
              {t.languageAriaLabel}
            </label>
            <div className="relative flex items-center">
              <Globe
                className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#1A73E8]"
                aria-hidden="true"
              />
              <select
                id="site-language-select"
                value={lang}
                onChange={(e) => setLang(e.target.value as SupportedLanguage)}
                aria-label={t.languageAriaLabel}
                className="min-h-[32px] cursor-pointer rounded-lg border border-neutral-200 bg-neutral-50 py-1 pr-2.5 pl-7 text-xs font-semibold text-neutral-700 transition-colors hover:border-[#4285F4] focus:border-[#4285F4] focus:bg-white focus:outline-none"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
