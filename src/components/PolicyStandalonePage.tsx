import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Languages,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import { BUSINESS_INFO } from '../config/business';
import { useLanguage } from '../context/LanguageContext';
import { localizeBusinessField, SupportedLanguage } from '../lib/i18n';
import { POLICY_MODAL_MESSAGES } from '../lib/i18nModals';
import { getPolicyFullUrl, getPolicyPath } from '../lib/policyRoutes';
import { IbkEscrowBadge } from './IbkEscrowBadge';
import type { PolicyDocType } from './PolicyModal';

interface PolicyStandalonePageProps {
  docType: PolicyDocType;
  onChangeDoc: (docType: PolicyDocType) => void;
  onBackHome: () => void;
}

export function PolicyStandalonePage({
  docType,
  onChangeDoc,
  onBackHome,
}: PolicyStandalonePageProps) {
  const { lang, setLang, t } = useLanguage();
  const [copiedUrl, setCopiedUrl] = useState(false);

  const msg = POLICY_MODAL_MESSAGES[lang];
  const doc = msg.docs[docType];
  const currentUrl = getPolicyFullUrl(docType);
  const canonicalSiteUrl = getPolicyFullUrl(docType, BUSINESS_INFO.siteUrl);

  const tabs: Array<{ key: PolicyDocType; label: string }> = [
    { key: 'about', label: msg.tabs.about },
    { key: 'terms', label: msg.tabs.terms },
    { key: 'refund', label: msg.tabs.refund },
    { key: 'privacy', label: msg.tabs.privacy },
    { key: 'ip', label: msg.tabs.ip },
    { key: 'partner', label: msg.tabs.partner },
  ];

  useEffect(() => {
    const prevTitle = document.title;
    const brandName = lang === 'ko' ? 'H뉴스차트' : 'HNewsChart';
    document.title = `${doc.title} | ${brandName}`;
    return () => {
      document.title = prevTitle;
    };
  }, [doc.title, lang]);

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(currentUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-neutral-900">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-neutral-200 bg-white/95 backdrop-blur-sm print:hidden">
        <div className="mx-auto flex max-w-[960px] items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <a
              href="/"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey) {
                  e.preventDefault();
                  onBackHome();
                }
              }}
              className="inline-flex items-center gap-2 rounded-lg px-2 py-1 text-sm font-bold tracking-tight text-neutral-900 transition-colors hover:bg-neutral-100"
            >
              <ArrowLeft className="h-4 w-4 text-[#1A73E8]" aria-hidden="true" />
              <span>H{t.brandSuffix}</span>
            </a>
            <span className="hidden text-xs text-neutral-300 sm:inline">|</span>
            <span className="hidden text-xs font-medium text-neutral-500 sm:inline">
              {msg.tabs[docType]}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopyUrl()}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-700 transition-colors hover:border-[#4285F4] hover:text-[#1A73E8]"
            >
              {copiedUrl ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {copiedUrl
                  ? lang === 'ko'
                    ? 'URL 복사됨'
                    : 'Copied'
                  : lang === 'ko'
                    ? 'URL 복사'
                    : 'Copy URL'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="hidden min-h-[34px] items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-700 transition-colors hover:border-[#4285F4] hover:text-[#1A73E8] sm:inline-flex"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{lang === 'ko' ? '인쇄' : 'Print'}</span>
            </button>

            <label className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-xs font-semibold text-neutral-700">
              <Languages className="h-3.5 w-3.5 text-neutral-500" aria-hidden="true" />
              <select
                aria-label={lang === 'ko' ? '언어 선택' : 'Select language'}
                value={lang}
                onChange={(e) => setLang(e.target.value as SupportedLanguage)}
                className="cursor-pointer bg-transparent text-xs font-semibold text-neutral-700 focus:outline-none"
              >
                <option value="ko">한국어</option>
                <option value="en">English</option>
                <option value="ja">日本語</option>
                <option value="zh">中文</option>
                <option value="es">Español</option>
                <option value="fr">Français</option>
                <option value="de">Deutsch</option>
                <option value="vi">Tiếng Việt</option>
              </select>
            </label>
          </div>
        </div>
      </header>

      {/* Main Legal Document Container */}
      <main className="mx-auto max-w-[960px] px-4 py-8 sm:px-6 sm:py-10">
        {/* Policy Document Switcher Tabs */}
        <nav
          aria-label={lang === 'ko' ? '약관 및 정책 문서 이동' : 'Policy navigation'}
          className="no-scrollbar mb-6 flex items-center gap-2 overflow-x-auto pb-1 print:hidden"
        >
          {tabs.map((tab) => {
            const href = getPolicyPath(tab.key);
            const isActive = docType === tab.key;
            return (
              <a
                key={tab.key}
                href={href}
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && !e.shiftKey) {
                    e.preventDefault();
                    onChangeDoc(tab.key);
                  }
                }}
                className={`shrink-0 whitespace-nowrap rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                  isActive
                    ? 'border-[#1A73E8] bg-[#E8F0FE] text-[#1A73E8]'
                    : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300 hover:text-neutral-900'
                }`}
              >
                {tab.label}
              </a>
            );
          })}
        </nav>

        <article className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-xs">
          {/* Document Header */}
          <div className="border-b border-neutral-200 bg-neutral-50/70 px-6 py-6 sm:px-9 sm:py-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-[#E8F0FE] px-2.5 py-1 text-[11px] font-semibold text-[#1A73E8]">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{msg.tabs[docType]}</span>
              </span>
              <span className="font-mono text-xs text-neutral-500">
                {getPolicyPath(docType)}
              </span>
            </div>

            <h1 className="mt-3 text-2xl font-bold tracking-tight text-neutral-900 sm:text-[26px]">
              {doc.title}
            </h1>
            <p className="mt-1.5 text-sm text-neutral-500">{doc.subtitle}</p>
          </div>

          {/* Document Sections */}
          <div className="space-y-7 px-6 py-7 sm:px-9 sm:py-9">
            {doc.sections.map((section) => (
              <section key={section.heading}>
                <h2 className="text-[15px] font-bold text-neutral-900 sm:text-base">
                  {section.heading}
                </h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-[1.85] text-neutral-700">
                  {section.body}
                </p>
              </section>
            ))}
          </div>

          {/* Direct URL & Official Operator Verification Card */}
          <div className="border-t border-neutral-200 bg-neutral-50/60 px-6 py-6 sm:px-9">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1 space-y-1.5 text-xs text-neutral-600">
                <p className="font-semibold text-neutral-800">
                  {lang === 'ko'
                    ? '사업자 및 고객센터 안내 (전자상거래법 · PG 심사 기준)'
                    : 'Business & Customer Support Information'}
                </p>
                <p>
                  <span className="font-medium text-neutral-700">
                    {BUSINESS_INFO.companyName}
                  </span>{' '}
                  · {t.bizCeoLabel}{' '}
                  {localizeBusinessField(BUSINESS_INFO.ceo, 'ceo', t)} ·{' '}
                  {t.bizRegNoLabel}{' '}
                  {localizeBusinessField(
                    BUSINESS_INFO.registrationNumber,
                    'regNo',
                    t
                  )}
                </p>
                <p>
                  {t.bizEcomNoLabel}{' '}
                  {localizeBusinessField(
                    BUSINESS_INFO.ecommerceNumber,
                    'ecomNo',
                    t
                  )}{' '}
                  ·{' '}
                  {localizeBusinessField(BUSINESS_INFO.address, 'address', t)}
                </p>
                <p>
                  {t.bizEmailLabel}{' '}
                  <a
                    href={`mailto:${BUSINESS_INFO.supportEmail}`}
                    className="font-medium text-[#1A73E8] hover:underline"
                  >
                    {BUSINESS_INFO.supportEmail}
                  </a>{' '}
                  · {t.bizPhoneLabel}{' '}
                  <a
                    href={`tel:${BUSINESS_INFO.supportPhone.replace(/[^0-9+]/g, '')}`}
                    className="font-medium text-[#1A73E8] hover:underline"
                  >
                    {BUSINESS_INFO.supportPhone}
                  </a>
                </p>
                <div className="pt-1 text-[11px] text-neutral-500">
                  <span>
                    {lang === 'ko' ? '현재 문서 주소: ' : 'Direct URL: '}
                  </span>
                  <span className="font-mono text-neutral-700 break-all">
                    {currentUrl}
                  </span>
                  {currentUrl !== canonicalSiteUrl && (
                    <span className="ml-2 font-mono text-neutral-400">
                      ({canonicalSiteUrl})
                    </span>
                  )}
                </div>
              </div>

              <div className="shrink-0">
                <IbkEscrowBadge />
              </div>
            </div>
          </div>
        </article>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <a
            href="/"
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey) {
                e.preventDefault();
                onBackHome();
              }
            }}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#1A73E8] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1557B0]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>
              {lang === 'ko' ? 'H뉴스차트 메인으로 돌아가기' : 'Back to HNewsChart'}
            </span>
          </a>

          <a
            href={currentUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-700 transition-colors hover:border-[#4285F4] hover:text-[#1A73E8]"
          >
            <span>{lang === 'ko' ? '새 탭에서 열기' : 'Open in new tab'}</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </main>
    </div>
  );
}
