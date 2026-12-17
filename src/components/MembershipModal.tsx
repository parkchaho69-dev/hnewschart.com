import { useEffect, useState } from 'react';
import { loadTossPayments } from '@tosspayments/tosspayments-sdk';
import {
  AlertCircle,
  Bookmark,
  Check,
  CreditCard,
  ExternalLink,
  FileText,
  LogIn,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { SupportedLanguage } from '../lib/i18n';
import { MEMBERSHIP_MODAL_MESSAGES } from '../lib/i18nModals';
import { InvoiceRecord } from '../types/invoice';
import { InvoiceModal } from './InvoiceModal';
import { KakaoBadgeIcon } from './KakaoShareModal';
import { PolicyDocType } from './PolicyModal';

interface MembershipModalProps {
  isOpen: boolean;
  onClose: () => void;
  savedCount: number;
  showSavedOnly: boolean;
  onToggleSavedOnly: () => void;
  onShareKakao: () => void;
  onOpenPolicy?: (doc: PolicyDocType) => void;
  onOpenAdminPanel?: () => void;
}

interface TossPreparePayload {
  clientKey: string;
  customerKey: string;
  orderId: string;
  orderName: string;
  amount: number;
  customerEmail: string;
  customerName: string;
  error?: string;
}

function formatDateLocalized(
  isoDate: string | null,
  lang: SupportedLanguage
): string {
  if (!isoDate) return '';
  const dt = new Date(isoDate);
  if (Number.isNaN(dt.getTime())) return '';
  if (lang === 'ko') {
    return `${dt.getFullYear()}년 ${dt.getMonth() + 1}월 ${dt.getDate()}일`;
  }
  return dt.toLocaleDateString(lang, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function MembershipModal({
  isOpen,
  onClose,
  savedCount,
  showSavedOnly,
  onToggleSavedOnly,
  onShareKakao,
  onOpenPolicy,
  onOpenAdminPanel,
}: MembershipModalProps) {
  const {
    user,
    isEmailVerified,
    isAdmin,
    membership,
    isSigningIn,
    openAuthModal,
    refreshMembership,
  } = useAuth();
  const { lang, t } = useLanguage();
  const m = MEMBERSHIP_MODAL_MESSAGES[lang];
  const [busyAction, setBusyAction] = useState<
    'toss' | 'stripe' | 'portal' | null
  >(null);
  const [externalUrl, setExternalUrl] = useState<{
    kind: 'checkout' | 'portal';
    url: string;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showNewTabHint, setShowNewTabHint] = useState(false);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceRecord | null>(
    null
  );

  useEffect(() => {
    if (!isOpen) return;
    setExternalUrl(null);
    setErrorMsg(null);
    setShowNewTabHint(false);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !selectedInvoice) onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, selectedInvoice]);

  useEffect(() => {
    if (!isOpen || !user || !isEmailVerified) {
      setInvoices([]);
      return;
    }
    let cancelled = false;
    const loadInvoices = async () => {
      try {
        const idToken = await user.getIdToken();
        const res = await fetch('/api/invoices', {
          headers: { Authorization: `Bearer ${idToken}` },
        });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as { invoices?: InvoiceRecord[] };
        if (!cancelled && Array.isArray(data.invoices)) {
          setInvoices(data.invoices);
        }
      } catch {
        // Ignore transient fetch errors
      }
    };
    void loadInvoices();
    return () => {
      cancelled = true;
    };
  }, [isOpen, user, isEmailVerified, membership.latestInvoiceId]);

  if (!isOpen) return null;

  const isPro = membership.plan === 'pro' && membership.status === 'active';
  const isEmbeddedIframe =
    typeof window !== 'undefined' && window.self !== window.top;

  const handleStartTossPayment = async () => {
    if (!user) return;
    setBusyAction('toss');
    setErrorMsg(null);
    setExternalUrl(null);
    setShowNewTabHint(false);

    try {
      const idToken = await user.getIdToken();
      const response = await fetch('/api/billing/toss/prepare', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${idToken}`,
          'Content-Type': 'application/json',
        },
      });
      const data = (await response.json()) as Partial<TossPreparePayload>;
      if (
        !response.ok ||
        !data.clientKey ||
        !data.customerKey ||
        !data.orderId ||
        !data.amount
      ) {
        throw new Error(
          data.error || '토스페이먼츠 결제 준비 정보를 가져오지 못했습니다.'
        );
      }

      const tossPayments = await loadTossPayments(data.clientKey);
      const payment = tossPayments.payment({
        customerKey: data.customerKey,
      });

      await payment.requestPayment({
        method: 'CARD',
        amount: {
          currency: 'KRW',
          value: data.amount,
        },
        orderId: data.orderId,
        orderName: data.orderName || 'H뉴스차트 Pro 멤버십 (30일 · $10)',
        successUrl: `${window.location.origin}/?toss=success`,
        failUrl: `${window.location.origin}/?toss=fail`,
        customerEmail: data.customerEmail,
        customerName: data.customerName,
      });
    } catch (err) {
      const errObj = err as { code?: string; message?: string };
      if (errObj?.code === 'USER_CANCEL') {
        setErrorMsg('결제 창이 닫혀 결제가 취소되었습니다.');
      } else {
        setErrorMsg(
          errObj?.message ||
            '결제 창을 호출하지 못했습니다. 팝업 차단을 확인하거나 새 탭에서 다시 시도해 주세요.'
        );
        if (isEmbeddedIframe) {
          setShowNewTabHint(true);
        }
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleStartStripeCheckout = async () => {
    if (!user) return;
    setBusyAction('stripe');
    setErrorMsg(null);
    setExternalUrl(null);

    try {
      const idToken = await user.getIdToken();
      const response = await fetch('/api/billing/create-checkout-session', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${idToken}`,
          'Content-Type': 'application/json',
        },
      });
      const data = (await response.json()) as { url?: string; error?: string };
      if (!response.ok || !data.url) {
        throw new Error(data.error || '결제 세션을 생성하지 못했습니다.');
      }
      setExternalUrl({ kind: 'checkout', url: data.url });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : '결제 요청 중 오류가 발생했습니다.'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleOpenPortal = async () => {
    if (!user) return;
    setBusyAction('portal');
    setErrorMsg(null);
    setExternalUrl(null);

    try {
      const idToken = await user.getIdToken();
      const response = await fetch('/api/billing/portal', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${idToken}`,
          'Content-Type': 'application/json',
        },
      });
      const data = (await response.json()) as { url?: string; error?: string };
      if (!response.ok || !data.url) {
        throw new Error(data.error || '구독 관리 페이지를 열지 못했습니다.');
      }
      setExternalUrl({ kind: 'portal', url: data.url });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : '구독 관리 요청 중 오류가 발생했습니다.'
      );
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-neutral-950/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="membership-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4 sm:px-6">
          <div>
            <h2
              id="membership-modal-title"
              className="text-lg font-bold text-neutral-900"
            >
              {m.title}
            </h2>
            <p className="mt-0.5 text-xs text-neutral-500">{m.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={m.closeAria}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-5 sm:px-6">
          {/* Quick Actions inside Paid Membership: Kakao Share + Saved Bookmarks */}
          <div className="mb-5 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onShareKakao}
              className="flex min-h-[48px] items-center justify-center gap-2.5 rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm font-bold text-neutral-900 transition-colors hover:border-[#FEE500] hover:bg-[#FEE500]/20 focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FEE500]">
                <KakaoBadgeIcon className="h-3.5 w-3.5 text-[#191919]" />
              </span>
              <span className="whitespace-nowrap">{t.kakaoShareButton}</span>
            </button>

            <button
              type="button"
              onClick={onToggleSavedOnly}
              aria-pressed={showSavedOnly}
              className={`flex min-h-[48px] items-center justify-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-[#1A73E8] ${
                showSavedOnly
                  ? 'border-[#1A73E8] bg-[#E8F0FE]/70 text-[#1A73E8]'
                  : 'border-neutral-200 bg-white text-neutral-900 hover:border-[#4285F4] hover:bg-[#F8F9FA]'
              }`}
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
                  showSavedOnly
                    ? 'border-[#1A73E8] bg-[#1A73E8] text-white'
                    : 'border-neutral-200 bg-neutral-50 text-neutral-700'
                }`}
              >
                <Bookmark
                  className={`h-3.5 w-3.5 ${showSavedOnly ? 'fill-current' : ''}`}
                  aria-hidden="true"
                />
              </span>
              <span className="whitespace-nowrap">
                {t.savedButton}{' '}
                <span className="text-[#1A73E8] tabular-nums">
                  ({savedCount})
                </span>
              </span>
            </button>
          </div>

          {user && isPro && (
            <div className="mb-5 flex flex-col justify-between gap-3 rounded-xl border border-[#4285F4]/40 bg-[#E8F0FE]/55 px-4 py-3.5 sm:flex-row sm:items-center">
              <div className="flex items-start gap-2.5">
                <ShieldCheck
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#1A73E8]"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-bold text-neutral-900">
                    {m.activeBannerTitle}
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-600 tabular-nums">
                    {membership.source === 'admin'
                      ? m.activeAdminNote
                      : membership.currentPeriodEnd
                        ? `${membership.source === 'toss' ? m.expiryLabelToss : m.expiryLabelStripe}: ${formatDateLocalized(membership.currentPeriodEnd, lang)}`
                        : m.activeDefaultNote}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {membership.hasBillingPortal && (
                  <button
                    type="button"
                    disabled={busyAction === 'portal'}
                    onClick={() => void handleOpenPortal()}
                    className="min-h-[38px] shrink-0 whitespace-nowrap rounded-lg border border-neutral-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-neutral-700 transition-colors hover:border-[#4285F4] hover:text-[#1A73E8] disabled:opacity-50"
                  >
                    {busyAction === 'portal' ? m.openingPortal : m.manageBilling}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void refreshMembership()}
                  className="min-h-[38px] shrink-0 whitespace-nowrap rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-600 hover:bg-neutral-50"
                >
                  {m.refreshStatus}
                </button>
              </div>
            </div>
          )}

          {/* Single Paid Pro Membership Card */}
          <div className="flex flex-col justify-between rounded-xl border-2 border-[#1A73E8] bg-white p-5">
            <div>
              <div className="text-xs font-semibold tracking-wide text-[#1A73E8]">
                {m.proTag}
              </div>
              <div className="mt-1.5 flex items-baseline gap-1.5">
                <span className="text-2xl font-bold text-neutral-900 tabular-nums">
                  {m.proPrice}
                </span>
                <span className="text-xs text-neutral-500">{m.proUnit}</span>
              </div>
              <p className="mt-1 text-[11px] font-medium text-neutral-500 tabular-nums">
                {lang === 'ko'
                  ? `토스페이먼츠 원화 결제 시 약 ${membership.proPriceKrw.toLocaleString()}원 (환율 기준 $1 ≈ ${Math.round(membership.usdKrwRate).toLocaleString()}원)`
                  : `Toss KRW checkout: ₩${membership.proPriceKrw.toLocaleString()} ($${membership.proPriceUsd} FX-adjusted)`}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-neutral-600">
                {m.proDesc}
              </p>

              <ul className="mt-4 space-y-2.5 text-sm text-neutral-800">
                {m.proFeatures.map((feat, idx) => (
                  <li key={feat} className="flex items-start gap-2">
                    <Check
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#1A73E8]"
                      aria-hidden="true"
                    />
                    <span className={idx === 0 ? 'font-medium' : ''}>
                      {feat}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-5 space-y-2">
              {!user ? (
                <button
                  type="button"
                  disabled={isSigningIn}
                  onClick={openAuthModal}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1A73E8] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1557B0] disabled:opacity-50"
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {isSigningIn ? m.connectingGoogle : m.signInToStart}
                  </span>
                </button>
              ) : !isEmailVerified ? (
                <button
                  type="button"
                  onClick={openAuthModal}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-900 transition-colors hover:bg-amber-100"
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  <span>이메일 인증 완료 후 결제하기</span>
                </button>
              ) : isPro ? (
                <div className="flex min-h-[44px] items-center justify-center rounded-lg border border-[#1A73E8]/30 bg-[#E8F0FE]/60 px-4 py-2 text-sm font-semibold text-[#1A73E8]">
                  {m.proAlreadyActive}
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void handleStartTossPayment()}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#1A73E8] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1557B0] disabled:opacity-50"
                  >
                    <CreditCard className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {busyAction === 'toss'
                        ? m.payTossBusy
                        : `${m.payTossIdle} (${membership.proPriceKrw.toLocaleString()}${lang === 'ko' ? '원' : ' KRW'})`}
                    </span>
                  </button>

                  {membership.stripeConfigured && (
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => void handleStartStripeCheckout()}
                      className="flex min-h-[38px] w-full items-center justify-center whitespace-nowrap rounded-lg border border-neutral-200 bg-white px-4 py-1.5 text-xs font-medium text-neutral-700 transition-colors hover:border-[#4285F4] hover:text-[#1A73E8] disabled:opacity-50"
                    >
                      {busyAction === 'stripe'
                        ? m.payStripeBusy
                        : m.payStripeIdle}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Direct Terms & Refund Policy Links (PG Review Standard) */}
          {onOpenPolicy && (
            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500">
              <span>
                {lang === 'ko'
                  ? '30일 단건 결제 (만료 시 자동 연장 없음 · 7일 미사용 전액 환불)'
                  : '30-day one-time pass (No auto-renewal · 7-day unused full refund)'}
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onOpenPolicy('terms')}
                  className="font-medium text-neutral-700 underline underline-offset-2 hover:text-[#1A73E8]"
                >
                  {lang === 'ko' ? '이용약관' : 'Terms'}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenPolicy('refund')}
                  className="font-semibold text-[#1A73E8] underline underline-offset-2 hover:text-[#1557B0]"
                >
                  {lang === 'ko' ? '환불 규정' : 'Refund Policy'}
                </button>
              </div>
            </div>
          )}

          <p className="mt-3 border-t border-neutral-100 pt-3 text-xs leading-relaxed text-neutral-500">
            {m.feeClarificationNote}
          </p>

          {user && isEmailVerified && (invoices.length > 0 || membership.latestReceiptUrl) && (
            <div className="mt-4 rounded-xl border border-neutral-200 bg-[#F8F9FA] p-3.5">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-neutral-900">
                  <FileText className="h-3.5 w-3.5 text-[#1A73E8]" aria-hidden="true" />
                  <span>{m.invoicesSectionTitle}</span>
                </div>
                {membership.latestReceiptUrl && invoices.length === 0 && (
                  <a
                    href={membership.latestReceiptUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1A73E8] hover:underline"
                  >
                    <span>{m.viewTossReceiptButton}</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}
              </div>

              {invoices.length > 0 && (
                <div className="space-y-2">
                  {invoices.map((inv) => (
                    <div
                      key={inv.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-semibold text-neutral-900">
                            {inv.invoiceNumber}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                              inv.status === 'paid'
                                ? 'bg-[#E6F4EA] text-[#137333]'
                                : 'bg-red-50 text-[#C5221F]'
                            }`}
                          >
                            {inv.status === 'paid' ? 'PAID' : 'VOID'}
                          </span>
                        </div>
                        <div className="mt-0.5 truncate text-[11px] text-neutral-500">
                          {formatDateLocalized(inv.issuedAt, lang)} ·{' '}
                          {inv.currency === 'KRW' && inv.amountKrw > 0
                            ? `${inv.amountKrw.toLocaleString()}원`
                            : `$${inv.amountUsd}`}{' '}
                          · {inv.paymentMethod}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {inv.receiptUrl && (
                          <a
                            href={inv.receiptUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
                          >
                            <span>{m.viewTossReceiptButton}</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelectedInvoice(inv)}
                          className="inline-flex items-center gap-1 rounded-md border border-neutral-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-neutral-700 hover:border-[#4285F4] hover:text-[#1A73E8]"
                        >
                          <FileText className="h-3 w-3" aria-hidden="true" />
                          <span>{m.viewInvoiceButton}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {isAdmin && onOpenAdminPanel && (
            <div className="mt-4 border-t border-neutral-100 pt-3.5">
              <button
                type="button"
                onClick={onOpenAdminPanel}
                className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-neutral-200 bg-[#F8F9FA] px-3.5 py-2 text-xs font-semibold text-neutral-800 transition-colors hover:border-[#4285F4] hover:text-[#1A73E8]"
              >
                <Users className="h-4 w-4 text-[#1A73E8]" aria-hidden="true" />
                <span>관리자 패널 (유료 멤버십 · 시크릿 간편 복사 가이드)</span>
              </button>
            </div>
          )}

          {externalUrl && (
            <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-[#4285F4]/40 bg-[#E8F0FE]/50 px-4 py-3.5 sm:flex-row sm:items-center">
              <div className="text-xs text-neutral-800">
                <p className="font-semibold text-[#1A73E8]">
                  {externalUrl.kind === 'checkout'
                    ? m.checkoutReadyTitle
                    : m.portalReadyTitle}
                </p>
                <p className="mt-0.5 text-neutral-600">{m.externalReadyDesc}</p>
              </div>
              <a
                href={externalUrl.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1A73E8] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1557B0]"
              >
                <span>
                  {externalUrl.kind === 'checkout'
                    ? m.moveToCheckout
                    : m.openPortal}
                </span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          )}

          {errorMsg && (
            <div className="mt-4 flex flex-col gap-2.5 rounded-xl border border-red-200 bg-red-50/60 px-4 py-3 text-xs text-[#C5221F]">
              <div className="flex items-start gap-2">
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{errorMsg}</span>
              </div>

              {showNewTabHint && (
                <a
                  href={window.location.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 self-start font-semibold text-[#1A73E8] hover:underline"
                >
                  <span>{m.openInNewTab}</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          )}
        </div>
      </div>

      <InvoiceModal
        invoice={selectedInvoice}
        defaultLang={lang === 'ko' ? 'ko' : 'en'}
        onClose={() => setSelectedInvoice(null)}
      />
    </div>
  );
}
