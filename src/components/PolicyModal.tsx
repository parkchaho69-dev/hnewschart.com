import { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { POLICY_MODAL_MESSAGES } from '../lib/i18nModals';
import { getPolicyFullUrl, getPolicyPath } from '../lib/policyRoutes';

export type PolicyDocType = 'about' | 'terms' | 'refund' | 'privacy' | 'ip' | 'partner';

interface PolicyModalProps {
  docType: PolicyDocType | null;
  onClose: () => void;
  onChangeDoc: (docType: PolicyDocType) => void;
  onOpenStandalone?: (docType: PolicyDocType) => void;
}

export function PolicyModal({
  docType,
  onClose,
  onChangeDoc,
  onOpenStandalone,
}: PolicyModalProps) {
  const { lang } = useLanguage();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
  }, [docType]);

  useEffect(() => {
    if (!docType) return;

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
  }, [docType, onClose]);

  if (!docType) return null;

  const msg = POLICY_MODAL_MESSAGES[lang];
  const doc = msg.docs[docType];
  const directPath = getPolicyPath(docType);
  const directUrl = getPolicyFullUrl(docType);

  const tabs: Array<{ key: PolicyDocType; label: string }> = [
    { key: 'about', label: msg.tabs.about },
    { key: 'terms', label: msg.tabs.terms },
    { key: 'refund', label: msg.tabs.refund },
    { key: 'privacy', label: msg.tabs.privacy },
    { key: 'ip', label: msg.tabs.ip },
    { key: 'partner', label: msg.tabs.partner },
  ];

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(directUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-neutral-950/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="policy-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-3.5 sm:px-7">
          <div className="no-scrollbar flex items-center gap-3 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => onChangeDoc(tab.key)}
                className={`shrink-0 whitespace-nowrap py-1 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[#1A73E8] sm:text-sm ${
                  docType === tab.key
                    ? 'border-b-2 border-[#4285F4] text-[#1A73E8]'
                    : 'text-neutral-500 hover:text-neutral-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={msg.closeAria}
            className="ml-3 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-6 sm:px-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2
                id="policy-modal-title"
                className="text-xl font-bold text-neutral-900"
              >
                {doc.title}
              </h2>
              <p className="mt-1 text-xs text-neutral-500">{doc.subtitle}</p>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => void handleCopyUrl()}
                className="inline-flex min-h-[30px] items-center gap-1 rounded-md border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-[11px] font-semibold text-neutral-700 transition-colors hover:border-[#4285F4] hover:text-[#1A73E8]"
              >
                {copied ? (
                  <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                ) : (
                  <Copy className="h-3 w-3" aria-hidden="true" />
                )}
                <span>
                  {copied
                    ? lang === 'ko'
                      ? 'URL 복사됨'
                      : 'Copied'
                    : lang === 'ko'
                      ? 'URL 복사'
                      : 'Copy URL'}
                </span>
              </button>

              <a
                href={directPath}
                onClick={(e) => {
                  if (onOpenStandalone && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
                    e.preventDefault();
                    onClose();
                    onOpenStandalone(docType);
                  }
                }}
                className="inline-flex min-h-[30px] items-center gap-1 rounded-md border border-[#4285F4]/40 bg-[#E8F0FE]/60 px-2.5 py-1 text-[11px] font-semibold text-[#1A73E8] transition-colors hover:bg-[#E8F0FE]"
              >
                <span>{lang === 'ko' ? '전용 페이지' : 'Open page'}</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="mt-6 space-y-5">
            {doc.sections.map((section) => (
              <div key={section.heading}>
                <h3 className="text-sm font-bold text-neutral-900">
                  {section.heading}
                </h3>
                <p className="mt-1.5 text-sm leading-[1.75] text-neutral-600">
                  {section.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
