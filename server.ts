import 'dotenv/config';
import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ADMIN_EMAIL, requireFirebaseUser } from './server/firebaseAuth.ts';
import { InvoiceStore } from './server/invoices.ts';
import {
  getAdminKeyDiagnostics,
  isValidLiveAdSenseId,
} from './server/keyConfig.ts';
import { MembershipStore } from './server/memberships.ts';
import {
  createStripeCheckoutSession,
  createStripePortalSession,
  fetchStripeCheckoutSession,
  getStripeWebhookSecret,
  isStripeConfigured,
  verifyStripeWebhookSignature,
} from './server/stripe.ts';
import {
  PRO_MEMBERSHIP_FALLBACK_USD_KRW,
  PRO_MEMBERSHIP_ORDER_NAME,
  PRO_MEMBERSHIP_PRICE_USD,
  TossOrderStore,
  buildTossCustomerKey,
  computeProMembershipPriceKrw,
  confirmTossPayment,
  generateTossOrderId,
  getTossClientKey,
  isTossConfigured,
} from './server/toss.ts';
import {
  ALLOWED_TARGET_LANGUAGES,
  type TargetLanguage,
  type TranslateArticleInput,
  translateNewsBatch,
} from './server/translate.ts';
import { getLatestUsdKrwRate, loadLiveMarkets } from './server/markets.ts';
import {
  AdStore,
  type AdMediaType,
  extractYouTubeVideoId,
} from './server/ads.ts';
import { UploadSpaceMediaStore } from './server/uploadSpaceMedia.ts';
import {
  ALLOWED_ANCHOR_VOICES,
  type NewsAnchorVoiceName,
  generateAdCopyWithAi,
  generateArticleBriefWithAi,
  generateLiveThreeLineSummaryWithAi,
  generateNewsVideoTtsWithAi,
  peekAiSearchCache,
  searchWithAi,
  transcribeAdVideoToVttWithAi,
  translateSponsorAdWithAi,
} from './server/aiAssist.ts';
import {
  AiSearchQuotaStore,
  type AiSearchTier,
  FREE_DAILY_AI_SEARCH_LIMIT,
} from './server/aiSearchQuota.ts';

type SectionCategory = '정치' | '경제' | 'IT/과학' | '사회';

interface FeedSource {
  url: string;
  category: SectionCategory;
  defaultPress: string;
  pressInitial: string;
  isGoogleNews?: boolean;
}

interface LiveArticle {
  id: string;
  category: SectionCategory;
  press: string;
  pressInitial: string;
  title: string;
  summary: string;
  content: string[];
  publishedAt: string;
  publishedMinutesAgo: number;
  publishedTimestamp: number;
  readMinutes: number;
  chartRank: number;
  reporter: string;
  url: string;
  imageUrl?: string;
  artworkType:
    | 'politics-diplomacy'
    | 'politics-budget'
    | 'economy-market'
    | 'economy-trade'
    | 'tech-quantum'
    | 'society-housing';
  imageAlt: string;
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const CACHE_TTL_MS = 5 * 60 * 1000;

const FEED_SOURCES: FeedSource[] = [
  // 정치
  {
    url: 'https://www.yna.co.kr/rss/politics.xml',
    category: '정치',
    defaultPress: '연합뉴스',
    pressInitial: '연',
  },
  {
    url: 'https://news.sbs.co.kr/news/SectionRssFeed.do?sectionId=01&plink=RSSREADER',
    category: '정치',
    defaultPress: 'SBS 뉴스',
    pressInitial: 'S',
  },
  {
    url: 'https://www.mk.co.kr/rss/30200030/',
    category: '정치',
    defaultPress: '매일경제',
    pressInitial: '매',
  },
  {
    url: 'https://www.hani.co.kr/rss/politics/',
    category: '정치',
    defaultPress: '한겨레',
    pressInitial: '겨',
  },
  // 경제
  {
    url: 'https://www.yna.co.kr/rss/economy.xml',
    category: '경제',
    defaultPress: '연합뉴스',
    pressInitial: '연',
  },
  {
    url: 'https://www.mk.co.kr/rss/30100041/',
    category: '경제',
    defaultPress: '매일경제',
    pressInitial: '매',
  },
  {
    url: 'https://news.sbs.co.kr/news/SectionRssFeed.do?sectionId=02&plink=RSSREADER',
    category: '경제',
    defaultPress: 'SBS 뉴스',
    pressInitial: 'S',
  },
  {
    url: 'https://www.hani.co.kr/rss/economy/',
    category: '경제',
    defaultPress: '한겨레',
    pressInitial: '겨',
  },
  // IT/과학
  {
    url: 'https://www.yna.co.kr/rss/industry.xml',
    category: 'IT/과학',
    defaultPress: '연합뉴스',
    pressInitial: '연',
  },
  {
    url: 'https://www.mk.co.kr/rss/50100032/',
    category: 'IT/과학',
    defaultPress: '매일경제',
    pressInitial: '매',
  },
  {
    url: 'https://www.hani.co.kr/rss/science/',
    category: 'IT/과학',
    defaultPress: '한겨레',
    pressInitial: '겨',
  },
  {
    url: 'https://www.hankyung.com/feed/it',
    category: 'IT/과학',
    defaultPress: '한국경제',
    pressInitial: '한',
  },
  {
    url: 'https://news.google.com/rss/topics/CAAqKAgKIiJDQkFTRXdvSkwyMHZNR1ptZHpWbUVnSnJieG9DUzFJb0FBUAE?hl=ko&gl=KR&ceid=KR:ko',
    category: 'IT/과학',
    defaultPress: '구글뉴스',
    pressInitial: 'G',
    isGoogleNews: true,
  },
  // 사회
  {
    url: 'https://www.yna.co.kr/rss/society.xml',
    category: '사회',
    defaultPress: '연합뉴스',
    pressInitial: '연',
  },
  {
    url: 'https://www.mk.co.kr/rss/50400012/',
    category: '사회',
    defaultPress: '매일경제',
    pressInitial: '매',
  },
  {
    url: 'https://news.sbs.co.kr/news/SectionRssFeed.do?sectionId=03&plink=RSSREADER',
    category: '사회',
    defaultPress: 'SBS 뉴스',
    pressInitial: 'S',
  },
  {
    url: 'https://www.hani.co.kr/rss/society/',
    category: '사회',
    defaultPress: '한겨레',
    pressInitial: '겨',
  },
];

let cachedPayload: { articles: LiveArticle[]; fetchedAt: number } | null = null;
let liveNewsInFlight: Promise<{ articles: LiveArticle[]; fetchedAt: number }> | null = null;

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#34;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_match, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) && code > 0 && code < 0x10ffff
        ? String.fromCodePoint(code)
        : '';
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (_match, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code < 0x10ffff
        ? String.fromCodePoint(code)
        : '';
    });
}

function stripHtml(input: string): string {
  const decoded = decodeHtmlEntities(input);
  return decoded
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function sanitizeHttpUrl(rawUrl: string | undefined): string | undefined {
  if (!rawUrl) return undefined;
  const trimmed = decodeHtmlEntities(rawUrl).trim();
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

function extractTag(block: string, tagName: string): string {
  const escaped = tagName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = block.match(
    new RegExp(`<${escaped}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escaped}>`, 'i')
  );
  return match ? match[1].trim() : '';
}


function formatRelativeTime(timestampMs: number, nowMs: number): {
  label: string;
  minutesAgo: number;
} {
  const diffMs = Math.max(0, nowMs - timestampMs);
  const minutesAgo = Math.max(1, Math.floor(diffMs / 60000));

  if (minutesAgo < 60) {
    return { label: `${minutesAgo}분 전`, minutesAgo };
  }
  const hours = Math.floor(minutesAgo / 60);
  if (hours < 24) {
    return { label: `${hours}시간 전`, minutesAgo };
  }
  const days = Math.floor(hours / 24);
  if (days < 7) {
    return { label: `${days}일 전`, minutesAgo };
  }
  const date = new Date(timestampMs);
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return { label: `${yyyy}.${mm}.${dd}`, minutesAgo };
}

function getArtworkType(
  category: SectionCategory,
  index: number
): LiveArticle['artworkType'] {
  switch (category) {
    case '정치':
      return index % 2 === 0 ? 'politics-diplomacy' : 'politics-budget';
    case '경제':
      return index % 2 === 0 ? 'economy-market' : 'economy-trade';
    case 'IT/과학':
      return 'tech-quantum';
    case '사회':
    default:
      return 'society-housing';
  }
}

function cleanAuthor(rawAuthor: string, pressName: string): string {
  const stripped = stripHtml(rawAuthor)
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '')
    .replace(/[()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!stripped || stripped === pressName) {
    return `${pressName} 취재팀`;
  }
  if (stripped.endsWith('기자')) {
    return stripped;
  }
  return `${stripped} 기자`;
}


async function fetchSingleFeed(source: FeedSource, nowMs: number): Promise<LiveArticle[]> {
  const response = await fetch(source.url, {
    signal: AbortSignal.timeout(5000),
    headers: {
      'User-Agent': 'HNewsChart/1.0 (+https://news.google.com)',
      Accept: 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
    },
  });

  if (!response.ok) {
    throw new Error(`Feed returned ${response.status}`);
  }

  const xml = await response.text();
  const items = xml.match(/<item\b[\s\S]*?<\/item>/gi) ?? [];
  const results: LiveArticle[] = [];

  for (let i = 0; i < Math.min(items.length, 6); i += 1) {
    const item = items[i];
    let title = stripHtml(extractTag(item, 'title'));
    if (!title) continue;

    let press = source.defaultPress;
    if (source.isGoogleNews) {
      const sourceTag = stripHtml(extractTag(item, 'source'));
      if (sourceTag) {
        press = sourceTag;
      }
      const suffix = ` - ${press}`;
      if (title.endsWith(suffix)) {
        title = title.slice(0, -suffix.length).trim();
      }
    }

    const rawLink = extractTag(item, 'link');
    const url = sanitizeHttpUrl(rawLink);
    if (!url) continue;

    const rawPubDate =
      extractTag(item, 'pubDate') || extractTag(item, 'dc:date');
    const parsedDate = rawPubDate ? Date.parse(rawPubDate) : Number.NaN;
    const publishedTimestamp = Number.isFinite(parsedDate)
      ? parsedDate
      : nowMs - (i + 1) * 18 * 60000;

    const { label: publishedAt, minutesAgo } = formatRelativeTime(
      publishedTimestamp,
      nowMs
    );

    // 저작권 보호 원칙: 타 언론사의 기사 본문 발췌문(description)과 보도사진(imageUrl)은
    // 수집·게시·배포하지 않으며, 제목·언론사 출처·발행시각·원문 직접 링크(단순 링크)만 제공합니다.
    const summary = `${press} · ${source.category} 원문 기사 바로가기`;

    const rawAuthor =
      extractTag(item, 'dc:creator') || extractTag(item, 'author');
    const reporter = cleanAuthor(rawAuthor, press);

    const idSeed = crypto
      .createHash('sha256')
      .update(`${source.category}:${url}`)
      .digest('hex')
      .slice(0, 16);

    results.push({
      id: `live-${idSeed}`,
      category: source.category,
      press,
      pressInitial: press.slice(0, 1),
      title,
      summary,
      content: [
        `${press}(${reporter})에서 ${publishedAt} 발행한 ${source.category} 분야 기사입니다. 저작권 보호를 위해 타 언론사의 보도사진 및 기사 본문은 게시하지 않으며, 아래 원문 보기 버튼에서 해당 언론사 페이지로 직접 이동해 확인하실 수 있습니다.`,
      ],
      publishedAt,
      publishedMinutesAgo: minutesAgo,
      publishedTimestamp,
      readMinutes: Math.max(2, Math.min(5, Math.ceil(title.length / 18))),
      chartRank: 0,
      reporter,
      url,
      imageUrl: undefined,
      artworkType: getArtworkType(source.category, i),
      imageAlt: `${press} - ${title}`,
    });
  }

  return results;
}

async function loadLiveNews(forceRefresh = false): Promise<{
  articles: LiveArticle[];
  fetchedAt: number;
}> {
  const nowMs = Date.now();
  if (
    !forceRefresh &&
    cachedPayload &&
    nowMs - cachedPayload.fetchedAt < CACHE_TTL_MS &&
    cachedPayload.articles.length > 0
  ) {
    return cachedPayload;
  }

  if (liveNewsInFlight) {
    return liveNewsInFlight;
  }

  const task = (async (): Promise<{
    articles: LiveArticle[];
    fetchedAt: number;
  }> => {
    const settled = await Promise.allSettled(
      FEED_SOURCES.map((source) => fetchSingleFeed(source, nowMs))
    );

    const rawArticles: LiveArticle[] = [];
    for (const outcome of settled) {
      if (outcome.status === 'fulfilled') {
        rawArticles.push(...outcome.value);
      }
    }

    // Deduplicate by unique id and normalized title
    const seenIds = new Set<string>();
    const seenTitles = new Set<string>();
    const deduped: LiveArticle[] = [];

    for (const article of rawArticles.sort(
      (a, b) => b.publishedTimestamp - a.publishedTimestamp
    )) {
      const titleKey = article.title.replace(/\s+/g, '').slice(0, 32);
      if (seenIds.has(article.id) || seenTitles.has(titleKey)) continue;
      seenIds.add(article.id);
      seenTitles.add(titleKey);
      deduped.push(article);
    }

    // Keep 5 top articles per category (20) plus 1 top overall lead headline (21 total)
    const categories: SectionCategory[] = ['정치', '경제', 'IT/과학', '사회'];
    const balanced: LiveArticle[] = [];
    const selectedIds = new Set<string>();

    const sortCategoryItems = (items: LiveArticle[]) =>
      [...items].sort((a, b) => b.publishedTimestamp - a.publishedTimestamp);

    for (const cat of categories) {
      const catItems = sortCategoryItems(
        deduped.filter((item) => item.category === cat)
      ).slice(0, 5);

      for (const item of catItems) {
        selectedIds.add(item.id);
        balanced.push(item);
      }
    }

    const extraCandidates = sortCategoryItems(
      deduped.filter((item) => !selectedIds.has(item.id))
    );
    for (const candidate of extraCandidates) {
      if (balanced.length >= 21) break;
      selectedIds.add(candidate.id);
      balanced.push(candidate);
    }

    const rankedByRecency = [...balanced].sort(
      (a, b) => a.publishedMinutesAgo - b.publishedMinutesAgo
    );
    rankedByRecency.forEach((article, idx) => {
      article.chartRank = idx + 1;
    });

    if (rankedByRecency.length > 0) {
      cachedPayload = { articles: rankedByRecency, fetchedAt: nowMs };
      return cachedPayload;
    }

    if (cachedPayload) {
      return cachedPayload;
    }

    throw new Error('실시간 뉴스 피드를 불러오지 못했습니다.');
  })();

  liveNewsInFlight = task;
  try {
    return await task;
  } finally {
    liveNewsInFlight = null;
  }
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });
  const membershipStore = new MembershipStore(__dirname);
  const tossOrderStore = new TossOrderStore(__dirname);
  const invoiceStore = new InvoiceStore(__dirname);
  const adStore = new AdStore(__dirname);
  const uploadSpaceMediaStore = new UploadSpaceMediaStore(__dirname);
  const aiSearchQuotaStore = new AiSearchQuotaStore(__dirname);

  async function resolveAiSearchAccess(req: express.Request): Promise<{
    tier: AiSearchTier;
    subjectKey: string;
  }> {
    const user = await requireFirebaseUser(req, __dirname);
    let tier: AiSearchTier = 'free';
    if (user) {
      if (user.email === ADMIN_EMAIL) {
        tier = 'admin';
      } else {
        const record = membershipStore.get(user.uid);
        if (record?.plan === 'pro' && record?.status === 'active') {
          tier = 'pro';
        }
      }
    }
    const subjectKey = AiSearchQuotaStore.buildSubjectKey(
      user?.uid ?? null,
      req.ip || 'unknown'
    );
    return { tier, subjectKey };
  }

  function resolveSafeBaseUrl(req: express.Request): string {
    const rawHost = (req.get('host') || '').trim();
    if (
      rawHost &&
      /^[a-zA-Z0-9.:-]+$/.test(rawHost) &&
      (rawHost === 'hnewschart.com' || rawHost === 'www.hnewschart.com')
    ) {
      return `https://${rawHost}`;
    }
    const configured = (process.env.APP_URL || '').trim();
    if (configured && configured !== 'MY_APP_URL') {
      try {
        const parsed = new URL(configured);
        if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
          return parsed.origin;
        }
      } catch {
        // Fallback to validated request host below
      }
    }
    const safeHost = /^[a-zA-Z0-9.:-]+$/.test(rawHost) ? rawHost : 'localhost:3000';
    const proto = req.protocol === 'https' ? 'https' : 'http';
    return `${proto}://${safeHost}`;
  }

  // Raw body webhook route MUST be registered before express.json()
  app.post(
    '/api/billing/webhook',
    express.raw({ type: 'application/json', limit: '256kb' }),
    (req, res) => {
      const webhookSecret = getStripeWebhookSecret();
      const sigHeader = req.headers['stripe-signature'];
      if (!webhookSecret || typeof sigHeader !== 'string' || !Buffer.isBuffer(req.body)) {
        res.status(400).json({ error: 'Webhook verification failed' });
        return;
      }

      if (!verifyStripeWebhookSignature(req.body, sigHeader, webhookSecret)) {
        res.status(400).json({ error: 'Invalid Stripe signature' });
        return;
      }

      try {
        const event = JSON.parse(req.body.toString('utf8')) as {
          type?: string;
          data?: {
            object?: {
              id?: string;
              client_reference_id?: string | null;
              customer?: string | null;
              customer_email?: string | null;
              subscription?: string | null;
              status?: string | null;
              payment_status?: string | null;
              current_period_end?: number | null;
              metadata?: Record<string, string> | null;
            };
          };
        };

        const obj = event.data?.object;
        if (!obj) {
          res.json({ received: true });
          return;
        }

        if (event.type === 'checkout.session.completed') {
          const uid = obj.client_reference_id || obj.metadata?.uid || '';
          const paid = obj.payment_status === 'paid' || obj.status === 'complete';
          if (uid && paid) {
            const existing = membershipStore.get(uid);
            const nowIso = new Date().toISOString();
            const sessionOrderId = typeof obj.id === 'string' ? obj.id : '';
            const email = (obj.customer_email || existing?.email || '').trim().toLowerCase();
            let invoice = sessionOrderId ? invoiceStore.findByOrderId(sessionOrderId) : undefined;
            if (!invoice && email) {
              invoice = invoiceStore.create({
                uid,
                email,
                customerName: email.split('@')[0] || 'H뉴스차트 회원',
                itemName: PRO_MEMBERSHIP_ORDER_NAME,
                source: 'stripe',
                paymentMethod: 'Stripe (International Card)',
                currency: 'USD',
                amountUsd: PRO_MEMBERSHIP_PRICE_USD,
                amountKrw: 0,
                orderId: sessionOrderId || undefined,
                periodStart: nowIso,
                periodEnd: existing?.currentPeriodEnd,
                issuedAt: nowIso,
                status: 'paid',
                note: 'Stripe 구독 결제 영수증',
                createdBy: 'system',
              });
            }
            membershipStore.upsert({
              uid,
              email,
              plan: 'pro',
              status: 'active',
              source: 'stripe',
              latestReceiptUrl: existing?.latestReceiptUrl,
              latestInvoiceId: invoice?.id || existing?.latestInvoiceId,
              stripeCustomerId: typeof obj.customer === 'string' ? obj.customer : existing?.stripeCustomerId,
              stripeSubscriptionId:
                typeof obj.subscription === 'string'
                  ? obj.subscription
                  : existing?.stripeSubscriptionId,
              currentPeriodEnd: existing?.currentPeriodEnd,
              updatedAt: nowIso,
            });
          }
        } else if (
          event.type === 'customer.subscription.updated' ||
          event.type === 'customer.subscription.deleted'
        ) {
          const subId = typeof obj.id === 'string' ? obj.id : '';
          const customerId = typeof obj.customer === 'string' ? obj.customer : '';
          const uidFromMeta = obj.metadata?.uid || '';
          const target =
            (uidFromMeta ? membershipStore.get(uidFromMeta) : undefined) ||
            (subId ? membershipStore.findBySubscriptionId(subId) : undefined) ||
            (customerId ? membershipStore.findByCustomerId(customerId) : undefined);

          if (target) {
            const stripeStatus = obj.status || '';
            const isActive =
              event.type !== 'customer.subscription.deleted' &&
              (stripeStatus === 'active' || stripeStatus === 'trialing');
            membershipStore.upsert({
              ...target,
              plan: isActive ? 'pro' : 'free',
              status:
                event.type === 'customer.subscription.deleted'
                  ? 'canceled'
                  : stripeStatus === 'past_due'
                    ? 'past_due'
                    : isActive
                      ? 'active'
                      : 'canceled',
              stripeCustomerId: customerId || target.stripeCustomerId,
              stripeSubscriptionId: subId || target.stripeSubscriptionId,
              currentPeriodEnd:
                typeof obj.current_period_end === 'number'
                  ? new Date(obj.current_period_end * 1000).toISOString()
                  : target.currentPeriodEnd,
              updatedAt: new Date().toISOString(),
            });
          }
        }

        res.json({ received: true });
      } catch {
        res.status(400).json({ error: 'Malformed webhook payload' });
      }
    }
  );

  app.post(
    '/api/admin/ads/upload-media',
    express.raw({
      type: [
        'video/mp4',
        'video/webm',
        'video/quicktime',
        'image/png',
        'image/jpeg',
        'image/jpg',
        'image/webp',
        'image/gif',
      ],
      limit: '52mb',
    }),
    async (req, res) => {
      const user = await requireFirebaseUser(req, __dirname);
      if (!user || user.email !== ADMIN_EMAIL) {
        res.status(403).json({ error: '관리자 권한이 필요합니다.' });
        return;
      }

      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        res.status(400).json({
          error:
            '지원되는 동영상(MP4·WebM·MOV, 50MB 이하) 또는 이미지(PNG·JPG·WebP·GIF, 5MB 이하) 파일을 업로드해 주세요.',
        });
        return;
      }

      try {
        const contentType = String(req.headers['content-type'] || '');
        const saved = adStore.saveUploadedMediaBuffer(req.body, contentType);
        res.json({ ok: true, ...saved });
      } catch (err) {
        res.status(400).json({
          error:
            err instanceof Error
              ? err.message
              : '미디어 파일 업로드 처리 중 오류가 발생했습니다.',
        });
      }
    }
  );

  app.post(
    '/api/admin/ads/upload-chunk',
    express.raw({ type: '*/*', limit: '4mb' }),
    async (req, res) => {
      const user = await requireFirebaseUser(req, __dirname);
      if (!user || user.email !== ADMIN_EMAIL) {
        res.status(403).json({ error: '관리자 권한이 필요합니다.' });
        return;
      }

      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        res.status(400).json({
          error: '전송된 파일 데이터가 비어 있습니다.',
        });
        return;
      }

      const readHeader = (name: string): string => {
        const val = req.headers[name];
        return Array.isArray(val) ? String(val[0] || '') : String(val || '');
      };

      const uploadId = readHeader('x-upload-id').trim();
      const chunkIndex = Number(readHeader('x-chunk-index'));
      const totalChunks = Number(readHeader('x-total-chunks'));
      const mimeType = readHeader('x-media-mime').trim().toLowerCase();

      try {
        const result = adStore.saveUploadChunk({
          uploadId,
          chunkIndex,
          totalChunks,
          mimeType,
          chunkBuffer: req.body,
        });
        res.json({ ok: true, ...result });
      } catch (err) {
        res.status(400).json({
          error:
            err instanceof Error
              ? err.message
              : '분할 업로드 처리 중 오류가 발생했습니다.',
        });
      }
    }
  );

  app.post(
    '/api/admin/ads/ai-assist',
    express.json({ limit: '8mb' }),
    async (req, res) => {
      const user = await requireFirebaseUser(req, __dirname);
      if (!user || user.email !== ADMIN_EMAIL) {
        res.status(403).json({ error: '관리자 권한이 필요합니다.' });
        return;
      }

      const body = req.body as
        | {
            mediaType?: unknown;
            promptHint?: unknown;
            youtubeTitle?: unknown;
            youtubeAuthor?: unknown;
            fileName?: unknown;
            uploadedFileName?: unknown;
            linkUrl?: unknown;
            imageDataUrl?: unknown;
          }
        | undefined;

      const mediaType: AdMediaType =
        body?.mediaType === 'video' || body?.mediaType === 'youtube'
          ? body.mediaType
          : 'image';

      let imageInlineData:
        | { mimeType: string; base64Data: string }
        | undefined;

      if (typeof body?.imageDataUrl === 'string') {
        const match = body.imageDataUrl
          .trim()
          .match(
            /^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,([A-Za-z0-9+/=]+)$/i
          );
        if (match) {
          imageInlineData = {
            mimeType:
              match[1].toLowerCase() === 'image/jpg'
                ? 'image/jpeg'
                : match[1].toLowerCase(),
            base64Data: match[2],
          };
        }
      } else if (typeof body?.uploadedFileName === 'string') {
        imageInlineData =
          adStore.readImageForAi(body.uploadedFileName.trim()) ?? undefined;
      } else {
        const existing = adStore.getAd();
        if (existing?.imageFileName && mediaType === 'image') {
          imageInlineData =
            adStore.readImageForAi(existing.imageFileName) ?? undefined;
        }
      }

      try {
        const suggestion = await generateAdCopyWithAi({
          mediaType,
          promptHint:
            typeof body?.promptHint === 'string'
              ? body.promptHint.trim().slice(0, 300)
              : undefined,
          youtubeTitle:
            typeof body?.youtubeTitle === 'string'
              ? body.youtubeTitle.trim().slice(0, 150)
              : undefined,
          youtubeAuthor:
            typeof body?.youtubeAuthor === 'string'
              ? body.youtubeAuthor.trim().slice(0, 80)
              : undefined,
          fileName:
            typeof body?.fileName === 'string'
              ? body.fileName.trim().slice(0, 120)
              : undefined,
          linkUrl:
            typeof body?.linkUrl === 'string'
              ? sanitizeHttpUrl(body.linkUrl)
              : undefined,
          imageInlineData,
        });
        res.json({ ok: true, suggestion });
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'AI 문구 생성 중 오류가 발생했습니다.';
        const status = msg.includes('GEMINI_API_KEY') ? 503 : 502;
        res.status(status).json({ error: msg });
      }
    }
  );

  app.post(
    '/api/admin/ads',
    express.json({ limit: '8mb' }),
    async (req, res) => {
      const user = await requireFirebaseUser(req, __dirname);
      if (!user || user.email !== ADMIN_EMAIL) {
        res.status(403).json({ error: '관리자 권한이 필요합니다.' });
        return;
      }

      const body = req.body as
        | {
            mediaType?: unknown;
            title?: unknown;
            advertiser?: unknown;
            description?: unknown;
            linkUrl?: unknown;
            ctaText?: unknown;
            tags?: unknown;
            active?: unknown;
            imageDataUrl?: unknown;
            externalImageUrl?: unknown;
            uploadedFileName?: unknown;
            uploadedPublicUrl?: unknown;
            uploadedMimeType?: unknown;
            uploadedSizeBytes?: unknown;
            youtubeUrl?: unknown;
            subtitlesVtt?: unknown;
            removeMedia?: unknown;
            removeImage?: unknown;
          }
        | undefined;

      const requestedType: AdMediaType =
        body?.mediaType === 'video' || body?.mediaType === 'youtube'
          ? body.mediaType
          : 'image';

      const title =
        typeof body?.title === 'string' ? body.title.trim().slice(0, 120) : '';
      const advertiser =
        typeof body?.advertiser === 'string'
          ? body.advertiser.trim().slice(0, 60)
          : '';
      const description =
        typeof body?.description === 'string'
          ? body.description.trim().slice(0, 240)
          : '';
      const ctaText =
        typeof body?.ctaText === 'string'
          ? body.ctaText.trim().slice(0, 32)
          : '';
      const tags = Array.isArray(body?.tags)
        ? body.tags
            .filter((t): t is string => typeof t === 'string')
            .map((t) => t.replace(/^#+/, '').trim().slice(0, 24))
            .filter(Boolean)
            .slice(0, 6)
        : undefined;
      const subtitlesVtt =
        typeof body?.subtitlesVtt === 'string'
          ? body.subtitlesVtt.trim().slice(0, 15000) || undefined
          : undefined;
      const active = body?.active !== false;

      let linkUrl: string | undefined;
      if (typeof body?.linkUrl === 'string' && body.linkUrl.trim()) {
        const validLink = sanitizeHttpUrl(body.linkUrl);
        if (!validLink) {
          res.status(400).json({
            error:
              '연결 링크는 https:// 또는 http:// 로 시작하는 유효한 주소여야 합니다.',
          });
          return;
        }
        linkUrl = validLink;
      }

      const existing = adStore.getAd();
      let imageUrl = existing?.imageUrl || '';
      let videoUrl = existing?.videoUrl;
      let youtubeId = existing?.youtubeId;
      let imageFileName = existing?.imageFileName;
      let mimeType = existing?.mimeType;
      let fileSizeBytes = existing?.fileSizeBytes;

      if (body?.removeMedia === true || body?.removeImage === true) {
        imageUrl = '';
        videoUrl = undefined;
        youtubeId = undefined;
        imageFileName = undefined;
        mimeType = undefined;
        fileSizeBytes = undefined;
      }

      if (requestedType === 'youtube') {
        const rawYt =
          typeof body?.youtubeUrl === 'string' ? body.youtubeUrl.trim() : '';
        const parsedId = extractYouTubeVideoId(rawYt);
        if (!parsedId) {
          res.status(400).json({
            error:
              '유효한 유튜브 영상 주소(youtube.com 또는 youtu.be)를 입력해 주세요.',
          });
          return;
        }
        youtubeId = parsedId;
        videoUrl = undefined;
        imageFileName = undefined;
        mimeType = 'video/youtube';
        fileSizeBytes = undefined;
        imageUrl = `https://i.ytimg.com/vi/${parsedId}/hqdefault.jpg`;
      } else if (
        typeof body?.uploadedFileName === 'string' &&
        body.uploadedFileName.trim()
      ) {
        const safeFile = body.uploadedFileName.trim();
        const resolved = adStore.resolveMediaFilePath(safeFile);
        if (!resolved) {
          res.status(400).json({
            error: '업로드된 미디어 파일을 찾을 수 없습니다. 다시 업로드해 주세요.',
          });
          return;
        }
        const publicUrl = `/api/ads/media/${safeFile}`;
        imageFileName = safeFile;
        mimeType = resolved.mimeType;
        fileSizeBytes = resolved.size;
        youtubeId = undefined;
        if (requestedType === 'video' || resolved.mimeType.startsWith('video/')) {
          videoUrl = publicUrl;
          imageUrl = '';
        } else {
          imageUrl = publicUrl;
          videoUrl = undefined;
        }
      } else if (typeof body?.imageDataUrl === 'string' && body.imageDataUrl.trim()) {
        try {
          const saved = adStore.saveUploadedImageFromDataUrl(
            body.imageDataUrl.trim()
          );
          imageUrl = saved.publicUrl;
          imageFileName = saved.fileName;
          mimeType = saved.mimeType;
          fileSizeBytes = saved.fileSizeBytes;
          videoUrl = undefined;
          youtubeId = undefined;
        } catch (err) {
          res.status(400).json({
            error:
              err instanceof Error
                ? err.message
                : '광고 이미지를 업로드하지 못했습니다.',
          });
          return;
        }
      } else if (
        typeof body?.externalImageUrl === 'string' &&
        body.externalImageUrl.trim()
      ) {
        const validImg = sanitizeHttpUrl(body.externalImageUrl);
        if (!validImg) {
          res.status(400).json({
            error: '외부 이미지 URL은 https:// 또는 http:// 주소여야 합니다.',
          });
          return;
        }
        const isExtVideo = /\.(mp4|m4v|webm|mov)$/i.test(new URL(validImg).pathname);
        if (requestedType === 'video' || isExtVideo) {
          videoUrl = validImg;
          imageUrl = '';
        } else {
          imageUrl = validImg;
          videoUrl = undefined;
        }
        imageFileName = undefined;
        youtubeId = undefined;
        mimeType = undefined;
        fileSizeBytes = undefined;
      }

      if (!imageUrl && !videoUrl && !youtubeId && !title) {
        res.status(400).json({
          error: '동영상/유튜브/배너 이미지 또는 광고 제목을 입력해 주세요.',
        });
        return;
      }

      const finalMediaType: AdMediaType = youtubeId
        ? 'youtube'
        : videoUrl
          ? 'video'
          : 'image';

      try {
        const savedAd = adStore.upsertAd({
          id: existing?.id || `ad-${Date.now()}`,
          mediaType: finalMediaType,
          title: title || advertiser || '스폰서 콘텐츠',
          advertiser: advertiser || 'SPONSOR',
          description,
          imageUrl,
          videoUrl,
          youtubeId,
          imageFileName,
          mimeType,
          fileSizeBytes,
          linkUrl,
          ctaText: ctaText || '자세히 보기',
          tags,
          subtitlesVtt:
            body?.removeMedia === true
              ? undefined
              : subtitlesVtt ?? existing?.subtitlesVtt,
          active,
          updatedAt: new Date().toISOString(),
        });
        res.json({ ok: true, ad: savedAd });
      } catch (err) {
        res.status(500).json({
          error:
            err instanceof Error
              ? err.message
              : '광고 설정을 저장하지 못했습니다.',
        });
      }
    }
  );

  app.use(express.json({ limit: '64kb' }));
  const translateRateBuckets = new Map<string, { count: number; resetAt: number }>();

  app.get('/api/news', async (req, res) => {
    try {
      const forceRefresh = req.query.refresh === '1';
      const data = await loadLiveNews(forceRefresh);
      res.setHeader('Cache-Control', 'public, max-age=60');
      res.json({
        articles: data.articles,
        updatedAt: new Date(data.fetchedAt).toISOString(),
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : '뉴스 데이터를 가져오는 중 오류가 발생했습니다.';
      res.status(502).json({ error: message });
    }
  });

  app.get('/api/markets', async (req, res) => {
    try {
      const forceRefresh = req.query.refresh === '1';
      const data = await loadLiveMarkets(forceRefresh);
      res.setHeader('Cache-Control', 'public, max-age=30');
      res.json(data);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : '증시 지수 데이터를 가져오는 중 오류가 발생했습니다.';
      res.status(502).json({ error: message });
    }
  });

  app.get('/api/ads', (_req, res) => {
    const activeAd = adStore.getActiveAd();
    res.setHeader('Cache-Control', 'no-store');
    if (!activeAd) {
      res.json({ ad: null });
      return;
    }
    res.json({
      ad: {
        id: activeAd.id,
        mediaType: activeAd.mediaType,
        title: activeAd.title,
        advertiser: activeAd.advertiser,
        description: activeAd.description,
        imageUrl: activeAd.imageUrl,
        videoUrl: activeAd.videoUrl,
        youtubeId: activeAd.youtubeId,
        mimeType: activeAd.mimeType,
        fileSizeBytes: activeAd.fileSizeBytes,
        linkUrl: activeAd.linkUrl,
        ctaText: activeAd.ctaText,
        tags: activeAd.tags,
        subtitlesVtt: activeAd.subtitlesVtt,
        active: activeAd.active,
        updatedAt: activeAd.updatedAt,
      },
    });
  });

  app.get('/api/ads/media/:filename', (req, res) => {
    const media = adStore.resolveMediaFilePath(req.params.filename || '');
    if (!media) {
      res.status(404).json({ error: '미디어 파일을 찾을 수 없습니다.' });
      return;
    }

    const MAX_STREAM_CHUNK_BYTES = 2 * 1024 * 1024; // Keep each 206 chunk well under Cloud Run 32MiB limit

    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Content-Type', media.mimeType);

    if (req.method === 'HEAD') {
      res.setHeader('Content-Length', String(media.size));
      res.status(200).end();
      return;
    }

    const rangeHeader = req.headers.range;
    if (rangeHeader && media.mimeType.startsWith('video/')) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
      if (!match || (!match[1] && !match[2])) {
        res.status(416).setHeader('Content-Range', `bytes */${media.size}`).end();
        return;
      }

      let start = 0;
      let requestedEnd = media.size - 1;

      if (!match[1] && match[2]) {
        const suffixLen = Number.parseInt(match[2], 10);
        if (!Number.isFinite(suffixLen) || suffixLen <= 0) {
          res.status(416).setHeader('Content-Range', `bytes */${media.size}`).end();
          return;
        }
        start = Math.max(0, media.size - suffixLen);
        requestedEnd = media.size - 1;
      } else {
        start = Number.parseInt(match[1], 10);
        requestedEnd = match[2]
          ? Math.min(Number.parseInt(match[2], 10), media.size - 1)
          : media.size - 1;
      }

      if (
        !Number.isFinite(start) ||
        !Number.isFinite(requestedEnd) ||
        start < 0 ||
        start >= media.size ||
        requestedEnd < start
      ) {
        res.status(416).setHeader('Content-Range', `bytes */${media.size}`).end();
        return;
      }

      const end = Math.min(requestedEnd, start + MAX_STREAM_CHUNK_BYTES - 1);
      const chunkSize = end - start + 1;
      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${media.size}`);
      res.setHeader('Content-Length', String(chunkSize));

      const stream = fs.createReadStream(media.filePath, { start, end });
      res.on('close', () => {
        stream.destroy();
      });
      stream.on('error', () => {
        if (!res.headersSent) {
          res.status(500).end();
        } else {
          res.end();
        }
      });
      stream.pipe(res);
      return;
    }

    if (!media.mimeType.startsWith('video/') || media.size <= MAX_STREAM_CHUNK_BYTES * 8) {
      res.setHeader('Content-Length', String(media.size));
    }
    const stream = fs.createReadStream(media.filePath);
    res.on('close', () => {
      stream.destroy();
    });
    stream.on('error', () => {
      if (!res.headersSent) {
        res.status(500).end();
      } else {
        res.end();
      }
    });
    stream.pipe(res);
  });

  app.get('/api/admin/ads', async (req, res) => {
    const user = await requireFirebaseUser(req, __dirname);
    if (!user || user.email !== ADMIN_EMAIL) {
      res.status(403).json({ error: '관리자 권한이 필요합니다.' });
      return;
    }
    res.json({ ad: adStore.getAd() });
  });

  app.get('/api/admin/ads/youtube-meta', async (req, res) => {
    const user = await requireFirebaseUser(req, __dirname);
    if (!user || user.email !== ADMIN_EMAIL) {
      res.status(403).json({ error: '관리자 권한이 필요합니다.' });
      return;
    }

    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    const youtubeId = extractYouTubeVideoId(rawUrl);
    if (!youtubeId) {
      res.status(400).json({
        error: '유효한 유튜브 영상 URL을 입력해 주세요.',
      });
      return;
    }

    const canonicalUrl = `https://www.youtube.com/watch?v=${youtubeId}`;
    const fallbackThumb = `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`;

    try {
      const oembedRes = await fetch(
        `https://www.youtube.com/oembed?url=${encodeURIComponent(canonicalUrl)}&format=json`,
        { signal: AbortSignal.timeout(4500) }
      );
      if (!oembedRes.ok) {
        res.json({
          youtubeId,
          title: '',
          authorName: '',
          thumbnailUrl: fallbackThumb,
        });
        return;
      }
      const data = (await oembedRes.json()) as {
        title?: string;
        author_name?: string;
        thumbnail_url?: string;
      };
      res.json({
        youtubeId,
        title: typeof data.title === 'string' ? data.title : '',
        authorName: typeof data.author_name === 'string' ? data.author_name : '',
        thumbnailUrl:
          sanitizeHttpUrl(data.thumbnail_url) || fallbackThumb,
      });
    } catch {
      res.json({
        youtubeId,
        title: '',
        authorName: '',
        thumbnailUrl: fallbackThumb,
      });
    }
  });

  app.post('/api/admin/ads/ai-subtitles', async (req, res) => {
    const user = await requireFirebaseUser(req, __dirname);
    if (!user || user.email !== ADMIN_EMAIL) {
      res.status(403).json({ error: '관리자 권한이 필요합니다.' });
      return;
    }

    const body = req.body as
      | {
          uploadedFileName?: unknown;
          title?: unknown;
          description?: unknown;
        }
      | undefined;

    const targetFile =
      (typeof body?.uploadedFileName === 'string' && body.uploadedFileName.trim()) ||
      adStore.getAd()?.imageFileName ||
      '';

    if (!targetFile) {
      res.status(400).json({
        error: '음성 자막을 추출할 업로드 동영상 파일이 없습니다. 동영상 파일을 업로드한 뒤 다시 시도해 주세요.',
      });
      return;
    }

    const audio = adStore.extractVideoAudioForAi(targetFile);
    if (!audio) {
      res.status(400).json({
        error: '동영상에서 오디오 트랙을 추출하지 못했습니다. MP4·WebM·MOV 파일인지 확인하거나 아래 자막 입력란에 직접 입력해 주세요.',
      });
      return;
    }

    try {
      const subtitlesVtt = await transcribeAdVideoToVttWithAi({
        audioBase64: audio.base64Data,
        mimeType: audio.mimeType,
        title: typeof body?.title === 'string' ? body.title.trim().slice(0, 120) : undefined,
        description:
          typeof body?.description === 'string'
            ? body.description.trim().slice(0, 240)
            : undefined,
      });
      res.json({ ok: true, subtitlesVtt });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'AI 영상 자막 추출 중 오류가 발생했습니다.';
      const status = msg.includes('GEMINI_API_KEY')
        ? 503
        : msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')
          ? 429
          : 502;
      res.status(status).json({ error: msg });
    }
  });

  app.post('/api/ads/translate-subtitles', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    const now = Date.now();
    const bucketKey = `adsub:${clientIp}`;
    const bucket = translateRateBuckets.get(bucketKey);
    if (!bucket || now > bucket.resetAt) {
      translateRateBuckets.set(bucketKey, { count: 1, resetAt: now + 60_000 });
    } else if (bucket.count >= 45) {
      res.status(429).json({
        error: '자막 번역 요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.',
      });
      return;
    } else {
      bucket.count += 1;
    }

    const body = req.body as
      | {
          adId?: unknown;
          targetLang?: unknown;
          title?: unknown;
          advertiser?: unknown;
          description?: unknown;
          ctaText?: unknown;
          tags?: unknown;
          cues?: unknown;
        }
      | undefined;

    const rawLang =
      typeof body?.targetLang === 'string' ? body.targetLang.trim().toLowerCase() : 'en';
    const targetLang =
      rawLang === 'ko' || ALLOWED_TARGET_LANGUAGES.has(rawLang) ? rawLang : 'en';

    const adId =
      typeof body?.adId === 'string' && body.adId.trim()
        ? body.adId.trim().slice(0, 80)
        : 'site_ad_main';
    const title =
      typeof body?.title === 'string' ? body.title.trim().slice(0, 160) : '';
    const advertiser =
      typeof body?.advertiser === 'string' ? body.advertiser.trim().slice(0, 80) : '';
    const description =
      typeof body?.description === 'string' ? body.description.trim().slice(0, 400) : '';
    const ctaText =
      typeof body?.ctaText === 'string' ? body.ctaText.trim().slice(0, 48) : '';
    const tags = Array.isArray(body?.tags)
      ? body.tags
          .filter((t): t is string => typeof t === 'string')
          .map((t) => t.replace(/^#+/, '').trim().slice(0, 30))
          .filter(Boolean)
          .slice(0, 6)
      : [];
    const cues = Array.isArray(body?.cues)
      ? body.cues
          .map((item) => {
            if (!item || typeof item !== 'object') return null;
            const rec = item as Record<string, unknown>;
            const index = typeof rec.index === 'number' ? Math.trunc(rec.index) : -1;
            const text = typeof rec.text === 'string' ? rec.text.trim().slice(0, 300) : '';
            return index >= 0 && text ? { index, text } : null;
          })
          .filter((item): item is { index: number; text: string } => item !== null)
          .slice(0, 80)
      : [];

    if (!title && !description && cues.length === 0) {
      res.status(400).json({ error: '번역할 스폰서 자막 또는 설명 내용이 없습니다.' });
      return;
    }

    try {
      const translated = await translateSponsorAdWithAi({
        adId,
        targetLang,
        title,
        advertiser,
        description,
        ctaText,
        tags,
        cues,
      });
      res.json({ ok: true, translated });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : '스폰서 자막 번역 중 오류가 발생했습니다.';
      const status = msg.includes('GEMINI_API_KEY')
        ? 503
        : msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')
          ? 429
          : 502;
      res.status(status).json({ error: msg });
    }
  });

  app.post('/api/ads/narration-tts', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    const now = Date.now();
    const bucketKey = `adtts:${clientIp}`;
    const bucket = translateRateBuckets.get(bucketKey);
    if (!bucket || now > bucket.resetAt) {
      translateRateBuckets.set(bucketKey, { count: 1, resetAt: now + 60_000 });
    } else if (bucket.count >= 20) {
      res.status(429).json({
        error: '내레이션 음성 요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.',
      });
      return;
    } else {
      bucket.count += 1;
    }

    const body = req.body as
      | { segments?: unknown; lang?: unknown }
      | undefined;

    const rawLang =
      typeof body?.lang === 'string' ? body.lang.trim().toLowerCase() : 'ko';
    const lang =
      rawLang === 'ko' || ALLOWED_TARGET_LANGUAGES.has(rawLang) ? rawLang : 'ko';

    const segments = Array.isArray(body?.segments)
      ? body.segments
          .map((item, idx) => {
            if (!item || typeof item !== 'object') return null;
            const rec = item as Record<string, unknown>;
            const id =
              typeof rec.id === 'string' && rec.id.trim()
                ? rec.id.trim().slice(0, 32)
                : `nar-${idx}`;
            const text =
              typeof rec.text === 'string' ? rec.text.trim().slice(0, 320) : '';
            return text ? { id, text } : null;
          })
          .filter((item): item is { id: string; text: string } => item !== null)
          .slice(0, 6)
      : [];

    if (segments.length === 0) {
      res.status(400).json({ error: '음성으로 재생할 내레이션 자막 문장이 없습니다.' });
      return;
    }

    try {
      const audioSegments = await generateNewsVideoTtsWithAi({
        segments,
        voiceName: 'Kore',
        lang,
      });
      res.json({ ok: true, segments: audioSegments });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : '내레이션 음성 생성 중 오류가 발생했습니다.';
      const status = msg.includes('GEMINI_API_KEY')
        ? 503
        : msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')
          ? 429
          : 502;
      res.status(status).json({ error: msg });
    }
  });

  app.delete('/api/admin/ads', async (req, res) => {
    const user = await requireFirebaseUser(req, __dirname);
    if (!user || user.email !== ADMIN_EMAIL) {
      res.status(403).json({ error: '관리자 권한이 필요합니다.' });
      return;
    }
    adStore.deleteAd();
    res.json({ ok: true });
  });

  app.post('/api/ai/article-brief', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    const now = Date.now();
    const bucket = translateRateBuckets.get(`brief:${clientIp}`);
    if (!bucket || now > bucket.resetAt) {
      translateRateBuckets.set(`brief:${clientIp}`, {
        count: 1,
        resetAt: now + 60_000,
      });
    } else if (bucket.count >= 30) {
      res.status(429).json({
        error: 'AI 요약 요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.',
      });
      return;
    } else {
      bucket.count += 1;
    }

    const body = req.body as
      | {
          id?: unknown;
          targetLang?: unknown;
          title?: unknown;
          summary?: unknown;
          category?: unknown;
          press?: unknown;
          content?: unknown;
        }
      | undefined;

    const id = typeof body?.id === 'string' ? body.id.trim().slice(0, 64) : '';
    const title =
      typeof body?.title === 'string' ? body.title.trim().slice(0, 300) : '';
    const summary =
      typeof body?.summary === 'string'
        ? body.summary.trim().slice(0, 600)
        : '';
    const category =
      typeof body?.category === 'string'
        ? body.category.trim().slice(0, 40)
        : '뉴스';
    const press =
      typeof body?.press === 'string'
        ? body.press.trim().slice(0, 60)
        : '언론사';
    const rawLang =
      typeof body?.targetLang === 'string'
        ? body.targetLang.trim().toLowerCase()
        : 'ko';
    const targetLang =
      rawLang === 'ko' || ALLOWED_TARGET_LANGUAGES.has(rawLang)
        ? rawLang
        : 'ko';
    const content = Array.isArray(body?.content)
      ? body.content
          .filter((line): line is string => typeof line === 'string')
          .slice(0, 6)
          .map((line) => line.trim().slice(0, 1000))
      : [];

    if (!id || !title) {
      res.status(400).json({ error: '요약할 기사 정보가 필요합니다.' });
      return;
    }

    try {
      const brief = await generateArticleBriefWithAi({
        id,
        targetLang,
        title,
        summary,
        category,
        press,
        content,
      });
      res.json({ ok: true, brief });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'AI 기사 요약을 생성하는 중 오류가 발생했습니다.';
      const status = msg.includes('GEMINI_API_KEY') ? 503 : 502;
      res.status(status).json({ error: msg });
    }
  });

  app.get('/api/ai/live-brief', async (req, res) => {
    const rawCategory =
      typeof req.query.category === 'string' ? req.query.category.trim() : '전체';
    const validCategories = new Set(['전체', '정치', '경제', 'IT/과학', '사회']);
    const category = validCategories.has(rawCategory) ? rawCategory : '전체';

    const rawLang =
      typeof req.query.lang === 'string' ? req.query.lang.trim().toLowerCase() : 'ko';
    const targetLang =
      rawLang === 'ko' || ALLOWED_TARGET_LANGUAGES.has(rawLang) ? rawLang : 'ko';

    const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';

    if (forceRefresh) {
      const clientIp = req.ip || 'unknown';
      const now = Date.now();
      const bucketKey = `livebrief:${clientIp}`;
      const bucket = translateRateBuckets.get(bucketKey);
      if (!bucket || now > bucket.resetAt) {
        translateRateBuckets.set(bucketKey, { count: 1, resetAt: now + 60_000 });
      } else if (bucket.count >= 30) {
        res.status(429).json({
          error: '실시간 브리핑 새로고침 요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.',
        });
        return;
      } else {
        bucket.count += 1;
      }
    }

    try {
      let liveData = await loadLiveNews(forceRefresh);
      let scoped =
        category === '전체'
          ? liveData.articles
          : liveData.articles.filter((a) => a.category === category);

      if (scoped.length === 0 && !forceRefresh) {
        liveData = await loadLiveNews(true);
        scoped =
          category === '전체'
            ? liveData.articles
            : liveData.articles.filter((a) => a.category === category);
      }

      const headlines = scoped.map((a) => ({
        category: a.category,
        press: a.press,
        title: a.title,
      }));

      const brief = await generateLiveThreeLineSummaryWithAi({
        category,
        targetLang,
        headlines,
        forceRefresh,
      });

      res.setHeader('Cache-Control', 'no-store');
      res.json({
        ok: true,
        category,
        lang: targetLang,
        articleCount: headlines.length,
        ...brief,
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : '실시간 AI 브리핑을 불러오는 중 오류가 발생했습니다.';
      const status = msg.includes('GEMINI_API_KEY')
        ? 503
        : msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')
          ? 429
          : 502;
      res.status(status).json({ error: msg });
    }
  });

  app.get('/api/ai/search-quota', async (req, res) => {
    const { tier, subjectKey } = await resolveAiSearchAccess(req);
    const quota = aiSearchQuotaStore.getStatus(tier, subjectKey);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, quota });
  });

  app.post('/api/ai/search', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    const now = Date.now();
    const bucketKey = `aisearch:${clientIp}`;
    const bucket = translateRateBuckets.get(bucketKey);
    if (!bucket || now > bucket.resetAt) {
      translateRateBuckets.set(bucketKey, { count: 1, resetAt: now + 60_000 });
    } else if (bucket.count >= 25) {
      res.status(429).json({
        error: 'AI 검색 요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.',
      });
      return;
    } else {
      bucket.count += 1;
    }

    const body = req.body as
      | {
          query?: unknown;
          lang?: unknown;
          category?: unknown;
        }
      | undefined;

    const query =
      typeof body?.query === 'string' ? body.query.trim().slice(0, 160) : '';
    if (!query) {
      res.status(400).json({ error: '검색어를 입력해 주세요.' });
      return;
    }

    const rawLang =
      typeof body?.lang === 'string' ? body.lang.trim().toLowerCase() : 'ko';
    const targetLang =
      rawLang === 'ko' || ALLOWED_TARGET_LANGUAGES.has(rawLang)
        ? rawLang
        : 'ko';

    const rawCategory =
      typeof body?.category === 'string' ? body.category.trim() : '전체';
    const validCategories = new Set(['전체', '정치', '경제', 'IT/과학', '사회']);
    const category = validCategories.has(rawCategory) ? rawCategory : '전체';

    try {
      const { tier, subjectKey } = await resolveAiSearchAccess(req);

      let headlines: Array<{
        id: string;
        category: string;
        press: string;
        title: string;
      }> = [];
      try {
        const liveData = await loadLiveNews(false);
        const scoped =
          category === '전체'
            ? liveData.articles
            : liveData.articles.filter((a) => a.category === category);
        const pool = scoped.length > 0 ? scoped : liveData.articles;
        headlines = pool.slice(0, 20).map((a) => ({
          id: a.id,
          category: a.category,
          press: a.press,
          title: a.title,
        }));
      } catch {
        // Proceed with Google Search grounding even if live RSS feed cache is unavailable
      }

      const searchInput = {
        query,
        targetLang,
        headlines,
      };

      const cachedResult = peekAiSearchCache(searchInput);
      if (cachedResult) {
        const quota = aiSearchQuotaStore.getStatus(tier, subjectKey);
        res.setHeader('Cache-Control', 'no-store');
        res.json({ ok: true, result: cachedResult, quota });
        return;
      }

      const currentQuota = aiSearchQuotaStore.getStatus(tier, subjectKey);
      if (
        currentQuota.tier === 'free' &&
        (currentQuota.remainingToday ?? 0) <= 0
      ) {
        res.status(429).json({
          code: 'DAILY_QUOTA_EXCEEDED',
          quota: currentQuota,
          error:
            targetLang === 'ko'
              ? `오늘 무료 AI 검색 한도(${FREE_DAILY_AI_SEARCH_LIMIT}회)를 모두 사용했습니다. 기본 언론사·뉴스 검색은 계속 무제한 무료이며, Pro 멤버십 이용 시 AI 검색을 무제한 사용할 수 있습니다.`
              : `You have reached today's free AI search limit (${FREE_DAILY_AI_SEARCH_LIMIT}/day). Standard press and news search remains free and unlimited, or upgrade to Pro for unlimited AI search.`,
        });
        return;
      }

      const result = await searchWithAi(searchInput);
      const updatedQuota = result.cacheHit
        ? aiSearchQuotaStore.getStatus(tier, subjectKey)
        : aiSearchQuotaStore.consume(tier, subjectKey);

      res.setHeader('Cache-Control', 'no-store');
      res.json({ ok: true, result, quota: updatedQuota });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'AI 스마트 검색 중 오류가 발생했습니다.';
      const status = msg.includes('GEMINI_API_KEY')
        ? 503
        : msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')
          ? 429
          : 502;
      res.status(status).json({ error: msg });
    }
  });

  app.post('/api/ai/news-video-tts', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    const now = Date.now();
    const bucketKey = `videotts:${clientIp}`;
    const bucket = translateRateBuckets.get(bucketKey);
    if (!bucket || now > bucket.resetAt) {
      translateRateBuckets.set(bucketKey, { count: 1, resetAt: now + 60_000 });
    } else if (bucket.count >= 12) {
      res.status(429).json({
        error: 'AI 앵커 음성 생성 요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.',
      });
      return;
    } else {
      bucket.count += 1;
    }

    const body = req.body as
      | {
          segments?: unknown;
          voiceName?: unknown;
          lang?: unknown;
        }
      | undefined;

    const rawVoice =
      typeof body?.voiceName === 'string' ? body.voiceName.trim() : 'Kore';
    const voiceName: NewsAnchorVoiceName = ALLOWED_ANCHOR_VOICES.has(
      rawVoice as NewsAnchorVoiceName
    )
      ? (rawVoice as NewsAnchorVoiceName)
      : 'Kore';

    const rawLang =
      typeof body?.lang === 'string' ? body.lang.trim().toLowerCase() : 'ko';
    const lang =
      rawLang === 'ko' || ALLOWED_TARGET_LANGUAGES.has(rawLang) ? rawLang : 'ko';

    const segments = Array.isArray(body?.segments)
      ? body.segments
          .map((item, idx) => {
            if (!item || typeof item !== 'object') return null;
            const rec = item as Record<string, unknown>;
            const id =
              typeof rec.id === 'string' && rec.id.trim()
                ? rec.id.trim().slice(0, 32)
                : `seg-${idx}`;
            const text =
              typeof rec.text === 'string' ? rec.text.trim().slice(0, 320) : '';
            return text ? { id, text } : null;
          })
          .filter((item): item is { id: string; text: string } => item !== null)
          .slice(0, 6)
      : [];

    if (segments.length === 0) {
      res.status(400).json({ error: '음성으로 생성할 3줄 요약 대본이 필요합니다.' });
      return;
    }

    try {
      const audioSegments = await generateNewsVideoTtsWithAi({
        segments,
        voiceName,
        lang,
      });
      res.json({
        ok: true,
        voiceName,
        segments: audioSegments,
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'AI 아나운서 음성 생성 중 오류가 발생했습니다.';
      const status = msg.includes('GEMINI_API_KEY') ? 503 : 502;
      res.status(status).json({ error: msg });
    }
  });

  app.post('/api/translate', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    const now = Date.now();
    if (translateRateBuckets.size > 500) {
      for (const [key, entry] of translateRateBuckets.entries()) {
        if (now > entry.resetAt) {
          translateRateBuckets.delete(key);
        }
      }
    }
    const bucket = translateRateBuckets.get(clientIp);
    if (!bucket || now > bucket.resetAt) {
      translateRateBuckets.set(clientIp, { count: 1, resetAt: now + 60_000 });
    } else if (bucket.count >= 60) {
      res.status(429).json({
        error: '번역 요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.',
      });
      return;
    } else {
      bucket.count += 1;
    }

    const body = req.body as
      | { targetLang?: unknown; items?: unknown }
      | undefined;
    const rawLang =
      typeof body?.targetLang === 'string' ? body.targetLang.trim().toLowerCase() : '';
    if (!ALLOWED_TARGET_LANGUAGES.has(rawLang)) {
      res.status(400).json({ error: '지원하지 않는 번역 언어입니다.' });
      return;
    }

    if (!Array.isArray(body?.items) || body.items.length === 0 || body.items.length > 18) {
      res.status(400).json({ error: '번역할 기사 항목(1~18건)이 필요합니다.' });
      return;
    }

    const sanitizedItems: TranslateArticleInput[] = [];
    for (const raw of body.items) {
      if (!raw || typeof raw !== 'object') continue;
      const item = raw as Record<string, unknown>;
      const id = typeof item.id === 'string' ? item.id.trim().slice(0, 64) : '';
      const title = typeof item.title === 'string' ? item.title.trim().slice(0, 300) : '';
      const summary =
        typeof item.summary === 'string' ? item.summary.trim().slice(0, 600) : '';
      const press =
        typeof item.press === 'string' ? item.press.trim().slice(0, 60) : undefined;
      const reporter =
        typeof item.reporter === 'string' ? item.reporter.trim().slice(0, 80) : undefined;
      const content = Array.isArray(item.content)
        ? item.content
            .filter((line): line is string => typeof line === 'string')
            .slice(0, 6)
            .map((line) => line.trim().slice(0, 1000))
        : undefined;

      if (id && title) {
        sanitizedItems.push({ id, title, summary, press, reporter, content });
      }
    }

    if (sanitizedItems.length === 0) {
      res.status(400).json({ error: '유효한 번역 대상 기사가 없습니다.' });
      return;
    }

    try {
      const translations = await translateNewsBatch({
        targetLang: rawLang as TargetLanguage,
        items: sanitizedItems,
      });
      res.json({ targetLang: rawLang, translations });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '번역 중 오류가 발생했습니다.';
      const status = msg.includes('GEMINI_API_KEY') ? 503 : 502;
      res.status(status).json({ error: msg });
    }
  });

  app.get('/api/membership', async (req, res) => {
    const user = await requireFirebaseUser(req, __dirname);
    if (!user) {
      res.status(401).json({ error: '로그인이 필요합니다.' });
      return;
    }

    const record = membershipStore.get(user.uid);
    const usdKrwRate = await getLatestUsdKrwRate().catch(() => null);
    const proPriceKrw = computeProMembershipPriceKrw(usdKrwRate);
    res.json({
      plan: record?.plan ?? 'free',
      status: record?.status ?? 'inactive',
      source: record?.source ?? null,
      currentPeriodEnd: record?.currentPeriodEnd ?? null,
      latestReceiptUrl: record?.latestReceiptUrl ?? null,
      latestInvoiceId: record?.latestInvoiceId ?? null,
      hasBillingPortal: Boolean(record?.stripeCustomerId && isStripeConfigured()),
      tossConfigured: isTossConfigured(),
      stripeConfigured: isStripeConfigured(),
      isAdmin: user.email === ADMIN_EMAIL,
      proPriceUsd: PRO_MEMBERSHIP_PRICE_USD,
      proPriceKrw,
      usdKrwRate: usdKrwRate ?? PRO_MEMBERSHIP_FALLBACK_USD_KRW,
    });
  });

  app.post('/api/billing/toss/prepare', async (req, res) => {
    const user = await requireFirebaseUser(req, __dirname);
    if (!user) {
      res.status(401).json({ error: '멤버십 결제를 위해 로그인이 필요합니다.' });
      return;
    }

    if (!isTossConfigured()) {
      res.status(503).json({
        error:
          '토스페이먼츠 키(TOSS_CLIENT_KEY, TOSS_SECRET_KEY)가 아직 설정되지 않았습니다. Settings → Secrets에 등록해 주세요.',
      });
      return;
    }

    const usdKrwRate = await getLatestUsdKrwRate().catch(() => null);
    const resolvedKrwAmount = computeProMembershipPriceKrw(usdKrwRate);
    const orderId = generateTossOrderId();
    const nowIso = new Date().toISOString();
    tossOrderStore.upsert({
      orderId,
      uid: user.uid,
      email: user.email,
      amount: resolvedKrwAmount,
      orderName: PRO_MEMBERSHIP_ORDER_NAME,
      status: 'pending',
      createdAt: nowIso,
      updatedAt: nowIso,
    });

    res.json({
      clientKey: getTossClientKey(),
      customerKey: buildTossCustomerKey(user.uid),
      orderId,
      orderName: PRO_MEMBERSHIP_ORDER_NAME,
      amount: resolvedKrwAmount,
      priceUsd: PRO_MEMBERSHIP_PRICE_USD,
      usdKrwRate: usdKrwRate ?? PRO_MEMBERSHIP_FALLBACK_USD_KRW,
      customerEmail: user.email,
      customerName: user.name || user.email.split('@')[0] || 'H뉴스차트 회원',
    });
  });

  app.post('/api/billing/toss/confirm', async (req, res) => {
    const user = await requireFirebaseUser(req, __dirname);
    if (!user) {
      res.status(401).json({ error: '로그인이 필요합니다.' });
      return;
    }

    if (!isTossConfigured()) {
      res.status(503).json({ error: '토스페이먼츠 설정이 완료되지 않았습니다.' });
      return;
    }

    const body = req.body as
      | { paymentKey?: unknown; orderId?: unknown; amount?: unknown }
      | undefined;
    const paymentKey =
      typeof body?.paymentKey === 'string' ? body.paymentKey.trim() : '';
    const orderId =
      typeof body?.orderId === 'string' ? body.orderId.trim() : '';
    const rawAmount =
      typeof body?.amount === 'number'
        ? body.amount
        : typeof body?.amount === 'string'
          ? Number(body.amount)
          : Number.NaN;

    if (
      !/^[a-zA-Z0-9_-]{10,200}$/.test(paymentKey) ||
      !/^[a-zA-Z0-9_-]{6,64}$/.test(orderId) ||
      !Number.isFinite(rawAmount)
    ) {
      res.status(400).json({ error: '유효하지 않은 토스페이먼츠 결제 승인 요청입니다.' });
      return;
    }

    const order = tossOrderStore.get(orderId);
    if (!order) {
      res.status(404).json({ error: '주문 기록을 찾을 수 없습니다.' });
      return;
    }
    if (order.uid !== user.uid) {
      res.status(403).json({ error: '본인의 주문만 결제 승인할 수 있습니다.' });
      return;
    }
    if (order.status === 'confirmed') {
      const existing = membershipStore.get(user.uid);
      res.json({ ok: true, membership: existing });
      return;
    }
    if (rawAmount !== order.amount) {
      res.status(400).json({ error: '결제 금액이 주문 금액과 일치하지 않습니다.' });
      return;
    }

    try {
      const confirmed = await confirmTossPayment({
        paymentKey,
        orderId: order.orderId,
        amount: order.amount,
      });

      if (
        confirmed.status !== 'DONE' ||
        confirmed.totalAmount !== order.amount ||
        confirmed.orderId !== order.orderId
      ) {
        tossOrderStore.upsert({
          ...order,
          status: 'failed',
          updatedAt: new Date().toISOString(),
        });
        res.status(400).json({ error: '결제가 최종 완료 상태가 아닙니다.' });
        return;
      }

      const nowMs = Date.now();
      const periodEnd = new Date(nowMs + 30 * 24 * 60 * 60 * 1000).toISOString();
      const nowIso = new Date(nowMs).toISOString();

      tossOrderStore.upsert({
        ...order,
        status: 'confirmed',
        paymentKey: confirmed.paymentKey,
        updatedAt: nowIso,
      });

      const existing = membershipStore.get(user.uid);
      const receiptUrl =
        typeof confirmed.receipt?.url === 'string' &&
        /^https:\/\//i.test(confirmed.receipt.url)
          ? confirmed.receipt.url
          : undefined;
      let invoice = invoiceStore.findByOrderId(confirmed.orderId);
      if (!invoice) {
        invoice = invoiceStore.create({
          uid: user.uid,
          email: user.email,
          customerName: user.name || user.email.split('@')[0] || 'H뉴스차트 회원',
          itemName: order.orderName || PRO_MEMBERSHIP_ORDER_NAME,
          source: 'toss',
          paymentMethod: confirmed.method
            ? `토스페이먼츠 (${confirmed.method})`
            : '토스페이먼츠 (카드 · 간편결제)',
          currency: 'KRW',
          amountUsd: PRO_MEMBERSHIP_PRICE_USD,
          amountKrw: confirmed.totalAmount,
          orderId: confirmed.orderId,
          paymentKey: confirmed.paymentKey,
          receiptUrl,
          periodStart: nowIso,
          periodEnd,
          issuedAt: confirmed.approvedAt || nowIso,
          status: 'paid',
          note: '간이과세자 영수증 · 신용카드 매출전표 대체',
          createdBy: 'system',
        });
      }

      const updated = {
        uid: user.uid,
        email: user.email,
        plan: 'pro' as const,
        status: 'active' as const,
        source: 'toss' as const,
        tossOrderId: confirmed.orderId,
        tossPaymentKey: confirmed.paymentKey,
        latestReceiptUrl: receiptUrl ?? existing?.latestReceiptUrl,
        latestInvoiceId: invoice.id,
        stripeCustomerId: existing?.stripeCustomerId,
        stripeSubscriptionId: existing?.stripeSubscriptionId,
        currentPeriodEnd: periodEnd,
        updatedAt: nowIso,
      };
      membershipStore.upsert(updated);
      res.json({ ok: true, membership: updated, invoice });
    } catch (err) {
      tossOrderStore.upsert({
        ...order,
        status: 'failed',
        updatedAt: new Date().toISOString(),
      });
      res.status(502).json({
        error:
          err instanceof Error
            ? err.message
            : '토스페이먼츠 결제 승인 처리 중 오류가 발생했습니다.',
      });
    }
  });

  app.post('/api/billing/create-checkout-session', async (req, res) => {
    const user = await requireFirebaseUser(req, __dirname);
    if (!user) {
      res.status(401).json({ error: '멤버십 결제를 위해 로그인이 필요합니다.' });
      return;
    }

    if (!isStripeConfigured()) {
      res.status(503).json({
        error:
          '결제 게이트웨이(STRIPE_SECRET_KEY, STRIPE_PRICE_ID_PRO)가 아직 설정되지 않았습니다. Settings → Secrets에 등록해 주세요.',
      });
      return;
    }

    try {
      const session = await createStripeCheckoutSession({
        uid: user.uid,
        email: user.email,
        baseUrl: resolveSafeBaseUrl(req),
      });
      res.json({ url: session.url, sessionId: session.id });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : '결제 세션을 생성하지 못했습니다.',
      });
    }
  });

  app.post('/api/billing/verify-session', async (req, res) => {
    const user = await requireFirebaseUser(req, __dirname);
    if (!user) {
      res.status(401).json({ error: '로그인이 필요합니다.' });
      return;
    }

    const body = req.body as { sessionId?: unknown } | undefined;
    const sessionId = typeof body?.sessionId === 'string' ? body.sessionId.trim() : '';
    if (!sessionId) {
      res.status(400).json({ error: '결제 세션 ID가 필요합니다.' });
      return;
    }

    try {
      const session = await fetchStripeCheckoutSession(sessionId);
      const ownerUid = session.client_reference_id || session.metadata?.uid;
      if (ownerUid !== user.uid) {
        res.status(403).json({ error: '본인의 결제 세션만 확인할 수 있습니다.' });
        return;
      }

      const paid = session.payment_status === 'paid' || session.status === 'complete';
      if (!paid) {
        res.status(400).json({ error: '결제가 아직 완료되지 않았습니다.' });
        return;
      }

      const customerId =
        typeof session.customer === 'string'
          ? session.customer
          : session.customer?.id;
      const subscriptionObj =
        session.subscription && typeof session.subscription === 'object'
          ? session.subscription
          : null;
      const subscriptionId =
        typeof session.subscription === 'string'
          ? session.subscription
          : subscriptionObj?.id;
      const periodEnd =
        typeof subscriptionObj?.current_period_end === 'number'
          ? new Date(subscriptionObj.current_period_end * 1000).toISOString()
          : undefined;

      const nowIso = new Date().toISOString();
      const existing = membershipStore.get(user.uid);
      let invoice = invoiceStore.findByOrderId(session.id);
      if (!invoice) {
        invoice = invoiceStore.create({
          uid: user.uid,
          email: user.email,
          customerName: user.name || user.email.split('@')[0] || 'H뉴스차트 회원',
          itemName: PRO_MEMBERSHIP_ORDER_NAME,
          source: 'stripe',
          paymentMethod: 'Stripe (International Card)',
          currency: 'USD',
          amountUsd: PRO_MEMBERSHIP_PRICE_USD,
          amountKrw: 0,
          orderId: session.id,
          periodStart: nowIso,
          periodEnd,
          issuedAt: nowIso,
          status: 'paid',
          note: 'Stripe 구독 결제 영수증',
          createdBy: 'system',
        });
      }

      const updated = {
        uid: user.uid,
        email: user.email,
        plan: 'pro' as const,
        status: 'active' as const,
        source: 'stripe' as const,
        latestReceiptUrl: existing?.latestReceiptUrl,
        latestInvoiceId: invoice.id,
        stripeCustomerId: customerId,
        stripeSubscriptionId: subscriptionId,
        currentPeriodEnd: periodEnd,
        updatedAt: nowIso,
      };
      membershipStore.upsert(updated);
      res.json({ ok: true, membership: updated, invoice });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : '결제 확인 중 오류가 발생했습니다.',
      });
    }
  });

  app.post('/api/billing/portal', async (req, res) => {
    const user = await requireFirebaseUser(req, __dirname);
    if (!user) {
      res.status(401).json({ error: '로그인이 필요합니다.' });
      return;
    }

    const record = membershipStore.get(user.uid);
    if (!record?.stripeCustomerId) {
      res.status(400).json({ error: 'Stripe 결제 이력이 있는 계정만 결제 관리 포털을 이용할 수 있습니다.' });
      return;
    }

    try {
      const portal = await createStripePortalSession({
        customerId: record.stripeCustomerId,
        baseUrl: resolveSafeBaseUrl(req),
      });
      res.json({ url: portal.url });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : '결제 관리 포털을 열지 못했습니다.',
      });
    }
  });

  app.get('/api/admin/memberships', async (req, res) => {
    const user = await requireFirebaseUser(req, __dirname);
    if (!user || user.email !== ADMIN_EMAIL) {
      res.status(403).json({ error: '관리자 권한이 필요합니다.' });
      return;
    }
    res.json({
      memberships: membershipStore.listAll(),
      tossConfigured: isTossConfigured(),
      stripeConfigured: isStripeConfigured(),
    });
  });

  app.get('/api/admin/keys-status', async (req, res) => {
    const user = await requireFirebaseUser(req, __dirname);
    if (!user) {
      res.status(401).json({ error: '로그인이 필요합니다.' });
      return;
    }
    if (user.email !== ADMIN_EMAIL) {
      res.status(403).json({ error: '관리자 권한이 필요합니다.' });
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.json(getAdminKeyDiagnostics());
  });

  app.post('/api/admin/memberships', async (req, res) => {
    const user = await requireFirebaseUser(req, __dirname);
    if (!user || user.email !== ADMIN_EMAIL) {
      res.status(403).json({ error: '관리자 권한이 필요합니다.' });
      return;
    }

    const body = req.body as {
      uid?: unknown;
      email?: unknown;
      plan?: unknown;
    } | undefined;
    const targetUid = typeof body?.uid === 'string' ? body.uid.trim() : '';
    const targetEmail = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const plan =
      body?.plan === 'pro'
        ? ('pro' as const)
        : body?.plan === 'free'
          ? ('free' as const)
          : null;

    if (
      !targetUid ||
      !/^[a-zA-Z0-9_-]{1,128}$/.test(targetUid) ||
      !targetEmail ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(targetEmail) ||
      !plan
    ) {
      res.status(400).json({ error: '유효한 사용자 UID, 이메일, 멤버십 등급(pro/free)이 필요합니다.' });
      return;
    }

    const existing = membershipStore.get(targetUid);
    const updated = {
      uid: targetUid,
      email: targetEmail,
      plan,
      status: plan === 'pro' ? ('active' as const) : ('inactive' as const),
      source: 'admin' as const,
      latestReceiptUrl: existing?.latestReceiptUrl,
      latestInvoiceId: existing?.latestInvoiceId,
      stripeCustomerId: existing?.stripeCustomerId,
      stripeSubscriptionId: existing?.stripeSubscriptionId,
      currentPeriodEnd: existing?.currentPeriodEnd,
      updatedAt: new Date().toISOString(),
    };
    membershipStore.upsert(updated);
    res.json({ ok: true, membership: updated });
  });

  app.get('/api/invoices', async (req, res) => {
    const user = await requireFirebaseUser(req, __dirname);
    if (!user) {
      res.status(401).json({ error: '인보이스 조회를 위해 로그인이 필요합니다.' });
      return;
    }
    res.json({
      invoices: invoiceStore.listByUser(user.uid, user.email),
    });
  });

  app.get('/api/admin/invoices', async (req, res) => {
    const user = await requireFirebaseUser(req, __dirname);
    if (!user || user.email !== ADMIN_EMAIL) {
      res.status(403).json({ error: '관리자 권한이 필요합니다.' });
      return;
    }
    res.json({
      invoices: invoiceStore.listAll(),
    });
  });

  app.post('/api/admin/invoices', async (req, res) => {
    const user = await requireFirebaseUser(req, __dirname);
    if (!user || user.email !== ADMIN_EMAIL) {
      res.status(403).json({ error: '관리자 권한이 필요합니다.' });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    const email =
      typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const customerName =
      typeof body?.customerName === 'string'
        ? body.customerName.trim().slice(0, 100)
        : '';
    const customerBizNo =
      typeof body?.customerBizNo === 'string'
        ? body.customerBizNo.trim().slice(0, 40)
        : '';
    const itemName =
      typeof body?.itemName === 'string'
        ? body.itemName.trim().slice(0, 140)
        : '';
    const paymentMethod =
      typeof body?.paymentMethod === 'string'
        ? body.paymentMethod.trim().slice(0, 60)
        : '계좌이체';
    const note =
      typeof body?.note === 'string' ? body.note.trim().slice(0, 300) : '';
    const currency = body?.currency === 'USD' ? ('USD' as const) : ('KRW' as const);
    const amountKrwRaw = Number(body?.amountKrw ?? 0);
    const amountUsdRaw = Number(body?.amountUsd ?? 0);
    const periodDaysRaw = Number(body?.periodDays ?? 30);
    const uidRaw = typeof body?.uid === 'string' ? body.uid.trim() : '';

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      res.status(400).json({ error: '유효한 수신자 이메일 주소를 입력해 주세요.' });
      return;
    }
    if (!itemName) {
      res.status(400).json({ error: '품목명을 입력해 주세요.' });
      return;
    }
    if (
      !Number.isFinite(amountKrwRaw) ||
      amountKrwRaw < 0 ||
      amountKrwRaw > 100_000_000 ||
      !Number.isFinite(amountUsdRaw) ||
      amountUsdRaw < 0 ||
      amountUsdRaw > 100_000
    ) {
      res.status(400).json({ error: '유효한 결제 금액을 입력해 주세요.' });
      return;
    }
    if (currency === 'KRW' && amountKrwRaw <= 0) {
      res.status(400).json({ error: '원화(KRW) 청구 금액은 0보다 커야 합니다.' });
      return;
    }
    if (currency === 'USD' && amountUsdRaw <= 0) {
      res.status(400).json({ error: '달러(USD) 청구 금액은 0보다 커야 합니다.' });
      return;
    }

    const periodDays =
      Number.isFinite(periodDaysRaw) && periodDaysRaw >= 0 && periodDaysRaw <= 3650
        ? Math.round(periodDaysRaw)
        : 30;

    let linkedUid = /^[a-zA-Z0-9_-]{1,128}$/.test(uidRaw) ? uidRaw : undefined;
    if (!linkedUid) {
      const matchedMember = membershipStore
        .listAll()
        .find((m) => m.email.trim().toLowerCase() === email);
      if (matchedMember) {
        linkedUid = matchedMember.uid;
      }
    }

    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const periodEnd =
      periodDays > 0
        ? new Date(nowMs + periodDays * 24 * 60 * 60 * 1000).toISOString()
        : undefined;

    const invoice = invoiceStore.create({
      uid: linkedUid,
      email,
      customerName: customerName || email.split('@')[0] || '고객',
      customerBizNo: customerBizNo || undefined,
      itemName,
      source: 'manual',
      paymentMethod: paymentMethod || '계좌이체',
      currency,
      amountUsd: Math.round(amountUsdRaw * 100) / 100,
      amountKrw: Math.round(amountKrwRaw),
      periodStart: nowIso,
      periodEnd,
      issuedAt: nowIso,
      status: 'paid',
      note: note || '간이과세자 영수증 · 거래명세서',
      createdBy: 'admin',
    });

    if (linkedUid) {
      const existingMember = membershipStore.get(linkedUid);
      if (existingMember) {
        membershipStore.upsert({
          ...existingMember,
          latestInvoiceId: invoice.id,
        });
      }
    }

    res.status(201).json({ ok: true, invoice });
  });

  app.patch('/api/admin/invoices/:id', async (req, res) => {
    const user = await requireFirebaseUser(req, __dirname);
    if (!user || user.email !== ADMIN_EMAIL) {
      res.status(403).json({ error: '관리자 권한이 필요합니다.' });
      return;
    }

    const id = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    const existing = invoiceStore.get(id);
    if (!existing) {
      res.status(404).json({ error: '해당 인보이스를 찾을 수 없습니다.' });
      return;
    }

    const body = req.body as { status?: unknown } | undefined;
    const nextStatus =
      body?.status === 'void'
        ? ('void' as const)
        : body?.status === 'paid'
          ? ('paid' as const)
          : null;
    if (!nextStatus) {
      res.status(400).json({ error: '유효한 인보이스 상태(paid 또는 void)가 필요합니다.' });
      return;
    }

    const updated = { ...existing, status: nextStatus };
    invoiceStore.upsert(updated);
    res.json({ ok: true, invoice: updated });
  });

  const uploadSpaceStatePath = path.resolve(
    __dirname,
    '.data',
    'upload-space-state.json'
  );

  function readDefaultSlot1Dismissed(): boolean {
    try {
      if (!fs.existsSync(uploadSpaceStatePath)) return false;
      const parsed = JSON.parse(
        fs.readFileSync(uploadSpaceStatePath, 'utf8')
      ) as { defaultSlot1Dismissed?: unknown };
      return parsed.defaultSlot1Dismissed === true;
    } catch {
      return false;
    }
  }

  function writeDefaultSlot1Dismissed(dismissed: boolean): void {
    try {
      const dir = path.dirname(uploadSpaceStatePath);
      fs.mkdirSync(dir, { recursive: true });
      const tmp = path.resolve(dir, 'upload-space-state.tmp.json');
      fs.writeFileSync(
        tmp,
        JSON.stringify({ defaultSlot1Dismissed: dismissed }, null, 2),
        'utf8'
      );
      fs.renameSync(tmp, uploadSpaceStatePath);
    } catch {
      // Ignore write failures on read-only filesystems
    }
  }

  app.get('/api/upload-space/default-state', (_req, res) => {
    res.json({ defaultSlot1Dismissed: readDefaultSlot1Dismissed() });
  });

  app.post('/api/upload-space/default-state', async (req, res) => {
    const user = await requireFirebaseUser(req, __dirname);
    if (!user || user.email !== ADMIN_EMAIL) {
      res.status(403).json({ error: '관리자 권한이 필요합니다.' });
      return;
    }
    const body = req.body as { defaultSlot1Dismissed?: unknown } | undefined;
    const dismissed = body?.defaultSlot1Dismissed === true;
    writeDefaultSlot1Dismissed(dismissed);
    res.json({ ok: true, defaultSlot1Dismissed: dismissed });
  });

  function isBlockedInspectHost(hostname: string): boolean {
    const lower = hostname.toLowerCase();
    if (
      lower === 'localhost' ||
      lower === '0.0.0.0' ||
      lower === '::1' ||
      lower.endsWith('.local') ||
      lower.endsWith('.internal') ||
      lower === 'metadata.google.internal'
    ) {
      return true;
    }
    if (/^127\./.test(lower) || /^10\./.test(lower) || /^169\.254\./.test(lower)) {
      return true;
    }
    if (/^192\.168\./.test(lower)) return true;
    const m172 = lower.match(/^172\.(\d+)\./);
    if (m172) {
      const second = Number(m172[1]);
      if (second >= 16 && second <= 31) return true;
    }
    return false;
  }

  function decodeHtmlEntities(text: string): string {
    return text
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/\s+/g, ' ')
      .trim();
  }

  function extractMetaContent(html: string, attrValue: string): string {
    const escaped = attrValue.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const patterns = [
      new RegExp(
        `<meta[^>]+(?:name|property)=["']${escaped}["'][^>]+content=["']([^"']*)["']`,
        'i'
      ),
      new RegExp(
        `<meta[^>]+content=["']([^"']*)["'][^>]+(?:name|property)=["']${escaped}["']`,
        'i'
      ),
    ];
    for (const re of patterns) {
      const m = html.match(re);
      if (m?.[1]) return decodeHtmlEntities(m[1]);
    }
    return '';
  }

  app.post('/api/upload-space/inspect-url', async (req, res) => {
    const user = await requireFirebaseUser(req, __dirname);
    if (!user || user.email !== ADMIN_EMAIL) {
      res.status(403).json({ error: '관리자 권한이 필요합니다.' });
      return;
    }

    const body = req.body as { url?: unknown } | undefined;
    const rawUrl = typeof body?.url === 'string' ? body.url.trim() : '';
    let target: URL;
    try {
      target = new URL(rawUrl);
    } catch {
      res.status(400).json({ error: '유효한 https:// 또는 http:// 주소를 입력해 주세요.' });
      return;
    }
    if (
      (target.protocol !== 'https:' && target.protocol !== 'http:') ||
      isBlockedInspectHost(target.hostname)
    ) {
      res.status(400).json({ error: '외부 공개 웹 주소만 불러올 수 있습니다.' });
      return;
    }

    try {
      const response = await fetch(target.toString(), {
        method: 'GET',
        signal: AbortSignal.timeout(8000),
        headers: {
          'User-Agent': 'HNewsChart-Bot/1.0 (+https://hnewschart.com)',
          Accept: 'text/html,application/xhtml+xml',
        },
      });
      if (!response.ok) {
        res.status(502).json({
          error: `대상 페이지 응답 오류 (HTTP ${response.status})`,
        });
        return;
      }

      const html = (await response.text()).slice(0, 200_000);
      const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      const title =
        extractMetaContent(html, 'og:title') ||
        (titleMatch?.[1] ? decodeHtmlEntities(titleMatch[1]) : '') ||
        target.hostname;
      const description =
        extractMetaContent(html, 'og:description') ||
        extractMetaContent(html, 'description');

      const iconMatch =
        html.match(
          /<link[^>]+rel=["']apple-touch-icon["'][^>]+href=["']([^"']+)["']/i
        ) ||
        html.match(/<link[^>]+rel=["']icon["'][^>]+href=["']([^"']+)["']/i);
      const rawImage =
        extractMetaContent(html, 'og:image') || iconMatch?.[1] || '';

      let resolvedImageUrl = '';
      if (rawImage) {
        try {
          const abs = new URL(rawImage, target.origin);
          if (abs.protocol === 'https:' || abs.protocol === 'http:') {
            resolvedImageUrl = abs.toString().slice(0, 1024);
          }
        } catch {
          resolvedImageUrl = '';
        }
      }

      res.json({
        title: title.slice(0, 160),
        description: description.slice(0, 2000),
        imageUrl: resolvedImageUrl,
        linkUrl: target.toString().slice(0, 1024),
      });
    } catch {
      res.status(502).json({
        error: '페이지 정보를 불러오지 못했습니다. 제목과 설명을 직접 입력해 주세요.',
      });
    }
  });

  app.post(
    '/api/upload-space/upload-chunk',
    express.raw({ type: '*/*', limit: '4mb' }),
    async (req, res) => {
      const user = await requireFirebaseUser(req, __dirname);
      if (!user || user.email !== ADMIN_EMAIL) {
        res.status(403).json({ error: '관리자 권한이 필요합니다.' });
        return;
      }

      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        res.status(400).json({ error: '전송된 파일 데이터가 비어 있습니다.' });
        return;
      }

      const readHeader = (name: string): string => {
        const val = req.headers[name];
        return Array.isArray(val) ? String(val[0] || '') : String(val || '');
      };

      const uploadId = readHeader('x-upload-id').trim();
      const chunkIndex = Number(readHeader('x-chunk-index'));
      const totalChunks = Number(readHeader('x-total-chunks'));
      const mimeType = readHeader('x-media-mime').trim().toLowerCase();
      let originalFileName = 'upload';
      const rawEncodedName = readHeader('x-file-name').trim();
      if (rawEncodedName) {
        try {
          originalFileName = decodeURIComponent(rawEncodedName).slice(0, 180);
        } catch {
          originalFileName = rawEncodedName.slice(0, 180);
        }
      }

      try {
        const result = uploadSpaceMediaStore.saveUploadChunk({
          uploadId,
          chunkIndex,
          totalChunks,
          originalFileName,
          mimeType,
          chunkBuffer: req.body,
        });
        res.json({ ok: true, ...result });
      } catch (err) {
        res.status(400).json({
          error:
            err instanceof Error
              ? err.message
              : '파일 업로드 처리 중 오류가 발생했습니다.',
        });
      }
    }
  );

  app.get('/api/upload-space/media/:filename', (req, res) => {
    const media = uploadSpaceMediaStore.resolveMediaFilePath(
      req.params.filename || ''
    );
    if (!media) {
      res.status(404).json({ error: '업로드된 파일을 찾을 수 없습니다.' });
      return;
    }

    const MAX_STREAM_CHUNK_BYTES = 2 * 1024 * 1024;
    const forceDownload = req.query.download === '1';
    const rawDownloadName =
      typeof req.query.name === 'string' ? req.query.name : '';
    const safeDownloadName =
      path
        .basename(rawDownloadName)
        .replace(/[\u0000-\u001f\r\n"\\;/]+/g, '_')
        .trim()
        .slice(0, 140) || req.params.filename;

    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Content-Type', media.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');

    if (forceDownload || !media.inlineSafe) {
      const encoded = encodeURIComponent(safeDownloadName);
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="download.${media.ext}"; filename*=UTF-8''${encoded}`
      );
    } else if (media.ext === 'pdf') {
      res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
      res.setHeader('Content-Disposition', 'inline');
    }

    if (req.method === 'HEAD') {
      res.setHeader('Content-Length', String(media.size));
      res.status(200).end();
      return;
    }

    const rangeHeader = req.headers.range;
    if (
      rangeHeader &&
      (media.mimeType.startsWith('video/') || media.mimeType.startsWith('audio/'))
    ) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
      if (!match || (!match[1] && !match[2])) {
        res.status(416).setHeader('Content-Range', `bytes */${media.size}`).end();
        return;
      }

      let start = 0;
      let requestedEnd = media.size - 1;
      if (!match[1] && match[2]) {
        const suffixLen = Number.parseInt(match[2], 10);
        if (!Number.isFinite(suffixLen) || suffixLen <= 0) {
          res.status(416).setHeader('Content-Range', `bytes */${media.size}`).end();
          return;
        }
        start = Math.max(0, media.size - suffixLen);
        requestedEnd = media.size - 1;
      } else {
        start = Number.parseInt(match[1], 10);
        requestedEnd = match[2]
          ? Math.min(Number.parseInt(match[2], 10), media.size - 1)
          : media.size - 1;
      }

      if (
        !Number.isFinite(start) ||
        !Number.isFinite(requestedEnd) ||
        start < 0 ||
        start >= media.size ||
        requestedEnd < start
      ) {
        res.status(416).setHeader('Content-Range', `bytes */${media.size}`).end();
        return;
      }

      const end = Math.min(requestedEnd, start + MAX_STREAM_CHUNK_BYTES - 1);
      const chunkSize = end - start + 1;
      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${media.size}`);
      res.setHeader('Content-Length', String(chunkSize));

      const stream = fs.createReadStream(media.filePath, { start, end });
      res.on('close', () => stream.destroy());
      stream.on('error', () => {
        if (!res.headersSent) res.status(500).end();
        else res.end();
      });
      stream.pipe(res);
      return;
    }

    if (
      (!media.mimeType.startsWith('video/') &&
        !media.mimeType.startsWith('audio/')) ||
      media.size <= MAX_STREAM_CHUNK_BYTES * 8
    ) {
      res.setHeader('Content-Length', String(media.size));
    }
    const stream = fs.createReadStream(media.filePath);
    res.on('close', () => stream.destroy());
    stream.on('error', () => {
      if (!res.headersSent) res.status(500).end();
      else res.end();
    });
    stream.pipe(res);
  });

  app.delete('/api/upload-space/media/:filename', async (req, res) => {
    const user = await requireFirebaseUser(req, __dirname);
    if (!user || user.email !== ADMIN_EMAIL) {
      res.status(403).json({ error: '관리자 권한이 필요합니다.' });
      return;
    }
    const deleted = uploadSpaceMediaStore.deleteMediaFile(
      req.params.filename || ''
    );
    res.json({ ok: true, deleted });
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      tossConfigured: isTossConfigured(),
      stripeConfigured: isStripeConfigured(),
    });
  });

  app.get('/robots.txt', (_req, res) => {
    res
      .type('text/plain; charset=utf-8')
      .send('User-agent: *\nAllow: /\nSitemap: https://hnewschart.com/sitemap.xml\n');
  });

  app.get('/sitemap.xml', (_req, res) => {
    const today = new Date().toISOString().slice(0, 10);
    const langs = ['ko', 'en', 'ja', 'zh', 'es', 'fr', 'de', 'vi'] as const;
    const hreflangLinks =
      `    <xhtml:link rel="alternate" hreflang="x-default" href="https://hnewschart.com/" />\n` +
      langs
        .map((code) => {
          const href =
            code === 'ko'
              ? 'https://hnewschart.com/'
              : `https://hnewschart.com/?lang=${code}`;
          return `    <xhtml:link rel="alternate" hreflang="${code}" href="${href}" />\n`;
        })
        .join('');

    const homeLocaleEntries = langs
      .map((code) => {
        const loc =
          code === 'ko'
            ? 'https://hnewschart.com/'
            : `https://hnewschart.com/?lang=${code}`;
        return (
          `  <url>\n` +
          `    <loc>${loc}</loc>\n` +
          hreflangLinks +
          `    <lastmod>${today}</lastmod>\n` +
          `    <changefreq>hourly</changefreq>\n` +
          `    <priority>${code === 'ko' ? '1.0' : '0.9'}</priority>\n` +
          `  </url>\n`
        );
      })
      .join('');

    const policyPaths = ['/refund', '/terms', '/privacy', '/ip', '/about', '/partner'];
    const policyEntries = policyPaths
      .map(
        (p) =>
          `  <url>\n` +
          `    <loc>https://hnewschart.com${p}</loc>\n` +
          `    <lastmod>${today}</lastmod>\n` +
          `    <changefreq>monthly</changefreq>\n` +
          `    <priority>0.6</priority>\n` +
          `  </url>\n`
      )
      .join('');
    res
      .type('application/xml; charset=utf-8')
      .send(
        `<?xml version="1.0" encoding="UTF-8"?>\n` +
          `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n` +
          homeLocaleEntries +
          policyEntries +
          `</urlset>\n`
      );
  });

  app.get('/ads.txt', (_req, res) => {
    const rawClient = (
      process.env.VITE_ADSENSE_CLIENT_ID ||
      process.env.VITE_ADSENSE_CLIENT ||
      ''
    ).trim();
    if (!isValidLiveAdSenseId(rawClient)) {
      res.status(404).type('text/plain; charset=utf-8').send('Not configured');
      return;
    }
    const pubId = rawClient.replace(/^ca-/, '');
    res
      .type('text/plain; charset=utf-8')
      .send(`google.com, ${pubId}, DIRECT, f08c47fec0942fa0\n`);
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use(
    '/api',
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      const errObj = err as { status?: number; type?: string; message?: string } | undefined;
      if (errObj?.type === 'entity.too.large' || errObj?.status === 413) {
        res.status(413).json({
          error: '요청 용량이 허용 한도를 초과했습니다. 분할 업로드 또는 더 작은 파일을 사용해 주세요.',
        });
        return;
      }
      if (errObj?.type === 'entity.parse.failed' || errObj?.status === 400) {
        res.status(400).json({ error: '잘못된 요청 형식입니다.' });
        return;
      }
      const status =
        typeof errObj?.status === 'number' && errObj.status >= 400 && errObj.status < 600
          ? errObj.status
          : 500;
      res.status(status).json({
        error:
          typeof errObj?.message === 'string' && errObj.message
            ? errObj.message
            : '서버 요청 처리 중 오류가 발생했습니다.',
      });
    }
  );

  const distDir = path.resolve(__dirname, 'dist');
  const distIndex = path.join(distDir, 'index.html');
  const isStartCommand = process.env.npm_lifecycle_event === 'start';
  const isDevCommand = process.env.npm_lifecycle_event === 'dev';
  const isProd =
    isStartCommand ||
    process.env.NODE_ENV === 'production' ||
    (!isDevCommand && fs.existsSync(distIndex));

  let closeViteServer: (() => Promise<void>) | null = null;

  if (!isProd) {
    const vitePromise = import('vite')
      .then(({ createServer: createViteServer }) =>
        createViteServer({
          server: {
            middlewareMode: true,
            ...(process.env.DISABLE_HMR === 'true' ? { ws: false } : {}),
          },
          appType: 'spa',
        })
      )
      .then((vite) => {
        closeViteServer = () => vite.close();
        return vite;
      });

    vitePromise.catch((err) => {
      console.error('Failed to initialize Vite dev middleware:', err);
      process.exit(1);
    });

    app.use(async (req, res, next) => {
      try {
        const vite = await vitePromise;
        vite.middlewares(req, res, next);
      } catch (err) {
        next(err);
      }
    });
  } else {
    app.use(
      express.static(distDir, {
        index: false,
        setHeaders(res, filePath) {
          if (
            filePath.endsWith(`${path.sep}index.html`) ||
            filePath.endsWith('/index.html')
          ) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
            res.setHeader('Pragma', 'no-cache');
            res.setHeader('Expires', '0');
          } else if (
            filePath.includes(`${path.sep}assets${path.sep}`) ||
            filePath.includes('/assets/')
          ) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else {
            res.setHeader('Cache-Control', 'public, max-age=300');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      if (fs.existsSync(distIndex)) {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
        res.sendFile(distIndex);
      } else {
        res.status(503).send('Build output not found.');
      }
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `HNewsChart server listening on port ${PORT} (mode=${isProd ? 'production' : 'development'})`
    );
  });

  const shutdown = (signal: string) => {
    console.log(`Received ${signal}, shutting down HNewsChart server...`);
    Promise.resolve(closeViteServer ? closeViteServer() : undefined)
      .catch(() => {})
      .finally(() => {
        server.close(() => {
          process.exit(0);
        });
      });
    setTimeout(() => process.exit(0), 5000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer().catch((err) => {
  console.error('Failed to start HNewsChart server:', err);
  process.exit(1);
});
