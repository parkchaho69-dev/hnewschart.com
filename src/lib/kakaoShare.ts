import type { NewsArticle } from '../types/news';

export interface KakaoSharePayload {
  kind: 'app' | 'article';
  title: string;
  description: string;
  url: string;
  imageUrl?: string;
  badge?: string;
}

declare global {
  interface Window {
    Kakao?: {
      init: (appKey: string) => void;
      isInitialized: () => boolean;
      Share?: {
        sendDefault: (settings: {
          objectType: 'feed';
          content: {
            title: string;
            description: string;
            imageUrl: string;
            link: {
              mobileWebUrl: string;
              webUrl: string;
            };
          };
          buttons?: Array<{
            title: string;
            link: {
              mobileWebUrl: string;
              webUrl: string;
            };
          }>;
        }) => void;
      };
    };
  }
}

const DEFAULT_SHARE_IMAGE =
  'https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=1200&q=80';

export function getConfiguredKakaoKey(): string {
  return (import.meta.env.VITE_KAKAO_JS_KEY || '').trim();
}

export function resolveShareOrigin(): string {
  if (typeof window === 'undefined') return 'https://hnewschart.com';
  const host = window.location.hostname.toLowerCase();
  if (host === 'hnewschart.com' || host === 'www.hnewschart.com') {
    return 'https://hnewschart.com';
  }
  return window.location.origin;
}

export function buildAppSharePayload(): KakaoSharePayload {
  const origin = resolveShareOrigin();

  return {
    kind: 'app',
    badge: 'H뉴스차트 · 실시간 뉴스 포털',
    title: 'H뉴스차트 — 정치·경제·IT/과학·사회 실시간 뉴스 차트',
    description:
      '주요 언론사 헤드라인 큐레이션과 실시간 증시·환율 지표를 한눈에 확인해 보세요.',
    url: `${origin}/`,
    imageUrl: DEFAULT_SHARE_IMAGE,
  };
}

export function buildArticleSharePayload(
  article: NewsArticle,
  translatedTitle?: string
): KakaoSharePayload {
  const origin = resolveShareOrigin();
  const safeTitle = (translatedTitle || article.title).trim();

  return {
    kind: 'article',
    badge: `출처: ${article.press} · ${article.category}`,
    title: safeTitle,
    description: '저작권 보호를 위해 제목·언론사 출처 및 연결 링크만 공유됩니다.',
    url: `${origin}/?article=${encodeURIComponent(article.id)}`,
    imageUrl: DEFAULT_SHARE_IMAGE,
  };
}

export function formatKakaoMessageText(payload: KakaoSharePayload): string {
  if (payload.kind === 'article' && payload.badge) {
    return `[${payload.badge}]\n${payload.title}\n\n▶ 기사 보기(H뉴스차트): ${payload.url}`;
  }

  return `[H뉴스차트]\n${payload.title}\n\n▶ 바로 보기: ${payload.url}`;
}

export function canUseNativeShare(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
}

let sdkLoadPromise: Promise<boolean> | null = null;

export async function ensureKakaoSdkInitialized(): Promise<boolean> {
  const key = getConfiguredKakaoKey();
  if (!key || typeof window === 'undefined') return false;

  if (window.Kakao) {
    if (!window.Kakao.isInitialized()) {
      window.Kakao.init(key);
    }
    return window.Kakao.isInitialized();
  }

  if (sdkLoadPromise) return sdkLoadPromise;

  sdkLoadPromise = new Promise<boolean>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-kakao-sdk="true"]'
    );
    if (existing) {
      existing.addEventListener('load', () => {
        try {
          if (window.Kakao && !window.Kakao.isInitialized()) {
            window.Kakao.init(key);
          }
          resolve(Boolean(window.Kakao?.isInitialized()));
        } catch {
          resolve(false);
        }
      });
      existing.addEventListener('error', () => resolve(false));
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://t1.kakaocdn.net/kakao_js_sdk/2.7.4/kakao.min.js';
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.dataset.kakaoSdk = 'true';
    script.onload = () => {
      try {
        if (window.Kakao && !window.Kakao.isInitialized()) {
          window.Kakao.init(key);
        }
        resolve(Boolean(window.Kakao?.isInitialized()));
      } catch {
        resolve(false);
      }
    };
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });

  return sdkLoadPromise;
}

export async function triggerKakaoSdkShare(
  payload: KakaoSharePayload
): Promise<boolean> {
  const ready = await ensureKakaoSdkInitialized();
  if (!ready || !window.Kakao?.Share) return false;

  window.Kakao.Share.sendDefault({
    objectType: 'feed',
    content: {
      title: payload.title.slice(0, 100),
      description: payload.description.slice(0, 180),
      imageUrl: payload.imageUrl || DEFAULT_SHARE_IMAGE,
      link: {
        mobileWebUrl: payload.url,
        webUrl: payload.url,
      },
    },
    buttons: [
      {
        title: 'H뉴스차트에서 보기',
        link: {
          mobileWebUrl: payload.url,
          webUrl: payload.url,
        },
      },
    ],
  });
  return true;
}
