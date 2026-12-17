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
