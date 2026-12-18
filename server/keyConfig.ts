import { GoogleGenAI } from '@google/genai';

export interface GeminiConfiguredKey {
  slot: 'primary' | 'backup';
  apiKey: string;
}

export type KeyDiagnosticStatus =
  | 'ready'
  | 'test_mode'
  | 'placeholder'
  | 'missing'
  | 'warning';

export interface KeyDiagnosticItem {
  id: string;
  tier: 'ai' | 'payments' | 'ads' | 'stripe';
  tierLabel: string;
  name: string;
  scope: 'server' | 'client';
  status: KeyDiagnosticStatus;
  statusLabel: string;
  maskedHint: string;
  advice: string;
}

export interface AdminKeyDiagnosticsResponse {
  checkedAt: string;
  summary: {
    readyCount: number;
    warningCount: number;
    missingCount: number;
    adsenseLive: boolean;
    tossMode: 'live' | 'test' | 'mismatch' | 'missing';
    geminiFailoverEnabled: boolean;
    hasClientSecretPrefixRisk: boolean;
  };
  items: KeyDiagnosticItem[];
}

const PLACEHOLDER_ADSENSE_IDS = new Set([
  'ca-pub-1234567890123456',
  'ca-pub-0000000000000000',
  'ca-pub-xxxxxxxxxxxxxxxx',
]);

const clientCache = new Map<string, GoogleGenAI>();

function normalizeSecret(raw?: string): string {
  const val = (raw || '').trim();
  if (!val || val === 'MY_GEMINI_API_KEY') return '';
  return val;
}

export function getGeminiApiKeys(): GeminiConfiguredKey[] {
  const primary = normalizeSecret(process.env.GEMINI_API_KEY);
  const backup = normalizeSecret(process.env.GEMINI_API_KEY_BACKUP);
  const keys: GeminiConfiguredKey[] = [];
  if (primary) {
    keys.push({ slot: 'primary', apiKey: primary });
  }
  if (backup && backup !== primary) {
    keys.push({ slot: 'backup', apiKey: backup });
  }
  return keys;
}

export function getGeminiClientForKey(
  apiKey: string,
  options?: { apiVersion?: string }
): GoogleGenAI {
  const cacheKey = `${options?.apiVersion || 'default'}:${apiKey}`;
  const existing = clientCache.get(cacheKey);
  if (existing) {
    return existing;
  }
  const client = new GoogleGenAI({
    apiKey,
    ...(options?.apiVersion ? { apiVersion: options.apiVersion } : {}),
    httpOptions: {
      retryOptions: { attempts: 1 },
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  if (clientCache.size > 16) {
    const oldest = clientCache.keys().next().value;
    if (oldest) clientCache.delete(oldest);
  }
  clientCache.set(cacheKey, client);
  return client;
}

function safeServerMask(raw: string, prefixHint?: string): string {
  if (!raw) return '미등록';
  const tail = raw.length >= 3 ? raw.slice(-3) : '***';
  if (prefixHint) {
    return `${prefixHint}•••${tail} (${raw.length}자)`;
  }
  return `••••••${tail} (${raw.length}자)`;
}

function detectTossMode(key: string): 'live' | 'test' | 'unknown' | 'missing' {
  if (!key) return 'missing';
  if (key.startsWith('live_')) return 'live';
  if (key.startsWith('test_')) return 'test';
  return 'unknown';
}

export function isValidLiveAdSenseId(raw: string): boolean {
  const clean = raw.trim();
  if (!/^ca-pub-\d{10,20}$/.test(clean)) return false;
  if (PLACEHOLDER_ADSENSE_IDS.has(clean.toLowerCase())) return false;
  return true;
}

export function getAdminKeyDiagnostics(): AdminKeyDiagnosticsResponse {
  const items: KeyDiagnosticItem[] = [];

  const geminiPrimary = normalizeSecret(process.env.GEMINI_API_KEY);
  const geminiBackup = normalizeSecret(process.env.GEMINI_API_KEY_BACKUP);

  items.push({
    id: 'gemini-primary',
    tier: 'ai',
    tierLabel: 'Tier 1 · AI 브리핑·번역 (서버 전용)',
    name: 'GEMINI_API_KEY',
    scope: 'server',
    status: geminiPrimary ? 'ready' : 'missing',
    statusLabel: geminiPrimary ? '연결됨' : '미설정',
    maskedHint: geminiPrimary
      ? safeServerMask(geminiPrimary, 'AIza')
      : '설정 필요',
    advice: geminiPrimary
      ? '트래픽 증가 시 429 한도를 피하려면 Google Cloud 결제가 연결된 프로젝트 키를 권장합니다.'
      : 'Settings → Secrets에서 GEMINI_API_KEY를 설정해 주세요.',
  });

  items.push({
    id: 'gemini-backup',
    tier: 'ai',
    tierLabel: 'Tier 1 · AI 이중화 예비 키 (서버 전용)',
    name: 'GEMINI_API_KEY_BACKUP',
    scope: 'server',
    status: geminiBackup ? 'ready' : 'missing',
    statusLabel: geminiBackup ? '자동 전환 대기' : '선택 미설정',
    maskedHint: geminiBackup
      ? safeServerMask(geminiBackup, 'AIza')
      : '미등록 (선택)',
    advice: geminiBackup
      ? '기본 키 한도(429) 초과 시 AI 브리핑·번역이 예비 키로 자동 전환됩니다.'
      : '다른 Google Cloud 프로젝트의 예비 Gemini 키를 등록하면 한도 초과 시 중단 없이 자동 전환됩니다.',
  });

  const tossClient = (
    process.env.TOSS_CLIENT_KEY ||
    process.env.VITE_TOSS_CLIENT_KEY ||
    ''
  ).trim();
  const tossSecret = (process.env.TOSS_SECRET_KEY || '').trim();
  const exposedTossSecretFlag = Boolean(
    (process.env.VITE_TOSS_SECRET_KEY || '').trim()
  );

  const tossClientMode = detectTossMode(tossClient);
  const tossSecretMode = detectTossMode(tossSecret);

  items.push({
    id: 'toss-client',
    tier: 'payments',
    tierLabel: 'Tier 2 · 토스페이먼츠 (PG)',
    name: 'TOSS_CLIENT_KEY',
    scope: 'server',
    status:
      tossClientMode === 'live'
        ? 'ready'
        : tossClientMode === 'test'
          ? 'test_mode'
          : tossClient
            ? 'warning'
            : 'missing',
    statusLabel:
      tossClientMode === 'live'
        ? '실결제 (live)'
        : tossClientMode === 'test'
          ? '테스트 (test)'
          : tossClient
            ? '형식 확인'
            : '미설정',
    maskedHint: tossClient
      ? safeServerMask(
          tossClient,
          tossClientMode === 'live'
            ? 'live_ck_'
            : tossClientMode === 'test'
              ? 'test_ck_'
              : undefined
        )
      : '미등록',
    advice:
      tossClientMode === 'test'
        ? '현재 테스트 클라이언트 키입니다. PG 심사 완료 후 live_ck_ 키로 교체하세요.'
        : tossClientMode === 'live'
          ? '실결제용 클라이언트 키가 서버(/api/billing/toss/prepare)에서 안전하게 제공됩니다.'
          : '토스페이먼츠 개발자센터에서 발급받은 클라이언트 키를 입력하세요.',
  });

  items.push({
    id: 'toss-secret',
    tier: 'payments',
    tierLabel: 'Tier 2 · 토스페이먼츠 (서버 시크릿)',
    name: 'TOSS_SECRET_KEY',
    scope: 'server',
    status: exposedTossSecretFlag
      ? 'warning'
      : tossSecretMode === 'live'
        ? 'ready'
        : tossSecretMode === 'test'
          ? 'test_mode'
          : tossSecret
            ? 'warning'
            : 'missing',
    statusLabel: exposedTossSecretFlag
      ? 'VITE_ 접두사 제거 필요'
      : tossSecretMode === 'live'
        ? '실결제 (live)'
        : tossSecretMode === 'test'
          ? '테스트 (test)'
          : tossSecret
            ? '형식 확인'
            : '미설정',
    maskedHint: tossSecret
      ? safeServerMask(
          tossSecret,
          tossSecretMode === 'live'
            ? 'live_sk_'
            : tossSecretMode === 'test'
              ? 'test_sk_'
              : undefined
        )
      : '미등록',
    advice: exposedTossSecretFlag
      ? 'VITE_TOSS_SECRET_KEY가 감지되었습니다. 시크릿 키는 반드시 VITE_ 없는 TOSS_SECRET_KEY로만 보관하세요.'
      : tossClientMode !== 'missing' &&
          tossSecretMode !== 'missing' &&
          tossClientMode !== tossSecretMode
        ? '주의: 클라이언트 키와 시크릿 키의 live/test 환경이 서로 다릅니다.'
        : '결제 승인 API 호출 시 서버에서만 사용되며 브라우저로 전송되지 않습니다.',
  });

  const rawAdsenseClient = (
    process.env.VITE_ADSENSE_CLIENT_ID ||
    process.env.VITE_ADSENSE_CLIENT ||
    ''
  ).trim();
  const isDummyAdsense = PLACEHOLDER_ADSENSE_IDS.has(
    rawAdsenseClient.toLowerCase()
  );
  const isValidAdsense = isValidLiveAdSenseId(rawAdsenseClient);

  items.push({
    id: 'adsense-client',
    tier: 'ads',
    tierLabel: 'Tier 3 · 광고 · 도메인 제한 공용 키',
    name: 'VITE_ADSENSE_CLIENT_ID',
    scope: 'client',
    status: isValidAdsense
      ? 'ready'
      : isDummyAdsense
        ? 'placeholder'
        : rawAdsenseClient
          ? 'warning'
          : 'missing',
    statusLabel: isValidAdsense
      ? '정상 연동'
      : isDummyAdsense
        ? '예시값 (비활성)'
        : rawAdsenseClient
          ? '형식 오류'
          : '미설정',
    maskedHint: rawAdsenseClient || '미등록',
    advice: isDummyAdsense
      ? '현재 테스트 예시값(ca-pub-1234567890123456)이라 /ads.txt와 광고가 꺼져 있습니다. 실제 애드센스 ID로 교체하세요.'
      : isValidAdsense
        ? 'hnewschart.com /ads.txt 및 상단 배너 스크립트에 정상 적용되었습니다.'
        : '이름 철자(VITE_ADSENSE_CLIENT_ID)와 ca-pub-16자리 숫자를 확인하세요.',
  });

  const adsenseSlot = (process.env.VITE_ADSENSE_SLOT_MAIN || '').trim();
  const isValidSlot = /^\d{6,20}$/.test(adsenseSlot);

  items.push({
    id: 'adsense-slot',
    tier: 'ads',
    tierLabel: 'Tier 3 · 광고 슬롯 ID',
    name: 'VITE_ADSENSE_SLOT_MAIN',
    scope: 'client',
    status: isValidSlot ? 'ready' : adsenseSlot ? 'warning' : 'missing',
    statusLabel: isValidSlot ? '연동됨' : adsenseSlot ? '형식 확인' : '미설정',
    maskedHint: adsenseSlot || '미등록',
    advice: isValidSlot
      ? '검색창 하단 메인 배너 슬롯이 활성화되었습니다.'
      : '애드센스 디스플레이 광고 단위 생성 후 10자리 슬롯 숫자 ID를 추가하세요.',
  });

  const kakaoKey = (process.env.VITE_KAKAO_JS_KEY || '').trim();
  items.push({
    id: 'kakao-js',
    tier: 'ads',
    tierLabel: 'Tier 3 · 소셜 공유 (도메인 제한)',
    name: 'VITE_KAKAO_JS_KEY',
    scope: 'client',
    status: kakaoKey ? 'ready' : 'missing',
    statusLabel: kakaoKey ? '연동됨' : '선택 미설정',
    maskedHint: kakaoKey ? safeServerMask(kakaoKey) : '미등록 (선택)',
    advice: kakaoKey
      ? '카카오 디벨로퍼스 → 플랫폼 → Web 도메인에 https://hnewschart.com 만 등록해 오남용을 차단하세요.'
      : '미설정 시에도 기본 웹 공유/링크 복사 기능은 정상 동작합니다.',
  });

  const stripeSecret = (process.env.STRIPE_SECRET_KEY || '').trim();
  const stripePrice = (process.env.STRIPE_PRICE_ID_PRO || '').trim();
  const stripeWebhook = (process.env.STRIPE_WEBHOOK_SECRET || '').trim();
  const stripeReady = Boolean(stripeSecret && stripePrice);

  items.push({
    id: 'stripe-global',
    tier: 'stripe',
    tierLabel: 'Tier 4 · 글로벌 결제 (선택 · 서버 전용)',
    name: 'STRIPE_SECRET_KEY / PRICE / WEBHOOK',
    scope: 'server',
    status: stripeReady ? 'ready' : 'missing',
    statusLabel: stripeReady ? '연동됨' : '선택 미설정',
    maskedHint: stripeSecret
      ? `${safeServerMask(stripeSecret, stripeSecret.startsWith('sk_live_') ? 'sk_live_' : 'sk_test_')} · 웹훅 ${stripeWebhook ? '있음' : '없음'}`
      : '미등록 (국내 결제만 사용)',
    advice: stripeReady
      ? '글로벌 USD 구독 결제와 웹훅 서명 검증이 활성화되어 있습니다.'
      : '해외 카드 결제를 열 때만 Secret/Price/Webhook 3종을 추가하세요.',
  });

  let readyCount = 0;
  let warningCount = 0;
  let missingCount = 0;
  for (const item of items) {
    if (item.status === 'ready') readyCount += 1;
    else if (
      item.status === 'warning' ||
      item.status === 'placeholder' ||
      item.status === 'test_mode'
    ) {
      warningCount += 1;
    } else {
      missingCount += 1;
    }
  }

  let tossMode: AdminKeyDiagnosticsResponse['summary']['tossMode'] = 'missing';
  if (tossClientMode !== 'missing' || tossSecretMode !== 'missing') {
    if (tossClientMode !== tossSecretMode) tossMode = 'mismatch';
    else if (tossClientMode === 'live') tossMode = 'live';
    else if (tossClientMode === 'test') tossMode = 'test';
  }

  return {
    checkedAt: new Date().toISOString(),
    summary: {
      readyCount,
      warningCount,
      missingCount,
      adsenseLive: isValidAdsense && isValidSlot,
      tossMode,
      geminiFailoverEnabled: Boolean(geminiPrimary && geminiBackup),
      hasClientSecretPrefixRisk: exposedTossSecretFlag,
    },
    items,
  };
}
