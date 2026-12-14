export type NewsCategory = '전체' | '정치' | '경제' | 'IT/과학' | '사회';

export type ArticleSectionCategory = Exclude<NewsCategory, '전체'>;

export type ViewMode = 'magazine' | 'chart';

export type EditorialArtworkType =
  | 'politics-diplomacy'
  | 'politics-budget'
  | 'economy-market'
  | 'economy-trade'
  | 'tech-quantum'
  | 'society-housing';

export interface NewsArticle {
  id: string;
  category: ArticleSectionCategory;
  press: string;
  pressInitial: string;
  title: string;
  summary: string;
  content: string[];
  publishedAt: string;
  publishedMinutesAgo: number;
  publishedTimestamp?: number;
  readMinutes: number;
  chartRank: number;
  reporter: string;
  url?: string;
  imageUrl?: string;
  artworkType?: EditorialArtworkType;
  imageAlt: string;
}
