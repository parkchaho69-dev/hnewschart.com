import { ArticleSectionCategory } from '../types/news';

export interface PressDomainEntry {
  domain: string;
  name: string;
  categories: ArticleSectionCategory[];
}

export const OFFICIAL_PRESS_DOMAINS: PressDomainEntry[] = [
  // 통신사 & 종합 일간지 (14)
  { domain: 'yna.co.kr', name: '연합뉴스', categories: ['정치', '경제', 'IT/과학', '사회'] },
  { domain: 'newsis.com', name: '뉴시스', categories: ['정치', '경제', '사회'] },
  { domain: 'news1.kr', name: '뉴스1', categories: ['정치', '경제', '사회'] },
  { domain: 'chosun.com', name: '조선일보', categories: ['정치', '경제', '사회'] },
  { domain: 'joongang.co.kr', name: '중앙일보', categories: ['정치', '경제', '사회'] },
  { domain: 'donga.com', name: '동아일보', categories: ['정치', '경제', '사회'] },
  { domain: 'hani.co.kr', name: '한겨레', categories: ['정치', '경제', 'IT/과학', '사회'] },
  { domain: 'khan.co.kr', name: '경향신문', categories: ['정치', '사회'] },
  { domain: 'hankookilbo.com', name: '한국일보', categories: ['정치', '사회'] },
  { domain: 'seoul.co.kr', name: '서울신문', categories: ['정치', '사회'] },
  { domain: 'segye.com', name: '세계일보', categories: ['정치', '사회'] },
  { domain: 'kmib.co.kr', name: '국민일보', categories: ['정치', '사회'] },
  { domain: 'munhwa.com', name: '문화일보', categories: ['정치', '사회'] },
  { domain: 'kukinews.com', name: '쿠키뉴스', categories: ['정치', '경제', '사회'] },

  // 방송사 (10)
  { domain: 'kbs.co.kr', name: 'KBS', categories: ['정치', '경제', '사회'] },
  { domain: 'imbc.com', name: 'MBC', categories: ['정치', '경제', '사회'] },
  { domain: 'sbs.co.kr', name: 'SBS', categories: ['정치', '경제', '사회'] },
  { domain: 'ytn.co.kr', name: 'YTN', categories: ['정치', '경제', '사회'] },
  { domain: 'jtbc.co.kr', name: 'JTBC', categories: ['정치', '사회'] },
  { domain: 'mbn.co.kr', name: 'MBN', categories: ['정치', '경제', '사회'] },
  { domain: 'tvchosun.com', name: 'TV조선', categories: ['정치', '사회'] },
  { domain: 'ichannela.com', name: '채널A', categories: ['정치', '사회'] },
  { domain: 'yonhapnewstv.co.kr', name: '연합뉴스TV', categories: ['정치', '경제', '사회'] },
  { domain: 'ebs.co.kr', name: 'EBS', categories: ['사회'] },

  // 경제지 (13)
  { domain: 'mk.co.kr', name: '매일경제', categories: ['정치', '경제', 'IT/과학', '사회'] },
  { domain: 'hankyung.com', name: '한국경제', categories: ['경제', 'IT/과학'] },
  { domain: 'sedaily.com', name: '서울경제', categories: ['경제', 'IT/과학'] },
  { domain: 'edaily.co.kr', name: '이데일리', categories: ['경제', 'IT/과학'] },
  { domain: 'mt.co.kr', name: '머니투데이', categories: ['경제', 'IT/과학'] },
  { domain: 'fnnews.com', name: '파이낸셜뉴스', categories: ['경제'] },
  { domain: 'asiae.co.kr', name: '아시아경제', categories: ['경제', '정치'] },
  { domain: 'heraldcorp.com', name: '헤럴드경제', categories: ['경제', '사회'] },
  { domain: 'biz.chosun.com', name: '조선비즈', categories: ['경제', 'IT/과학'] },
  { domain: 'ajunews.com', name: '아주경제', categories: ['경제', '정치'] },
  { domain: 'etoday.co.kr', name: '이투데이', categories: ['경제'] },
  { domain: 'economist.co.kr', name: '이코노미스트', categories: ['경제'] },
  { domain: 'joseilbo.com', name: '조세일보', categories: ['경제'] },

  // IT / 과학 전문지 (10)
  { domain: 'etnews.com', name: '전자신문', categories: ['IT/과학', '경제'] },
  { domain: 'zdnet.co.kr', name: '지디넷코리아', categories: ['IT/과학'] },
  { domain: 'dt.co.kr', name: '디지털타임스', categories: ['IT/과학', '경제'] },
  { domain: 'inews24.com', name: '아이뉴스24', categories: ['IT/과학', '경제'] },
  { domain: 'bloter.net', name: '블로터', categories: ['IT/과학'] },
  { domain: 'ddaily.co.kr', name: '디지털데일리', categories: ['IT/과학'] },
  { domain: 'aitimes.com', name: 'AI타임스', categories: ['IT/과학'] },
  { domain: 'sciencetimes.co.kr', name: '사이언스타임즈', categories: ['IT/과학'] },
  { domain: 'dongascience.com', name: '동아사이언스', categories: ['IT/과학'] },
  { domain: 'boannews.com', name: '보안뉴스', categories: ['IT/과학'] },

  // 인터넷·시사·영자·지역 주요 언론사 (10)
  { domain: 'nocutnews.co.kr', name: '노컷뉴스', categories: ['정치', '사회'] },
  { domain: 'ohmynews.com', name: '오마이뉴스', categories: ['정치', '사회'] },
  { domain: 'pressian.com', name: '프레시안', categories: ['정치', '사회'] },
  { domain: 'sisain.co.kr', name: '시사IN', categories: ['정치', '사회'] },
  { domain: 'koreaherald.com', name: '코리아헤럴드', categories: ['정치', '경제'] },
  { domain: 'koreatimes.co.kr', name: '코리아타임스', categories: ['정치', '경제'] },
  { domain: 'busan.com', name: '부산일보', categories: ['사회'] },
  { domain: 'imaeil.com', name: '매일신문', categories: ['사회'] },
  { domain: 'kwangju.co.kr', name: '광주일보', categories: ['사회'] },
  { domain: 'daejonilbo.com', name: '대전일보', categories: ['사회'] },
];

export const TOTAL_OFFICIAL_PRESS_COUNT = OFFICIAL_PRESS_DOMAINS.length;

export type GlobalPressRegion =
  | '통신·경제'
  | '북미·테크'
  | '유럽'
  | '아시아·태평양';

export interface GlobalPressEntry {
  domain: string;
  name: string;
  koName: string;
  region: GlobalPressRegion;
  countryCode: string;
  languageCode: 'en' | 'ja' | 'zh' | 'de' | 'es' | 'fr' | 'vi';
  categories: ArticleSectionCategory[];
}

export const GLOBAL_PRESS_REGIONS: GlobalPressRegion[] = [
  '통신·경제',
  '북미·테크',
  '유럽',
  '아시아·태평양',
];

export const GLOBAL_PRESS_DOMAINS: GlobalPressEntry[] = [
  // 글로벌 통신·경제 (8)
  { domain: 'reuters.com', name: 'Reuters', koName: '로이터', region: '통신·경제', countryCode: 'INTL', languageCode: 'en', categories: ['정치', '경제', 'IT/과학', '사회'] },
  { domain: 'apnews.com', name: 'Associated Press', koName: 'AP통신', region: '통신·경제', countryCode: 'US', languageCode: 'en', categories: ['정치', '경제', '사회'] },
  { domain: 'bloomberg.com', name: 'Bloomberg', koName: '블룸버그', region: '통신·경제', countryCode: 'US', languageCode: 'en', categories: ['경제', 'IT/과학', '정치'] },
  { domain: 'ft.com', name: 'Financial Times', koName: '파이낸셜타임스', region: '통신·경제', countryCode: 'UK', languageCode: 'en', categories: ['경제', '정치'] },
  { domain: 'economist.com', name: 'The Economist', koName: '이코노미스트', region: '통신·경제', countryCode: 'UK', languageCode: 'en', categories: ['경제', '정치'] },
  { domain: 'cnbc.com', name: 'CNBC', koName: 'CNBC', region: '통신·경제', countryCode: 'US', languageCode: 'en', categories: ['경제', 'IT/과학'] },
  { domain: 'forbes.com', name: 'Forbes', koName: '포브스', region: '통신·경제', countryCode: 'US', languageCode: 'en', categories: ['경제', 'IT/과학'] },
  { domain: 'aljazeera.com', name: 'Al Jazeera', koName: '알자지라', region: '통신·경제', countryCode: 'QA', languageCode: 'en', categories: ['정치', '사회'] },

  // 북미·글로벌 테크 (10)
  { domain: 'nytimes.com', name: 'The New York Times', koName: '뉴욕타임스', region: '북미·테크', countryCode: 'US', languageCode: 'en', categories: ['정치', '경제', '사회'] },
  { domain: 'wsj.com', name: 'The Wall Street Journal', koName: '월스트리트저널', region: '북미·테크', countryCode: 'US', languageCode: 'en', categories: ['경제', '정치', 'IT/과학'] },
  { domain: 'washingtonpost.com', name: 'The Washington Post', koName: '워싱턴포스트', region: '북미·테크', countryCode: 'US', languageCode: 'en', categories: ['정치', '사회'] },
  { domain: 'cnn.com', name: 'CNN', koName: 'CNN', region: '북미·테크', countryCode: 'US', languageCode: 'en', categories: ['정치', '경제', '사회'] },
  { domain: 'nbcnews.com', name: 'NBC News', koName: 'NBC뉴스', region: '북미·테크', countryCode: 'US', languageCode: 'en', categories: ['정치', '사회'] },
  { domain: 'techcrunch.com', name: 'TechCrunch', koName: '테크크런치', region: '북미·테크', countryCode: 'US', languageCode: 'en', categories: ['IT/과학', '경제'] },
  { domain: 'theverge.com', name: 'The Verge', koName: '더버지', region: '북미·테크', countryCode: 'US', languageCode: 'en', categories: ['IT/과학'] },
  { domain: 'wired.com', name: 'WIRED', koName: '와이어드', region: '북미·테크', countryCode: 'US', languageCode: 'en', categories: ['IT/과학'] },
  { domain: 'nature.com', name: 'Nature', koName: '네이처', region: '북미·테크', countryCode: 'INTL', languageCode: 'en', categories: ['IT/과학'] },
  { domain: 'theglobeandmail.com', name: 'The Globe and Mail', koName: '글로브앤메일', region: '북미·테크', countryCode: 'CA', languageCode: 'en', categories: ['정치', '경제'] },

  // 유럽 (UK · FR · DE · ES) (9)
  { domain: 'bbc.com', name: 'BBC News', koName: 'BBC뉴스', region: '유럽', countryCode: 'UK', languageCode: 'en', categories: ['정치', '경제', 'IT/과학', '사회'] },
  { domain: 'theguardian.com', name: 'The Guardian', koName: '가디언', region: '유럽', countryCode: 'UK', languageCode: 'en', categories: ['정치', '사회'] },
  { domain: 'news.sky.com', name: 'Sky News', koName: '스카이뉴스', region: '유럽', countryCode: 'UK', languageCode: 'en', categories: ['정치', '경제', '사회'] },
  { domain: 'lemonde.fr', name: 'Le Monde', koName: '르몽드', region: '유럽', countryCode: 'FR', languageCode: 'fr', categories: ['정치', '경제', '사회'] },
  { domain: 'france24.com', name: 'France 24', koName: '프랑스24', region: '유럽', countryCode: 'FR', languageCode: 'fr', categories: ['정치', '사회'] },
  { domain: 'spiegel.de', name: 'DER SPIEGEL', koName: '슈피겔', region: '유럽', countryCode: 'DE', languageCode: 'de', categories: ['정치', '경제', '사회'] },
  { domain: 'faz.net', name: 'FAZ', koName: '프랑크푸르터 알게마이네', region: '유럽', countryCode: 'DE', languageCode: 'de', categories: ['정치', '경제'] },
  { domain: 'dw.com', name: 'Deutsche Welle', koName: '도이체벨레', region: '유럽', countryCode: 'DE', languageCode: 'de', categories: ['정치', '사회'] },
  { domain: 'elpais.com', name: 'EL PAÍS', koName: '엘파이스', region: '유럽', countryCode: 'ES', languageCode: 'es', categories: ['정치', '사회'] },

  // 아시아·태평양 (9)
  { domain: 'nhk.or.jp', name: 'NHK World', koName: 'NHK', region: '아시아·태평양', countryCode: 'JP', languageCode: 'ja', categories: ['정치', '경제', '사회'] },
  { domain: 'asia.nikkei.com', name: 'Nikkei Asia', koName: '닛케이아시아', region: '아시아·태평양', countryCode: 'JP', languageCode: 'en', categories: ['경제', 'IT/과학', '정치'] },
  { domain: 'asahi.com', name: 'The Asahi Shimbun', koName: '아사히신문', region: '아시아·태평양', countryCode: 'JP', languageCode: 'ja', categories: ['정치', '사회'] },
  { domain: 'japantimes.co.jp', name: 'The Japan Times', koName: '재팬타임스', region: '아시아·태평양', countryCode: 'JP', languageCode: 'en', categories: ['정치', '경제'] },
  { domain: 'scmp.com', name: 'South China Morning Post', koName: '사우스차이나모닝포스트', region: '아시아·태평양', countryCode: 'HK', languageCode: 'zh', categories: ['경제', '정치', 'IT/과학'] },
  { domain: 'straitstimes.com', name: 'The Straits Times', koName: '스트레이츠타임스', region: '아시아·태평양', countryCode: 'SG', languageCode: 'en', categories: ['정치', '경제', '사회'] },
  { domain: 'channelnewsasia.com', name: 'CNA', koName: '채널뉴스아시아', region: '아시아·태평양', countryCode: 'SG', languageCode: 'en', categories: ['경제', '정치', '사회'] },
  { domain: 'vnexpress.net', name: 'VnExpress', koName: '브이엔익스프레스', region: '아시아·태평양', countryCode: 'VN', languageCode: 'vi', categories: ['정치', '경제', '사회'] },
  { domain: 'abc.net.au', name: 'ABC News', koName: '호주ABC', region: '아시아·태평양', countryCode: 'AU', languageCode: 'en', categories: ['정치', '사회'] },
];

export const TOTAL_GLOBAL_PRESS_COUNT = GLOBAL_PRESS_DOMAINS.length;

const OFFICIAL_PRESS_ALIASES: Record<string, string[]> = {
  'yna.co.kr': ['yonhap', 'yonhapnews', '연합'],
  'newsis.com': ['newsis'],
  'news1.kr': ['news1'],
  'chosun.com': ['chosun', 'chosunilbo', '조선'],
  'joongang.co.kr': ['joongang', 'joins', '중앙'],
  'donga.com': ['donga', '동아'],
  'hani.co.kr': ['hani', 'hankyoreh'],
  'khan.co.kr': ['khan', 'kyunghyang', '경향'],
  'hankookilbo.com': ['hankook', 'hankookilbo'],
  'seoul.co.kr': ['seoul', '서울신문'],
  'segye.com': ['segye', '세계'],
  'kmib.co.kr': ['kukmin', 'kmib'],
  'munhwa.com': ['munhwa', '문화'],
  'kukinews.com': ['kukinews', '쿠키'],
  'kbs.co.kr': ['한국방송'],
  'imbc.com': ['문화방송'],
  'sbs.co.kr': ['서울방송'],
  'ytn.co.kr': ['와이티엔'],
  'jtbc.co.kr': ['제이티비씨'],
  'mbn.co.kr': ['매일방송'],
  'tvchosun.com': ['tv조선', '티비조선'],
  'ichannela.com': ['channela', '채널a', '채널에이'],
  'yonhapnewstv.co.kr': ['연합뉴스tv', 'yonhaptv'],
  'ebs.co.kr': ['교육방송'],
  'mk.co.kr': ['mk', 'maekyung', 'maeileconomy', '매경'],
  'hankyung.com': ['hankyung', '한경'],
  'sedaily.com': ['sedaily', '서경'],
  'edaily.co.kr': ['edaily'],
  'mt.co.kr': ['moneytoday', '머투'],
  'fnnews.com': ['fnnews', '파뉴'],
  'asiae.co.kr': ['asiae', '아경'],
  'heraldcorp.com': ['herald', '헤경'],
  'biz.chosun.com': ['chosunbiz', '조선비즈'],
  'ajunews.com': ['ajunews', '아경'],
  'etoday.co.kr': ['etoday'],
  'economist.co.kr': ['economist'],
  'joseilbo.com': ['joseilbo'],
  'etnews.com': ['etnews', '전자신문'],
  'zdnet.co.kr': ['zdnet', '지디넷'],
  'dt.co.kr': ['digitaltimes', '디타'],
  'inews24.com': ['inews24'],
  'bloter.net': ['bloter'],
  'ddaily.co.kr': ['ddaily', 'digitaldaily'],
  'aitimes.com': ['aitimes', 'ai타임스'],
  'sciencetimes.co.kr': ['sciencetimes'],
  'dongascience.com': ['dongascience'],
  'boannews.com': ['boannews', 'security'],
  'nocutnews.co.kr': ['nocut', 'cbs'],
  'ohmynews.com': ['ohmynews'],
  'pressian.com': ['pressian'],
  'sisain.co.kr': ['sisain', '시사인'],
  'koreaherald.com': ['koreaherald'],
  'koreatimes.co.kr': ['koreatimes'],
  'busan.com': ['busanilbo', '부산'],
  'imaeil.com': ['maeil', '대구'],
  'kwangju.co.kr': ['kwangju', '광주'],
  'daejonilbo.com': ['daejon', '대전'],
};

function normalizeQueryForMatch(rawQuery: string): { raw: string; compact: string; hostHint: string } {
  const raw = rawQuery.trim().toLowerCase();
  const compact = raw.replace(/\s+/g, '');
  const hostHint = raw
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0]
    .trim();
  return { raw, compact, hostHint };
}

export function matchesOfficialPressQuery(
  entry: PressDomainEntry,
  rawQuery: string
): boolean {
  const { raw, compact, hostHint } = normalizeQueryForMatch(rawQuery);
  if (!raw) return true;
  const domainLower = entry.domain.toLowerCase();
  const nameLower = entry.name.toLowerCase();
  const nameCompact = nameLower.replace(/\s+/g, '');
  if (
    domainLower.includes(raw) ||
    (hostHint && domainLower.includes(hostHint)) ||
    nameLower.includes(raw) ||
    nameCompact.includes(compact)
  ) {
    return true;
  }
  const aliases = OFFICIAL_PRESS_ALIASES[entry.domain];
  if (aliases) {
    return aliases.some(
      (alias) => alias.includes(compact) || compact.includes(alias)
    );
  }
  return false;
}

export function matchesGlobalPressQuery(
  entry: GlobalPressEntry,
  rawQuery: string
): boolean {
  const { raw, compact, hostHint } = normalizeQueryForMatch(rawQuery);
  if (!raw) return true;
  const domainLower = entry.domain.toLowerCase();
  const nameLower = entry.name.toLowerCase();
  const koNameLower = entry.koName.toLowerCase();
  return (
    domainLower.includes(raw) ||
    (hostHint && domainLower.includes(hostHint)) ||
    nameLower.includes(raw) ||
    nameLower.replace(/\s+/g, '').includes(compact) ||
    koNameLower.includes(raw) ||
    koNameLower.replace(/\s+/g, '').includes(compact) ||
    entry.countryCode.toLowerCase() === raw ||
    entry.region.toLowerCase().includes(raw)
  );
}

const IGNORED_AGGREGATOR_HOSTS = new Set([
  'news.google.com',
  'google.com',
  'www.google.com',
]);

export function extractNormalizedDomain(rawUrl: string | undefined): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    if (!host || IGNORED_AGGREGATOR_HOSTS.has(host)) return null;
    for (const entry of OFFICIAL_PRESS_DOMAINS) {
      if (host === entry.domain || host.endsWith(`.${entry.domain}`)) {
        return entry.domain;
      }
    }
    for (const entry of GLOBAL_PRESS_DOMAINS) {
      if (host === entry.domain || host.endsWith(`.${entry.domain}`)) {
        return entry.domain;
      }
    }
    return host;
  } catch {
    return null;
  }
}
