import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface TossPendingOrder {
  orderId: string;
  uid: string;
  email: string;
  amount: number;
  orderName: string;
  status: 'pending' | 'confirmed' | 'failed';
  paymentKey?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TossConfirmResponse {
  paymentKey: string;
  orderId: string;
  orderName?: string;
  status: string;
  totalAmount: number;
  method?: string;
  approvedAt?: string;
  receipt?: {
    url?: string;
  };
}

export const PRO_MEMBERSHIP_PRICE_USD = 10;
export const PRO_MEMBERSHIP_FALLBACK_USD_KRW = 1450;
export const PRO_MEMBERSHIP_ORDER_NAME = 'H뉴스차트 Pro 멤버십 (30일 · $10)';

export function computeProMembershipPriceKrw(
  usdKrwRate?: number | null
): number {
  const rate =
    typeof usdKrwRate === 'number' &&
    Number.isFinite(usdKrwRate) &&
    usdKrwRate >= 800 &&
    usdKrwRate <= 3000
      ? usdKrwRate
      : PRO_MEMBERSHIP_FALLBACK_USD_KRW;
  return Math.round((PRO_MEMBERSHIP_PRICE_USD * rate) / 100) * 100;
}

export function getTossClientKey(): string {
  return (
    process.env.TOSS_CLIENT_KEY ||
    process.env.VITE_TOSS_CLIENT_KEY ||
    ''
  ).trim();
}

export function getTossSecretKey(): string {
  return (
    process.env.TOSS_SECRET_KEY ||
    process.env.VITE_TOSS_SECRET_KEY ||
    ''
  ).trim();
}

export function isTossConfigured(): boolean {
  return Boolean(getTossClientKey() && getTossSecretKey());
}

export function buildTossCustomerKey(uid: string): string {
  const hash = crypto
    .createHash('sha256')
    .update(`hnewschart:toss:${uid}`)
    .digest('hex')
    .slice(0, 24);
  return `hnc_${hash}`;
}

export function generateTossOrderId(): string {
  return `hnc_pro_${crypto.randomBytes(12).toString('hex')}`;
}

export class TossOrderStore {
  private readonly dataDir: string;
  private readonly filePath: string;
  private readonly orders = new Map<string, TossPendingOrder>();

  constructor(baseDir: string) {
    this.dataDir = path.resolve(baseDir, '.data');
    const candidatePath = path.resolve(this.dataDir, 'toss-orders.json');
    if (!candidatePath.startsWith(this.dataDir + path.sep)) {
      throw new Error('Invalid Toss order storage path');
    }
    this.filePath = candidatePath;
    this.loadFromDisk();
  }

  private loadFromDisk(): void {
    try {
      if (!fs.existsSync(this.filePath)) return;
      const raw = fs.readFileSync(this.filePath, 'utf8');
      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed)) return;
      for (const item of parsed) {
        if (
          item &&
          typeof item === 'object' &&
          typeof (item as TossPendingOrder).orderId === 'string' &&
          typeof (item as TossPendingOrder).uid === 'string' &&
          typeof (item as TossPendingOrder).amount === 'number'
        ) {
          const order = item as TossPendingOrder;
          this.orders.set(order.orderId, order);
        }
      }
    } catch {
      // Start empty if unreadable
    }
  }

  private saveToDisk(): void {
    try {
      fs.mkdirSync(this.dataDir, { recursive: true });
      const tempPath = path.resolve(this.dataDir, 'toss-orders.tmp.json');
      if (!tempPath.startsWith(this.dataDir + path.sep)) return;

      // Prune expired pending orders older than 24h when saving
      const cutoff = Date.now() - 24 * 60 * 60 * 1000;
      for (const [id, ord] of this.orders.entries()) {
        if (
          ord.status === 'pending' &&
          Date.parse(ord.createdAt) < cutoff
        ) {
          this.orders.delete(id);
        }
      }

      fs.writeFileSync(
        tempPath,
        JSON.stringify(Array.from(this.orders.values()), null, 2),
        'utf8'
      );
      fs.renameSync(tempPath, this.filePath);
    } catch {
      // Ignore write failures on read-only filesystems
    }
  }

  get(orderId: string): TossPendingOrder | undefined {
    return this.orders.get(orderId);
  }

  upsert(order: TossPendingOrder): void {
    this.orders.set(order.orderId, order);
    this.saveToDisk();
  }
}

export async function confirmTossPayment(params: {
  paymentKey: string;
  orderId: string;
  amount: number;
}): Promise<TossConfirmResponse> {
  const secretKey = getTossSecretKey();
  if (!secretKey) {
    throw new Error('토스페이먼츠 시크릿 키(TOSS_SECRET_KEY)가 설정되지 않았습니다.');
  }

  const encodedAuth = Buffer.from(`${secretKey}:`, 'utf8').toString('base64');
  const response = await fetch('https://api.tosspayments.com/v1/payments/confirm', {
    method: 'POST',
    signal: AbortSignal.timeout(12000),
    headers: {
      Authorization: `Basic ${encodedAuth}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      paymentKey: params.paymentKey,
      orderId: params.orderId,
      amount: params.amount,
    }),
  });

  const data = (await response.json()) as Partial<TossConfirmResponse> & {
    code?: string;
    message?: string;
  };

  if (!response.ok || !data.paymentKey || !data.orderId) {
    throw new Error(
      data.message || `토스페이먼츠 결제 승인 실패 (HTTP ${response.status})`
    );
  }

  return data as TossConfirmResponse;
}
