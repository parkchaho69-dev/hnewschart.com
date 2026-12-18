import { FormEvent, useRef } from 'react';
import { LogIn, LogOut, RefreshCw, Search, Sparkles, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

interface NewsHeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSubmitSearch: (query?: string) => void;
  isAiSearching?: boolean;
  onResetAll: () => void;
}

export function NewsHeader({
  searchQuery,
  onSearchChange,
  onSubmitSearch,
  isAiSearching = false,
  onResetAll,
}: NewsHeaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const {
    user,
    isEmailVerified,
    isSigningIn,
    openAuthModal,
    signOutUser,
  } = useAuth();
  const { lang, t } = useLanguage();

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      inputRef.current?.focus();
      return;
    }
    onSubmitSearch(trimmed);
    inputRef.current?.blur();
  };

  const handleClear = () => {
    onSearchChange('');
    inputRef.current?.focus();
  };

  const handleAiButtonClick = () => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      inputRef.current?.focus();
      return;
    }
    onSubmitSearch(trimmed);
  };

  const userShortLabel = user
    ? user.displayName?.trim() || user.email?.split('@')[0] || t.myAccountLabel
    : '';

  return (
    <header className="border-b border-neutral-200 bg-white">
      <div className="grid h-[3px] w-full grid-cols-4" aria-hidden="true">
        <div className="bg-[#4285F4]" />
        <div className="bg-[#EA4335]" />
        <div className="bg-[#FBBC05]" />
        <div className="bg-[#34A853]" />
      </div>
      <div className="mx-auto flex max-w-[1200px] flex-col gap-3 px-4 py-3.5 sm:px-6 md:flex-row md:items-center md:justify-between md:gap-5 md:py-4">
        {/* Zone 1: Brand Wordmark & Mobile Account */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onResetAll}
            className="group flex shrink-0 items-center gap-2 whitespace-nowrap text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1A73E8]"
          >
            <span
              className="flex h-7 w-7 items-center justify-center rounded bg-[#1A73E8] text-sm font-bold text-white transition-transform duration-150 group-hover:scale-105"
              aria-hidden="true"
            >
              H
            </span>
            <span className="text-xl font-bold tracking-tight text-neutral-900">
              {t.brandSuffix}
            </span>
          </button>

          <div className="flex items-center gap-1.5 md:hidden">
            {user && !isEmailVerified && (
              <button
                type="button"
                onClick={openAuthModal}
                className="min-h-[38px] shrink-0 whitespace-nowrap rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-800 hover:bg-amber-100"
              >
                인증 대기
              </button>
            )}
            {user ? (
              <button
                type="button"
                onClick={() => void signOutUser()}
                title={user.email || t.logoutButton}
                className="flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
              >
                <span className="max-w-[90px] truncate">{userShortLabel}</span>
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                disabled={isSigningIn}
                onClick={openAuthModal}
                className="flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#4285F4] bg-white px-3 py-1.5 text-xs font-semibold text-[#1A73E8] hover:bg-[#E8F0FE]/60 disabled:opacity-50"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isSigningIn ? t.loggingInButton : t.loginButton}</span>
              </button>
            )}
          </div>
        </div>

        {/* Zone 2: Google Blue Accent Search Bar with AI Search */}
        <form
          onSubmit={handleSubmit}
          role="search"
          className="relative flex w-full flex-1 items-center md:max-w-[540px]"
        >
          <label htmlFor="news-search-input" className="sr-only">
            {t.searchPlaceholder}
          </label>
          <div className="flex w-full items-center overflow-hidden rounded-full border-2 border-[#4285F4] bg-white shadow-[0_2px_8px_rgba(66,133,244,0.1)] transition-shadow duration-150 focus-within:shadow-[0_3px_14px_rgba(66,133,244,0.22)]">
            <input
              ref={inputRef}
              id="news-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={
                lang === 'ko'
                  ? '언론사·뉴스 키워드·AI 검색 (예: yna.co.kr, 네이버, 반도체)'
                  : 'Search press domains, news topics, or AI search...'
              }
              className="min-h-[44px] min-w-0 flex-1 bg-transparent pl-5 pr-2 text-[15px] text-neutral-900 placeholder:text-neutral-400 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
            />
            {searchQuery.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                aria-label={t.clearSearchLabel}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-700 focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={handleAiButtonClick}
              disabled={isAiSearching}
              title={lang === 'ko' ? 'AI 스마트 검색 실행' : 'Run AI Smart Search'}
              aria-label={lang === 'ko' ? 'AI 스마트 검색' : 'AI Smart Search'}
              className="mr-1.5 inline-flex min-h-[32px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-[#4285F4]/30 bg-[#F4F8FF] px-2.5 py-1 text-xs font-bold text-[#1A73E8] transition-colors hover:border-[#4285F4] hover:bg-[#E8F0FE] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
            >
              {isAiSearching ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>AI</span>
            </button>
            <button
              type="submit"
              disabled={isAiSearching}
              aria-label={t.searchLabel}
              className="flex h-[44px] shrink-0 items-center justify-center bg-[#1A73E8] px-4 text-white transition-colors duration-150 hover:bg-[#1557B0] disabled:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-neutral-900"
            >
              <Search className="h-5 w-5 stroke-[2.4]" aria-hidden="true" />
            </button>
          </div>
        </form>

        {/* Zone 3: Desktop Account Action */}
        <div className="hidden shrink-0 items-center gap-2 md:flex">
          {user && !isEmailVerified && (
            <button
              type="button"
              onClick={openAuthModal}
              className="min-h-[40px] shrink-0 whitespace-nowrap rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 transition-colors hover:bg-amber-100"
            >
              인증 대기
            </button>
          )}
          {user ? (
            <button
              type="button"
              onClick={() => void signOutUser()}
              title={`${user.email || ''} (${t.logoutButton})`}
              className="flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-neutral-200 bg-white px-3.5 py-2 text-sm font-medium text-neutral-700 transition-colors hover:border-neutral-300 hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A73E8]"
            >
              <span className="max-w-[120px] truncate">{userShortLabel}</span>
              <LogOut className="h-3.5 w-3.5 text-neutral-500" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              disabled={isSigningIn}
              onClick={openAuthModal}
              className="flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#4285F4] bg-white px-3.5 py-2 text-sm font-semibold text-[#1A73E8] transition-colors hover:bg-[#E8F0FE]/60 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A73E8]"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>{isSigningIn ? t.loggingInButton : t.loginButton}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
