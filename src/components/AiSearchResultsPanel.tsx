import {
  AlertCircle,
  ArrowUpRight,
  Check,
  Crown,
  ExternalLink,
  Newspaper,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { SupportedLanguage } from '../lib/i18n';
import { NewsArticle } from '../types/news';

export interface AiSearchSourceCitation {
  url: string;
  title?: string;
}

export interface AiSearchResultData {
  query: string;
  correctedQuery: string | null;
  correctionReason: string | null;
  answer: string;
  matchedDomains: string[];
  matchedArticleIds: string[];
  relatedKeywords: string[];
  sources: AiSearchSourceCitation[];
  generatedAt: string;
}

export interface MatchedPressDomainLink {
  domain: string;
  name: string;
  isGlobal?: boolean;
}

export interface AiSearchQuotaInfo {
  tier: 'free' | 'pro' | 'admin';
  dailyLimit: number | null;
  usedToday: number;
  remainingToday: number | null;
  resetDateKst?: string;
}

interface AiSearchResultsPanelProps {
  query: string;
  isSearching: boolean;
  error: string | null;
  quotaExceeded: boolean;
  quota: AiSearchQuotaInfo | null;
  aiResult: AiSearchResultData | null;
  matchedArticles: NewsArticle[];
  matchedDomains: MatchedPressDomainLink[];
  hasNoPressDomainMatch: boolean;
  onRunAiSearch: (queryOverride?: string) => void;
  onApplySuggestedQuery: (suggested: string) => void;
  onSelectArticle: (article: NewsArticle) => void;
  onClearAll: () => void;
  onDismissAiPanel: () => void;
  onOpenMembership: () => void;
}

interface PanelCopy {
  aiTitle: string;
  searching: string;
  retry: string;
  close: string;
  runAiBtn: string;
  noLocalMatchHint: string;
  didYouMean: string;
  applySuggestion: string;
  summaryHeading: string;
  matchedOutletsHeading: string;
  matchedArticlesHeading: string;
  sourcesHeading: string;
  relatedHeading: string;
  groundedBadge: string;
  globalLabel: string;
  proUnlimitedLabel: string;
  freeQuotaLabel: (remaining: number, limit: number) => string;
  quotaExceededTitle: (limit: number) => string;
  quotaExceededDesc: string;
  upgradeProBtn: string;
}

const PANEL_COPY: Record<SupportedLanguage, PanelCopy> = {
  ko: {
    aiTitle: 'AI 스마트 검색',
    searching: '실시간 웹·뉴스 근거를 바탕으로 검색 결과를 분석하고 있습니다...',
    retry: '다시 검색',
    close: '닫기',
    runAiBtn: 'AI 검색 실행',
    noLocalMatchHint:
      '일치하는 언론사 도메인이나 실시간 기사가 없습니다. AI 스마트 검색으로 오타 보정·최신 정보를 찾아보세요.',
    didYouMean: '혹시 이 검색어를 찾으셨나요?',
    applySuggestion: '이 검색어로 다시 검색',
    summaryHeading: 'AI 검색 브리핑',
    matchedOutletsHeading: '관련 공식 도메인',
    matchedArticlesHeading: '일치하는 실시간 뉴스',
    sourcesHeading: '참고 출처 (Google 검색 기반)',
    relatedHeading: '연관 키워드',
    groundedBadge: '실시간 근거 기반',
    globalLabel: '세계',
    proUnlimitedLabel: 'Pro 무제한',
    freeQuotaLabel: (r, l) => `오늘 무료 ${r}/${l}회`,
    quotaExceededTitle: (l) => `오늘 무료 AI 검색(${l}회)을 모두 사용했습니다`,
    quotaExceededDesc:
      '언론사 도메인 및 실시간 뉴스 헤드라인 기본 검색은 계속 무료 무제한으로 이용할 수 있습니다. Pro 멤버십 구독 시 AI 스마트 검색도 무제한 제공됩니다.',
    upgradeProBtn: 'Pro 멤버십 안내 보기',
  },
  en: {
    aiTitle: 'AI Smart Search',
    searching: 'Analyzing live news and grounded web sources...',
    retry: 'Retry',
    close: 'Close',
    runAiBtn: 'Run AI Search',
    noLocalMatchHint:
      'No matching press domain or live headline found locally. Run AI Smart Search for typo correction and live web context.',
    didYouMean: 'Did you mean:',
    applySuggestion: 'Search this instead',
    summaryHeading: 'AI Search Briefing',
    matchedOutletsHeading: 'Related Official Domains',
    matchedArticlesHeading: 'Matching Live News',
    sourcesHeading: 'Grounded Sources',
    relatedHeading: 'Related Keywords',
    groundedBadge: 'Web Grounded',
    globalLabel: 'Global',
    proUnlimitedLabel: 'Pro Unlimited',
    freeQuotaLabel: (r, l) => `${r}/${l} free today`,
    quotaExceededTitle: (l) => `Daily free AI search limit (${l}/day) reached`,
    quotaExceededDesc:
      'Standard press domain & live headline search remains free and unlimited. Upgrade to Pro membership for unlimited AI Smart Search.',
    upgradeProBtn: 'View Pro Membership',
  },
  ja: {
    aiTitle: 'AI スマート検索',
    searching: '最新ニュースとウェブ根拠を分析しています...',
    retry: '再試行',
    close: '閉じる',
    runAiBtn: 'AI検索を実行',
    noLocalMatchHint:
      '一致するメディアや記事が見つかりません。AI検索でスペル補正と最新情報を確認できます。',
    didYouMean: 'もしかして:',
    applySuggestion: 'この検索語で再検索',
    summaryHeading: 'AI 検索ブリーフィング',
    matchedOutletsHeading: '関連公式ドメイン',
    matchedArticlesHeading: '一致する速報ニュース',
    sourcesHeading: '参照元 (Google検索)',
    relatedHeading: '関連キーワード',
    groundedBadge: '最新根拠付き',
    globalLabel: '世界',
    proUnlimitedLabel: 'Pro 無制限',
    freeQuotaLabel: (r, l) => `本日残り ${r}/${l}回`,
    quotaExceededTitle: (l) => `本日の無料AI検索上限(${l}回)に達しました`,
    quotaExceededDesc:
      'メディア検索・速報記事の基本検索は引き続き無料で無制限に利用できます。ProプランでAI検索も無制限になります。',
    upgradeProBtn: 'Proプランを見る',
  },
  zh: {
    aiTitle: 'AI 智能搜索',
    searching: '正在基于实时新闻与联网检索生成结果...',
    retry: '重试',
    close: '关闭',
    runAiBtn: '运行 AI 搜索',
    noLocalMatchHint:
      '本地未找到匹配的媒体域名或新闻。使用 AI 智能搜索自动纠错并检索最新动态。',
    didYouMean: '您是不是要找:',
    applySuggestion: '改搜此词',
    summaryHeading: 'AI 搜索简报',
    matchedOutletsHeading: '相关官方域名',
    matchedArticlesHeading: '匹配的实时新闻',
    sourcesHeading: '参考来源 (Google 搜索)',
    relatedHeading: '相关关键词',
    groundedBadge: '实时联网依据',
    globalLabel: '全球',
    proUnlimitedLabel: 'Pro 无限次',
    freeQuotaLabel: (r, l) => `今日免费 ${r}/${l}次`,
    quotaExceededTitle: (l) => `今日免费 AI 搜索次数（${l}次）已用完`,
    quotaExceededDesc:
      '媒体域名和实时新闻基础搜索仍可免费无限使用。升级 Pro 会员即可无限畅享 AI 智能搜索。',
    upgradeProBtn: '查看 Pro 会员',
  },
  es: {
    aiTitle: 'Búsqueda Inteligente IA',
    searching: 'Analizando noticias en vivo y fuentes web verificadas...',
    retry: 'Reintentar',
    close: 'Cerrar',
    runAiBtn: 'Buscar con IA',
    noLocalMatchHint:
      'No hay coincidencias locales de medios o titulares. Usa la búsqueda IA para corregir errores y ver contexto actual.',
    didYouMean: '¿Quisiste decir:',
    applySuggestion: 'Buscar esto',
    summaryHeading: 'Resumen IA',
    matchedOutletsHeading: 'Dominios Oficiales Relacionados',
    matchedArticlesHeading: 'Noticias en Vivo',
    sourcesHeading: 'Fuentes Verificadas',
    relatedHeading: 'Palabras clave',
    groundedBadge: 'Verificado en la web',
    globalLabel: 'Global',
    proUnlimitedLabel: 'Pro Ilimitado',
    freeQuotaLabel: (r, l) => `Hoy ${r}/${l} gratis`,
    quotaExceededTitle: (l) => `Límite diario gratuito alcanzado (${l}/día)`,
    quotaExceededDesc:
      'La búsqueda estándar de medios y titulares sigue siendo gratuita e ilimitada. Pásate a Pro para búsqueda IA ilimitada.',
    upgradeProBtn: 'Ver Membresía Pro',
  },
  fr: {
    aiTitle: 'Recherche Intelligente IA',
    searching: 'Analyse des actualités en direct et sources web vérifiées...',
    retry: 'Réessayer',
    close: 'Fermer',
    runAiBtn: 'Rechercher avec IA',
    noLocalMatchHint:
      'Aucun média ou titre local correspondant. Lancez la recherche IA pour corriger et obtenir le contexte actuel.',
    didYouMean: 'Vouliez-vous dire :',
    applySuggestion: 'Rechercher ceci',
    summaryHeading: 'Synthèse IA',
    matchedOutletsHeading: 'Domaines Officiels Associés',
    matchedArticlesHeading: 'Actualités en Direct',
    sourcesHeading: 'Sources Vérifiées',
    relatedHeading: 'Mots-clés associés',
    groundedBadge: 'Sources Web',
    globalLabel: 'Monde',
    proUnlimitedLabel: 'Pro Illimité',
    freeQuotaLabel: (r, l) => `${r}/${l} gratuits aujourd'hui`,
    quotaExceededTitle: (l) => `Limite quotidienne gratuite atteinte (${l}/jour)`,
    quotaExceededDesc:
      'La recherche standard de médias et d’actualités reste gratuite et illimitée. Passez à Pro pour la recherche IA illimitée.',
    upgradeProBtn: 'Voir l’offre Pro',
  },
  de: {
    aiTitle: 'KI-Suche',
    searching: 'Live-Nachrichten und Web-Quellen werden ausgewertet...',
    retry: 'Erneut versuchen',
    close: 'Schließen',
    runAiBtn: 'Mit KI suchen',
    noLocalMatchHint:
      'Keine lokalen Medien oder Schlagzeilen gefunden. Starten Sie die KI-Suche für Korrekturen und aktuelle Fakten.',
    didYouMean: 'Meinten Sie:',
    applySuggestion: 'Danach suchen',
    summaryHeading: 'KI-Kurzüberblick',
    matchedOutletsHeading: 'Passende Offizielle Domains',
    matchedArticlesHeading: 'Passende Live-Artikel',
    sourcesHeading: 'Geprüfte Quellen',
    relatedHeading: 'Verwandte Themen',
    groundedBadge: 'Web-basiert',
    globalLabel: 'Global',
    proUnlimitedLabel: 'Pro Unbegrenzt',
    freeQuotaLabel: (r, l) => `Heute ${r}/${l} frei`,
    quotaExceededTitle: (l) => `Kostenloses Tageslimit erreicht (${l}/Tag)`,
    quotaExceededDesc:
      'Die Standard-Suche nach Medien und Schlagzeilen bleibt kostenlos und unbegrenzt. Mit Pro nutzen Sie KI-Suche unbegrenzt.',
    upgradeProBtn: 'Pro-Mitgliedschaft ansehen',
  },
  vi: {
    aiTitle: 'Tìm kiếm Thông minh AI',
    searching: 'Đang phân tích tin tức trực tiếp và nguồn web xác thực...',
    retry: 'Thử lại',
    close: 'Đóng',
    runAiBtn: 'Tìm bằng AI',
    noLocalMatchHint:
      'Không tìm thấy cơ quan báo chí hoặc tin khớp cục bộ. Dùng Tìm kiếm AI để sửa lỗi gõ và xem thông tin mới nhất.',
    didYouMean: 'Có phải bạn muốn tìm:',
    applySuggestion: 'Tìm từ này',
    summaryHeading: 'Tóm tắt Tìm kiếm AI',
    matchedOutletsHeading: 'Tên miền Chính thức Liên quan',
    matchedArticlesHeading: 'Tin tức Trực tiếp Khớp',
    sourcesHeading: 'Nguồn Tham khảo',
    relatedHeading: 'Từ khóa liên quan',
    groundedBadge: 'Xác thực Web',
    globalLabel: 'Quốc tế',
    proUnlimitedLabel: 'Pro Không giới hạn',
    freeQuotaLabel: (r, l) => `Còn ${r}/${l} lượt hôm nay`,
    quotaExceededTitle: (l) => `Đã hết ${l} lượt tìm kiếm AI miễn phí hôm nay`,
    quotaExceededDesc:
      'Tìm kiếm báo chí và tin tức trực tiếp thông thường vẫn miễn phí không giới hạn. Nâng cấp Pro để tìm kiếm AI không giới hạn.',
    upgradeProBtn: 'Xem gói Pro',
  },
};

function getHostnameLabel(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, '');
  } catch {
    return rawUrl;
  }
}

export function AiSearchResultsPanel({
  query,
  isSearching,
  error,
  quotaExceeded,
  quota,
  aiResult,
  matchedArticles,
  matchedDomains,
  hasNoPressDomainMatch,
  onRunAiSearch,
  onApplySuggestedQuery,
  onSelectArticle,
  onClearAll,
  onDismissAiPanel,
  onOpenMembership,
}: AiSearchResultsPanelProps) {
  const { lang, getTranslatedArticle } = useLanguage();
  const copy = PANEL_COPY[lang] || PANEL_COPY.ko;
  const trimmedQuery = query.trim();

  if (!trimmedQuery) return null;

  const hasAiContent = Boolean(isSearching || error || quotaExceeded || aiResult);
  const hasLiveArticles = matchedArticles.length > 0;
  const showEmptyPromptBar =
    !hasAiContent && !hasLiveArticles && hasNoPressDomainMatch;

  if (!hasAiContent && !hasLiveArticles && !showEmptyPromptBar) {
    return null;
  }

  const quotaLabel = quota
    ? quota.tier === 'pro' || quota.tier === 'admin'
      ? copy.proUnlimitedLabel
      : quota.dailyLimit !== null
        ? copy.freeQuotaLabel(quota.remainingToday ?? 0, quota.dailyLimit)
        : null
    : null;

  return (
    <section
      aria-label={copy.aiTitle}
      className="mb-6 overflow-hidden rounded-2xl border border-[#4285F4]/35 bg-white shadow-[0_2px_14px_rgba(26,115,232,0.06)]"
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 bg-[#F8FAFF] px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#1A73E8] text-white">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <h2 className="truncate text-sm font-bold text-neutral-900">
            {copy.aiTitle}
          </h2>
          <span className="truncate text-xs font-medium text-[#1A73E8]">
            &ldquo;{trimmedQuery}&rdquo;
          </span>
          {quotaLabel && (
            <span className="hidden text-[11px] font-medium text-neutral-500 tabular-nums sm:inline">
              · {quotaLabel}
            </span>
          )}
          {aiResult && !isSearching && (
            <span className="hidden text-[11px] font-medium text-neutral-400 md:inline">
              · {copy.groundedBadge}
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {!isSearching && !quotaExceeded && (
            <button
              type="button"
              onClick={() => onRunAiSearch(trimmedQuery)}
              className="inline-flex min-h-[30px] items-center gap-1 whitespace-nowrap rounded-md border border-[#4285F4]/35 bg-white px-2.5 py-1 text-xs font-semibold text-[#1A73E8] transition-colors hover:bg-[#E8F0FE] focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span>{copy.runAiBtn}</span>
            </button>
          )}
          <button
            type="button"
            onClick={hasAiContent ? onDismissAiPanel : onClearAll}
            aria-label={copy.close}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-neutral-400 transition-colors hover:bg-neutral-200/60 hover:text-neutral-700 focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        {/* Daily Quota Exceeded Upgrade Prompt */}
        {quotaExceeded && !isSearching && (
          <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-[#4285F4]/35 bg-[#F4F8FF] px-4 py-3.5 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1 space-y-1">
              <p className="flex items-center gap-1.5 text-xs font-bold text-neutral-900">
                <Crown className="h-4 w-4 shrink-0 text-[#1A73E8]" aria-hidden="true" />
                <span>{copy.quotaExceededTitle(quota?.dailyLimit ?? 3)}</span>
              </p>
              <p className="text-xs leading-relaxed text-neutral-600">
                {copy.quotaExceededDesc}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenMembership}
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1A73E8] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1557B0] focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
            >
              <Crown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.upgradeProBtn}</span>
            </button>
          </div>
        )}

        {/* Prompt bar when user typed a query that matched 0 local domains/articles and hasn't triggered AI yet */}
        {showEmptyPromptBar && (
          <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-neutral-200 bg-neutral-50/70 px-4 py-3 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5 text-xs text-neutral-700">
              <Search
                className="mt-0.5 h-4 w-4 shrink-0 text-[#1A73E8]"
                aria-hidden="true"
              />
              <span>{copy.noLocalMatchHint}</span>
            </div>
            <button
              type="button"
              onClick={() => onRunAiSearch(trimmedQuery)}
              className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1A73E8] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1557B0] focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.runAiBtn}</span>
            </button>
          </div>
        )}

        {/* Loading State */}
        {isSearching && (
          <div className="space-y-2.5 py-1" role="status">
            <div className="flex items-center gap-2 text-xs font-medium text-[#1A73E8]">
              <RefreshCw
                className="h-3.5 w-3.5 animate-spin"
                aria-hidden="true"
              />
              <span>{copy.searching}</span>
            </div>
            <div className="h-4 w-full animate-pulse rounded bg-neutral-200" />
            <div className="h-4 w-5/6 animate-pulse rounded bg-neutral-100" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-neutral-100" />
          </div>
        )}

        {/* Error State */}
        {error && !quotaExceeded && !isSearching && (
          <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50/50 px-4 py-3 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2 text-xs text-red-800">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
                aria-hidden="true"
              />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => onRunAiSearch(trimmedQuery)}
              className="shrink-0 whitespace-nowrap rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
            >
              {copy.retry}
            </button>
          </div>
        )}

        {/* AI Result Body */}
        {aiResult && !isSearching && (
          <>
            {/* Typo / Intent Suggestion */}
            {aiResult.correctedQuery &&
              aiResult.correctedQuery.toLowerCase() !==
                aiResult.query.toLowerCase() && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#4285F4]/30 bg-[#F4F8FF] px-4 py-2.5 text-xs">
                  <div className="min-w-0 flex-1 text-neutral-700">
                    <span className="font-semibold text-neutral-900">
                      {copy.didYouMean}{' '}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onApplySuggestedQuery(aiResult.correctedQuery!)
                      }
                      className="font-bold text-[#1A73E8] underline underline-offset-2 hover:text-[#1557B0]"
                    >
                      {aiResult.correctedQuery}
                    </button>
                    {aiResult.correctionReason && (
                      <span className="ml-2 text-neutral-500">
                        · {aiResult.correctionReason}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onApplySuggestedQuery(aiResult.correctedQuery!)
                    }
                    className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md bg-[#1A73E8] px-2.5 py-1 font-semibold text-white transition-colors hover:bg-[#1557B0]"
                  >
                    <Check className="h-3 w-3" aria-hidden="true" />
                    <span>{copy.applySuggestion}</span>
                  </button>
                </div>
              )}

            {/* Concise AI Grounded Answer */}
            <div>
              <h3 className="mb-1.5 text-xs font-bold tracking-wide text-neutral-500">
                {copy.summaryHeading}
              </h3>
              <p className="text-[14px] leading-[1.7] text-neutral-900 sm:text-[15px]">
                {aiResult.answer}
              </p>
            </div>

            {/* Matched Official Domains */}
            {matchedDomains.length > 0 && (
              <div className="border-t border-neutral-100 pt-3">
                <h3 className="mb-2 text-xs font-bold tracking-wide text-neutral-500">
                  {copy.matchedOutletsHeading}
                </h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {matchedDomains.map((item) => (
                    <a
                      key={item.domain}
                      href={`https://${item.domain}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-center justify-between gap-2 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs transition-colors hover:border-[#4285F4] hover:bg-[#F5F8FF]"
                    >
                      <span className="min-w-0 truncate">
                        <strong className="font-bold text-neutral-900 group-hover:text-[#1A73E8]">
                          {item.name}
                        </strong>
                        <span className="ml-1.5 text-neutral-400">
                          {item.domain}
                        </span>
                        {item.isGlobal && (
                          <span className="ml-1.5 text-[10px] font-semibold text-neutral-500">
                            · {copy.globalLabel}
                          </span>
                        )}
                      </span>
                      <ArrowUpRight
                        className="h-3.5 w-3.5 shrink-0 text-neutral-400 group-hover:text-[#1A73E8]"
                        aria-hidden="true"
                      />
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Grounded Web Citations */}
            {aiResult.sources.length > 0 && (
              <div className="border-t border-neutral-100 pt-3">
                <h3 className="mb-2 text-xs font-bold tracking-wide text-neutral-500">
                  {copy.sourcesHeading}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {aiResult.sources.map((src) => (
                    <a
                      key={src.url}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-neutral-200 bg-neutral-50/70 px-2.5 py-1.5 text-xs text-neutral-700 transition-colors hover:border-[#4285F4] hover:bg-[#F5F8FF] hover:text-[#1A73E8]"
                    >
                      <ExternalLink
                        className="h-3 w-3 shrink-0 text-neutral-400"
                        aria-hidden="true"
                      />
                      <span className="truncate font-medium">
                        {src.title || getHostnameLabel(src.url)}
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Related Keywords */}
            {aiResult.relatedKeywords.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-neutral-100 pt-3 text-xs">
                <span className="font-semibold text-neutral-500">
                  {copy.relatedHeading}:
                </span>
                {aiResult.relatedKeywords.map((kw) => (
                  <button
                    key={kw}
                    type="button"
                    onClick={() => onApplySuggestedQuery(kw)}
                    className="font-medium text-[#1A73E8] hover:underline focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
                  >
                    #{kw}
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        {/* Matching Live HNewsChart Articles */}
        {hasLiveArticles && (
          <div className={hasAiContent ? 'border-t border-neutral-100 pt-3' : ''}>
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-neutral-500">
                <Newspaper className="h-3.5 w-3.5 text-[#1A73E8]" aria-hidden="true" />
                <span>
                  {copy.matchedArticlesHeading} ({matchedArticles.length})
                </span>
              </h3>
            </div>
            <div className="divide-y divide-neutral-100 rounded-xl border border-neutral-200 bg-white">
              {matchedArticles.slice(0, 6).map((article) => {
                const display = getTranslatedArticle(article);
                return (
                  <button
                    key={article.id}
                    type="button"
                    onClick={() => onSelectArticle(article)}
                    className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-[#F5F8FF] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1A73E8]"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-[11px]">
                        <span className="font-bold text-[#1A73E8]">
                          {display.press}
                        </span>
                        <span aria-hidden="true" className="text-neutral-300">
                          ·
                        </span>
                        <span className="font-medium text-neutral-500">
                          {article.category}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[13.5px] font-semibold text-neutral-900">
                        {display.title}
                      </p>
                    </div>
                    <ArrowUpRight
                      className="h-3.5 w-3.5 shrink-0 text-neutral-400"
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
