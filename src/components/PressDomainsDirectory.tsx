import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Globe,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { NEWS_CATEGORIES } from '../data/news';
import {
  GLOBAL_PRESS_DOMAINS,
  GLOBAL_PRESS_REGIONS,
  GlobalPressEntry,
  GlobalPressRegion,
  OFFICIAL_PRESS_DOMAINS,
  PressDomainEntry,
  TOTAL_GLOBAL_PRESS_COUNT,
  TOTAL_OFFICIAL_PRESS_COUNT,
  matchesGlobalPressQuery,
  matchesOfficialPressQuery,
} from '../data/pressDomains';
import { NewsArticle, NewsCategory } from '../types/news';

const NEWSCHART_PAGE_SIZE = 24; // 6 columns x 4 rows

interface PressDomainsDirectoryProps {
  activeCategory: NewsCategory;
  searchQuery: string;
  categoryCounts: Record<NewsCategory, number>;
  onSelectCategory: (category: NewsCategory) => void;
  articles?: NewsArticle[];
  onSelectArticle?: (article: NewsArticle) => void;
  onRunAiSearch?: (query: string) => void;
}

interface WordmarkStyle {
  label: string;
  className: string;
}

const PUBLISHER_WORDMARKS: Record<string, WordmarkStyle> = {
  'yna.co.kr': {
    label: '연합뉴스',
    className: 'font-sans font-extrabold tracking-tight text-[#0F2C59] text-[15px]',
  },
  'newsis.com': {
    label: '뉴시스',
    className: 'font-sans font-extrabold tracking-tight text-[#007C89] text-[15px]',
  },
  'news1.kr': {
    label: '뉴스1',
    className: 'font-sans font-extrabold tracking-tight text-[#111827] text-[15px]',
  },
  'chosun.com': {
    label: '조선일보',
    className: 'font-serif font-bold tracking-wide text-[#111111] text-[15px]',
  },
  'joongang.co.kr': {
    label: '중앙일보',
    className: 'font-serif font-bold tracking-tight text-[#E35224] text-[15px]',
  },
  'donga.com': {
    label: '동아일보',
    className: 'font-serif font-bold tracking-tight text-[#1B3A4B] text-[15px]',
  },
  'hani.co.kr': {
    label: '한겨레',
    className: 'font-sans font-extrabold tracking-tight text-[#007B66] text-[15px]',
  },
  'khan.co.kr': {
    label: '경향신문',
    className: 'font-serif font-bold tracking-tight text-[#1B2A4A] text-[15px]',
  },
  'hankookilbo.com': {
    label: '한국일보',
    className: 'font-serif font-bold tracking-tight text-[#0F3D5E] text-[15px]',
  },
  'seoul.co.kr': {
    label: '서울신문',
    className: 'font-sans font-bold tracking-tight text-[#1E3A8A] text-[15px]',
  },
  'segye.com': {
    label: '세계일보',
    className: 'font-serif font-bold tracking-tight text-[#0052A5] text-[15px]',
  },
  'kmib.co.kr': {
    label: '국민일보',
    className: 'font-serif font-bold tracking-tight text-[#1D3557] text-[15px]',
  },
  'munhwa.com': {
    label: '문화일보',
    className: 'font-serif font-extrabold tracking-tight text-[#8B1E24] text-[15px]',
  },
  'kukinews.com': {
    label: '쿠키뉴스',
    className: 'font-sans font-extrabold tracking-tight text-[#004C97] text-[14.5px]',
  },
  'kbs.co.kr': {
    label: 'KBS',
    className: 'font-sans font-black tracking-tight text-[#0056A8] text-[16px]',
  },
  'imbc.com': {
    label: 'MBC',
    className: 'font-sans font-black tracking-tight text-[#333333] text-[16px]',
  },
  'sbs.co.kr': {
    label: 'SBS',
    className: 'font-sans font-black tracking-tight text-[#0071CE] text-[16px]',
  },
  'ytn.co.kr': {
    label: 'YTN',
    className: 'font-sans font-black tracking-tight text-[#111827] text-[15.5px]',
  },
  'jtbc.co.kr': {
    label: 'JTBC',
    className: 'font-sans font-black tracking-tight text-[#1E293B] text-[15.5px]',
  },
  'mbn.co.kr': {
    label: 'MBN',
    className: 'font-sans font-black tracking-tight text-[#D9531E] text-[15.5px]',
  },
  'tvchosun.com': {
    label: 'TV조선',
    className: 'font-sans font-extrabold tracking-tight text-[#C8102E] text-[15px]',
  },
  'ichannela.com': {
    label: '채널A',
    className: 'font-sans font-extrabold tracking-tight text-[#B91C1C] text-[15px]',
  },
  'yonhapnewstv.co.kr': {
    label: '연합뉴스TV',
    className: 'font-sans font-extrabold tracking-tight text-[#0F2C59] text-[13.5px]',
  },
  'ebs.co.kr': {
    label: 'EBS',
    className: 'font-sans font-black tracking-tight text-[#0284C7] text-[16px]',
  },
  'mk.co.kr': {
    label: '매일경제',
    className: 'font-sans font-extrabold tracking-tight text-[#C84B10] text-[15px]',
  },
  'hankyung.com': {
    label: '한국경제',
    className: 'font-sans font-extrabold tracking-tight text-[#004A9F] text-[15px]',
  },
  'sedaily.com': {
    label: '서울경제',
    className: 'font-sans font-extrabold tracking-tight text-[#0F3C78] text-[15px]',
  },
  'edaily.co.kr': {
    label: '이데일리',
    className: 'font-sans font-extrabold tracking-tight text-[#E11D2E] text-[15px]',
  },
  'mt.co.kr': {
    label: '머니투데이',
    className: 'font-sans font-extrabold tracking-tight text-[#B91C1C] text-[14px]',
  },
  'fnnews.com': {
    label: '파이낸셜뉴스',
    className: 'font-sans font-bold tracking-tight text-[#1E293B] text-[14px]',
  },
  'asiae.co.kr': {
    label: '아시아경제',
    className: 'font-sans font-extrabold tracking-tight text-[#C2410C] text-[14px]',
  },
  'heraldcorp.com': {
    label: '헤럴드경제',
    className: 'font-sans font-bold tracking-tight text-[#0F4C81] text-[14px]',
  },
  'biz.chosun.com': {
    label: '조선비즈',
    className: 'font-sans font-extrabold tracking-tight text-[#334155] text-[14.5px]',
  },
  'ajunews.com': {
    label: '아주경제',
    className: 'font-sans font-extrabold tracking-tight text-[#991B1B] text-[14.5px]',
  },
  'etoday.co.kr': {
    label: '이투데이',
    className: 'font-sans font-extrabold tracking-tight text-[#005EB8] text-[14.5px]',
  },
  'economist.co.kr': {
    label: '이코노미스트',
    className: 'font-serif font-bold tracking-tight text-[#B91C1C] text-[13.5px]',
  },
  'joseilbo.com': {
    label: '조세일보',
    className: 'font-serif font-bold tracking-tight text-[#1E3A5F] text-[14.5px]',
  },
  'etnews.com': {
    label: '전자신문',
    className: 'font-sans font-extrabold tracking-tight text-[#0369A1] text-[15px]',
  },
  'zdnet.co.kr': {
    label: '지디넷코리아',
    className: 'font-sans font-bold tracking-tight text-[#DC2626] text-[13.5px]',
  },
  'dt.co.kr': {
    label: '디지털타임스',
    className: 'font-sans font-extrabold tracking-tight text-[#1D4ED8] text-[13.5px]',
  },
  'inews24.com': {
    label: '아이뉴스24',
    className: 'font-sans font-extrabold tracking-tight text-[#0284C7] text-[14px]',
  },
  'bloter.net': {
    label: '블로터',
    className: 'font-sans font-extrabold tracking-tight text-[#111827] text-[14.5px]',
  },
  'ddaily.co.kr': {
    label: '디지털데일리',
    className: 'font-sans font-bold tracking-tight text-[#3730A3] text-[13.5px]',
  },
  'aitimes.com': {
    label: 'AI타임스',
    className: 'font-sans font-extrabold tracking-tight text-[#1E40AF] text-[14.5px]',
  },
  'sciencetimes.co.kr': {
    label: '사이언스타임즈',
    className: 'font-sans font-bold tracking-tight text-[#0F766E] text-[13px]',
  },
  'dongascience.com': {
    label: '동아사이언스',
    className: 'font-sans font-bold tracking-tight text-[#0284C7] text-[13.5px]',
  },
  'boannews.com': {
    label: '보안뉴스',
    className: 'font-sans font-extrabold tracking-tight text-[#991B1B] text-[14.5px]',
  },
  'nocutnews.co.kr': {
    label: '노컷뉴스',
    className: 'font-sans font-extrabold tracking-tight text-[#0F766E] text-[14.5px]',
  },
  'ohmynews.com': {
    label: '오마이뉴스',
    className: 'font-sans font-extrabold tracking-tight text-[#EA580C] text-[14px]',
  },
  'pressian.com': {
    label: '프레시안',
    className: 'font-sans font-extrabold tracking-tight text-[#2563EB] text-[14.5px]',
  },
  'sisain.co.kr': {
    label: '시사IN',
    className: 'font-sans font-black tracking-tight text-[#B91C1C] text-[15px]',
  },
  'koreaherald.com': {
    label: '코리아헤럴드',
    className: 'font-sans font-bold tracking-tight text-[#0F4C81] text-[13.5px]',
  },
  'koreatimes.co.kr': {
    label: '코리아타임스',
    className: 'font-sans font-bold tracking-tight text-[#1F2937] text-[13.5px]',
  },
  'busan.com': {
    label: '부산일보',
    className: 'font-serif font-bold tracking-tight text-[#004A9F] text-[14.5px]',
  },
  'imaeil.com': {
    label: '매일신문',
    className: 'font-serif font-bold tracking-tight text-[#1E3A8A] text-[14.5px]',
  },
  'kwangju.co.kr': {
    label: '광주일보',
    className: 'font-serif font-bold tracking-tight text-[#065F46] text-[14.5px]',
  },
  'daejonilbo.com': {
    label: '대전일보',
    className: 'font-serif font-bold tracking-tight text-[#1E3A8A] text-[14.5px]',
  },
};

const GLOBAL_WORDMARKS: Record<string, { label: string; className: string }> = {
  'reuters.com': {
    label: 'REUTERS',
    className: 'font-sans font-extrabold tracking-wide text-[#FF8000] text-[14.5px]',
  },
  'apnews.com': {
    label: 'AP',
    className: 'font-sans font-black tracking-tight text-[#111827] text-[16px]',
  },
  'bloomberg.com': {
    label: 'Bloomberg',
    className: 'font-sans font-black tracking-tight text-[#111111] text-[14.5px]',
  },
  'ft.com': {
    label: 'Financial Times',
    className: 'font-serif font-bold tracking-tight text-[#33302E] text-[13px]',
  },
  'economist.com': {
    label: 'The Economist',
    className: 'font-serif font-bold tracking-tight text-[#E3120B] text-[13px]',
  },
  'cnbc.com': {
    label: 'CNBC',
    className: 'font-sans font-black tracking-tight text-[#005594] text-[15.5px]',
  },
  'forbes.com': {
    label: 'Forbes',
    className: 'font-serif font-black tracking-tight text-[#181716] text-[15.5px]',
  },
  'aljazeera.com': {
    label: 'AL JAZEERA',
    className: 'font-sans font-extrabold tracking-wide text-[#D48C1C] text-[13px]',
  },
  'nytimes.com': {
    label: 'The New York Times',
    className: 'font-serif font-bold tracking-tight text-[#111111] text-[11.5px]',
  },
  'wsj.com': {
    label: 'WSJ',
    className: 'font-serif font-black tracking-wide text-[#111111] text-[15.5px]',
  },
  'washingtonpost.com': {
    label: 'Washington Post',
    className: 'font-serif font-bold tracking-tight text-[#111111] text-[12.5px]',
  },
  'cnn.com': {
    label: 'CNN',
    className: 'font-sans font-black tracking-tight text-[#CC0000] text-[16px]',
  },
  'nbcnews.com': {
    label: 'NBC NEWS',
    className: 'font-sans font-black tracking-tight text-[#1E3A8A] text-[13.5px]',
  },
  'techcrunch.com': {
    label: 'TechCrunch',
    className: 'font-sans font-black tracking-tight text-[#0A9E01] text-[13.5px]',
  },
  'theverge.com': {
    label: 'THE VERGE',
    className: 'font-sans font-black tracking-tight text-[#E1127A] text-[13.5px]',
  },
  'wired.com': {
    label: 'WIRED',
    className: 'font-sans font-black tracking-[0.16em] text-[#111111] text-[14px]',
  },
  'nature.com': {
    label: 'nature',
    className: 'font-serif font-bold tracking-tight text-[#1E3A8A] text-[15.5px]',
  },
  'theglobeandmail.com': {
    label: 'GLOBE & MAIL',
    className: 'font-serif font-bold tracking-tight text-[#1F2937] text-[12.5px]',
  },
  'bbc.com': {
    label: 'BBC',
    className: 'font-sans font-black tracking-[0.12em] text-[#111111] text-[15.5px]',
  },
  'theguardian.com': {
    label: 'The Guardian',
    className: 'font-serif font-extrabold tracking-tight text-[#052962] text-[13.5px]',
  },
  'news.sky.com': {
    label: 'sky news',
    className: 'font-sans font-extrabold tracking-tight text-[#0F4C81] text-[14.5px]',
  },
  'lemonde.fr': {
    label: 'Le Monde',
    className: 'font-serif font-bold tracking-tight text-[#111827] text-[14.5px]',
  },
  'france24.com': {
    label: 'FRANCE 24',
    className: 'font-sans font-black tracking-tight text-[#00A7E3] text-[13.5px]',
  },
  'spiegel.de': {
    label: 'DER SPIEGEL',
    className: 'font-serif font-black tracking-tight text-[#E64415] text-[13px]',
  },
  'faz.net': {
    label: 'F.A.Z.',
    className: 'font-serif font-bold tracking-wide text-[#111827] text-[15px]',
  },
  'dw.com': {
    label: 'DW',
    className: 'font-sans font-black tracking-tight text-[#002D5A] text-[16px]',
  },
  'elpais.com': {
    label: 'EL PAÍS',
    className: 'font-serif font-black tracking-tight text-[#1D4ED8] text-[14.5px]',
  },
  'nhk.or.jp': {
    label: 'NHK WORLD',
    className: 'font-sans font-black tracking-tight text-[#005BAC] text-[13.5px]',
  },
  'asia.nikkei.com': {
    label: 'Nikkei Asia',
    className: 'font-serif font-bold tracking-tight text-[#0F3C78] text-[13.5px]',
  },
  'asahi.com': {
    label: '朝日新聞',
    className: 'font-serif font-bold tracking-wide text-[#1F2937] text-[15px]',
  },
  'japantimes.co.jp': {
    label: 'The Japan Times',
    className: 'font-serif font-bold tracking-tight text-[#111827] text-[12px]',
  },
  'scmp.com': {
    label: 'SCMP',
    className: 'font-serif font-black tracking-wide text-[#1E3A5F] text-[15px]',
  },
  'straitstimes.com': {
    label: 'Straits Times',
    className: 'font-serif font-bold tracking-tight text-[#0F2C59] text-[13px]',
  },
  'channelnewsasia.com': {
    label: 'CNA',
    className: 'font-sans font-black tracking-wide text-[#DC2626] text-[15.5px]',
  },
  'vnexpress.net': {
    label: 'VnExpress',
    className: 'font-sans font-extrabold tracking-tight text-[#9F224E] text-[14px]',
  },
  'abc.net.au': {
    label: 'ABC News AU',
    className: 'font-sans font-black tracking-tight text-[#111827] text-[13.5px]',
  },
};

function GlobalPublisherCell({
  entry,
  isKorean,
}: {
  entry: GlobalPressEntry;
  isKorean: boolean;
}) {
  const style = GLOBAL_WORDMARKS[entry.domain] || {
    label: entry.name,
    className: 'font-sans font-bold text-neutral-800 text-sm',
  };

  const titleLabel = isKorean
    ? `${entry.koName} · ${entry.name} (${entry.domain})`
    : `${entry.name} (${entry.domain})`;

  return (
    <a
      href={`https://${entry.domain}`}
      target="_blank"
      rel="noopener noreferrer"
      title={titleLabel}
      aria-label={titleLabel}
      className="group relative flex h-[56px] w-full flex-col items-center justify-center overflow-hidden bg-white px-2 text-center transition-colors duration-150 hover:bg-[#F5F8FF] focus-visible:z-10 focus-visible:bg-[#F5F8FF] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1A73E8] sm:h-[60px]"
    >
      <span className="flex max-w-full items-center justify-center truncate transition-transform duration-150 group-hover:-translate-y-1.5 group-focus-visible:-translate-y-1.5">
        <span className={style.className}>{style.label}</span>
      </span>
      <span className="pointer-events-none absolute right-2 bottom-1 left-2 flex items-center justify-center gap-0.5 truncate text-[10px] font-medium text-[#1A73E8] opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
        <span className="shrink-0 font-semibold text-neutral-500">
          {entry.countryCode}
        </span>
        <span aria-hidden="true">·</span>
        <span className="truncate">{entry.domain}</span>
        <ArrowUpRight className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
      </span>
    </a>
  );
}

function PublisherLogoCell({ entry }: { entry: PressDomainEntry }) {
  const style = PUBLISHER_WORDMARKS[entry.domain] || {
    label: entry.name,
    className: 'font-sans font-bold text-neutral-800 text-sm',
  };

  return (
    <a
      href={`https://${entry.domain}`}
      target="_blank"
      rel="noopener noreferrer"
      title={`${entry.name} (${entry.domain})`}
      aria-label={`${entry.name} (${entry.domain})`}
      className="group relative flex h-[56px] w-full flex-col items-center justify-center overflow-hidden bg-white px-2 text-center transition-colors duration-150 hover:bg-[#F5F8FF] focus-visible:z-10 focus-visible:bg-[#F5F8FF] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1A73E8] sm:h-[60px]"
    >
      <span className="flex max-w-full items-center justify-center truncate transition-transform duration-150 group-hover:-translate-y-1.5 group-focus-visible:-translate-y-1.5">
        <span className={style.className}>{style.label}</span>
      </span>
      <span className="pointer-events-none absolute right-2 bottom-1 left-2 flex items-center justify-center gap-0.5 truncate text-[10px] font-medium text-[#1A73E8] opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
        <span className="truncate">{entry.domain}</span>
        <ArrowUpRight className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
      </span>
    </a>
  );
}

export function PressDomainsDirectory({
  activeCategory,
  searchQuery,
  categoryCounts,
  onSelectCategory,
  articles = [],
  onSelectArticle,
  onRunAiSearch,
}: PressDomainsDirectoryProps) {
  const { lang, t, getTranslatedArticle } = useLanguage();
  const [viewMode, setViewMode] = useState<'newschart' | 'global'>('newschart');
  const [globalRegion, setGlobalRegion] = useState<'전체' | GlobalPressRegion>(
    '전체'
  );
  const [page, setPage] = useState(0);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [tickerIdx, setTickerIdx] = useState(0);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const q = searchQuery.trim().toLowerCase();

  const filteredOutlets = useMemo(() => {
    return OFFICIAL_PRESS_DOMAINS.filter((entry) => {
      if (
        activeCategory !== '전체' &&
        !entry.categories.includes(activeCategory)
      ) {
        return false;
      }
      if (!q) return true;
      return matchesOfficialPressQuery(entry, q);
    });
  }, [activeCategory, q]);

  const filteredGlobalOutlets = useMemo(() => {
    return GLOBAL_PRESS_DOMAINS.filter((entry) => {
      if (globalRegion !== '전체' && entry.region !== globalRegion) {
        return false;
      }
      if (
        activeCategory !== '전체' &&
        !entry.categories.includes(activeCategory)
      ) {
        return false;
      }
      if (!q) return true;
      return matchesGlobalPressQuery(entry, q);
    });
  }, [activeCategory, globalRegion, q]);

  const activeListLength =
    viewMode === 'global'
      ? filteredGlobalOutlets.length
      : filteredOutlets.length;

  const totalPages = Math.max(
    1,
    Math.ceil(activeListLength / NEWSCHART_PAGE_SIZE)
  );
  const safePage = Math.min(page, totalPages - 1);

  useEffect(() => {
    setPage(0);
  }, [activeCategory, q, viewMode, globalRegion]);

  useEffect(() => {
    if (!dropdownOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDropdownOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [dropdownOpen]);

  const tickerArticles = useMemo(() => {
    const scoped =
      activeCategory === '전체'
        ? articles
        : articles.filter((a) => a.category === activeCategory);
    return scoped.length > 0 ? scoped : articles;
  }, [articles, activeCategory]);

  useEffect(() => {
    if (tickerArticles.length <= 1) return;
    const timer = window.setInterval(() => {
      setTickerIdx((prev) => (prev + 1) % tickerArticles.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [tickerArticles.length]);

  const activeTickerArticle =
    tickerArticles.length > 0
      ? tickerArticles[tickerIdx % tickerArticles.length]
      : null;
  const translatedTicker = activeTickerArticle
    ? getTranslatedArticle(activeTickerArticle)
    : null;

  const pageItems = useMemo(() => {
    const start = safePage * NEWSCHART_PAGE_SIZE;
    return filteredOutlets.slice(start, start + NEWSCHART_PAGE_SIZE);
  }, [filteredOutlets, safePage]);

  const globalPageItems = useMemo(() => {
    const start = safePage * NEWSCHART_PAGE_SIZE;
    return filteredGlobalOutlets.slice(start, start + NEWSCHART_PAGE_SIZE);
  }, [filteredGlobalOutlets, safePage]);

  // Keep 6-column rows cleanly aligned (24 cells when multi-page, or round up to nearest 6 on single-page filters)
  const currentVisibleCount =
    viewMode === 'global' ? globalPageItems.length : pageItems.length;

  const paddedCellCount = useMemo(() => {
    if (currentVisibleCount === 0) return 0;
    if (totalPages > 1) return NEWSCHART_PAGE_SIZE;
    return Math.ceil(currentVisibleCount / 6) * 6;
  }, [currentVisibleCount, totalPages]);

  const trailingBlankCells = Math.max(0, paddedCellCount - currentVisibleCount);

  const sectorButtonLabel =
    viewMode === 'global'
      ? lang === 'ko'
        ? '세계 언론사'
        : 'Global Press'
      : activeCategory === '전체'
        ? lang === 'ko'
          ? '전체언론사'
          : 'All Press'
        : lang === 'ko'
          ? `${t.categories[activeCategory]} 언론사`
          : `${t.categories[activeCategory]} Press`;

  const getRegionLabel = (region: '전체' | GlobalPressRegion) => {
    if (lang === 'ko') return region;
    switch (region) {
      case '전체':
        return 'All Regions';
      case '통신·경제':
        return 'Wire & Biz';
      case '북미·테크':
        return 'Americas & Tech';
      case '유럽':
        return 'Europe';
      case '아시아·태평양':
        return 'Asia-Pacific';
    }
  };

  return (
    <section
      aria-label={lang === 'ko' ? '전체언론사 H뉴스차트' : 'All Press HNewsChart'}
      className="mb-8 rounded-xl border border-neutral-200 bg-white p-4 sm:p-5"
    >
      {/* Top NewsChart Header Bar (mobile-safe 2-row wrap, 1-row on md+) */}
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-lg bg-[#F5F7F9] px-3 py-2.5 sm:px-3.5">
        {/* Sector Dropdown ("전체언론사 ▾") */}
        <div ref={dropdownRef} className="relative order-1 shrink-0">
          <button
            type="button"
            aria-haspopup="listbox"
            aria-expanded={dropdownOpen}
            onClick={() => setDropdownOpen((prev) => !prev)}
            className="inline-flex min-h-[30px] items-center gap-1 whitespace-nowrap rounded px-1.5 py-0.5 text-[14px] font-bold text-neutral-900 transition-colors hover:bg-neutral-200/70 focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
          >
            <span>{sectorButtonLabel}</span>
            <ChevronDown
              className={`h-3.5 w-3.5 text-neutral-600 transition-transform duration-150 ${
                dropdownOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {dropdownOpen && (
            <div
              role="listbox"
              aria-label={lang === 'ko' ? '언론사 분야 선택' : 'Select press sector'}
              className="absolute top-full left-0 z-30 mt-1.5 w-48 overflow-hidden rounded-lg border border-neutral-200 bg-white py-1 shadow-lg"
            >
              {NEWS_CATEGORIES.map((cat) => {
                const isActive =
                  viewMode !== 'global' && activeCategory === cat;
                const count = categoryCounts[cat] ?? 0;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onClick={() => {
                      onSelectCategory(cat);
                      if (viewMode === 'global') {
                        setViewMode('newschart');
                      }
                      setPage(0);
                      setDropdownOpen(false);
                    }}
                    className={`flex w-full items-center justify-between px-3.5 py-2 text-left text-xs transition-colors ${
                      isActive
                        ? 'bg-[#E8F0FE] font-bold text-[#1A73E8]'
                        : 'font-medium text-neutral-700 hover:bg-neutral-50'
                    }`}
                  >
                    <span>
                      {cat === '전체'
                        ? lang === 'ko'
                          ? '전체언론사'
                          : 'All Press'
                        : t.categories[cat]}
                    </span>
                    <span className="tabular-nums text-neutral-400">{count}</span>
                  </button>
                );
              })}
              <div className="my-1 border-t border-neutral-100" />
              <button
                type="button"
                role="option"
                aria-selected={viewMode === 'global'}
                onClick={() => {
                  setViewMode('global');
                  setGlobalRegion('전체');
                  setPage(0);
                  setDropdownOpen(false);
                }}
                className={`flex w-full items-center justify-between px-3.5 py-2 text-left text-xs transition-colors ${
                  viewMode === 'global'
                    ? 'bg-[#E8F0FE] font-bold text-[#1A73E8]'
                    : 'font-medium text-neutral-700 hover:bg-neutral-50'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {lang === 'ko' ? '세계 언론사' : 'Global Press'}
                  </span>
                </span>
                <span className="tabular-nums text-neutral-400">
                  {TOTAL_GLOBAL_PRESS_COUNT}
                </span>
              </button>
            </div>
          )}
        </div>

        <span
          aria-hidden="true"
          className="hidden h-3.5 w-px shrink-0 bg-neutral-300 md:order-2 md:block"
        />

        {/* Live Headline Ticker (full-width second line on mobile, inline on md+) */}
        <div className="order-4 w-full min-w-0 border-t border-neutral-200/70 pt-2 md:order-3 md:w-auto md:flex-1 md:border-t-0 md:pt-0">
          {activeTickerArticle && translatedTicker ? (
            <button
              type="button"
              onClick={() => onSelectArticle?.(activeTickerArticle)}
              title={`${translatedTicker.press} · ${translatedTicker.title}`}
              className="flex w-full min-w-0 items-center gap-1.5 truncate text-left text-[13px] transition-colors hover:text-[#1A73E8] focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
            >
              <span className="shrink-0 font-semibold text-[#1A73E8]">
                {translatedTicker.press}
              </span>
              <span aria-hidden="true" className="shrink-0 text-neutral-400">
                ·
              </span>
              <span className="truncate font-normal text-neutral-800">
                {translatedTicker.title}
              </span>
            </button>
          ) : (
            <p className="w-full min-w-0 truncate text-[13px] text-neutral-600">
              {lang === 'ko'
                ? `국내 ${TOTAL_OFFICIAL_PRESS_COUNT}개 · 글로벌 ${TOTAL_GLOBAL_PRESS_COUNT}개 공식 언론사 도메인`
                : `${TOTAL_OFFICIAL_PRESS_COUNT} Korea & ${TOTAL_GLOBAL_PRESS_COUNT} Global Press Domains`}
            </p>
          )}
        </div>

        {/* Right View Switcher ("[H] 뉴스차트 | 세계 언론사") */}
        <div className="order-2 ml-auto flex shrink-0 items-center gap-2 text-[13px] md:order-4 md:ml-0">
          <button
            type="button"
            onClick={() => setViewMode('newschart')}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap px-1 py-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-[#1A73E8] ${
              viewMode === 'newschart'
                ? 'font-bold text-neutral-900'
                : 'font-medium text-neutral-600 hover:text-neutral-900'
            }`}
          >
            <span
              className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] bg-[#1A73E8] text-[10px] font-bold text-white"
              aria-hidden="true"
            >
              H
            </span>
            <span>{t.brandSuffix}</span>
          </button>
          <span aria-hidden="true" className="h-3 w-px bg-neutral-300" />
          <button
            type="button"
            onClick={() => setViewMode('global')}
            className={`inline-flex items-center gap-1 whitespace-nowrap px-1 py-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-[#1A73E8] ${
              viewMode === 'global'
                ? 'font-bold text-[#1A73E8]'
                : 'font-medium text-neutral-500 hover:text-neutral-800'
            }`}
          >
            <Globe className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{lang === 'ko' ? '세계 언론사' : 'Global'}</span>
          </button>
        </div>
      </div>

      {/* Global Region Filter Strip (only shown in Global Press view) */}
      {viewMode === 'global' && (
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-neutral-100 p-1">
            {(['전체', ...GLOBAL_PRESS_REGIONS] as const).map((region) => {
              const isSelected = globalRegion === region;
              return (
                <button
                  key={region}
                  type="button"
                  onClick={() => setGlobalRegion(region)}
                  className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                    isSelected
                      ? 'bg-white text-[#1A73E8] shadow-xs'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  {getRegionLabel(region)}
                </button>
              );
            })}
          </div>
          <span className="text-[11px] font-medium text-neutral-500 tabular-nums">
            {lang === 'ko'
              ? `공식 한국 전체언론사 ${TOTAL_OFFICIAL_PRESS_COUNT}개 유지 · 세계 주요 언론사 ${TOTAL_GLOBAL_PRESS_COUNT}개`
              : `${TOTAL_OFFICIAL_PRESS_COUNT} Korea Press + ${TOTAL_GLOBAL_PRESS_COUNT} Global Press`}
          </span>
        </div>
      )}

      {/* Main Content */}
      {viewMode === 'global' ? (
        filteredGlobalOutlets.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm text-neutral-500">
              {lang === 'ko'
                ? '일치하는 세계 언론사 도메인이 없습니다.'
                : 'No matching global press domains found.'}
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-3">
              {filteredOutlets.length > 0 && (
                <button
                  type="button"
                  onClick={() => setViewMode('newschart')}
                  className="text-xs font-semibold text-[#1A73E8] hover:underline"
                >
                  {lang === 'ko'
                    ? `전체언론사 검색 결과 ${filteredOutlets.length}건 보기 →`
                    : `View ${filteredOutlets.length} Korea press results →`}
                </button>
              )}
              {q && onRunAiSearch && (
                <button
                  type="button"
                  onClick={() => onRunAiSearch(searchQuery.trim())}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#4285F4]/35 bg-[#F4F8FF] px-3 py-1.5 text-xs font-semibold text-[#1A73E8] transition-colors hover:bg-[#E8F0FE]"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {lang === 'ko'
                      ? `"${searchQuery.trim()}" AI 스마트 검색`
                      : `AI Search "${searchQuery.trim()}"`}
                  </span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="overflow-hidden rounded-lg border border-neutral-200 bg-neutral-200">
              <div className="grid grid-cols-2 gap-px sm:grid-cols-3 md:grid-cols-6">
                {globalPageItems.map((entry) => (
                  <GlobalPublisherCell
                    key={entry.domain}
                    entry={entry}
                    isKorean={lang === 'ko'}
                  />
                ))}
                {Array.from({ length: trailingBlankCells }).map((_, idx) => (
                  <div
                    key={`global-empty-${idx}`}
                    aria-hidden="true"
                    className="hidden h-[56px] bg-white sm:h-[60px] md:block"
                  />
                ))}
              </div>
            </div>

            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
              <span className="text-[11px] text-neutral-400 tabular-nums">
                {lang === 'ko'
                  ? `세계 주요 언론사 ${filteredGlobalOutlets.length}개 · 클릭 시 해외 공식 도메인 이동`
                  : `${filteredGlobalOutlets.length} global outlets · opens official domain`}
              </span>

              {totalPages > 1 && (
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setPage((prev) => (prev - 1 + totalPages) % totalPages)
                    }
                    aria-label={lang === 'ko' ? '이전 세계 언론사 목록' : 'Previous page'}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-700 transition-colors hover:border-neutral-400 hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <span className="text-xs font-medium text-neutral-600 tabular-nums">
                    <strong className="text-[#1A73E8]">
                      {lang === 'ko' ? '세계' : 'Global'}
                    </strong>{' '}
                    {safePage + 1} / {totalPages}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPage((prev) => (prev + 1) % totalPages)}
                    aria-label={lang === 'ko' ? '다음 세계 언론사 목록' : 'Next page'}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-700 transition-colors hover:border-neutral-400 hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          </>
        )
      ) : filteredOutlets.length === 0 ? (
        <div className="py-10 text-center">
          <p className="text-sm text-neutral-500">
            {lang === 'ko'
              ? '일치하는 언론사 도메인이 없습니다.'
              : 'No matching press domains found.'}
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-3">
            {filteredGlobalOutlets.length > 0 && (
              <button
                type="button"
                onClick={() => setViewMode('global')}
                className="text-xs font-semibold text-[#1A73E8] hover:underline"
              >
                {lang === 'ko'
                  ? `세계 주요 언론사 검색 결과 ${filteredGlobalOutlets.length}건 보기 →`
                  : `View ${filteredGlobalOutlets.length} global press results →`}
              </button>
            )}
            {q && onRunAiSearch && (
              <button
                type="button"
                onClick={() => onRunAiSearch(searchQuery.trim())}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#4285F4]/35 bg-[#F4F8FF] px-3 py-1.5 text-xs font-semibold text-[#1A73E8] transition-colors hover:bg-[#E8F0FE]"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {lang === 'ko'
                    ? `"${searchQuery.trim()}" AI 스마트 검색`
                    : `AI Search "${searchQuery.trim()}"`}
                </span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* 6x4 Hairline-Divided NewsChart Grid */}
          <div className="overflow-hidden rounded-lg border border-neutral-200 bg-neutral-200">
            <div className="grid grid-cols-2 gap-px sm:grid-cols-3 md:grid-cols-6">
              {pageItems.map((entry) => (
                <PublisherLogoCell key={entry.domain} entry={entry} />
              ))}
              {Array.from({ length: trailingBlankCells }).map((_, idx) => (
                <div
                  key={`empty-${idx}`}
                  aria-hidden="true"
                  className="hidden h-[56px] bg-white sm:h-[60px] md:block"
                />
              ))}
            </div>
          </div>

          {/* NewsChart Pagination Footer */}
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-neutral-400 tabular-nums">
              <span>
                {lang === 'ko'
                  ? `${sectorButtonLabel} ${filteredOutlets.length}개 · 클릭 시 공식 도메인 이동`
                  : `${filteredOutlets.length} official outlets`}
              </span>
              {q && filteredGlobalOutlets.length > 0 && (
                <button
                  type="button"
                  onClick={() => setViewMode('global')}
                  className="font-semibold text-[#1A73E8] hover:underline"
                >
                  {lang === 'ko'
                    ? `· 세계 언론사 ${filteredGlobalOutlets.length}건 보기`
                    : `· ${filteredGlobalOutlets.length} global matches`}
                </button>
              )}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setPage((prev) => (prev - 1 + totalPages) % totalPages)
                  }
                  aria-label={lang === 'ko' ? '이전 언론사 목록' : 'Previous page'}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-700 transition-colors hover:border-neutral-400 hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="text-xs font-medium text-neutral-600 tabular-nums">
                  <strong className="text-[#1A73E8]">
                    {lang === 'ko' ? '언론사' : 'Page'}
                  </strong>{' '}
                  {safePage + 1} / {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((prev) => (prev + 1) % totalPages)}
                  aria-label={lang === 'ko' ? '다음 언론사 목록' : 'Next page'}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-700 transition-colors hover:border-neutral-400 hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
