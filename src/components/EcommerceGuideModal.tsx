import { useEffect, useState } from 'react';
import { Check, Download, ExternalLink, X } from 'lucide-react';
import { BUSINESS_INFO } from '../config/business';
import { useLanguage } from '../context/LanguageContext';
import { localizeBusinessField } from '../lib/i18n';
import { ECOMMERCE_MODAL_MESSAGES } from '../lib/i18nModals';
import { IbkEscrowBadge } from './IbkEscrowBadge';

interface EcommerceGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function EcommerceGuideModal({
  isOpen,
  onClose,
}: EcommerceGuideModalProps) {
  const { lang, t } = useLanguage();
  const [checkedDocs, setCheckedDocs] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const msg = ECOMMERCE_MODAL_MESSAGES[lang];

  const toggleDoc = (id: string) => {
    setCheckedDocs((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const completedCount = msg.docs.filter((doc) => checkedDocs[doc.id]).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-neutral-950/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ecommerce-guide-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4 sm:px-7">
          <div>
            <h2
              id="ecommerce-guide-title"
              className="text-lg font-bold text-neutral-900 sm:text-xl"
            >
              {msg.title}
            </h2>
            <p className="mt-0.5 text-xs text-neutral-500">{msg.subtitle}</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={msg.closeAria}
            className="ml-3 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto px-5 py-6 sm:px-7">
          {/* Section 01: Current Registered Metadata */}
          <section aria-labelledby="ecom-sec-1">
            <h3
              id="ecom-sec-1"
              className="text-sm font-bold text-neutral-900"
            >
              {msg.sec1Title}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-neutral-500">
              {msg.sec1Desc}
            </p>

            <dl className="mt-3 divide-y divide-neutral-100 border-y border-neutral-200 text-xs">
              <div className="grid grid-cols-3 gap-3 py-2.5">
                <dt className="font-medium text-neutral-500">
                  {msg.bizNameCeoLabel}
                </dt>
                <dd className="col-span-2 font-medium text-neutral-900">
                  {BUSINESS_INFO.companyName} ·{' '}
                  {localizeBusinessField(BUSINESS_INFO.ceo, 'ceo', t)}
                </dd>
              </div>
              <div className="grid grid-cols-3 gap-3 py-2.5">
                <dt className="font-medium text-neutral-500">
                  {msg.bizRegLabel}
                </dt>
                <dd className="col-span-2 tabular-nums text-neutral-900">
                  {localizeBusinessField(
                    BUSINESS_INFO.registrationNumber,
                    'regNo',
                    t
                  )}
                </dd>
              </div>
              <div className="grid grid-cols-3 gap-3 py-2.5">
                <dt className="font-medium text-neutral-500">
                  {msg.bizEcomLabel}
                </dt>
                <dd className="col-span-2 tabular-nums font-semibold text-[#1A73E8]">
                  {localizeBusinessField(
                    BUSINESS_INFO.ecommerceNumber,
                    'ecomNo',
                    t
                  )}
                </dd>
              </div>
              <div className="grid grid-cols-3 gap-3 py-2.5">
                <dt className="font-medium text-neutral-500">
                  {msg.bizContactLabel}
                </dt>
                <dd className="col-span-2 tabular-nums text-neutral-700">
                  {BUSINESS_INFO.supportPhone} · {BUSINESS_INFO.supportEmail}
                </dd>
              </div>
              <div className="grid grid-cols-3 gap-3 py-2.5">
                <dt className="font-medium text-neutral-500">
                  {t.bizDomainLabel}
                </dt>
                <dd className="col-span-2 font-medium text-neutral-900">
                  {BUSINESS_INFO.siteUrl}
                </dd>
              </div>
            </dl>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <a
                href="/hnewschart-ecommerce-report.pdf"
                download="통신판매업_신고서_H뉴스차트.pdf"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#4285F4]/40 bg-[#E8F0FE]/70 px-3 py-1.5 text-xs font-semibold text-[#1A73E8] transition-colors hover:bg-[#E8F0FE]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {lang === 'ko'
                    ? '작성된 통신판매업 신고서 (PDF)'
                    : 'E-Commerce Declaration Form (PDF)'}
                </span>
              </a>
              <a
                href="/hnewschart-ecommerce-report.jpg"
                download="통신판매업_신고서_H뉴스차트.jpg"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-700 transition-colors hover:bg-neutral-50"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {lang === 'ko'
                    ? '신고서 이미지 (JPG)'
                    : 'Declaration Form (JPG)'}
                </span>
              </a>
              <a
                href="/hnewschart-business-plan.pdf"
                download="토스페이먼츠_사업계획서_H뉴스차트.pdf"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {lang === 'ko'
                    ? '토스페이먼츠 제출용 사업계획서 (PDF)'
                    : 'Toss PG Business Plan (PDF)'}
                </span>
              </a>
              <a
                href="/hnewschart-escrow-exemption.pdf"
                download="구매안전서비스_비적용_소명서_H뉴스차트.pdf"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {lang === 'ko'
                    ? '구매안전서비스 비적용 소명서 (PDF)'
                    : 'Escrow Exemption Statement (PDF)'}
                </span>
              </a>
              <a
                href="/hnewschart-escrow-exemption.jpg"
                download="구매안전서비스_비적용_소명서_H뉴스차트.jpg"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-700 transition-colors hover:bg-neutral-50"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {lang === 'ko'
                    ? '소명서 이미지 (JPG)'
                    : 'Exemption Statement (JPG)'}
                </span>
              </a>
              <IbkEscrowBadge compact />
            </div>
          </section>

          {/* Section 02: Required Documents Checklist */}
          <section aria-labelledby="ecom-sec-2" className="mt-7">
            <div className="flex items-baseline justify-between gap-2">
              <h3
                id="ecom-sec-2"
                className="text-sm font-bold text-neutral-900"
              >
                {msg.sec2Title}
              </h3>
              <span className="text-xs font-medium text-neutral-500 tabular-nums">
                {msg.readyCountLabel} {completedCount} / {msg.docs.length}
              </span>
            </div>

            <ul className="mt-3 divide-y divide-neutral-100 border-y border-neutral-200">
              {msg.docs.map((doc) => {
                const isChecked = Boolean(checkedDocs[doc.id]);
                return (
                  <li key={doc.id}>
                    <button
                      type="button"
                      onClick={() => toggleDoc(doc.id)}
                      aria-pressed={isChecked}
                      className="flex w-full items-start gap-3 py-3 text-left transition-colors hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1A73E8]"
                    >
                      <span
                        aria-hidden="true"
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                          isChecked
                            ? 'border-[#1A73E8] bg-[#1A73E8] text-white'
                            : 'border-neutral-300 bg-white text-transparent'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" />
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-2">
                          <span
                            className={`text-sm font-semibold ${
                              isChecked
                                ? 'text-neutral-400 line-through'
                                : 'text-neutral-900'
                            }`}
                          >
                            {doc.title}
                          </span>
                          <span className="text-[11px] font-medium text-neutral-400">
                            · {doc.badge}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-[1.65] text-neutral-600">
                          {doc.detail}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Section 03: Gov24 Step-by-Step Guide */}
          <section aria-labelledby="ecom-sec-3" className="mt-7">
            <h3
              id="ecom-sec-3"
              className="text-sm font-bold text-neutral-900"
            >
              {msg.sec3Title}
            </h3>

            <ol className="mt-3 divide-y divide-neutral-100 border-y border-neutral-200">
              {msg.steps.map((item) => (
                <li key={item.step} className="flex items-start gap-3.5 py-3.5">
                  <span className="w-6 shrink-0 pt-0.5 text-sm font-bold tabular-nums text-[#1A73E8]">
                    {item.step}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-sm font-semibold text-neutral-900">
                      {item.title}
                    </h4>
                    <p className="mt-1 text-xs leading-[1.65] text-neutral-600">
                      {item.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {/* Section 04: Post-approval Note */}
          <section aria-labelledby="ecom-sec-4" className="mt-7">
            <h3
              id="ecom-sec-4"
              className="text-sm font-bold text-neutral-900"
            >
              {msg.sec4Title}
            </h3>
            <p className="mt-1.5 text-xs leading-[1.7] text-neutral-600">
              {msg.sec4Desc}
            </p>
          </section>
        </div>

        {/* Bottom Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 bg-neutral-50 px-5 py-3.5 sm:px-7">
          <span className="text-xs text-neutral-500">{msg.footerNotice}</span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] shrink-0 whitespace-nowrap rounded-lg border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-700 transition-colors hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
            >
              {msg.closeBtn}
            </button>
            <a
              href="https://www.gov.kr"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1A73E8] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1557B0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A73E8]"
            >
              <span>{msg.goGov24Btn}</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
