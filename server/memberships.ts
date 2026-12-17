import fs from 'node:fs';
import path from 'node:path';

export type MembershipPlan = 'free' | 'pro';
export type MembershipStatus = 'inactive' | 'active' | 'canceled' | 'past_due';
export type MembershipSource = 'toss' | 'stripe' | 'admin';

export interface MembershipRecord {
  uid: string;
  email: string;
  plan: MembershipPlan;
  status: MembershipStatus;
  source: MembershipSource;
  tossOrderId?: string;
  tossPaymentKey?: string;
  latestReceiptUrl?: string;
  latestInvoiceId?: string;
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  currentPeriodEnd?: string;
  updatedAt: string;
}

export class MembershipStore {
  private readonly dataDir: string;
  private readonly filePath: string;
  private readonly records = new Map<string, MembershipRecord>();

  constructor(baseDir: string) {
    this.dataDir = path.resolve(baseDir, '.data');
    const candidatePath = path.resolve(this.dataDir, 'memberships.json');
    if (!candidatePath.startsWith(this.dataDir + path.sep)) {
      throw new Error('Invalid membership storage path');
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
          typeof (item as MembershipRecord).uid === 'string' &&
          typeof (item as MembershipRecord).email === 'string' &&
          ((item as MembershipRecord).plan === 'free' ||
            (item as MembershipRecord).plan === 'pro')
        ) {
          const rec = item as MembershipRecord;
          this.records.set(rec.uid, rec);
        }
      }
    } catch {
      // Start empty if unreadable
    }
  }

  private saveToDisk(): void {
    try {
      fs.mkdirSync(this.dataDir, { recursive: true });
      const tempPath = path.resolve(this.dataDir, 'memberships.tmp.json');
      if (!tempPath.startsWith(this.dataDir + path.sep)) return;

      fs.writeFileSync(
        tempPath,
        JSON.stringify(Array.from(this.records.values()), null, 2),
        'utf8'
      );
      fs.renameSync(tempPath, this.filePath);
    } catch {
      // Ignore write failures on read-only filesystems
    }
  }

  get(uid: string): MembershipRecord | undefined {
    return this.records.get(uid);
  }

  findByCustomerId(customerId: string): MembershipRecord | undefined {
    for (const rec of this.records.values()) {
      if (rec.stripeCustomerId === customerId) {
        return rec;
      }
    }
    return undefined;
  }

  findBySubscriptionId(subscriptionId: string): MembershipRecord | undefined {
    for (const rec of this.records.values()) {
      if (rec.stripeSubscriptionId === subscriptionId) {
        return rec;
      }
    }
    return undefined;
  }

  upsert(record: MembershipRecord): void {
    this.records.set(record.uid, record);
    this.saveToDisk();
  }

  listAll(): MembershipRecord[] {
    return Array.from(this.records.values()).sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt)
    );
  }
}
