import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export type InvoiceSource = 'toss' | 'stripe' | 'manual' | 'admin';
export type InvoiceCurrency = 'KRW' | 'USD';
export type InvoiceStatus = 'paid' | 'void';

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  uid?: string;
  email: string;
  customerName: string;
  customerBizNo?: string;
  itemName: string;
  source: InvoiceSource;
  paymentMethod: string;
  currency: InvoiceCurrency;
  amountUsd: number;
  amountKrw: number;
  usdKrwRate?: number;
  orderId?: string;
  paymentKey?: string;
  receiptUrl?: string;
  periodStart?: string;
  periodEnd?: string;
  issuedAt: string;
  status: InvoiceStatus;
  note?: string;
  createdBy: 'system' | 'admin';
}

export class InvoiceStore {
  private readonly dataDir: string;
  private readonly filePath: string;
  private readonly records = new Map<string, InvoiceRecord>();

  constructor(baseDir: string) {
    this.dataDir = path.resolve(baseDir, '.data');
    const candidatePath = path.resolve(this.dataDir, 'invoices.json');
    if (!candidatePath.startsWith(this.dataDir + path.sep)) {
      throw new Error('Invalid invoice storage path');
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
          typeof (item as InvoiceRecord).id === 'string' &&
          typeof (item as InvoiceRecord).invoiceNumber === 'string' &&
          typeof (item as InvoiceRecord).email === 'string'
        ) {
          const rec = item as InvoiceRecord;
          this.records.set(rec.id, rec);
        }
      }
    } catch {
      // Start empty if unreadable
    }
  }

  private saveToDisk(): void {
    try {
      fs.mkdirSync(this.dataDir, { recursive: true });
      const tempPath = path.resolve(this.dataDir, 'invoices.tmp.json');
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

  get(id: string): InvoiceRecord | undefined {
    return this.records.get(id);
  }

  findByOrderId(orderId: string): InvoiceRecord | undefined {
    for (const rec of this.records.values()) {
      if (rec.orderId === orderId) {
        return rec;
      }
    }
    return undefined;
  }

  listByUser(uid: string, email: string): InvoiceRecord[] {
    const normalizedEmail = email.trim().toLowerCase();
    return Array.from(this.records.values())
      .filter(
        (rec) =>
          (uid && rec.uid === uid) ||
          (normalizedEmail && rec.email.trim().toLowerCase() === normalizedEmail)
      )
      .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));
  }

  listAll(): InvoiceRecord[] {
    return Array.from(this.records.values()).sort((a, b) =>
      b.issuedAt.localeCompare(a.issuedAt)
    );
  }

  private generateNextInvoiceNumber(dateIso: string): string {
    const dt = new Date(dateIso);
    const yyyy = Number.isNaN(dt.getTime())
      ? new Date().getUTCFullYear()
      : dt.getFullYear();
    const mm = String(
      (Number.isNaN(dt.getTime()) ? new Date().getMonth() : dt.getMonth()) + 1
    ).padStart(2, '0');
    const dd = String(
      Number.isNaN(dt.getTime()) ? new Date().getDate() : dt.getDate()
    ).padStart(2, '0');
    const prefix = `HNC-${yyyy}${mm}${dd}-`;

    let maxSeq = 0;
    for (const rec of this.records.values()) {
      if (rec.invoiceNumber.startsWith(prefix)) {
        const suffix = Number(rec.invoiceNumber.slice(prefix.length));
        if (Number.isInteger(suffix) && suffix > maxSeq) {
          maxSeq = suffix;
        }
      }
    }
    return `${prefix}${String(maxSeq + 1).padStart(4, '0')}`;
  }

  create(
    input: Omit<InvoiceRecord, 'id' | 'invoiceNumber'> & {
      id?: string;
      invoiceNumber?: string;
    }
  ): InvoiceRecord {
    const issuedAt = input.issuedAt || new Date().toISOString();
    const record: InvoiceRecord = {
      ...input,
      email: input.email.trim().toLowerCase(),
      id: input.id || `inv_${crypto.randomBytes(10).toString('hex')}`,
      invoiceNumber:
        input.invoiceNumber || this.generateNextInvoiceNumber(issuedAt),
      issuedAt,
    };
    this.records.set(record.id, record);
    this.saveToDisk();
    return record;
  }

  upsert(record: InvoiceRecord): void {
    this.records.set(record.id, record);
    this.saveToDisk();
  }
}
