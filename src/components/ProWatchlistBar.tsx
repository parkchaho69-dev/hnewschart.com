import { FormEvent, useMemo, useState } from 'react';
import { Bell, Lock, Plus, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  addWatchlistKeywordToFirestore,
  isQuotaExceededMessage,
  removeWatchlistKeywordFromFirestore,
} from '../lib/firebase';
import { NewsArticle } from '../types/news';

interface ProWatchlistBarProps {
  articles: NewsArticle[];
  activeSearchQuery: string;
  onSelectKeyword: (keyword: string) => void;
  onOpenMembership: () => void;
}

export function ProWatchlistBar({
  articles,
  activeSearchQuery,
  onSelectKeyword,
  onOpenMembership,
}: ProWatchlistBarProps) {
  const { user, membership, watchlistKeywords } = useAuth();
  const { t, getTranslatedArticle } = useLanguage();
  const [newKeyword, setNewKeyword] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isPro = membership.plan === 'pro' && membership.status === 'active';

  const keywordCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of watchlistKeywords) {
      const q = item.keyword.trim().toLowerCase();
      if (!q) continue;
      const matches = articles.filter((article) => {
        const display = getTranslatedArticle(article);
        return [
          article.title,
          article.summary,
          article.press,
          article.category,
          display.title,
          display.summary,
          display.press,
        ]
          .join(' ')
          .toLowerCase()
          .includes(q);
      }).length;
      counts.set(item.keywordId, matches);
    }
    return counts;
  }, [watchlistKeywords, articles, getTranslatedArticle]);

  if (!isPro || !user) {
    return (
      <section
        aria-label={t.watchlistLockedTitle}
        className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white px-4 py-3"
      >
        <div className="flex items-center gap-2 text-xs text-neutral-600 sm:text-sm">
          <Lock className="h-4 w-4 shrink-0 text-[#1A73E8]" aria-hidden="true" />
          <span>
            <strong className="font-semibold text-neutral-900">
              {t.watchlistLockedTitle}
            </strong>{' '}
            · {t.watchlistLockedDesc}
          </span>
        </div>
        <button
          type="button"
          onClick={onOpenMembership}
          className="shrink-0 whitespace-nowrap text-xs font-semibold text-[#1A73E8] hover:underline"
        >
          {t.watchlistViewMembership}
        </button>
      </section>
    );
  }

  const handleAddKeyword = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newKeyword.trim();
    if (!trimmed) return;
    if (watchlistKeywords.length >= 10) {
      setErrorMsg(t.watchlistMaxError);
      return;
    }

    setIsSaving(true);
    setErrorMsg(null);
    try {
      await addWatchlistKeywordToFirestore(user, trimmed);
      setNewKeyword('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      setErrorMsg(
        isQuotaExceededMessage(msg) ? t.watchlistQuotaError : t.watchlistSaveError
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveKeyword = async (keywordId: string) => {
    setErrorMsg(null);
    try {
      await removeWatchlistKeywordFromFirestore(user, keywordId);
    } catch {
      setErrorMsg(t.watchlistDeleteError);
    }
  };

  return (
    <section
      aria-label={t.watchlistActiveTitle}
      className="mb-5 rounded-xl border border-neutral-200 bg-white px-4 py-3.5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#1A73E8]">
          <Bell className="h-4 w-4" aria-hidden="true" />
          <span>{t.watchlistActiveTitle}</span>
          <span className="text-neutral-400 tabular-nums">
            {watchlistKeywords.length}/10
          </span>
        </div>

        <form onSubmit={handleAddKeyword} className="flex items-center gap-2">
          <label htmlFor="pro-watchlist-input" className="sr-only">
            {t.watchlistAddButton}
          </label>
          <input
            id="pro-watchlist-input"
            type="text"
            maxLength={30}
            value={newKeyword}
            onChange={(e) => setNewKeyword(e.target.value)}
            placeholder={t.watchlistPlaceholder}
            className="min-h-[34px] w-44 rounded-lg border border-neutral-200 bg-[#F8F9FA] px-3 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-[#4285F4] focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={isSaving || !newKeyword.trim()}
            className="inline-flex min-h-[34px] shrink-0 items-center gap-1 whitespace-nowrap rounded-lg bg-[#1A73E8] px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-[#1557B0] disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.watchlistAddButton}</span>
          </button>
        </form>
      </div>

      {watchlistKeywords.length > 0 ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {watchlistKeywords.map((item) => {
            const count = keywordCounts.get(item.keywordId) ?? 0;
            const isSelected =
              activeSearchQuery.trim().toLowerCase() ===
              item.keyword.toLowerCase();
            return (
              <div
                key={item.keywordId}
                className={`inline-flex items-center overflow-hidden rounded-lg border text-xs transition-colors ${
                  isSelected
                    ? 'border-[#1A73E8] bg-[#E8F0FE] text-[#1A73E8]'
                    : 'border-neutral-200 bg-[#F8F9FA] text-neutral-700'
                }`}
              >
                <button
                  type="button"
                  onClick={() =>
                    onSelectKeyword(isSelected ? '' : item.keyword)
                  }
                  className="flex items-center gap-1.5 whitespace-nowrap px-2.5 py-1 font-medium hover:text-[#1A73E8]"
                >
                  <span>{item.keyword}</span>
                  <span className="text-neutral-500 tabular-nums">
                    {count}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleRemoveKeyword(item.keywordId)}
                  aria-label={`${item.keyword} ${t.watchlistDeleteAriaSuffix}`}
                  className="flex h-6 w-6 items-center justify-center border-l border-neutral-200/80 text-neutral-400 hover:bg-neutral-200/60 hover:text-neutral-700"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="mt-2.5 text-xs text-neutral-500">{t.watchlistEmptyHint}</p>
      )}

      {errorMsg && (
        <p className="mt-2 text-xs font-medium text-[#C5221F]">{errorMsg}</p>
      )}
    </section>
  );
}
