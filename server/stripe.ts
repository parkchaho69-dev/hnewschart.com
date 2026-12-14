import crypto from 'node:crypto';

export interface StripeCheckoutSession {
  id: string;
  url?: string | null;
  status?: string | null;
  payment_status?: string | null;
  client_reference_id?: string | null;
  customer?: string | { id: string } | null;
  customer_email?: string | null;
  subscription?: string | StripeSubscription | null;
  metadata?: Record<string, string> | null;
}

export interface StripeSubscription {
  id: string;
  customer?: string | null;
  status?: string | null;
  current_period_end?: number | null;
  metadata?: Record<string, string> | null;
}

export function getStripeSecretKey(): string {
  return (process.env.STRIPE_SECRET_KEY || '').trim();
}

export function getStripePriceId(): string {
  return (process.env.STRIPE_PRICE_ID_PRO || '').trim();
}

export function getStripeWebhookSecret(): string {
  return (process.env.STRIPE_WEBHOOK_SECRET || '').trim();
}

export function isStripeConfigured(): boolean {
  return Boolean(getStripeSecretKey() && getStripePriceId());
}

export async function createStripeCheckoutSession(params: {
  uid: string;
  email: string;
  baseUrl: string;
}): Promise<{ id: string; url: string }> {
  const secretKey = getStripeSecretKey();
  const priceId = getStripePriceId();
  if (!secretKey || !priceId) {
    throw new Error('Stripe 결제 키(STRIPE_SECRET_KEY, STRIPE_PRICE_ID_PRO)가 설정되지 않았습니다.');
  }

  const form = new URLSearchParams();
  form.set('mode', 'subscription');
  form.set('line_items[0][price]', priceId);
  form.set('line_items[0][quantity]', '1');
  form.set('client_reference_id', params.uid);
  form.set('customer_email', params.email);
  form.set('metadata[uid]', params.uid);
  form.set('subscription_data[metadata][uid]', params.uid);
  form.set('allow_promotion_codes', 'true');
  form.set(
    'success_url',
    `${params.baseUrl}/?checkout=success&session_id={CHECKOUT_SESSION_ID}`
  );
  form.set('cancel_url', `${params.baseUrl}/?checkout=cancel`);

  const response = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    signal: AbortSignal.timeout(10000),
    headers: {
      Authorization: `Bearer ${secretKey}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: form.toString(),
  });

  const data = (await response.json()) as {
    id?: string;
    url?: string;
    error?: { message?: string };
  };

  if (!response.ok || !data.id || !data.url) {
    throw new Error(
      data.error?.message || `Stripe Checkout 생성 실패 (HTTP ${response.status})`
    );
  }

  return { id: data.id, url: data.url };
}

export async function fetchStripeCheckoutSession(
  sessionId: string
): Promise<StripeCheckoutSession> {
  if (!/^cs_(test|live)_[a-zA-Z0-9]+$/.test(sessionId)) {
    throw new Error('유효하지 않은 결제 세션 ID 형식입니다.');
  }
  const secretKey = getStripeSecretKey();
  if (!secretKey) {
    throw new Error('Stripe 결제 키가 설정되지 않았습니다.');
  }

  const response = await fetch(
    `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(
      sessionId
    )}?expand[]=subscription`,
    {
      method: 'GET',
      signal: AbortSignal.timeout(10000),
      headers: {
        Authorization: `Bearer ${secretKey}`,
      },
    }
  );

  const data = (await response.json()) as StripeCheckoutSession & {
    error?: { message?: string };
  };

  if (!response.ok || !data.id) {
    throw new Error(
      data.error?.message || `결제 세션 조회 실패 (HTTP ${response.status})`
    );
  }

  return data;
}

export async function createStripePortalSession(params: {
  customerId: string;
  baseUrl: string;
}): Promise<{ url: string }> {
  if (!/^cus_[a-zA-Z0-9]+$/.test(params.customerId)) {
    throw new Error('유효하지 않은 고객 식별자입니다.');
  }
  const secretKey = getStripeSecretKey();
  if (!secretKey) {
    throw new Error('Stripe 결제 키가 설정되지 않았습니다.');
  }

  const form = new URLSearchParams();
  form.set('customer', params.customerId);
  form.set('return_url', `${params.baseUrl}/`);

  const response = await fetch('https://api.stripe.com/v1/billing_portal/sessions', {
    method: 'POST',
    signal: AbortSignal.timeout(10000),
    headers: {
      Authorization: `Bearer ${secretKey}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: form.toString(),
  });

  const data = (await response.json()) as {
    url?: string;
    error?: { message?: string };
  };

  if (!response.ok || !data.url) {
    throw new Error(
      data.error?.message || `구독 관리 포털 생성 실패 (HTTP ${response.status})`
    );
  }

  return { url: data.url };
}

export function verifyStripeWebhookSignature(
  rawBody: Buffer,
  sigHeader: string,
  webhookSecret: string
): boolean {
  if (!sigHeader || !webhookSecret) return false;
  const parts = sigHeader.split(',');
  let timestamp = '';
  const signatures: string[] = [];

  for (const part of parts) {
    const [key, value] = part.split('=');
    if (key === 't' && value) {
      timestamp = value.trim();
    } else if (key === 'v1' && value) {
      signatures.push(value.trim());
    }
  }

  if (!timestamp || signatures.length === 0) return false;
  const parsedTs = Number(timestamp);
  const nowSec = Math.floor(Date.now() / 1000);
  if (!Number.isFinite(parsedTs) || Math.abs(nowSec - parsedTs) > 300) {
    return false;
  }

  const signedPayload = `${timestamp}.${rawBody.toString('utf8')}`;
  const expected = crypto
    .createHmac('sha256', webhookSecret)
    .update(signedPayload, 'utf8')
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  return signatures.some((sig) => {
    const sigBuf = Buffer.from(sig, 'utf8');
    return (
      sigBuf.length === expectedBuf.length &&
      crypto.timingSafeEqual(expectedBuf, sigBuf)
    );
  });
}
