import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, ExternalLink, FileText, Printer, X } from 'lucide-react';
import { BUSINESS_INFO } from '../config/business';
import { InvoiceRecord } from '../types/invoice';

interface InvoiceModalProps {
  invoice: InvoiceRecord | null;
  defaultLang?: 'ko' | 'en';
  onClose: () => void;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDateDisplay(iso?: string, lang: 'ko' | 'en' = 'ko'): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  if (lang === 'ko') return `${yyyy}년 ${mm}월 ${dd}일`;
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatAmountDisplay(invoice: InvoiceRecord, docLang: 'ko' | 'en'): string {
  if (invoice.currency === 'KRW' && invoice.amountKrw > 0) {
    const krwText = `₩${invoice.amountKrw.toLocaleString()}`;
    return invoice.amountUsd > 0
      ? `${krwText} ($${invoice.amountUsd})`
      : docLang === 'ko'
        ? `${invoice.amountKrw.toLocaleString()}원`
        : krwText;
  }
  return `$${invoice.amountUsd.toFixed(2)}`;
}

function buildStandaloneInvoiceHtml(
  invoice: InvoiceRecord,
  docLang: 'ko' | 'en'
): string {
  const isKo = docLang === 'ko';
  const titleText = isKo ? '거래명세서 · 영수증' : 'INVOICE / RECEIPT';
  const amountText = formatAmountDisplay(invoice, docLang);
  const periodText = invoice.periodStart
    ? invoice.periodEnd
      ? `${formatDateDisplay(invoice.periodStart, docLang)} ~ ${formatDateDisplay(invoice.periodEnd, docLang)}`
      : formatDateDisplay(invoice.periodStart, docLang)
    : '-';

  return `<!doctype html>
<html lang="${isKo ? 'ko' : 'en'}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(titleText)} - ${escapeHtml(invoice.invoiceNumber)}</title>
  <style>
    body { font-family: "IBM Plex Sans KR", "Apple SD Gothic Neo", -apple-system, sans-serif; color: #111827; margin: 0; padding: 32px; background: #f8fafc; }
    .sheet { max-width: 760px; margin: 0 auto; background: #fff; border: 1px solid #d1d5db; border-radius: 10px; padding: 36px; }
    .head { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #111827; padding-bottom: 18px; }
    .brand { font-size: 13px; color: #1a73e8; font-weight: 700; margin-bottom: 4px; }
    h1 { margin: 0; font-size: 24px; letter-spacing: -0.02em; }
    .meta { text-align: right; font-size: 12px; color: #4b5563; line-height: 1.6; }
    .badge { display: inline-block; padding: 2px 8px; border-radius: 4px; font-weight: 700; font-size: 11px; margin-top: 4px; }
    .paid { background: #e6f4ea; color: #137333; }
    .void { background: #fce8e6; color: #c5221f; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 20px; }
    .box { border: 1px solid #e5e7eb; border-radius: 8px; padding: 14px; font-size: 12px; line-height: 1.7; background: #f9fafb; }
    .box-title { font-weight: 700; color: #111827; margin-bottom: 6px; font-size: 13px; border-bottom: 1px solid #e5e7eb; padding-bottom: 4px; }
    table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 13px; }
    th { background: #f3f4f6; text-align: left; padding: 10px 12px; border-top: 1px solid #d1d5db; border-bottom: 1px solid #d1d5db; font-weight: 700; }
    td { padding: 12px; border-bottom: 1px solid #e5e7eb; }
    .right { text-align: right; }
    .total-box { margin-top: 16px; text-align: right; font-size: 16px; font-weight: 700; }
    .notice { margin-top: 24px; padding: 12px 14px; border-radius: 8px; background: #eff6ff; border: 1px solid #bfdbfe; font-size: 11px; color: #1e3a8a; line-height: 1.6; }
    .footer { margin-top: 22px; font-size: 11px; color: #6b7280; text-align: center; }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="head">
      <div>
        <div class="brand">${escapeHtml(BUSINESS_INFO.companyName)}</div>
        <h1>${escapeHtml(titleText)}</h1>
      </div>
      <div class="meta">
        <div><strong>${isKo ? '문서번호' : 'Invoice No.'}:</strong> ${escapeHtml(invoice.invoiceNumber)}</div>
        <div><strong>${isKo ? '발행일자' : 'Issued Date'}:</strong> ${escapeHtml(formatDateDisplay(invoice.issuedAt, docLang))}</div>
        <span class="badge ${invoice.status === 'paid' ? 'paid' : 'void'}">${invoice.status === 'paid' ? (isKo ? '결제완료 (PAID)' : 'PAID') : (isKo ? '취소됨 (VOID)' : 'VOID')}</span>
      </div>
    </div>

    <div class="grid">
      <div class="box">
        <div class="box-title">${isKo ? '공급자 정보 (Supplier)' : 'Supplier Information'}</div>
        <div><strong>${isKo ? '상호' : 'Company'}:</strong> ${escapeHtml(BUSINESS_INFO.companyName)}</div>
        <div><strong>${isKo ? '대표자' : 'CEO'}:</strong> ${escapeHtml(BUSINESS_INFO.ceo)}</div>
        <div><strong>${isKo ? '사업자등록번호' : 'Business Reg. No.'}:</strong> ${escapeHtml(BUSINESS_INFO.registrationNumber)} (${isKo ? '간이과세자' : 'Simplified Taxpayer'})</div>
        <div><strong>${isKo ? '통신판매업신고' : 'E-Commerce Reg.'}:</strong> ${escapeHtml(BUSINESS_INFO.ecommerceNumber)}</div>
        <div><strong>${isKo ? '소재지' : 'Address'}:</strong> ${escapeHtml(BUSINESS_INFO.address)}</div>
        <div><strong>${isKo ? '연락처' : 'Contact'}:</strong> ${escapeHtml(BUSINESS_INFO.supportEmail)} / ${escapeHtml(BUSINESS_INFO.supportPhone)}</div>
      </div>

      <div class="box">
        <div class="box-title">${isKo ? '공급받는자 정보 (Bill To)' : 'Bill To'}</div>
        <div><strong>${isKo ? '성명 · 상호' : 'Customer'}:</strong> ${escapeHtml(invoice.customerName)}</div>
        <div><strong>${isKo ? '이메일' : 'Email'}:</strong> ${escapeHtml(invoice.email)}</div>
        ${invoice.customerBizNo ? `<div><strong>${isKo ? '사업자등록번호' : 'Tax / Reg. No.'}:</strong> ${escapeHtml(invoice.customerBizNo)}</div>` : ''}
        <div><strong>${isKo ? '결제수단' : 'Payment Method'}:</strong> ${escapeHtml(invoice.paymentMethod)}</div>
        <div><strong>${isKo ? '이용기간' : 'Service Period'}:</strong> ${escapeHtml(periodText)}</div>
        ${invoice.orderId ? `<div><strong>${isKo ? '주문번호' : 'Order ID'}:</strong> ${escapeHtml(invoice.orderId)}</div>` : ''}
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>${isKo ? '품목 및 내역' : 'Description'}</th>
          <th class="right">${isKo ? '수량' : 'Qty'}</th>
          <th class="right">${isKo ? '결제금액 (부가세 포함)' : 'Amount (VAT incl.)'}</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>${escapeHtml(invoice.itemName)}</td>
          <td class="right">1</td>
          <td class="right"><strong>${escapeHtml(amountText)}</strong></td>
        </tr>
      </tbody>
    </table>

    <div class="total-box">
      ${isKo ? '합계 금액' : 'Total Paid'}: ${escapeHtml(amountText)}
    </div>

    <div class="notice">
      ${
        isKo
          ? '세무 안내: 본 사업자는 부가가치세법상 간이과세자로 세금계산서 발행 대상이 아니며, 카드·간편결제 시 전자결제대행사(토스페이먼츠/Stripe)가 발급한 매출전표가 적격증빙으로 인정됩니다.'
          : 'Tax Note: Issued by (H)NewsChart (Hnewschart.com), a Simplified Taxpayer under Korean VAT Law. Card/easy-pay transactions are backed by an official PG sales receipt.'
      }
      ${invoice.note ? `<br /><strong>${isKo ? '비고' : 'Note'}:</strong> ${escapeHtml(invoice.note)}` : ''}
    </div>

    <div class="footer">${escapeHtml(BUSINESS_INFO.siteUrl)} · ${escapeHtml(BUSINESS_INFO.supportEmail)}</div>
  </div>
</body>
</html>`;
}

export function InvoiceModal({
  invoice,
  defaultLang = 'ko',
  onClose,
}: InvoiceModalProps) {
  const [docLang, setDocLang] = useState<'ko' | 'en'>(defaultLang);

  useEffect(() => {
    setDocLang(defaultLang);
  }, [defaultLang, invoice?.id]);

  useEffect(() => {
    if (!invoice) return;
    document.body.classList.add('printing-invoice');
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.classList.remove('printing-invoice');
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [invoice, onClose]);

  if (!invoice || typeof document === 'undefined') return null;

  const isKo = docLang === 'ko';
  const amountDisplay = formatAmountDisplay(invoice, docLang);
  const periodDisplay = invoice.periodStart
    ? invoice.periodEnd
      ? `${formatDateDisplay(invoice.periodStart, docLang)} ~ ${formatDateDisplay(invoice.periodEnd, docLang)}`
      : formatDateDisplay(invoice.periodStart, docLang)
    : '-';

  const handleDownloadHtml = () => {
    const html = buildStandaloneInvoiceHtml(invoice, docLang);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `HNewsChart-Invoice-${invoice.invoiceNumber}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return createPortal(
    <div
      className="invoice-print-backdrop fixed inset-0 z-[60] flex items-end justify-center bg-neutral-950/60 p-0 backdrop-blur-[2px] sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="invoice-modal-title"
      onClick={onClose}
    >
      <div
        className="invoice-print-dialog flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Toolbar (hidden when printing) */}
        <div className="invoice-no-print flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 bg-[#F8F9FA] px-5 py-3.5 sm:px-6">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-[#1A73E8]" aria-hidden="true" />
            <h2
              id="invoice-modal-title"
              className="text-sm font-bold text-neutral-900"
            >
              {isKo ? '인보이스 · 거래명세서 보기' : 'Official Invoice / Receipt'}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-neutral-200 bg-white p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setDocLang('ko')}
                className={`rounded-md px-2.5 py-1 transition-colors ${
                  isKo
                    ? 'bg-[#1A73E8] text-white'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                한국어
              </button>
              <button
                type="button"
                onClick={() => setDocLang('en')}
                className={`rounded-md px-2.5 py-1 transition-colors ${
                  !isKo
                    ? 'bg-[#1A73E8] text-white'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                English
              </button>
            </div>

            {invoice.receiptUrl && (
              <a
                href={invoice.receiptUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isKo ? '토스 매출전표' : 'Card Receipt'}</span>
              </a>
            )}

            <button
              type="button"
              onClick={handleDownloadHtml}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-1 text-xs font-semibold text-neutral-700 transition-colors hover:border-[#4285F4] hover:text-[#1A73E8]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isKo ? '파일 저장' : 'Save HTML'}</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-[#1A73E8] px-3.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-[#1557B0]"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isKo ? '인쇄 · PDF 저장' : 'Print / Save PDF'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="인보이스 창 닫기"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-200/70 hover:text-neutral-900"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Printable Document Sheet */}
        <div
          id="invoice-print-area"
          className="overflow-y-auto bg-white px-6 py-6 sm:px-8 sm:py-7"
        >
          {/* Title & Metadata */}
          <div className="flex flex-col justify-between gap-4 border-b-2 border-neutral-900 pb-4 sm:flex-row sm:items-start">
            <div>
              <p className="text-xs font-bold tracking-wide text-[#1A73E8]">
                {BUSINESS_INFO.companyName}
              </p>
              <h3 className="mt-1 text-2xl font-bold tracking-tight text-neutral-900">
                {isKo ? '거래명세서 · 영수증' : 'INVOICE / RECEIPT'}
              </h3>
            </div>

            <div className="text-left text-xs leading-relaxed text-neutral-600 sm:text-right">
              <div>
                <span className="font-semibold text-neutral-800">
                  {isKo ? '문서번호' : 'Invoice No.'}:
                </span>{' '}
                <span className="font-mono font-semibold text-neutral-900">
                  {invoice.invoiceNumber}
                </span>
              </div>
              <div>
                <span className="font-semibold text-neutral-800">
                  {isKo ? '발행일자' : 'Issued'}:
                </span>{' '}
                {formatDateDisplay(invoice.issuedAt, docLang)}
              </div>
              <div className="mt-1">
                <span
                  className={`inline-block rounded px-2 py-0.5 text-[11px] font-bold ${
                    invoice.status === 'paid'
                      ? 'bg-[#E6F4EA] text-[#137333]'
                      : 'bg-red-50 text-[#C5221F]'
                  }`}
                >
                  {invoice.status === 'paid'
                    ? isKo
                      ? '결제완료 (PAID)'
                      : 'PAID'
                    : isKo
                      ? '취소됨 (VOID)'
                      : 'VOID'}
                </span>
              </div>
            </div>
          </div>

          {/* Supplier & Customer Grid */}
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="relative rounded-xl border border-neutral-200 bg-[#F8F9FA] p-4 text-xs leading-relaxed text-neutral-700">
              <div className="mb-2 border-b border-neutral-200 pb-1.5 font-bold text-neutral-900">
                {isKo ? '공급자 (Supplier)' : 'Supplier'}
              </div>
              {/* Red Seal Stamp */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute right-3.5 top-3 flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#C5221F]/75 text-center text-[9px] font-bold leading-tight text-[#C5221F]/80"
              >
                {BUSINESS_INFO.ceo}
                <br />인
              </div>
              <div>
                <strong className="text-neutral-900">
                  {isKo ? '상호' : 'Company'}:
                </strong>{' '}
                {BUSINESS_INFO.companyName}
              </div>
              <div>
                <strong className="text-neutral-900">
                  {isKo ? '대표자' : 'CEO'}:
                </strong>{' '}
                {BUSINESS_INFO.ceo}
              </div>
              <div className="tabular-nums">
                <strong className="text-neutral-900">
                  {isKo ? '사업자번호' : 'Reg. No.'}:
                </strong>{' '}
                {BUSINESS_INFO.registrationNumber}{' '}
                <span className="text-neutral-500">
                  ({isKo ? '간이과세자' : 'Simplified Taxpayer'})
                </span>
              </div>
              <div>
                <strong className="text-neutral-900">
                  {isKo ? '통신판매업' : 'E-Com No.'}:
                </strong>{' '}
                {BUSINESS_INFO.ecommerceNumber}
              </div>
              <div>
                <strong className="text-neutral-900">
                  {isKo ? '소재지' : 'Address'}:
                </strong>{' '}
                {BUSINESS_INFO.address}
              </div>
              <div>
                <strong className="text-neutral-900">
                  {isKo ? '연락처' : 'Contact'}:
                </strong>{' '}
                {BUSINESS_INFO.supportEmail} · {BUSINESS_INFO.supportPhone}
              </div>
            </div>

            <div className="rounded-xl border border-neutral-200 bg-[#F8F9FA] p-4 text-xs leading-relaxed text-neutral-700">
              <div className="mb-2 border-b border-neutral-200 pb-1.5 font-bold text-neutral-900">
                {isKo ? '공급받는자 (Bill To)' : 'Bill To'}
              </div>
              <div>
                <strong className="text-neutral-900">
                  {isKo ? '성명 · 상호' : 'Customer'}:
                </strong>{' '}
                {invoice.customerName}
              </div>
              <div>
                <strong className="text-neutral-900">
                  {isKo ? '이메일' : 'Email'}:
                </strong>{' '}
                {invoice.email}
              </div>
              {invoice.customerBizNo && (
                <div className="tabular-nums">
                  <strong className="text-neutral-900">
                    {isKo ? '사업자번호' : 'Tax ID'}:
                  </strong>{' '}
                  {invoice.customerBizNo}
                </div>
              )}
              <div>
                <strong className="text-neutral-900">
                  {isKo ? '결제수단' : 'Payment'}:
                </strong>{' '}
                {invoice.paymentMethod}
              </div>
              <div className="tabular-nums">
                <strong className="text-neutral-900">
                  {isKo ? '이용기간' : 'Period'}:
                </strong>{' '}
                {periodDisplay}
              </div>
              {invoice.orderId && (
                <div className="truncate">
                  <strong className="text-neutral-900">
                    {isKo ? '주문번호' : 'Order ID'}:
                  </strong>{' '}
                  <span className="font-mono text-[11px]">{invoice.orderId}</span>
                </div>
              )}
            </div>
          </div>

          {/* Line Items */}
          <div className="mt-5 overflow-hidden rounded-xl border border-neutral-200">
            <table className="w-full border-collapse text-left text-xs sm:text-sm">
              <thead className="border-b border-neutral-200 bg-neutral-100 text-neutral-700">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">
                    {isKo ? '품목 및 내역' : 'Item Description'}
                  </th>
                  <th className="px-4 py-2.5 text-right font-semibold">
                    {isKo ? '수량' : 'Qty'}
                  </th>
                  <th className="px-4 py-2.5 text-right font-semibold">
                    {isKo ? '결제 금액 (VAT 포함)' : 'Amount (VAT incl.)'}
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-neutral-100">
                  <td className="px-4 py-3.5 font-medium text-neutral-900">
                    {invoice.itemName}
                  </td>
                  <td className="px-4 py-3.5 text-right tabular-nums text-neutral-600">
                    1
                  </td>
                  <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-neutral-900">
                    {amountDisplay}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex items-center justify-end gap-3 text-base font-bold text-neutral-900 tabular-nums">
            <span className="text-xs font-medium text-neutral-500">
              {isKo ? '총 합계 금액' : 'Total Amount'}
            </span>
            <span className="text-lg text-[#1A73E8]">{amountDisplay}</span>
          </div>

          {/* Tax & Note Box */}
          <div className="mt-5 rounded-xl border border-[#4285F4]/30 bg-[#E8F0FE]/45 px-4 py-3 text-xs leading-relaxed text-neutral-700">
            <p className="font-semibold text-neutral-900">
              {isKo
                ? '세무 · 증빙 안내 (간이과세자)'
                : 'Tax & Receipt Information (Simplified Taxpayer)'}
            </p>
            <p className="mt-1">
              {isKo
                ? '본 사업자는 부가가치세법상 간이과세자로 세금계산서 발행 대상이 아니며, 카드·간편결제 시 결제대행사(토스페이먼츠/Stripe)가 발급하는 매출전표가 적격증빙으로 인정됩니다.'
                : 'This document is an official payment statement issued by (H)뉴스차트(Hnewschart.com), registered as a Simplified Taxpayer under Korean VAT Law.'}
            </p>
            {invoice.note && (
              <p className="mt-1.5 border-t border-[#4285F4]/20 pt-1.5 text-neutral-800">
                <strong>{isKo ? '비고' : 'Note'}:</strong> {invoice.note}
              </p>
            )}
          </div>

          <div className="mt-5 text-center text-[11px] text-neutral-400">
            {BUSINESS_INFO.siteUrl} · {BUSINESS_INFO.supportEmail}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
