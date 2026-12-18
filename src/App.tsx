import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Crown,
  Download,
  Mail,
  RefreshCw,
  RotateCcw,
  SearchX,
} from 'lucide-react';
import { AdPlacement } from './components/AdPlacement';
import { AdUploadModal } from './components/AdUploadModal';
import { AdminSubscribersModal } from './components/AdminSubscribersModal';
import {
  AiSearchQuotaInfo,
  AiSearchResultData,
  AiSearchResultsPanel,
  MatchedPressDomainLink,
} from './components/AiSearchResultsPanel';
import { ArticleModal } from './components/ArticleModal';
import { AuthModal } from './components/AuthModal';
import { CategoryTabs } from './components/CategoryTabs';
import { EcommerceGuideModal } from './components/EcommerceGuideModal';
import { IbkEscrowBadge } from './components/IbkEscrowBadge';
import { KakaoShareModal } from './components/KakaoShareModal';
import { LiveAiThreeLineBrief } from './components/LiveAiThreeLineBrief';
import { MarketIndicesBar } from './components/MarketIndicesBar';
import { MembershipModal } from './components/MembershipModal';
import { NewsChartList } from './components/NewsChartList';
import { NewsHeader } from './components/NewsHeader';
import { PolicyDocType, PolicyModal } from './components/PolicyModal';
import { PolicyStandalonePage } from './components/PolicyStandalonePage';
import { PressDomainsDirectory } from './components/PressDomainsDirectory';
import { UploadSpaceModal } from './components/UploadSpaceModal';
import {
  UploadSpaceDetailModal,
  UploadSpaceSection,
  UploadSpaceSlot2Banner,
  usePublishedUploadSlots,
} from './components/UploadSpaceSection';
import { BUSINESS_INFO } from './config/business';
import { useAuth } from './context/AuthContext';
import { useLanguage } from './context/LanguageContext';
import { NEWS_CATEGORIES } from './data/news';
import {
  GLOBAL_PRESS_DOMAINS,
  OFFICIAL_PRESS_DOMAINS,
  matchesGlobalPressQuery,
  matchesOfficialPressQuery,
} from './data/pressDomains';
import {
  buildAppSharePayload,
  buildArticleSharePayload,
  type KakaoSharePayload,
} from './lib/kakaoShare';
import {
  FirestoreUploadSlot,
  isQuotaExceededMessage,
} from './lib/firebase';
import {
  formatUpdatedTimeLocalized,
  localizeBusinessField,
} from './lib/i18n';
import {
  getPolicyPath,
  parsePolicyRouteFromLocation,
} from './lib/policyRoutes';
import { NewsArticle, NewsCategory } from './types/news';

const STORAGE_KEY = 'hnewschart_saved_articles_v1';

interface NewsApiResponse {
  articles: NewsArticle[];
  updatedAt: string;
}

export default function App() {
  const {
    user,
    isAdmin,
    isEmailVerified,
    firestoreBookmarks,
    bookmarkCount,
    bookmarksLoaded,
    hasMoreBookmarks,
    isLoadingBookmarks,
    ensureBookmarksLoaded,
    loadMoreBookmarks,
    saveBookmark,
    removeBookmark,
    batchRemoveBookmarks,
    membership,
    checkoutNotice,
    clearCheckoutNotice,
    openAuthModal,
    reloadAuthUser,
  } = useAuth();
  const {
    lang,
    t,
    isTranslating,
    translateError,
    clearTranslateError,
    getTranslatedArticle,
    ensureArticlesTranslated,
  } = useLanguage();

  const isPro = membership.plan === 'pro' && membership.status === 'active';

  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [bookmarkNotice, setBookmarkNotice] = useState<string | null>(null);
  const [updatedTimeHHMM, setUpdatedTimeHHMM] = useState<string>('');
  const [liveBriefRefreshSignal, setLiveBriefRefreshSignal] = useState<{
    seq: number;
    force: boolean;
  }>({ seq: 0, force: false });

  const [activeCategory, setActiveCategory] = useState<NewsCategory>('전체');
  const [searchQuery, setSearchQuery] = useState('');
  const [aiSearchLoading, setAiSearchLoading] = useState(false);
  const [aiSearchError, setAiSearchError] = useState<string | null>(null);
  const [aiSearchQuotaExceeded, setAiSearchQuotaExceeded] = useState(false);
  const [aiSearchQuota, setAiSearchQuota] =
    useState<AiSearchQuotaInfo | null>(null);
  const [aiSearchResult, setAiSearchResult] =
    useState<AiSearchResultData | null>(null);
  const aiSearchAbortRef = useRef<AbortController | null>(null);
  const aiSearchSeqRef = useRef(0);
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [selectedArticle, setSelectedArticle] = useState<NewsArticle | null>(
    null
  );
  const [activePolicyDoc, setActivePolicyDoc] = useState<PolicyDocType | null>(
    null
  );
  const [standalonePolicyDoc, setStandalonePolicyDoc] =
    useState<PolicyDocType | null>(() => parsePolicyRouteFromLocation());
  const [showAdminSubscribers, setShowAdminSubscribers] = useState(false);
  const [showMembershipModal, setShowMembershipModal] = useState(false);
  const [showEcommerceGuide, setShowEcommerceGuide] = useState(false);
  const [showAdUploadModal, setShowAdUploadModal] = useState(false);
  const [adRefreshKey, setAdRefreshKey] = useState(0);
  const [showUploadSpaceModal, setShowUploadSpaceModal] = useState(false);
  const [uploadSpaceInitialSlot, setUploadSpaceInitialSlot] = useState(1);
  const [uploadSlotsRefreshKey, setUploadSlotsRefreshKey] = useState(0);
  const [activeUploadSlot, setActiveUploadSlot] =
    useState<FirestoreUploadSlot | null>(null);
  const { slots: uploadSlots, isLoading: isLoadingUploadSlots } =
    usePublishedUploadSlots(uploadSlotsRefreshKey);
  const uploadSlot2 = useMemo(
    () => uploadSlots.find((s) => s.slotNumber === 2) ?? null,
    [uploadSlots]
  );
  const uploadBoardSlots = useMemo(
    () => uploadSlots.filter((s) => s.slotNumber !== 2),
    [uploadSlots]
  );
  const [kakaoSharePayload, setKakaoSharePayload] =
    useState<KakaoSharePayload | null>(null);
  const [handledInitialArticleParam, setHandledInitialArticleParam] =
    useState(false);
  const [confirmClearBookmarks, setConfirmClearBookmarks] = useState(false);
  const [isClearingBookmarks, setIsClearingBookmarks] = useState(false);

  const [localSavedArticles, setLocalSavedArticles] = useState<NewsArticle[]>(
    () => {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (!stored) return [];
        const parsed = JSON.parse(stored) as NewsArticle[];
        const seen = new Set<string>();
        return parsed.filter((item) => {
          if (!item?.id || seen.has(item.id)) return false;
          seen.add(item.id);
          return true;
        });
      } catch {
        return [];
      }
    }
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(localSavedArticles));
    } catch {
      // Ignore storage quota errors in restricted environments
    }
  }, [localSavedArticles]);

  const savedArticles = useMemo(() => {
    if (user && isEmailVerified) {
      return firestoreBookmarks;
    }
    return localSavedArticles;
  }, [user, isEmailVerified, firestoreBookmarks, localSavedArticles]);

  const savedIds = useMemo(
    () => savedArticles.map((item) => item.id),
    [savedArticles]
  );

  const fetchLiveNews = useCallback(
    async (forceRefresh = false, syncBriefForce = forceRefresh) => {
      if (forceRefresh) {
        setIsRefreshing(true);
        setLiveBriefRefreshSignal((prev) => ({
          seq: prev.seq + 1,
          force: syncBriefForce,
        }));
      } else {
        setIsLoading(true);
      }

      try {
        const endpoint = forceRefresh ? '/api/news?refresh=1' : '/api/news';
        const response = await fetch(endpoint);
        if (!response.ok) {
          throw new Error('실시간 피드 정보를 불러오는 데 실패했습니다.');
        }
        const data = (await response.json()) as NewsApiResponse;
        setArticles(Array.isArray(data.articles) ? data.articles : []);

        if (data.updatedAt) {
          const dt = new Date(data.updatedAt);
          if (!Number.isNaN(dt.getTime())) {
            const hh = String(dt.getHours()).padStart(2, '0');
            const mm = String(dt.getMinutes()).padStart(2, '0');
            setUpdatedTimeHHMM(`${hh}:${mm}`);
          }
        }
      } catch {
        // Keep official press domains and live AI brief operational even if feed fetch fails
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    fetchLiveNews(false);
    const intervalId = window.setInterval(() => {
      // Auto-sync checks for changed headlines without forcing uncached Gemini regeneration
      void fetchLiveNews(true, false);
    }, 3 * 60 * 1000);
    return () => window.clearInterval(intervalId);
  }, [fetchLiveNews]);

  useEffect(() => {
    if (handledInitialArticleParam || articles.length === 0) return;
    setHandledInitialArticleParam(true);
    try {
      const params = new URLSearchParams(window.location.search);
      const sharedArticleId = params.get('article');
      if (!sharedArticleId) return;
      const found = articles.find((item) => item.id === sharedArticleId);
      if (found) {
        setSelectedArticle(found);
      }
      params.delete('article');
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
      window.history.replaceState({}, '', nextUrl);
    } catch {
      // Ignore invalid URL query strings
    }
  }, [articles, handledInitialArticleParam]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const matchingPressDomainCount = useMemo(() => {
    if (!normalizedQuery) return OFFICIAL_PRESS_DOMAINS.length;
    const koCount = OFFICIAL_PRESS_DOMAINS.filter((entry) =>
      matchesOfficialPressQuery(entry, normalizedQuery)
    ).length;
    const globalCount = GLOBAL_PRESS_DOMAINS.filter((entry) =>
      matchesGlobalPressQuery(entry, normalizedQuery)
    ).length;
    return koCount + globalCount;
  }, [normalizedQuery]);

  const categoryCounts = useMemo(() => {
    const counts: Record<NewsCategory, number> = {
      전체: 0,
      정치: 0,
      경제: 0,
      'IT/과학': 0,
      사회: 0,
    };

    const filteredDomains = normalizedQuery
      ? OFFICIAL_PRESS_DOMAINS.filter((entry) =>
          matchesOfficialPressQuery(entry, normalizedQuery)
        )
      : OFFICIAL_PRESS_DOMAINS;

    const targetPool =
      normalizedQuery && filteredDomains.length > 0
        ? filteredDomains
        : OFFICIAL_PRESS_DOMAINS;

    for (const entry of targetPool) {
      counts.전체 += 1;
      for (const cat of entry.categories) {
        counts[cat] += 1;
      }
    }
    return counts;
  }, [normalizedQuery]);

  const searchMatchedArticles = useMemo(() => {
    if (!normalizedQuery) return [];
    const tokens = [normalizedQuery];
    if (aiSearchResult?.correctedQuery) {
      tokens.push(aiSearchResult.correctedQuery.trim().toLowerCase());
    }
    const aiArticleIdSet = new Set(aiSearchResult?.matchedArticleIds ?? []);

    const matched = articles.filter((article) => {
      if (aiArticleIdSet.has(article.id)) return true;
      const display = getTranslatedArticle(article);
      const haystack = `${article.title} ${article.summary} ${article.press} ${article.category} ${display.title} ${display.summary} ${display.press}`
        .toLowerCase();
      return tokens.some((tk) => tk && haystack.includes(tk));
    });

    if (activeCategory === '전체') return matched;
    return [...matched].sort((a, b) => {
      const aMatch = a.category === activeCategory ? 0 : 1;
      const bMatch = b.category === activeCategory ? 0 : 1;
      return aMatch - bMatch;
    });
  }, [
    articles,
    normalizedQuery,
    activeCategory,
    aiSearchResult,
    getTranslatedArticle,
  ]);

  const searchMatchedDomains = useMemo<MatchedPressDomainLink[]>(() => {
    if (!normalizedQuery && !aiSearchResult) return [];
    const byDomain = new Map<string, MatchedPressDomainLink>();
    const queries = [normalizedQuery];
    if (aiSearchResult?.correctedQuery) {
      queries.push(aiSearchResult.correctedQuery.trim().toLowerCase());
    }

    for (const q of queries) {
      if (!q) continue;
      for (const entry of OFFICIAL_PRESS_DOMAINS) {
        if (!byDomain.has(entry.domain) && matchesOfficialPressQuery(entry, q)) {
          byDomain.set(entry.domain, {
            domain: entry.domain,
            name: entry.name,
            isGlobal: false,
          });
        }
      }
      for (const entry of GLOBAL_PRESS_DOMAINS) {
        if (!byDomain.has(entry.domain) && matchesGlobalPressQuery(entry, q)) {
          byDomain.set(entry.domain, {
            domain: entry.domain,
            name: lang === 'ko' ? entry.koName : entry.name,
            isGlobal: true,
          });
        }
      }
    }

    for (const rawDomain of aiSearchResult?.matchedDomains ?? []) {
      const clean = rawDomain
        .trim()
        .toLowerCase()
        .replace(/^www\./, '');
      if (!clean || byDomain.has(clean)) continue;
      const koEntry = OFFICIAL_PRESS_DOMAINS.find((e) => e.domain === clean);
      if (koEntry) {
        byDomain.set(clean, { domain: clean, name: koEntry.name, isGlobal: false });
        continue;
      }
      const globalEntry = GLOBAL_PRESS_DOMAINS.find((e) => e.domain === clean);
      if (globalEntry) {
        byDomain.set(clean, {
          domain: clean,
          name: lang === 'ko' ? globalEntry.koName : globalEntry.name,
          isGlobal: true,
        });
        continue;
      }
      byDomain.set(clean, {
        domain: clean,
        name: clean === 'naver.com' ? (lang === 'ko' ? '네이버 (NAVER)' : 'NAVER') : clean,
        isGlobal: false,
      });
    }

    return Array.from(byDomain.values()).slice(0, 9);
  }, [normalizedQuery, aiSearchResult, lang]);

  const savedVisibleArticles = useMemo(() => {
    return savedArticles.filter((article) => {
      if (activeCategory !== '전체' && article.category !== activeCategory) {
        return false;
      }
      if (!normalizedQuery) return true;
      const display = getTranslatedArticle(article);
      return `${article.title} ${article.press} ${display.title} ${display.press}`
        .toLowerCase()
        .includes(normalizedQuery);
    });
  }, [savedArticles, activeCategory, normalizedQuery, getTranslatedArticle]);

  useEffect(() => {
    if (!showSavedOnly || !user || !isEmailVerified || bookmarksLoaded) return;
    void ensureBookmarksLoaded().catch((err) => {
      const msg = err instanceof Error ? err.message : '';
      setBookmarkNotice(
        isQuotaExceededMessage(msg)
          ? t.quotaExceededNotice
          : t.cloudBookmarkErrorNotice
      );
    });
  }, [
    showSavedOnly,
    user,
    isEmailVerified,
    bookmarksLoaded,
    ensureBookmarksLoaded,
    t.quotaExceededNotice,
    t.cloudBookmarkErrorNotice,
  ]);

  useEffect(() => {
    if (lang === 'ko' || !showSavedOnly || savedVisibleArticles.length === 0) {
      return;
    }
    void ensureArticlesTranslated(savedVisibleArticles);
  }, [lang, showSavedOnly, savedVisibleArticles, ensureArticlesTranslated]);

  const handleSelectCategory = (category: NewsCategory) => {
    setActiveCategory(category);
  };

  const toggleArticlePersistence = useCallback(
    async (target: NewsArticle) => {
      setBookmarkNotice(null);
      if (user && isEmailVerified) {
        const alreadySaved = firestoreBookmarks.some(
          (item) => item.id === target.id
        );
        try {
          if (alreadySaved) {
            await removeBookmark(target.id);
          } else {
            await saveBookmark(target);
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : '';
          setBookmarkNotice(
            isQuotaExceededMessage(msg)
              ? t.quotaExceededNotice
              : t.cloudBookmarkErrorNotice
          );
        }
        return;
      }

      const sanitizedLocalTarget: NewsArticle = {
        ...target,
        summary: `${target.press} · ${target.category} 원문 링크`,
        content: [`${target.press} · ${target.category} 원문 링크`],
        imageUrl: undefined,
      };
      setLocalSavedArticles((prev) =>
        prev.some((item) => item.id === sanitizedLocalTarget.id)
          ? prev.filter((item) => item.id !== sanitizedLocalTarget.id)
          : [sanitizedLocalTarget, ...prev]
      );
    },
    [
      user,
      isEmailVerified,
      firestoreBookmarks,
      saveBookmark,
      removeBookmark,
      t.quotaExceededNotice,
      t.cloudBookmarkErrorNotice,
    ]
  );

  const handleBatchClearVisibleBookmarks = useCallback(async () => {
    if (savedVisibleArticles.length === 0) return;
    setBookmarkNotice(null);
    const targetIds = savedVisibleArticles.map((item) => item.id);

    if (user && isEmailVerified) {
      setIsClearingBookmarks(true);
      try {
        await batchRemoveBookmarks(targetIds);
        setConfirmClearBookmarks(false);
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        setBookmarkNotice(
          isQuotaExceededMessage(msg)
            ? t.quotaExceededNotice
            : t.cloudBookmarkErrorNotice
        );
      } finally {
        setIsClearingBookmarks(false);
      }
      return;
    }

    const idSet = new Set(targetIds);
    setLocalSavedArticles((prev) => prev.filter((item) => !idSet.has(item.id)));
    setConfirmClearBookmarks(false);
  }, [
    savedVisibleArticles,
    user,
    isEmailVerified,
    batchRemoveBookmarks,
    t.quotaExceededNotice,
    t.cloudBookmarkErrorNotice,
  ]);

  const handleToggleSaveById = (id: string) => {
    const target =
      articles.find((item) => item.id === id) ??
      savedArticles.find((item) => item.id === id);
    if (!target) return;
    void toggleArticlePersistence(target);
  };

  const handleToggleSaveArticle = (article: NewsArticle) => {
    void toggleArticlePersistence(article);
  };

  const handleExportSavedBriefing = () => {
    if (!isPro || savedArticles.length === 0) return;
    const lines = [
      `H뉴스차트 Pro 스크랩 링크 목록 (${new Date().toISOString().slice(0, 10)})`,
      `총 ${savedArticles.length}건`,
      '※ 저작권 보호를 위해 타 언론사 기사 본문·사진은 포함하지 않으며, 제목·출처·원문 링크만 수록됩니다.',
      '========================================',
      '',
      ...savedArticles.map(
        (article, idx) =>
          `${idx + 1}. [${article.category} · ${article.press}] ${article.title}\n` +
          `원문 링크: ${article.url || '-'}\n`
      ),
    ];
    const blob = new Blob([lines.join('\n')], {
      type: 'text/plain;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `hnewschart-briefing-${new Date()
      .toISOString()
      .slice(0, 10)}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    const handlePopState = () => {
      setStandalonePolicyDoc(parsePolicyRouteFromLocation());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateToStandalonePolicy = useCallback((docType: PolicyDocType) => {
    const nextPath = getPolicyPath(docType);
    if (window.location.pathname !== nextPath || window.location.search) {
      window.history.pushState({}, '', nextPath);
    }
    setStandalonePolicyDoc(docType);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const navigateBackHome = useCallback(() => {
    if (window.location.pathname !== '/' || window.location.search) {
      window.history.pushState({}, '', '/');
    }
    setStandalonePolicyDoc(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const dismissAiSearchPanel = useCallback(() => {
    aiSearchAbortRef.current?.abort();
    aiSearchAbortRef.current = null;
    aiSearchSeqRef.current += 1;
    setAiSearchLoading(false);
    setAiSearchError(null);
    setAiSearchQuotaExceeded(false);
    setAiSearchResult(null);
  }, []);

  const handleSearchInputChange = useCallback((nextValue: string) => {
    setSearchQuery(nextValue);
    if (!nextValue.trim()) {
      aiSearchAbortRef.current?.abort();
      aiSearchAbortRef.current = null;
      aiSearchSeqRef.current += 1;
      setAiSearchLoading(false);
      setAiSearchError(null);
      setAiSearchQuotaExceeded(false);
      setAiSearchResult(null);
    } else {
      setAiSearchError(null);
      setAiSearchQuotaExceeded(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const loadQuota = async () => {
      try {
        const headers: Record<string, string> = {};
        if (user && isEmailVerified) {
          const token = await user.getIdToken();
          if (token) headers.Authorization = `Bearer ${token}`;
        }
        const res = await fetch('/api/ai/search-quota', { headers });
        if (!res.ok) return;
        const data = (await res.json()) as {
          ok?: boolean;
          quota?: AiSearchQuotaInfo;
        };
        if (!cancelled && data.ok && data.quota) {
          setAiSearchQuota(data.quota);
          if (
            data.quota.tier === 'pro' ||
            data.quota.tier === 'admin' ||
            (data.quota.remainingToday ?? 0) > 0
          ) {
            setAiSearchQuotaExceeded(false);
          }
        }
      } catch {
        // Ignore transient quota status fetch errors
      }
    };
    void loadQuota();
    return () => {
      cancelled = true;
    };
  }, [user, isEmailVerified, isPro, isAdmin]);

  const runAiSearch = useCallback(
    async (queryOverride?: string) => {
      const targetQuery = (queryOverride ?? searchQuery).trim();
      if (!targetQuery) return;

      if (queryOverride !== undefined && queryOverride !== searchQuery) {
        setSearchQuery(targetQuery);
      }
      if (showSavedOnly) {
        setShowSavedOnly(false);
      }

      aiSearchAbortRef.current?.abort();
      const controller = new AbortController();
      aiSearchAbortRef.current = controller;
      const seq = aiSearchSeqRef.current + 1;
      aiSearchSeqRef.current = seq;

      setAiSearchLoading(true);
      setAiSearchError(null);
      setAiSearchQuotaExceeded(false);

      try {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
        };
        if (user && isEmailVerified) {
          const token = await user.getIdToken();
          if (token) headers.Authorization = `Bearer ${token}`;
        }

        const response = await fetch('/api/ai/search', {
          method: 'POST',
          headers,
          signal: controller.signal,
          body: JSON.stringify({
            query: targetQuery,
            lang,
            category: activeCategory,
          }),
        });
        const data = (await response.json()) as {
          ok?: boolean;
          code?: string;
          quota?: AiSearchQuotaInfo;
          result?: AiSearchResultData;
          error?: string;
        };

        if (seq !== aiSearchSeqRef.current) return;

        if (data.quota) {
          setAiSearchQuota(data.quota);
        }

        if (data.code === 'DAILY_QUOTA_EXCEEDED') {
          setAiSearchQuotaExceeded(true);
          setAiSearchError(null);
          return;
        }

        if (!response.ok || !data.ok || !data.result) {
          throw new Error(
            data.error ||
              (lang === 'ko'
                ? 'AI 스마트 검색 결과를 불러오지 못했습니다.'
                : 'Failed to load AI search results.')
          );
        }

        setAiSearchResult(data.result);
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
        if (seq !== aiSearchSeqRef.current) return;
        setAiSearchError(
          err instanceof Error
            ? err.message
            : lang === 'ko'
              ? 'AI 검색 중 오류가 발생했습니다.'
              : 'Error running AI search.'
        );
      } finally {
        if (seq === aiSearchSeqRef.current) {
          setAiSearchLoading(false);
        }
      }
    },
    [searchQuery, lang, activeCategory, showSavedOnly, user, isEmailVerified]
  );

  useEffect(() => {
    return () => {
      aiSearchAbortRef.current?.abort();
    };
  }, []);

  const handleResetAll = () => {
    setActiveCategory('전체');
    setSearchQuery('');
    dismissAiSearchPanel();
    setShowSavedOnly(false);
  };

  const hasActiveFilter =
    activeCategory !== '전체' || normalizedQuery.length > 0 || showSavedOnly;

  if (standalonePolicyDoc) {
    return (
      <PolicyStandalonePage
        docType={standalonePolicyDoc}
        onChangeDoc={navigateToStandalonePolicy}
        onBackHome={navigateBackHome}
      />
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F9FA] text-neutral-900">
      <NewsHeader
        searchQuery={searchQuery}
        onSearchChange={handleSearchInputChange}
        onSubmitSearch={(q) => void runAiSearch(q)}
        isAiSearching={aiSearchLoading}
        onResetAll={handleResetAll}
      />

      {/* Upload Space Slot #2 Card Directly Below Search Bar */}
      <UploadSpaceSlot2Banner
        slot={uploadSlot2}
        isLoading={isLoadingUploadSlots}
        onSelectSlot={setActiveUploadSlot}
        onOpenManager={(slotNum) => {
          setUploadSpaceInitialSlot(slotNum);
          setShowUploadSpaceModal(true);
        }}
      />

      <CategoryTabs
        activeCategory={activeCategory}
        onSelectCategory={handleSelectCategory}
        categoryCounts={categoryCounts}
      />

      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {user && !isEmailVerified && (
          <div
            role="status"
            className="mb-4 flex flex-col justify-between gap-2.5 rounded-xl border border-amber-300 bg-amber-50/75 px-4 py-3 text-xs text-amber-950 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-2">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
              <span>
                <strong>{user.email}</strong> 이메일 인증이 완료되면 클라우드 스크랩·멤버십이
                바로 활성화됩니다. 메일함의 인증 링크를 클릭해 주세요.
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => void reloadAuthUser()}
                className="rounded-md border border-amber-400 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-100"
              >
                인증 확인
              </button>
              <button
                type="button"
                onClick={openAuthModal}
                className="rounded-md bg-amber-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-800"
              >
                안내/재발송
              </button>
            </div>
          </div>
        )}

        {checkoutNotice && (
          <div
            role="status"
            className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-[#4285F4]/40 bg-white px-4 py-3 text-xs font-medium text-[#1A73E8]"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{checkoutNotice}</span>
            </div>
            <button
              type="button"
              onClick={clearCheckoutNotice}
              className="shrink-0 font-semibold hover:underline"
            >
              {t.closeButton}
            </button>
          </div>
        )}

        {bookmarkNotice && (
          <div
            role="status"
            className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-xs font-medium text-[#C5221F]"
          >
            <span>{bookmarkNotice}</span>
            <button
              type="button"
              onClick={() => setBookmarkNotice(null)}
              className="shrink-0 font-semibold hover:underline"
            >
              {t.closeButton}
            </button>
          </div>
        )}

        {translateError && (
          <div
            role="status"
            className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-white px-4 py-2.5 text-xs font-medium text-[#B06000]"
          >
            <span>{translateError}</span>
            <button
              type="button"
              onClick={clearTranslateError}
              className="shrink-0 font-semibold hover:underline"
            >
              {t.closeButton}
            </button>
          </div>
        )}

        {lang !== 'ko' && isTranslating && (
          <div
            role="status"
            className="mb-4 flex items-center gap-2.5 rounded-xl border border-[#4285F4]/30 bg-white px-4 py-2.5 text-xs font-medium text-[#1A73E8]"
          >
            <RefreshCw
              className="h-3.5 w-3.5 shrink-0 animate-spin"
              aria-hidden="true"
            />
            <span>{t.translatingFeedNotice}</span>
          </div>
        )}

        {!showSavedOnly && normalizedQuery.length > 0 && (
          <AiSearchResultsPanel
            query={searchQuery}
            isSearching={aiSearchLoading}
            error={aiSearchError}
            quotaExceeded={aiSearchQuotaExceeded}
            quota={aiSearchQuota}
            aiResult={aiSearchResult}
            matchedArticles={searchMatchedArticles}
            matchedDomains={searchMatchedDomains}
            hasNoPressDomainMatch={matchingPressDomainCount === 0}
            onRunAiSearch={(q) => void runAiSearch(q)}
            onApplySuggestedQuery={(suggested) => void runAiSearch(suggested)}
            onSelectArticle={setSelectedArticle}
            onClearAll={() => handleSearchInputChange('')}
            onDismissAiPanel={dismissAiSearchPanel}
            onOpenMembership={() => setShowMembershipModal(true)}
          />
        )}

        {!showSavedOnly && (
          <MarketIndicesBar
            onOpenEconomyNews={() => {
              setActiveCategory('경제');
              handleSearchInputChange('');
            }}
            onSearchMarketNews={(keyword) => {
              setActiveCategory('전체');
              void runAiSearch(keyword);
            }}
          />
        )}

        {/* Section Context Bar */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-3.5">
          <div className="flex flex-wrap items-baseline gap-2.5">
            <h1 className="text-lg font-bold text-neutral-900 sm:text-xl">
              {showSavedOnly
                ? t.savedTitle
                : lang === 'ko'
                  ? `${t.categories[activeCategory]} 실시간 AI 브리핑 · 언론사 도메인`
                  : `${t.categories[activeCategory]} Live AI Briefing · Press Domains`}
            </h1>
            {updatedTimeHHMM && !showSavedOnly && (
              <span className="text-xs text-neutral-400 tabular-nums">
                · {formatUpdatedTimeLocalized(updatedTimeHHMM, lang)}
              </span>
            )}
            {normalizedQuery && (
              <span className="text-sm text-[#1A73E8]">
                · &ldquo;{searchQuery.trim()}&rdquo;
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {showSavedOnly && isPro && savedArticles.length > 0 && (
              <button
                type="button"
                onClick={handleExportSavedBriefing}
                className="flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#4285F4]/40 bg-white px-3 py-1 text-xs font-semibold text-[#1A73E8] transition-colors hover:bg-[#E8F0FE]/60"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.exportBriefingButton}</span>
              </button>
            )}

            {hasActiveFilter && (
              <button
                type="button"
                onClick={handleResetAll}
                className="flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1 text-sm font-medium text-neutral-600 transition-colors hover:bg-neutral-200/60 hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.resetButton}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => fetchLiveNews(true)}
              disabled={isRefreshing || isLoading}
              aria-label={lang === 'ko' ? '실시간 갱신' : t.refreshButton}
              className="flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-neutral-200 bg-white px-3 py-1 text-xs font-semibold text-neutral-700 transition-colors hover:border-[#1A73E8] hover:text-[#1A73E8] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{lang === 'ko' ? '실시간 갱신' : t.refreshButton}</span>
            </button>
          </div>
        </div>

        {showSavedOnly ? (
          user && isEmailVerified && isLoadingBookmarks && !bookmarksLoaded ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-neutral-200 bg-white px-6 py-16 text-center">
              <RefreshCw
                className="mb-3 h-7 w-7 animate-spin text-[#1A73E8]"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-neutral-600">
                {lang === 'ko'
                  ? '스크랩 목록을 불러오는 중입니다...'
                  : 'Loading saved articles...'}
              </p>
            </div>
          ) : savedVisibleArticles.length > 0 ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-xs text-neutral-600">
                <span className="tabular-nums">
                  {lang === 'ko'
                    ? `표시 중 ${savedVisibleArticles.length}건 (전체 ${
                        user && isEmailVerified
                          ? bookmarkCount
                          : localSavedArticles.length
                      }건)`
                    : `Showing ${savedVisibleArticles.length} of ${
                        user && isEmailVerified
                          ? bookmarkCount
                          : localSavedArticles.length
                      }`}
                </span>
                {confirmClearBookmarks ? (
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-[#C5221F]">
                      {lang === 'ko'
                        ? `현재 ${savedVisibleArticles.length}건을 삭제할까요?`
                        : `Delete ${savedVisibleArticles.length} visible items?`}
                    </span>
                    <button
                      type="button"
                      disabled={isClearingBookmarks}
                      onClick={() => void handleBatchClearVisibleBookmarks()}
                      className="rounded-md bg-[#C5221F] px-2.5 py-1 font-semibold text-white hover:bg-[#A51D1A] disabled:opacity-50"
                    >
                      {lang === 'ko' ? '일괄 삭제' : 'Confirm'}
                    </button>
                    <button
                      type="button"
                      disabled={isClearingBookmarks}
                      onClick={() => setConfirmClearBookmarks(false)}
                      className="rounded-md border border-neutral-200 px-2.5 py-1 font-medium text-neutral-600 hover:bg-neutral-50"
                    >
                      {lang === 'ko' ? '취소' : 'Cancel'}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClearBookmarks(true)}
                    className="font-medium text-neutral-500 hover:text-[#C5221F]"
                  >
                    {lang === 'ko' ? '표시된 스크랩 비우기' : 'Clear visible'}
                  </button>
                )}
              </div>

              <NewsChartList
                articles={savedVisibleArticles}
                savedIds={savedIds}
                onToggleSave={handleToggleSaveById}
                onSelectArticle={setSelectedArticle}
              />

              {user && isEmailVerified && hasMoreBookmarks && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    disabled={isLoadingBookmarks}
                    onClick={() => void loadMoreBookmarks()}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-neutral-200 bg-white px-5 py-2 text-xs font-semibold text-neutral-700 transition-colors hover:border-[#1A73E8] hover:text-[#1A73E8] disabled:opacity-50"
                  >
                    {isLoadingBookmarks && (
                      <RefreshCw
                        className="h-3.5 w-3.5 animate-spin"
                        aria-hidden="true"
                      />
                    )}
                    <span>
                      {lang === 'ko'
                        ? '저장한 스크랩 더 보기'
                        : 'Load more bookmarks'}
                    </span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-neutral-200 bg-white px-6 py-16 text-center">
              <SearchX
                className="mb-3 h-10 w-10 text-neutral-300"
                aria-hidden="true"
              />
              <p className="text-base font-semibold text-neutral-800">
                {t.emptySaved}
              </p>
              <p className="mt-1.5 text-sm text-neutral-500">{t.emptyHint}</p>
              <button
                type="button"
                onClick={handleResetAll}
                className="mt-5 min-h-[40px] rounded-lg bg-[#1A73E8] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1557B0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A73E8]"
              >
                {t.viewAllNews}
              </button>
            </div>
          )
        ) : (
          <>
            {/* 1. Real-Time AI Briefing (<=100 chars by sector) */}
            <LiveAiThreeLineBrief
              category={activeCategory}
              categoryPressCount={categoryCounts[activeCategory]}
              refreshSignal={liveBriefRefreshSignal}
              onSelectCategory={handleSelectCategory}
              onSelectKeyword={(kw) => void runAiSearch(kw)}
            />

            {/* 2. All 57 Official Press Domains Directory by Sector */}
            <PressDomainsDirectory
              activeCategory={activeCategory}
              searchQuery={searchQuery}
              categoryCounts={categoryCounts}
              onSelectCategory={handleSelectCategory}
              articles={articles}
              onSelectArticle={setSelectedArticle}
              onRunAiSearch={(q) => void runAiSearch(q)}
            />

            {/* 4. Operator Self-Authored Upload Space (1-10, excluding Slot #2 pinned under search bar) */}
            <UploadSpaceSection
              refreshKey={uploadSlotsRefreshKey}
              slots={uploadBoardSlots}
              isLoading={isLoadingUploadSlots}
              onSelectSlot={setActiveUploadSlot}
              onOpenManager={(slotNum) => {
                setUploadSpaceInitialSlot(slotNum ?? 1);
                setShowUploadSpaceModal(true);
              }}
            />
          </>
        )}
      </main>

      {/* Bottom Single Paid Membership Entry (Kakao Share & Bookmarks inside MembershipModal) */}
      <section
        aria-label="H뉴스차트 유료 멤버십 바로가기"
        className={`mx-auto w-full max-w-[1200px] px-4 sm:px-6 ${
          !isPro || isAdmin ? 'pb-0' : 'pb-8'
        }`}
      >
        <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
          <button
            type="button"
            onClick={() => setShowMembershipModal(true)}
            className={`flex min-h-[58px] w-full items-center justify-between gap-4 px-5 py-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1A73E8] ${
              isPro
                ? 'bg-[#E8F0FE]/45 hover:bg-[#E8F0FE]/75'
                : 'hover:bg-neutral-50'
            }`}
          >
            <span className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-neutral-200 bg-neutral-50">
                <Crown className="h-4 w-4 text-[#1A73E8]" aria-hidden="true" />
              </span>
              <span className="flex flex-col">
                <span className="text-sm font-bold text-neutral-900">
                  {isPro ? t.proActiveButton : t.membershipButton}
                </span>
                <span className="text-xs text-neutral-500">
                  {lang === 'ko'
                    ? 'Pro 멤버십 · 카톡 공유 · 스크랩 모아보기'
                    : 'Pro Membership · Kakao Share · Bookmarks'}
                </span>
              </span>
            </span>
            <ChevronRight
              className="h-4 w-4 shrink-0 text-neutral-400"
              aria-hidden="true"
            />
          </button>
        </div>
      </section>

      {/* Bottom AD Sponsor Slot */}
      {(!isPro || isAdmin) && (
        <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
          <AdPlacement
            refreshKey={adRefreshKey}
            onOpenPartnerInfo={() => setActivePolicyDoc('partner')}
            onOpenAdUpload={() => setShowAdUploadModal(true)}
          />
        </div>
      )}

      {/* Editorial Footer with Legal, Business Registration & Policy Links */}
      <footer className="border-t border-neutral-200 bg-white">
        <div className="mx-auto max-w-[1200px] px-4 py-7 text-xs text-neutral-500 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <p className="font-semibold text-neutral-800">{t.footerTagline}</p>
              <p className="mt-1 text-neutral-400">{t.footerCopyrightNotice}</p>
              <p className="mt-0.5 text-neutral-500">{t.footerMembershipFeeNotice}</p>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {NEWS_CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => {
                    handleSelectCategory(category);
                    setShowSavedOnly(false);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="whitespace-nowrap hover:text-neutral-900 hover:underline focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
                >
                  {t.categories[category]}
                </button>
              ))}
              <span aria-hidden="true" className="text-neutral-300">
                |
              </span>
              <a
                href="/about"
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && !e.shiftKey) {
                    e.preventDefault();
                    setActivePolicyDoc('about');
                  }
                }}
                className="whitespace-nowrap hover:text-neutral-900 hover:underline focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
              >
                {t.footerAbout}
              </a>
              <a
                href="/terms"
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && !e.shiftKey) {
                    e.preventDefault();
                    setActivePolicyDoc('terms');
                  }
                }}
                className="whitespace-nowrap hover:text-neutral-900 hover:underline focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
              >
                {t.footerTerms}
              </a>
              <a
                href="/refund"
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && !e.shiftKey) {
                    e.preventDefault();
                    setActivePolicyDoc('refund');
                  }
                }}
                className="whitespace-nowrap font-semibold text-[#1A73E8] hover:underline focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
              >
                {lang === 'ko' ? '환불 규정' : 'Refund Policy'}
              </a>
              <a
                href="/privacy"
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && !e.shiftKey) {
                    e.preventDefault();
                    setActivePolicyDoc('privacy');
                  }
                }}
                className="whitespace-nowrap font-semibold text-neutral-700 hover:text-neutral-900 hover:underline focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
              >
                {t.footerPrivacy}
              </a>
              <a
                href="/ip"
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && !e.shiftKey) {
                    e.preventDefault();
                    setActivePolicyDoc('ip');
                  }
                }}
                className="whitespace-nowrap font-semibold text-neutral-700 hover:text-[#1A73E8] hover:underline focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
              >
                {lang === 'ko' ? '지적재산권 보호정책' : 'IP Protection'}
              </a>
              <a
                href="/partner"
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && !e.shiftKey) {
                    e.preventDefault();
                    setActivePolicyDoc('partner');
                  }
                }}
                className="whitespace-nowrap hover:text-neutral-900 hover:underline focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
              >
                {t.footerPartner}
              </a>
            </div>
          </div>

          <div className="mt-5 border-t border-neutral-100 pt-4 text-[11px] leading-relaxed text-neutral-400">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
              <div className="min-w-0 flex-1">
                <dl className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <div className="flex items-center gap-1">
                    <dt className="text-neutral-500">{t.bizCompanyLabel}</dt>
                    <dd>
                      {lang === 'ko'
                        ? BUSINESS_INFO.companyName
                        : BUSINESS_INFO.companyName === 'H뉴스차트'
                          ? `H${t.brandSuffix}`
                          : BUSINESS_INFO.companyName}
                    </dd>
                  </div>
                  <span aria-hidden="true">·</span>
                  <div className="flex items-center gap-1">
                    <dt className="text-neutral-500">{t.bizCeoLabel}</dt>
                    <dd>{localizeBusinessField(BUSINESS_INFO.ceo, 'ceo', t)}</dd>
                  </div>
                  <span aria-hidden="true">·</span>
                  <div className="flex items-center gap-1 tabular-nums">
                    <dt className="text-neutral-500">{t.bizRegNoLabel}</dt>
                    <dd>
                      {localizeBusinessField(
                        BUSINESS_INFO.registrationNumber,
                        'regNo',
                        t
                      )}
                    </dd>
                  </div>
                  <span aria-hidden="true">·</span>
                  <div className="flex items-center gap-1 tabular-nums">
                    <dt className="text-neutral-500">
                      <button
                        type="button"
                        onClick={() => setShowEcommerceGuide(true)}
                        aria-haspopup="dialog"
                        className="cursor-pointer font-medium text-neutral-600 underline decoration-neutral-300 underline-offset-2 transition-colors hover:text-[#1A73E8] hover:decoration-[#1A73E8] focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
                      >
                        {t.bizEcomNoLabel}
                      </button>
                    </dt>
                    <dd>
                      {localizeBusinessField(
                        BUSINESS_INFO.ecommerceNumber,
                        'ecomNo',
                        t
                      )}
                    </dd>
                  </div>
                </dl>
                <dl className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <div className="flex items-center gap-1">
                    <dt className="text-neutral-500">{t.bizAddressLabel}</dt>
                    <dd>
                      {localizeBusinessField(BUSINESS_INFO.address, 'address', t)}
                    </dd>
                  </div>
                  <span aria-hidden="true">·</span>
                  <div className="flex items-center gap-1">
                    <dt className="text-neutral-500">{t.bizEmailLabel}</dt>
                    <dd>
                      <a
                        href={`mailto:${BUSINESS_INFO.supportEmail}`}
                        className="hover:text-neutral-700 hover:underline"
                      >
                        {BUSINESS_INFO.supportEmail}
                      </a>
                    </dd>
                  </div>
                  <span aria-hidden="true">·</span>
                  <div className="flex items-center gap-1 tabular-nums">
                    <dt className="text-neutral-500">{t.bizPhoneLabel}</dt>
                    <dd>
                      <a
                        href={`tel:${BUSINESS_INFO.supportPhone.replace(/[^0-9+]/g, '')}`}
                        className="hover:text-neutral-700 hover:underline"
                      >
                        {BUSINESS_INFO.supportPhone}
                      </a>
                    </dd>
                  </div>
                  <span aria-hidden="true">·</span>
                  <div className="flex items-center gap-1">
                    <dt className="text-neutral-500">{t.bizDomainLabel}</dt>
                    <dd>
                      <a
                        href={BUSINESS_INFO.siteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-neutral-700 hover:underline"
                      >
                        {BUSINESS_INFO.siteUrl}
                      </a>
                    </dd>
                  </div>
                </dl>
                <p className="mt-2 text-neutral-500">
                  {lang === 'ko'
                    ? `저작권 보호 안내: 본 서비스는 타 언론사 기사·사진을 게시·배포하지 않으며, 분야별 실시간 AI 자체 브리핑(100자 이내)·국내 57개 및 세계 주요 36개 언론사 공식 도메인 링크·자체 제작 업로드 스페이스만 제공합니다. 권리침해·게시중단(저작권법 제103조) 요청: ${BUSINESS_INFO.supportEmail} (`
                    : `Copyright Notice: HNewsChart does not publish third-party news articles or photos and provides original real-time AI briefings (within 100 chars), 57 Korea & 36 Global official publisher domain links, and self-authored upload space only. Takedown requests: ${BUSINESS_INFO.supportEmail} (`}
                  <button
                    type="button"
                    onClick={() => setActivePolicyDoc('ip')}
                    className="font-semibold text-neutral-700 underline underline-offset-2 hover:text-[#1A73E8]"
                  >
                    {lang === 'ko' ? '지적재산권 보호정책 보기' : 'View IP Protection Policy'}
                  </button>
                  )
                </p>
                <p className="mt-1.5 text-neutral-400 tabular-nums">
                  © 2026{' '}
                  {lang === 'ko'
                    ? BUSINESS_INFO.companyName
                    : BUSINESS_INFO.companyName === 'H뉴스차트'
                      ? `H${t.brandSuffix}`
                      : BUSINESS_INFO.companyName}
                  . All rights reserved. · {t.sinceLabel}
                </p>
              </div>

              {/* IBK 기업은행 구매안전서비스(안심이체) 인증마크 */}
              <div className="shrink-0 self-start pt-0.5 lg:self-center">
                <IbkEscrowBadge />
              </div>
            </div>
          </div>
        </div>
      </footer>

      <ArticleModal
        article={selectedArticle}
        isSaved={selectedArticle ? savedIds.includes(selectedArticle.id) : false}
        onToggleSave={handleToggleSaveArticle}
        onShareKakao={(article, translatedTitle) =>
          setKakaoSharePayload(
            buildArticleSharePayload(article, translatedTitle)
          )
        }
        onClose={() => setSelectedArticle(null)}
      />

      <KakaoShareModal
        payload={kakaoSharePayload}
        onClose={() => setKakaoSharePayload(null)}
      />

      <PolicyModal
        docType={activePolicyDoc}
        onClose={() => setActivePolicyDoc(null)}
        onChangeDoc={setActivePolicyDoc}
        onOpenStandalone={navigateToStandalonePolicy}
      />

      <AdminSubscribersModal
        isOpen={showAdminSubscribers}
        onClose={() => setShowAdminSubscribers(false)}
        onOpenAdUpload={() => {
          setShowAdminSubscribers(false);
          setShowAdUploadModal(true);
        }}
        onOpenUploadSpace={() => {
          setShowAdminSubscribers(false);
          setUploadSpaceInitialSlot(1);
          setShowUploadSpaceModal(true);
        }}
      />

      <MembershipModal
        isOpen={showMembershipModal}
        onClose={() => setShowMembershipModal(false)}
        savedCount={
          user && isEmailVerified ? bookmarkCount : localSavedArticles.length
        }
        showSavedOnly={showSavedOnly}
        onToggleSavedOnly={() => {
          setShowSavedOnly((prev) => !prev);
          setShowMembershipModal(false);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onShareKakao={() => {
          setShowMembershipModal(false);
          setKakaoSharePayload(buildAppSharePayload());
        }}
        onOpenPolicy={(doc) => {
          setShowMembershipModal(false);
          setActivePolicyDoc(doc);
        }}
        onOpenAdminPanel={() => {
          setShowMembershipModal(false);
          setShowAdminSubscribers(true);
        }}
      />

      <EcommerceGuideModal
        isOpen={showEcommerceGuide}
        onClose={() => setShowEcommerceGuide(false)}
      />

      <AdUploadModal
        isOpen={showAdUploadModal}
        onClose={() => setShowAdUploadModal(false)}
        onAdUpdated={() => setAdRefreshKey((k) => k + 1)}
      />

      <UploadSpaceDetailModal
        activeSlot={activeUploadSlot}
        onClose={() => setActiveUploadSlot(null)}
        onOpenManager={(slotNum) => {
          setUploadSpaceInitialSlot(slotNum);
          setShowUploadSpaceModal(true);
        }}
      />

      <UploadSpaceModal
        isOpen={showUploadSpaceModal}
        initialSlotNumber={uploadSpaceInitialSlot}
        onClose={() => setShowUploadSpaceModal(false)}
        onSlotsUpdated={() => setUploadSlotsRefreshKey((k) => k + 1)}
        onOpenIpPolicy={() => {
          setShowUploadSpaceModal(false);
          setActivePolicyDoc('ip');
        }}
      />

      <AuthModal />
    </div>
  );
}
