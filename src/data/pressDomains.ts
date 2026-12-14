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
    return host;
  } catch {
    return null;
  }
}
