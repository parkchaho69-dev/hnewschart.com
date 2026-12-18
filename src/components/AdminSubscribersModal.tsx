import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  Download,
  ExternalLink,
  FileText,
  KeyRound,
  Layers,
  Megaphone,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  DocumentData,
  QueryDocumentSnapshot,
  Timestamp,
} from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { NEWS_CATEGORIES } from '../data/news';
import {
  FirestoreSubscription,
  SUBSCRIPTIONS_PAGE_SIZE,
  SubscriptionStatsSummary,
  adminBatchDeleteSubscriptions,
  adminBatchSetSubscriptionsActive,
  adminDeleteSubscription,
  adminSetSubscriptionActive,
  fetchAllSubscriptionsForExport,
  fetchSubscriptionStatsFromFirestore,
  fetchSubscriptionsPage,
} from '../lib/firebase';
import { InvoiceRecord } from '../types/invoice';
import { NewsCategory } from '../types/news';
import { InvoiceModal } from './InvoiceModal';

interface AdminSubscribersModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenAdUpload?: () => void;
  onOpenUploadSpace?: () => void;
}

interface AdminMembershipRecord {
  uid: string;
  email: string;
  plan: 'free' | 'pro';
  status: 'inactive' | 'active' | 'canceled' | 'past_due';
  source: 'toss' | 'stripe' | 'admin';
  latestReceiptUrl?: string;
  latestInvoiceId?: string;
  currentPeriodEnd?: string;
  updatedAt: string;
}

type KeyDiagnosticStatus =
  | 'ready'
  | 'test_mode'
  | 'placeholder'
  | 'missing'
  | 'warning';

interface KeyDiagnosticItem {
  id: string;
  tier: 'ai' | 'payments' | 'ads' | 'stripe';
  tierLabel: string;
  name: string;
  scope: 'server' | 'client';
  status: KeyDiagnosticStatus;
  statusLabel: string;
  maskedHint: string;
  advice: string;
}

interface AdminKeyDiagnosticsResponse {
  checkedAt: string;
  summary: {
    readyCount: number;
    warningCount: number;
    missingCount: number;
    adsenseLive: boolean;
    tossMode: 'live' | 'test' | 'mismatch' | 'missing';
    geminiFailoverEnabled: boolean;
    hasClientSecretPrefixRisk: boolean;
  };
  items: KeyDiagnosticItem[];
}

function escapeCsvCell(raw: string): string {
  const safe = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

function formatTimestamp(ts?: Timestamp): string {
  if (!ts || typeof ts.toDate !== 'function') return '-';
  const d = ts.toDate();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
}

function formatIsoTime(iso?: string): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
}

const SECRET_GUIDE_ITEMS: Array<{
  group: string;
  scopeLabel: '서버 전용' | '도메인 제한 공용';
  keyName: string;
  example: string;
  note: string;
}> = [
  {
    group: 'Tier 1 · AI 브리핑·번역',
    scopeLabel: '서버 전용',
    keyName: 'GEMINI_API_KEY',
    example: 'AIza... (유료 결제 프로젝트 키 권장)',
    note: 'AI 브리핑 · 다국어 번역 · 광고 카피 (기본 무료 키는 429 한도가 빠름)',
  },
  {
    group: 'Tier 1 · AI 이중화 예비',
    scopeLabel: '서버 전용',
    keyName: 'GEMINI_API_KEY_BACKUP',
    example: 'AIza... (선택 · 다른 프로젝트 키)',
    note: '기본 키 한도(429) 초과 시 자동 전환되는 예비 Gemini 키',
  },
  {
    group: 'Tier 2 · 토스페이먼츠',
    scopeLabel: '서버 전용',
    keyName: 'TOSS_CLIENT_KEY',
    example: 'live_ck_...',
    note: '토스 개발자센터 클라이언트 키 (서버가 결제 준비 API로 안전 전달)',
  },
  {
    group: 'Tier 2 · 토스 시크릿',
    scopeLabel: '서버 전용',
    keyName: 'TOSS_SECRET_KEY',
    example: 'live_sk_...',
    note: '절대 VITE_ 접두사 금지 · 서버 결제 승인 API 전용 시크릿',
  },
  {
    group: 'Tier 3 · 광고 (애드센스)',
    scopeLabel: '도메인 제한 공용',
    keyName: 'VITE_ADSENSE_CLIENT_ID',
    example: 'ca-pub-실제숫자16자리',
    note: '1234567890123456 예시값이면 광고와 /ads.txt가 자동 비활성화됨',
  },
  {
    group: 'Tier 3 · 광고 슬롯',
    scopeLabel: '도메인 제한 공용',
    keyName: 'VITE_ADSENSE_SLOT_MAIN',
    example: '1234567890 (광고 단위 ID)',
    note: '검색창 하단 메인 배너 AdSense 슬롯 숫자 ID',
  },
  {
    group: 'Tier 3 · 소셜 공유',
    scopeLabel: '도메인 제한 공용',
    keyName: 'VITE_KAKAO_JS_KEY',
    example: '카카오 JavaScript 앱 키',
    note: '카카오 콘솔에서 Web 도메인을 hnewschart.com 으로 제한하세요',
  },
  {
    group: 'Tier 4 · 사업자 정보',
    scopeLabel: '도메인 제한 공용',
    keyName: 'VITE_BIZ_CEO',
    example: '박차호',
    note: '사업자등록증상 대표자 성명',
  },
  {
    group: 'Tier 4 · 사업자 정보',
    scopeLabel: '도메인 제한 공용',
    keyName: 'VITE_BIZ_REG_NO',
    example: '302-10-55749',
    note: '사업자등록번호 (하이픈 포함)',
  },
  {
    group: 'Tier 4 · 사업자 정보',
    scopeLabel: '도메인 제한 공용',
    keyName: 'VITE_BIZ_ECOM_NO',
    example: '제 2026-경기시흥-2888 호',
    note: '통신판매업 신고번호 (발급 반영됨)',
  },
  {
    group: 'Tier 4 · 사업자 정보',
    scopeLabel: '도메인 제한 공용',
    keyName: 'VITE_BIZ_ADDRESS',
    example: '경기도 시흥시 소망공원로 232, 101동 913호(정왕동, 시화동원베네스트)',
    note: '사업자등록증상 사업장 소재지',
  },
  {
    group: 'Tier 5 · 해외 Stripe',
    scopeLabel: '서버 전용',
    keyName: 'STRIPE_SECRET_KEY',
    example: 'sk_live_... (선택)',
    note: '글로벌 USD 구독 결제 활성화 시에만 필요',
  },
];

export function AdminSubscribersModal({
  isOpen,
  onClose,
  onOpenAdUpload,
  onOpenUploadSpace,
}: AdminSubscribersModalProps) {
  const { user, authReady, isAdmin, membership, refreshMembership } = useAuth();
  const [activeTab, setActiveTab] = useState<
    'subscribers' | 'memberships' | 'invoices' | 'secrets'
  >('memberships');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [subscribers, setSubscribers] = useState<FirestoreSubscription[]>([]);
  const [subStats, setSubStats] = useState<SubscriptionStatsSummary>({
    total: 0,
    active: 0,
    byCategory: {
      전체: 0,
      정치: 0,
      경제: 0,
      'IT/과학': 0,
      사회: 0,
    },
  });
  const [categoryFilter, setCategoryFilter] = useState<NewsCategory | 'ALL'>(
    'ALL'
  );
  const [activeFilter, setActiveFilter] = useState<
    'all' | 'active' | 'inactive'
  >('all');
  const [hasMoreSubs, setHasMoreSubs] = useState(false);
  const [isLoadingMoreSubs, setIsLoadingMoreSubs] = useState(false);
  const [isExportingCsv, setIsExportingCsv] = useState(false);
  const [selectedUids, setSelectedUids] = useState<Set<string>>(new Set());
  const [confirmBatchDelete, setConfirmBatchDelete] = useState(false);
  const [isBatchBusy, setIsBatchBusy] = useState(false);
  const lastSubDocRef = useRef<QueryDocumentSnapshot<DocumentData> | null>(
    null
  );

  const [memberships, setMemberships] = useState<AdminMembershipRecord[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [isLoadingInvoices, setIsLoadingInvoices] = useState(false);
  const [isIssuingInvoice, setIsIssuingInvoice] = useState(false);
  const [activeInvoice, setActiveInvoice] = useState<InvoiceRecord | null>(null);
  const [invEmail, setInvEmail] = useState('');
  const [invName, setInvName] = useState('');
  const [invBizNo, setInvBizNo] = useState('');
  const [invItem, setInvItem] = useState('H뉴스차트 Pro 멤버십 (30일)');
  const [invCurrency, setInvCurrency] = useState<'KRW' | 'USD'>('KRW');
  const [invAmountKrw, setInvAmountKrw] = useState('14500');
  const [invAmountUsd, setInvAmountUsd] = useState('10');
  const [invMethod, setInvMethod] = useState('계좌이체');
  const [invPeriodDays, setInvPeriodDays] = useState('30');
  const [invNote, setInvNote] = useState('');
  const [invUid, setInvUid] = useState('');

  const [tossConfigured, setTossConfigured] = useState(false);
  const [stripeConfigured, setStripeConfigured] = useState(false);
  const [keyDiagnostics, setKeyDiagnostics] =
    useState<AdminKeyDiagnosticsResponse | null>(null);
  const [isLoadingKeyDiagnostics, setIsLoadingKeyDiagnostics] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMemberships, setIsLoadingMemberships] = useState(false);
  const [search, setSearch] = useState('');
  const [confirmDeleteUid, setConfirmDeleteUid] = useState<string | null>(null);
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !activeInvoice) onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, activeInvoice]);

  const loadAdminMemberships = useCallback(async () => {
    if (!user || !isAdmin) return;
    setIsLoadingMemberships(true);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/admin/memberships', {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (!res.ok) {
        throw new Error('멤버십 목록을 불러오지 못했습니다.');
      }
      const data = (await res.json()) as {
        memberships?: AdminMembershipRecord[];
        tossConfigured?: boolean;
        stripeConfigured?: boolean;
      };
      setMemberships(Array.isArray(data.memberships) ? data.memberships : []);
      setTossConfigured(Boolean(data.tossConfigured));
      setStripeConfigured(Boolean(data.stripeConfigured));
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : '멤버십 조회 중 오류가 발생했습니다.'
      );
    } finally {
      setIsLoadingMemberships(false);
    }
  }, [user, isAdmin]);

  const loadAdminInvoices = useCallback(async () => {
    if (!user || !isAdmin) return;
    setIsLoadingInvoices(true);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/admin/invoices', {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (!res.ok) {
        throw new Error('인보이스 내역을 불러오지 못했습니다.');
      }
      const data = (await res.json()) as { invoices?: InvoiceRecord[] };
      setInvoices(Array.isArray(data.invoices) ? data.invoices : []);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : '인보이스 조회 중 오류가 발생했습니다.'
      );
    } finally {
      setIsLoadingInvoices(false);
    }
  }, [user, isAdmin]);

  const loadKeyDiagnostics = useCallback(async () => {
    if (!user || !isAdmin) return;
    setIsLoadingKeyDiagnostics(true);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/admin/keys-status', {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (!res.ok) {
        throw new Error('API 키 진단 정보를 불러오지 못했습니다.');
      }
      const data = (await res.json()) as AdminKeyDiagnosticsResponse;
      setKeyDiagnostics(data);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'API 키 상태 조회 중 오류가 발생했습니다.'
      );
    } finally {
      setIsLoadingKeyDiagnostics(false);
    }
  }, [user, isAdmin]);

  const refreshSubscriptionStats = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const summary = await fetchSubscriptionStatsFromFirestore();
      setSubStats(summary);
    } catch {
      // Non-fatal: table items still load
    }
  }, [isAdmin]);

  const loadFirstSubscribersPage = useCallback(async () => {
    if (!isAdmin) return;
    setIsLoading(true);
    setActionError(null);
    lastSubDocRef.current = null;
    try {
      const page = await fetchSubscriptionsPage({
        pageSize: SUBSCRIPTIONS_PAGE_SIZE,
        categoryFilter,
        activeFilter,
      });
      setSubscribers(page.items);
      lastSubDocRef.current = page.lastDoc;
      setHasMoreSubs(page.hasMore);
      setSelectedUids(new Set());
      setConfirmBatchDelete(false);
    } catch {
      setActionError('구독자 목록을 불러오지 못했습니다.');
    } finally {
      setIsLoading(false);
    }
  }, [isAdmin, categoryFilter, activeFilter]);

  const loadMoreSubscribers = useCallback(async () => {
    if (!isAdmin || !hasMoreSubs || isLoadingMoreSubs) return;
    setIsLoadingMoreSubs(true);
    try {
      const page = await fetchSubscriptionsPage({
        pageSize: SUBSCRIPTIONS_PAGE_SIZE,
        cursor: lastSubDocRef.current,
        categoryFilter,
        activeFilter,
      });
      setSubscribers((prev) => {
        const seen = new Set(prev.map((item) => item.uid));
        const next = page.items.filter((item) => !seen.has(item.uid));
        return [...prev, ...next];
      });
      lastSubDocRef.current = page.lastDoc;
      setHasMoreSubs(page.hasMore);
    } catch {
      setActionError('추가 구독자 목록을 불러오지 못했습니다.');
    } finally {
      setIsLoadingMoreSubs(false);
    }
  }, [isAdmin, hasMoreSubs, isLoadingMoreSubs, categoryFilter, activeFilter]);

  useEffect(() => {
    if (!isOpen || !authReady || !isAdmin) {
      setSubscribers([]);
      setMemberships([]);
      setInvoices([]);
      setKeyDiagnostics(null);
      setSelectedUids(new Set());
      lastSubDocRef.current = null;
      return;
    }

    void loadAdminMemberships();
    void loadAdminInvoices();
    void loadKeyDiagnostics();
    void refreshSubscriptionStats();
  }, [
    isOpen,
    authReady,
    isAdmin,
    loadAdminMemberships,
    loadAdminInvoices,
    loadKeyDiagnostics,
    refreshSubscriptionStats,
  ]);

  useEffect(() => {
    if (!isOpen || !authReady || !isAdmin) return;
    void loadFirstSubscribersPage();
  }, [isOpen, authReady, isAdmin, loadFirstSubscribersPage]);

  const membershipByUid = useMemo(() => {
    const map = new Map<string, AdminMembershipRecord>();
    for (const m of memberships) {
      map.set(m.uid, m);
    }
    return map;
  }, [memberships]);

  const filteredSubscribers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return subscribers;
    return subscribers.filter(
      (item) =>
        item.email.toLowerCase().includes(q) ||
        item.displayName.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [subscribers, search]);

  const stats = useMemo(() => {
    const proCount = memberships.filter(
      (m) => m.plan === 'pro' && m.status === 'active'
    ).length;
    return {
      total: subStats.total,
      active: subStats.active,
      pro: proCount,
      byCategory: subStats.byCategory,
    };
  }, [subStats, memberships]);

  if (!isOpen || !isAdmin) return null;

  const allVisibleSelected =
    filteredSubscribers.length > 0 &&
    filteredSubscribers.every((item) => selectedUids.has(item.uid));

  const toggleSelectAllVisible = () => {
    setSelectedUids((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        for (const item of filteredSubscribers) {
          next.delete(item.uid);
        }
      } else {
        for (const item of filteredSubscribers) {
          next.add(item.uid);
        }
      }
      return next;
    });
  };

  const toggleSelectOne = (uid: string) => {
    setSelectedUids((prev) => {
      const next = new Set(prev);
      if (next.has(uid)) {
        next.delete(uid);
      } else {
        next.add(uid);
      }
      return next;
    });
  };

  const handleToggleActive = async (item: FirestoreSubscription) => {
    setBusyUid(item.uid);
    setActionError(null);
    const nextActive = !item.active;
    try {
      await adminSetSubscriptionActive(item.uid, nextActive);
      setSubscribers((prev) =>
        prev.map((row) =>
          row.uid === item.uid
            ? { ...row, active: nextActive, updatedAt: Timestamp.now() }
            : row
        )
      );
      void refreshSubscriptionStats();
    } catch {
      setActionError('구독 상태를 변경하지 못했습니다.');
    } finally {
      setBusyUid(null);
    }
  };

  const handleDelete = async (uid: string) => {
    setBusyUid(uid);
    setActionError(null);
    try {
      await adminDeleteSubscription(uid);
      setSubscribers((prev) => prev.filter((row) => row.uid !== uid));
      setSelectedUids((prev) => {
        const next = new Set(prev);
        next.delete(uid);
        return next;
      });
      setConfirmDeleteUid(null);
      void refreshSubscriptionStats();
    } catch {
      setActionError('구독자 기록을 삭제하지 못했습니다.');
    } finally {
      setBusyUid(null);
    }
  };

  const handleBatchActive = async (active: boolean) => {
    const uids = Array.from(selectedUids);
    if (uids.length === 0) return;
    setIsBatchBusy(true);
    setActionError(null);
    try {
      await adminBatchSetSubscriptionsActive(uids, active);
      const idSet = new Set(uids);
      setSubscribers((prev) =>
        prev.map((row) =>
          idSet.has(row.uid)
            ? { ...row, active, updatedAt: Timestamp.now() }
            : row
        )
      );
      setSelectedUids(new Set());
      void refreshSubscriptionStats();
    } catch {
      setActionError('선택한 구독자 상태를 일괄 변경하지 못했습니다.');
    } finally {
      setIsBatchBusy(false);
    }
  };

  const handleBatchDelete = async () => {
    const uids = Array.from(selectedUids);
    if (uids.length === 0) return;
    setIsBatchBusy(true);
    setActionError(null);
    try {
      await adminBatchDeleteSubscriptions(uids);
      const idSet = new Set(uids);
      setSubscribers((prev) => prev.filter((row) => !idSet.has(row.uid)));
      setSelectedUids(new Set());
      setConfirmBatchDelete(false);
      void refreshSubscriptionStats();
    } catch {
      setActionError('선택한 구독자 기록을 일괄 삭제하지 못했습니다.');
    } finally {
      setIsBatchBusy(false);
    }
  };

  const handleSetMembershipPlan = async (
    targetUid: string,
    targetEmail: string,
    plan: 'pro' | 'free'
  ) => {
    if (!user) return;
    setBusyUid(targetUid);
    setActionError(null);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/admin/memberships', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${idToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          uid: targetUid,
          email: targetEmail,
          plan,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || '멤버십 등급을 변경하지 못했습니다.');
      }
      await loadAdminMemberships();
      if (targetUid === user.uid) {
        await refreshMembership();
      }
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : '멤버십 변경 중 오류가 발생했습니다.'
      );
    } finally {
      setBusyUid(null);
    }
  };

  const handleOpenIssueFormForMember = (
    targetEmail: string,
    targetUid?: string,
    existingInvoiceId?: string
  ) => {
    if (existingInvoiceId) {
      const found = invoices.find((inv) => inv.id === existingInvoiceId);
      if (found) {
        setActiveInvoice(found);
        return;
      }
    }
    setInvEmail(targetEmail);
    setInvUid(targetUid || '');
    setInvName(targetEmail.split('@')[0] || '');
    setActiveTab('invoices');
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || isIssuingInvoice) return;
    setIsIssuingInvoice(true);
    setActionError(null);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/admin/invoices', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${idToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          uid: invUid || undefined,
          email: invEmail.trim(),
          customerName: invName.trim(),
          customerBizNo: invBizNo.trim(),
          itemName: invItem.trim(),
          currency: invCurrency,
          amountKrw: invCurrency === 'KRW' ? Number(invAmountKrw) : 0,
          amountUsd: Number(invAmountUsd) || 0,
          paymentMethod: invMethod,
          periodDays: Number(invPeriodDays) || 30,
          note: invNote.trim(),
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        invoice?: InvoiceRecord;
      };
      if (!res.ok || !data.invoice) {
        throw new Error(data.error || '인보이스를 발행하지 못했습니다.');
      }
      await Promise.all([loadAdminInvoices(), loadAdminMemberships()]);
      setActiveInvoice(data.invoice);
      setInvNote('');
      setInvBizNo('');
      setInvUid('');
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : '인보이스 발행 중 오류가 발생했습니다.'
      );
    } finally {
      setIsIssuingInvoice(false);
    }
  };

  const handleToggleInvoiceStatus = async (inv: InvoiceRecord) => {
    if (!user) return;
    setBusyUid(inv.id);
    setActionError(null);
    try {
      const idToken = await user.getIdToken();
      const nextStatus = inv.status === 'paid' ? 'void' : 'paid';
      const res = await fetch(`/api/admin/invoices/${encodeURIComponent(inv.id)}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${idToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || '인보이스 상태를 변경하지 못했습니다.');
      }
      await loadAdminInvoices();
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : '인보이스 상태 변경 중 오류가 발생했습니다.'
      );
    } finally {
      setBusyUid(null);
    }
  };

  const handleExportCsv = async () => {
    setIsExportingCsv(true);
    setActionError(null);
    try {
      const allMatching = await fetchAllSubscriptionsForExport({
        categoryFilter,
        activeFilter,
      });
      const q = search.trim().toLowerCase();
      const exportRows = q
        ? allMatching.filter(
            (item) =>
              item.email.toLowerCase().includes(q) ||
              item.displayName.toLowerCase().includes(q) ||
              item.category.toLowerCase().includes(q)
          )
        : allMatching;

      const headers = [
        'UID',
        'Email',
        'Name',
        'Category',
        'NewsletterActive',
        'MembershipPlan',
        'UpdatedAt',
      ];
      const rows = exportRows.map((item) => {
        const mem = membershipByUid.get(item.uid);
        const isPro = mem?.plan === 'pro' && mem.status === 'active';
        return [
          escapeCsvCell(item.uid),
          escapeCsvCell(item.email),
          escapeCsvCell(item.displayName),
          escapeCsvCell(item.category),
          escapeCsvCell(item.active ? 'ACTIVE' : 'INACTIVE'),
          escapeCsvCell(isPro ? 'PRO' : 'BASIC'),
          escapeCsvCell(formatTimestamp(item.updatedAt)),
        ];
      });

      const csvContent =
        '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `hnewschart-subscribers-${new Date()
        .toISOString()
        .slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch {
      setActionError('CSV 내보내기용 구독자 데이터를 불러오지 못했습니다.');
    } finally {
      setIsExportingCsv(false);
    }
  };

  const selfIsPro = membership.plan === 'pro' && membership.status === 'active';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-neutral-950/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-subscribers-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4 sm:px-7">
          <div className="flex items-center gap-2.5">
            <Users className="h-5 w-5 text-[#1A73E8]" aria-hidden="true" />
            <div>
              <h2
                id="admin-subscribers-title"
                className="text-base font-bold text-neutral-900 sm:text-lg"
              >
                구독자 · 유료 멤버십 관리
              </h2>
              <p className="text-xs text-neutral-500">
                Firestore 뉴스레터 구독자 및 서버 검증 Pro 멤버십 현황 (관리자 전용)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="관리자 창 닫기"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center justify-between gap-4 border-b border-neutral-200 px-5 sm:px-7">
          <div className="flex items-center gap-5 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setActiveTab('subscribers')}
              className={`whitespace-nowrap border-b-2 py-3 text-sm font-semibold transition-colors ${
                activeTab === 'subscribers'
                  ? 'border-[#1A73E8] text-[#1A73E8]'
                  : 'border-transparent text-neutral-500 hover:text-neutral-900'
              }`}
            >
              뉴스레터 구독자 ({stats.total})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('memberships')}
              className={`whitespace-nowrap border-b-2 py-3 text-sm font-semibold transition-colors ${
                activeTab === 'memberships'
                  ? 'border-[#1A73E8] text-[#1A73E8]'
                  : 'border-transparent text-neutral-500 hover:text-neutral-900'
              }`}
            >
              유료 멤버십 관리 ({stats.pro})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('invoices')}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 py-3 text-sm font-semibold transition-colors ${
                activeTab === 'invoices'
                  ? 'border-[#1A73E8] text-[#1A73E8]'
                  : 'border-transparent text-neutral-500 hover:text-neutral-900'
              }`}
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>인보이스 발행 ({invoices.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('secrets')}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 py-3 text-sm font-semibold transition-colors ${
                activeTab === 'secrets'
                  ? 'border-[#1A73E8] text-[#1A73E8]'
                  : 'border-transparent text-neutral-500 hover:text-neutral-900'
              }`}
            >
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
              <span>시크릿 간편 복사</span>
            </button>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {onOpenUploadSpace && (
              <button
                type="button"
                onClick={onOpenUploadSpace}
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100"
              >
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                <span>업로드 스페이스 (1~10)</span>
              </button>
            )}
            {onOpenAdUpload && (
              <button
                type="button"
                onClick={onOpenAdUpload}
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#4285F4]/40 bg-[#E8F0FE]/70 px-3 py-1.5 text-xs font-semibold text-[#1A73E8] transition-colors hover:bg-[#E8F0FE]"
              >
                <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
                <span>광고 배너 업로드</span>
              </button>
            )}
          </div>
        </div>

        <div className="overflow-y-auto px-5 py-5 sm:px-7">
          {/* Summary Metrics */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-neutral-200 bg-[#F8F9FA] p-3.5">
              <div className="text-xs font-medium text-neutral-500">전체 구독자</div>
              <div className="mt-1 text-xl font-bold text-neutral-900 tabular-nums">
                {stats.total}명
              </div>
            </div>
            <div className="rounded-xl border border-neutral-200 bg-[#F8F9FA] p-3.5">
              <div className="text-xs font-medium text-neutral-500">활성 브리핑</div>
              <div className="mt-1 text-xl font-bold text-[#137333] tabular-nums">
                {stats.active}명
              </div>
            </div>
            <div className="rounded-xl border border-neutral-200 bg-[#F8F9FA] p-3.5">
              <div className="text-xs font-medium text-neutral-500">Pro 유료 회원</div>
              <div className="mt-1 text-xl font-bold text-[#1A73E8] tabular-nums">
                {stats.pro}명
              </div>
            </div>
          </div>

          {actionError && (
            <p className="mt-3 text-xs font-medium text-[#C5221F]">
              {actionError}
            </p>
          )}

          {activeTab === 'subscribers' && (
            <>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-b border-neutral-100 pb-4 text-xs text-neutral-600">
                <span className="font-semibold text-neutral-700">분야별 활성:</span>
                {NEWS_CATEGORIES.map((cat) => (
                  <span key={cat} className="tabular-nums">
                    {cat}{' '}
                    <strong className="text-neutral-900">
                      {stats.byCategory[cat]}
                    </strong>
                  </span>
                ))}
              </div>

              <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-1 flex-wrap items-center gap-2">
                  <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="현재 페이지 내 이메일·이름 검색"
                      className="min-h-[38px] w-full rounded-lg border border-neutral-200 bg-white pl-9 pr-3 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#4285F4] focus:outline-none"
                    />
                  </div>

                  <select
                    aria-label="분야 필터"
                    value={categoryFilter}
                    onChange={(e) =>
                      setCategoryFilter(
                        e.target.value as NewsCategory | 'ALL'
                      )
                    }
                    className="min-h-[38px] rounded-lg border border-neutral-200 bg-white px-2.5 text-xs font-medium text-neutral-700 focus:border-[#4285F4] focus:outline-none"
                  >
                    <option value="ALL">전체 분야</option>
                    {NEWS_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="구독 상태 필터"
                    value={activeFilter}
                    onChange={(e) =>
                      setActiveFilter(
                        e.target.value as 'all' | 'active' | 'inactive'
                      )
                    }
                    className="min-h-[38px] rounded-lg border border-neutral-200 bg-white px-2.5 text-xs font-medium text-neutral-700 focus:border-[#4285F4] focus:outline-none"
                  >
                    <option value="all">전체 상태</option>
                    <option value="active">구독중</option>
                    <option value="inactive">수신거부</option>
                  </select>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => {
                      void refreshSubscriptionStats();
                      void loadFirstSubscribersPage();
                    }}
                    className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-700 transition-colors hover:border-[#4285F4] hover:text-[#1A73E8] disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    <span>새로고침</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleExportCsv()}
                    disabled={isExportingCsv || stats.total === 0}
                    className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-neutral-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-neutral-700 transition-colors hover:border-[#4285F4] hover:text-[#1A73E8] disabled:opacity-50"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {isExportingCsv ? '내보내는 중...' : 'CSV 내보내기'}
                    </span>
                  </button>
                </div>
              </div>

              {selectedUids.size > 0 && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#4285F4]/40 bg-[#E8F0FE]/60 px-4 py-2.5 text-xs">
                  <span className="font-semibold text-[#1A73E8] tabular-nums">
                    {selectedUids.size}명 선택됨
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isBatchBusy}
                      onClick={() => void handleBatchActive(true)}
                      className="rounded-md border border-[#137333]/30 bg-white px-2.5 py-1 font-semibold text-[#137333] hover:bg-[#E6F4EA] disabled:opacity-50"
                    >
                      선택 일괄 재개
                    </button>
                    <button
                      type="button"
                      disabled={isBatchBusy}
                      onClick={() => void handleBatchActive(false)}
                      className="rounded-md border border-neutral-300 bg-white px-2.5 py-1 font-semibold text-neutral-700 hover:bg-neutral-100 disabled:opacity-50"
                    >
                      선택 일괄 중지
                    </button>
                    {confirmBatchDelete ? (
                      <>
                        <button
                          type="button"
                          disabled={isBatchBusy}
                          onClick={() => void handleBatchDelete()}
                          className="rounded-md bg-[#C5221F] px-2.5 py-1 font-semibold text-white hover:bg-[#A51D1A] disabled:opacity-50"
                        >
                          일괄 삭제 확인
                        </button>
                        <button
                          type="button"
                          disabled={isBatchBusy}
                          onClick={() => setConfirmBatchDelete(false)}
                          className="rounded-md border border-neutral-300 bg-white px-2.5 py-1 text-neutral-600 hover:bg-neutral-100"
                        >
                          취소
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={isBatchBusy}
                        onClick={() => setConfirmBatchDelete(true)}
                        className="rounded-md border border-red-200 bg-white px-2.5 py-1 font-semibold text-[#C5221F] hover:bg-red-50 disabled:opacity-50"
                      >
                        선택 삭제
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div className="mt-4 overflow-x-auto rounded-xl border border-neutral-200">
                {isLoading ? (
                  <div className="p-8 text-center text-sm text-neutral-500">
                    구독자 목록을 불러오는 중입니다...
                  </div>
                ) : filteredSubscribers.length === 0 ? (
                  <div className="p-8 text-center text-sm text-neutral-500">
                    조건에 맞는 Firestore 구독자가 없습니다.
                  </div>
                ) : (
                  <table className="w-full border-collapse text-left text-xs sm:text-sm">
                    <thead className="border-b border-neutral-200 bg-neutral-50 text-neutral-600">
                      <tr>
                        <th className="w-10 px-3 py-2.5">
                          <input
                            type="checkbox"
                            aria-label="현재 목록 전체 선택"
                            checked={allVisibleSelected}
                            onChange={toggleSelectAllVisible}
                            className="h-4 w-4 rounded border-neutral-300 text-[#1A73E8] focus:ring-[#1A73E8]"
                          />
                        </th>
                        <th className="px-4 py-2.5 font-semibold">이메일</th>
                        <th className="px-4 py-2.5 font-semibold">이름</th>
                        <th className="px-4 py-2.5 font-semibold">분야</th>
                        <th className="px-4 py-2.5 font-semibold">멤버십</th>
                        <th className="px-4 py-2.5 font-semibold">브리핑</th>
                        <th className="px-4 py-2.5 font-semibold">최근 변경</th>
                        <th className="px-4 py-2.5 text-right font-semibold">관리</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {filteredSubscribers.map((item) => {
                        const isBusy = busyUid === item.uid || isBatchBusy;
                        const isConfirming = confirmDeleteUid === item.uid;
                        const mem = membershipByUid.get(item.uid);
                        const isPro =
                          mem?.plan === 'pro' && mem.status === 'active';
                        return (
                          <tr key={item.uid} className="hover:bg-neutral-50/70">
                            <td className="px-3 py-3">
                              <input
                                type="checkbox"
                                aria-label={`${item.email} 선택`}
                                checked={selectedUids.has(item.uid)}
                                onChange={() => toggleSelectOne(item.uid)}
                                className="h-4 w-4 rounded border-neutral-300 text-[#1A73E8] focus:ring-[#1A73E8]"
                              />
                            </td>
                            <td className="px-4 py-3 font-medium text-neutral-900">
                              {item.email}
                            </td>
                            <td className="px-4 py-3 text-neutral-600">
                              {item.displayName || '-'}
                            </td>
                            <td className="px-4 py-3 text-neutral-700">
                              {item.category}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`font-semibold ${
                                  isPro ? 'text-[#1A73E8]' : 'text-neutral-500'
                                }`}
                              >
                                {isPro ? 'Pro' : 'Basic'}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`font-semibold ${
                                  item.active ? 'text-[#137333]' : 'text-neutral-500'
                                }`}
                              >
                                {item.active ? '구독중' : '수신거부'}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-xs text-neutral-500 tabular-nums">
                              {formatTimestamp(item.updatedAt)}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    void handleSetMembershipPlan(
                                      item.uid,
                                      item.email,
                                      isPro ? 'free' : 'pro'
                                    )
                                  }
                                  className="whitespace-nowrap rounded border border-neutral-200 px-2 py-1 text-xs font-medium text-[#1A73E8] hover:bg-[#E8F0FE]/60 disabled:opacity-50"
                                >
                                  {isPro ? 'Pro 해제' : 'Pro 부여'}
                                </button>

                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleToggleActive(item)}
                                  className="whitespace-nowrap rounded border border-neutral-200 px-2 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-100 disabled:opacity-50"
                                >
                                  {item.active ? '중지' : '재개'}
                                </button>

                                {isConfirming ? (
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() => void handleDelete(item.uid)}
                                      className="whitespace-nowrap rounded bg-[#C5221F] px-2 py-1 text-xs font-semibold text-white hover:bg-[#A51D1A] disabled:opacity-50"
                                    >
                                      확인
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteUid(null)}
                                      className="whitespace-nowrap rounded border border-neutral-200 px-2 py-1 text-xs text-neutral-600 hover:bg-neutral-100"
                                    >
                                      취소
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => setConfirmDeleteUid(item.uid)}
                                    aria-label={`${item.email} 삭제`}
                                    className="flex h-7 w-7 items-center justify-center rounded text-neutral-400 hover:bg-red-50 hover:text-[#C5221F] disabled:opacity-50"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>

              {hasMoreSubs && (
                <div className="mt-3 flex justify-center">
                  <button
                    type="button"
                    disabled={isLoadingMoreSubs}
                    onClick={() => void loadMoreSubscribers()}
                    className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-neutral-200 bg-white px-4 py-1.5 text-xs font-semibold text-neutral-700 transition-colors hover:border-[#4285F4] hover:text-[#1A73E8] disabled:opacity-50"
                  >
                    {isLoadingMoreSubs && (
                      <RefreshCw
                        className="h-3.5 w-3.5 animate-spin"
                        aria-hidden="true"
                      />
                    )}
                    <span>다음 {SUBSCRIPTIONS_PAGE_SIZE}명 더 보기</span>
                  </button>
                </div>
              )}
            </>
          )}

          {activeTab === 'memberships' && (
            <div className="mt-4 space-y-4">
              {/* Admin Quick Test & Stripe Status Banner */}
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-neutral-200 bg-[#F8F9FA] px-4 py-3.5 sm:flex-row sm:items-center">
                <div className="text-xs text-neutral-600">
                  <p className="font-semibold text-neutral-900">
                    토스페이먼츠 (국내):{' '}
                    <span
                      className={
                        tossConfigured ? 'text-[#137333]' : 'text-[#B06000]'
                      }
                    >
                      {tossConfigured
                        ? '연동 완료'
                        : '키 설정 대기 (TOSS_CLIENT_KEY, TOSS_SECRET_KEY)'}
                    </span>
                    <span className="mx-2 text-neutral-300">|</span>
                    Stripe (해외):{' '}
                    <span
                      className={
                        stripeConfigured ? 'text-[#137333]' : 'text-neutral-500'
                      }
                    >
                      {stripeConfigured ? '연동 완료' : '미설정'}
                    </span>
                  </p>
                  <p className="mt-0.5">
                    운영자 테스트 또는 VIP 회원에게는 관리자 권한으로 Pro 멤버십을 즉시 부여·해제할 수 있습니다.
                  </p>
                </div>

                {user?.email && (
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href="/hnewschart-business-plan.pdf"
                      download="토스페이먼츠_사업계획서_H뉴스차트.pdf"
                      className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>토스페이먼츠 사업계획서 (PDF)</span>
                    </a>
                    <button
                      type="button"
                      disabled={busyUid === user.uid}
                      onClick={() =>
                        void handleSetMembershipPlan(
                          user.uid,
                          user.email!,
                          selfIsPro ? 'free' : 'pro'
                        )
                      }
                      className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1A73E8] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1557B0] disabled:opacity-50"
                    >
                      <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {selfIsPro
                          ? '내 계정 Pro 해제 (Basic 확인)'
                          : '내 계정에 Pro 즉시 테스트 적용'}
                      </span>
                    </button>
                  </div>
                )}
              </div>

              <div className="overflow-x-auto rounded-xl border border-neutral-200">
                {isLoadingMemberships ? (
                  <div className="p-8 text-center text-sm text-neutral-500">
                    멤버십 기록을 불러오는 중입니다...
                  </div>
                ) : memberships.length === 0 ? (
                  <div className="p-8 text-center text-sm text-neutral-500">
                    등록된 유료 멤버십 기록이 아직 없습니다.
                  </div>
                ) : (
                  <table className="w-full border-collapse text-left text-xs sm:text-sm">
                    <thead className="border-b border-neutral-200 bg-neutral-50 text-neutral-600">
                      <tr>
                        <th className="px-4 py-2.5 font-semibold">이메일</th>
                        <th className="px-4 py-2.5 font-semibold">등급</th>
                        <th className="px-4 py-2.5 font-semibold">상태</th>
                        <th className="px-4 py-2.5 font-semibold">발급 경로</th>
                        <th className="px-4 py-2.5 font-semibold">갱신일시</th>
                        <th className="px-4 py-2.5 text-right font-semibold">관리</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {memberships.map((m) => {
                        const isPro = m.plan === 'pro' && m.status === 'active';
                        const isBusy = busyUid === m.uid;
                        return (
                          <tr key={m.uid} className="hover:bg-neutral-50/70">
                            <td className="px-4 py-3 font-medium text-neutral-900">
                              {m.email}
                            </td>
                            <td className="px-4 py-3 font-semibold text-[#1A73E8]">
                              {m.plan === 'pro' ? 'PRO' : 'BASIC'}
                            </td>
                            <td className="px-4 py-3 text-neutral-700">
                              {m.status === 'active'
                                ? '활성'
                                : m.status === 'canceled'
                                  ? '해지됨'
                                  : m.status === 'past_due'
                                    ? '결제대기'
                                    : '비활성'}
                            </td>
                            <td className="px-4 py-3 text-neutral-600">
                              {m.source === 'toss'
                                ? '토스페이먼츠'
                                : m.source === 'stripe'
                                  ? 'Stripe 결제'
                                  : '관리자 승인'}
                            </td>
                            <td className="px-4 py-3 text-xs text-neutral-500 tabular-nums">
                              {formatIsoTime(m.updatedAt)}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                {m.latestReceiptUrl && (
                                  <a
                                    href={m.latestReceiptUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 whitespace-nowrap rounded border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                                  >
                                    <span>전표</span>
                                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                  </a>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleOpenIssueFormForMember(
                                      m.email,
                                      m.uid,
                                      m.latestInvoiceId
                                    )
                                  }
                                  className="whitespace-nowrap rounded border border-[#4285F4]/40 bg-[#E8F0FE]/60 px-2.5 py-1 text-xs font-semibold text-[#1A73E8] hover:bg-[#E8F0FE]"
                                >
                                  {m.latestInvoiceId ? '인보이스 보기' : '인보이스 발행'}
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    void handleSetMembershipPlan(
                                      m.uid,
                                      m.email,
                                      isPro ? 'free' : 'pro'
                                    )
                                  }
                                  className="whitespace-nowrap rounded border border-neutral-200 px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-100 disabled:opacity-50"
                                >
                                  {isPro ? '해제' : 'Pro 활성화'}
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {activeTab === 'invoices' && (
            <div className="mt-4 space-y-5">
              {/* Manual Invoice Creation Form */}
              <form
                onSubmit={(e) => void handleCreateInvoice(e)}
                className="rounded-xl border border-neutral-200 bg-[#F8F9FA] p-4"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-neutral-900">
                      새 인보이스 · 거래명세서 직접 발행
                    </h3>
                    <p className="text-xs text-neutral-500">
                      계좌이체·법인·해외 요청 건을 직접 발행하고, 토스/Stripe 결제 건은 승인 시 자동 기록됩니다.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-neutral-700">
                      수신자 이메일 *
                    </label>
                    <input
                      type="email"
                      required
                      value={invEmail}
                      onChange={(e) => setInvEmail(e.target.value)}
                      placeholder="customer@company.com"
                      className="min-h-[36px] w-full rounded-lg border border-neutral-200 bg-white px-3 text-xs text-neutral-900 focus:border-[#4285F4] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-neutral-700">
                      수신자 성명 · 상호
                    </label>
                    <input
                      type="text"
                      value={invName}
                      onChange={(e) => setInvName(e.target.value)}
                      placeholder="홍길동 또는 (주)○○○"
                      className="min-h-[36px] w-full rounded-lg border border-neutral-200 bg-white px-3 text-xs text-neutral-900 focus:border-[#4285F4] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-neutral-700">
                      수신자 사업자번호 (선택)
                    </label>
                    <input
                      type="text"
                      value={invBizNo}
                      onChange={(e) => setInvBizNo(e.target.value)}
                      placeholder="000-00-00000"
                      className="min-h-[36px] w-full rounded-lg border border-neutral-200 bg-white px-3 text-xs text-neutral-900 focus:border-[#4285F4] focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-neutral-700">
                      품목명 *
                    </label>
                    <input
                      type="text"
                      required
                      value={invItem}
                      onChange={(e) => setInvItem(e.target.value)}
                      className="min-h-[36px] w-full rounded-lg border border-neutral-200 bg-white px-3 text-xs text-neutral-900 focus:border-[#4285F4] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-neutral-700">
                      결제 수단
                    </label>
                    <select
                      value={invMethod}
                      onChange={(e) => setInvMethod(e.target.value)}
                      className="min-h-[36px] w-full rounded-lg border border-neutral-200 bg-white px-2.5 text-xs text-neutral-900 focus:border-[#4285F4] focus:outline-none"
                    >
                      <option value="계좌이체">계좌이체</option>
                      <option value="무통장입금">무통장입금</option>
                      <option value="토스페이먼츠 (카드/간편결제)">
                        토스페이먼츠 (카드/간편결제)
                      </option>
                      <option value="Stripe (해외 카드)">
                        Stripe (해외 카드)
                      </option>
                      <option value="관리자 승인">관리자 승인</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-neutral-700">
                      결제 통화 · 금액 (USD 참고)
                    </label>
                    <div className="flex gap-2">
                      <select
                        value={invCurrency}
                        onChange={(e) =>
                          setInvCurrency(e.target.value as 'KRW' | 'USD')
                        }
                        className="min-h-[36px] rounded-lg border border-neutral-200 bg-white px-2 text-xs font-semibold text-neutral-800 focus:border-[#4285F4] focus:outline-none"
                      >
                        <option value="KRW">KRW (원)</option>
                        <option value="USD">USD ($)</option>
                      </select>
                      {invCurrency === 'KRW' ? (
                        <input
                          type="number"
                          min={100}
                          step={100}
                          required
                          value={invAmountKrw}
                          onChange={(e) => setInvAmountKrw(e.target.value)}
                          placeholder="14500"
                          className="min-h-[36px] w-full rounded-lg border border-neutral-200 bg-white px-3 text-xs tabular-nums text-neutral-900 focus:border-[#4285F4] focus:outline-none"
                        />
                      ) : (
                        <input
                          type="number"
                          min={1}
                          step="0.01"
                          required
                          value={invAmountUsd}
                          onChange={(e) => setInvAmountUsd(e.target.value)}
                          placeholder="10"
                          className="min-h-[36px] w-full rounded-lg border border-neutral-200 bg-white px-3 text-xs tabular-nums text-neutral-900 focus:border-[#4285F4] focus:outline-none"
                        />
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-neutral-700">
                      이용 기간 (일)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={3650}
                      value={invPeriodDays}
                      onChange={(e) => setInvPeriodDays(e.target.value)}
                      className="min-h-[36px] w-full rounded-lg border border-neutral-200 bg-white px-3 text-xs tabular-nums text-neutral-900 focus:border-[#4285F4] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-neutral-700">
                      비고 (선택)
                    </label>
                    <input
                      type="text"
                      value={invNote}
                      onChange={(e) => setInvNote(e.target.value)}
                      placeholder="예: 기업은행 계좌 입금 확인"
                      className="min-h-[36px] w-full rounded-lg border border-neutral-200 bg-white px-3 text-xs text-neutral-900 focus:border-[#4285F4] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="mt-3.5 flex justify-end">
                  <button
                    type="submit"
                    disabled={isIssuingInvoice}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#1A73E8] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1557B0] disabled:opacity-50"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {isIssuingInvoice ? '발행 중...' : '인보이스 발행하기'}
                    </span>
                  </button>
                </div>
              </form>

              {/* Issued Invoices History */}
              <div className="overflow-x-auto rounded-xl border border-neutral-200">
                {isLoadingInvoices ? (
                  <div className="p-8 text-center text-sm text-neutral-500">
                    인보이스 목록을 불러오는 중입니다...
                  </div>
                ) : invoices.length === 0 ? (
                  <div className="p-8 text-center text-sm text-neutral-500">
                    아직 발행된 인보이스가 없습니다. 위 양식으로 직접 발행하거나, 결제가 승인되면 자동 생성됩니다.
                  </div>
                ) : (
                  <table className="w-full border-collapse text-left text-xs">
                    <thead className="border-b border-neutral-200 bg-neutral-50 text-neutral-600">
                      <tr>
                        <th className="px-3.5 py-2.5 font-semibold">문서번호</th>
                        <th className="px-3.5 py-2.5 font-semibold">수신자</th>
                        <th className="px-3.5 py-2.5 font-semibold">품목 · 수단</th>
                        <th className="px-3.5 py-2.5 font-semibold">금액</th>
                        <th className="px-3.5 py-2.5 font-semibold">발행일시</th>
                        <th className="px-3.5 py-2.5 font-semibold">상태</th>
                        <th className="px-3.5 py-2.5 text-right font-semibold">
                          관리
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {invoices.map((inv) => (
                        <tr key={inv.id} className="hover:bg-neutral-50/70">
                          <td className="whitespace-nowrap px-3.5 py-3 font-mono font-semibold text-neutral-900">
                            {inv.invoiceNumber}
                          </td>
                          <td className="px-3.5 py-3">
                            <div className="font-medium text-neutral-900">
                              {inv.customerName}
                            </div>
                            <div className="text-[11px] text-neutral-500">
                              {inv.email}
                            </div>
                          </td>
                          <td className="px-3.5 py-3">
                            <div className="font-medium text-neutral-800">
                              {inv.itemName}
                            </div>
                            <div className="text-[11px] text-neutral-500">
                              {inv.paymentMethod}
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-3.5 py-3 font-semibold tabular-nums text-neutral-900">
                            {inv.currency === 'KRW' && inv.amountKrw > 0
                              ? `${inv.amountKrw.toLocaleString()}원`
                              : `$${inv.amountUsd}`}
                          </td>
                          <td className="whitespace-nowrap px-3.5 py-3 text-neutral-500 tabular-nums">
                            {formatIsoTime(inv.issuedAt)}
                          </td>
                          <td className="whitespace-nowrap px-3.5 py-3">
                            <span
                              className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                                inv.status === 'paid'
                                  ? 'bg-[#E6F4EA] text-[#137333]'
                                  : 'bg-red-50 text-[#C5221F]'
                              }`}
                            >
                              {inv.status === 'paid' ? '발행완료' : '취소됨'}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-3.5 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {inv.receiptUrl && (
                                <a
                                  href={inv.receiptUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
                                >
                                  <span>전표</span>
                                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => setActiveInvoice(inv)}
                                className="rounded border border-[#4285F4]/40 bg-[#E8F0FE]/60 px-2.5 py-1 text-[11px] font-semibold text-[#1A73E8] hover:bg-[#E8F0FE]"
                              >
                                보기 · 인쇄
                              </button>
                              <button
                                type="button"
                                disabled={busyUid === inv.id}
                                onClick={() => void handleToggleInvoiceStatus(inv)}
                                className="rounded border border-neutral-200 px-2 py-1 text-[11px] font-medium text-neutral-600 hover:bg-neutral-100 disabled:opacity-50"
                              >
                                {inv.status === 'paid' ? '취소' : '복구'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {activeTab === 'secrets' && (
            <div className="mt-4 space-y-4">
              {/* Live API Key Architecture & Diagnostics Card */}
              <div className="rounded-xl border border-neutral-200 bg-white p-4 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 pb-3">
                  <div className="flex items-center gap-2">
                    <ShieldCheck
                      className="h-4.5 w-4.5 text-[#1A73E8]"
                      aria-hidden="true"
                    />
                    <div>
                      <h3 className="text-sm font-bold text-neutral-900">
                        API 키 5계층 운영 설계 & 실시간 상태 진단
                      </h3>
                      <p className="text-[11px] text-neutral-500">
                        서버 시크릿은 마스킹 상태만 검증하며 원본 키 값은 절대
                        브라우저로 전송되지 않습니다.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void loadKeyDiagnostics()}
                    disabled={isLoadingKeyDiagnostics}
                    className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-1 text-xs font-semibold text-neutral-700 hover:bg-neutral-100 disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${
                        isLoadingKeyDiagnostics ? 'animate-spin' : ''
                      }`}
                      aria-hidden="true"
                    />
                    <span>상태 다시 진단</span>
                  </button>
                </div>

                {keyDiagnostics ? (
                  <div className="mt-3 space-y-3">
                    {/* Summary KPI Row */}
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      <div className="rounded-lg border border-neutral-200 bg-neutral-50/70 px-3 py-2">
                        <p className="text-[11px] text-neutral-500">AI 이중화</p>
                        <p className="mt-0.5 text-xs font-bold text-neutral-900">
                          {keyDiagnostics.summary.geminiFailoverEnabled
                            ? '기본 + 예비키 대기'
                            : '단일 키 운영 중'}
                        </p>
                      </div>
                      <div className="rounded-lg border border-neutral-200 bg-neutral-50/70 px-3 py-2">
                        <p className="text-[11px] text-neutral-500">토스페이먼츠</p>
                        <p className="mt-0.5 text-xs font-bold text-neutral-900">
                          {keyDiagnostics.summary.tossMode === 'live'
                            ? '실결제 (live)'
                            : keyDiagnostics.summary.tossMode === 'test'
                              ? '테스트 (test)'
                              : keyDiagnostics.summary.tossMode === 'mismatch'
                                ? '환경 불일치 주의'
                                : '미설정'}
                        </p>
                      </div>
                      <div className="rounded-lg border border-neutral-200 bg-neutral-50/70 px-3 py-2">
                        <p className="text-[11px] text-neutral-500">구글 애드센스</p>
                        <p
                          className={`mt-0.5 text-xs font-bold ${
                            keyDiagnostics.summary.adsenseLive
                              ? 'text-[#137333]'
                              : 'text-[#B06000]'
                          }`}
                        >
                          {keyDiagnostics.summary.adsenseLive
                            ? '정상 노출 중'
                            : '예시값/슬롯 미완성'}
                        </p>
                      </div>
                      <div className="rounded-lg border border-neutral-200 bg-neutral-50/70 px-3 py-2">
                        <p className="text-[11px] text-neutral-500">진단 요약</p>
                        <p className="mt-0.5 text-xs font-bold text-neutral-900">
                          정상 {keyDiagnostics.summary.readyCount} · 확인{' '}
                          {keyDiagnostics.summary.warningCount} · 미설정{' '}
                          {keyDiagnostics.summary.missingCount}
                        </p>
                      </div>
                    </div>

                    {/* Diagnostic Rows */}
                    <div className="divide-y divide-neutral-100 rounded-lg border border-neutral-200">
                      {keyDiagnostics.items.map((item) => {
                        const badgeClass =
                          item.status === 'ready'
                            ? 'bg-[#E6F4EA] text-[#137333]'
                            : item.status === 'test_mode'
                              ? 'bg-[#E8F0FE] text-[#1A73E8]'
                              : item.status === 'placeholder' ||
                                  item.status === 'warning'
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : 'bg-neutral-100 text-neutral-600';
                        return (
                          <div
                            key={item.id}
                            className="flex flex-col gap-1.5 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-mono text-xs font-bold text-neutral-900">
                                  {item.name}
                                </span>
                                <span
                                  className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                    item.scope === 'server'
                                      ? 'bg-neutral-900 text-white'
                                      : 'bg-neutral-100 text-neutral-700'
                                  }`}
                                >
                                  {item.scope === 'server'
                                    ? '서버 전용'
                                    : '브라우저 공용'}
                                </span>
                                <span
                                  className={`rounded px-2 py-0.5 text-[10px] font-bold ${badgeClass}`}
                                >
                                  {item.statusLabel}
                                </span>
                                <span className="font-mono text-[11px] text-neutral-500">
                                  {item.maskedHint}
                                </span>
                              </div>
                              <p className="mt-0.5 text-[11px] leading-relaxed text-neutral-600">
                                {item.advice}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="py-4 text-center text-xs text-neutral-500">
                    {isLoadingKeyDiagnostics
                      ? '서버 API 키 상태를 안전하게 점검하는 중입니다...'
                      : '상단의 상태 다시 진단 버튼을 눌러 서버 키 구성을 확인하세요.'}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-[#4285F4]/35 bg-[#E8F0FE]/50 px-4 py-3.5 text-xs leading-relaxed text-neutral-700">
                <p className="font-bold text-neutral-900">
                  AI Studio Secrets 보안 원칙 & 3단계 간편 저장
                </p>
                <ol className="mt-1.5 list-decimal space-y-1 pl-4">
                  <li>
                    <strong>비밀키 격리:</strong>{' '}
                    <code className="font-mono font-semibold">
                      GEMINI_API_KEY
                    </code>
                    ,{' '}
                    <code className="font-mono font-semibold">
                      TOSS_SECRET_KEY
                    </code>
                    ,{' '}
                    <code className="font-mono font-semibold">
                      STRIPE_SECRET_KEY
                    </code>
                    에는 절대 <code className="font-mono">VITE_</code> 접두사를
                    붙이지 마세요.
                  </li>
                  <li>
                    우측 상단 <strong>Secrets</strong> 탭 →{' '}
                    <strong>+ Add secret</strong>에서 아래{' '}
                    <strong>이름 복사</strong>로 Name을 입력하고 본인 키 값을
                    입력하세요.
                  </li>
                  <li>
                    <strong>Apply changes</strong> 저장 후, 실제 운영 도메인(
                    <code className="font-mono">hnewschart.com</code>) 반영을
                    위해 <strong>게시(배포)</strong>를 한 번 눌러 주세요.
                  </li>
                </ol>
              </div>

              <div className="overflow-hidden rounded-xl border border-neutral-200">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-neutral-200 bg-neutral-50 text-neutral-500">
                      <th className="px-3.5 py-2.5 font-semibold">구분 · 보안 등급</th>
                      <th className="px-3.5 py-2.5 font-semibold">
                        Secrets 이름 (Name)
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold">입력 예시 · 설명</th>
                      <th className="px-3.5 py-2.5 text-right font-semibold">
                        복사
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {SECRET_GUIDE_ITEMS.map((item) => {
                      const isCopied = copiedKey === item.keyName;
                      return (
                        <tr
                          key={item.keyName}
                          className="hover:bg-neutral-50/80"
                        >
                          <td className="whitespace-nowrap px-3.5 py-2.5 font-medium text-neutral-600">
                            <div>{item.group}</div>
                            <span
                              className={`mt-0.5 inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                item.scopeLabel === '서버 전용'
                                  ? 'bg-neutral-900 text-white'
                                  : 'bg-neutral-100 text-neutral-600'
                              }`}
                            >
                              {item.scopeLabel}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-3.5 py-2.5 font-mono font-semibold text-neutral-900">
                            {item.keyName}
                          </td>
                          <td className="px-3.5 py-2.5 text-neutral-600">
                            <span className="font-medium text-neutral-800">
                              {item.example}
                            </span>
                            <span className="ml-1.5 text-neutral-400">
                              · {item.note}
                            </span>
                          </td>
                          <td className="px-3.5 py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                void navigator.clipboard
                                  .writeText(item.keyName)
                                  .then(() => {
                                    setCopiedKey(item.keyName);
                                    setTimeout(
                                      () =>
                                        setCopiedKey((prev) =>
                                          prev === item.keyName ? null : prev
                                        ),
                                      1800
                                    );
                                  });
                              }}
                              className={`inline-flex min-h-[30px] items-center gap-1 whitespace-nowrap rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                                isCopied
                                  ? 'border-[#137333]/40 bg-[#E6F4EA] text-[#137333]'
                                  : 'border-neutral-200 bg-white text-neutral-700 hover:border-[#4285F4] hover:text-[#1A73E8]'
                              }`}
                            >
                              {isCopied ? (
                                <>
                                  <Check className="h-3 w-3" aria-hidden="true" />
                                  <span>복사됨</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" aria-hidden="true" />
                                  <span>이름 복사</span>
                                </>
                              )}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      <InvoiceModal
        invoice={activeInvoice}
        defaultLang="ko"
        onClose={() => setActiveInvoice(null)}
      />
    </div>
  );
}
