import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  Download,
  KeyRound,
  Layers,
  Megaphone,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { Timestamp, collection, onSnapshot } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { NEWS_CATEGORIES } from '../data/news';
import {
  FirestoreSubscription,
  OperationType,
  adminDeleteSubscription,
  adminSetSubscriptionActive,
  db,
  handleFirestoreError,
} from '../lib/firebase';
import { NewsCategory } from '../types/news';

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
  currentPeriodEnd?: string;
  updatedAt: string;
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
  keyName: string;
  example: string;
  note: string;
}> = [
  {
    group: '토스페이먼츠 결제',
    keyName: 'TOSS_CLIENT_KEY',
    example: 'live_ck_...',
    note: '토스 개발자센터 API 클라이언트 키 (PG 승인 후 입력)',
  },
  {
    group: '토스페이먼츠 결제',
    keyName: 'TOSS_SECRET_KEY',
    example: 'live_sk_...',
    note: '토스 개발자센터 API 시크릿 키 (PG 승인 후 입력)',
  },
  {
    group: '사업자 정보 (푸터)',
    keyName: 'VITE_BIZ_CEO',
    example: '박차호',
    note: '사업자등록증상 대표자 성명',
  },
  {
    group: '사업자 정보 (푸터)',
    keyName: 'VITE_BIZ_REG_NO',
    example: '302-10-55749',
    note: '사업자등록번호 (하이픈 포함)',
  },
  {
    group: '사업자 정보 (푸터)',
    keyName: 'VITE_BIZ_ECOM_NO',
    example: '제 2026-경기시흥-0000 호',
    note: '통신판매업 신고번호 (정부24 발급 후 입력)',
  },
  {
    group: '사업자 정보 (푸터)',
    keyName: 'VITE_BIZ_ADDRESS',
    example: '경기도 시흥시 소망공원로 232, 101동 913호(정왕동, 시화동원베네스트)',
    note: '사업자등록증상 사업장 소재지',
  },
  {
    group: '광고 · 공유 (선택)',
    keyName: 'VITE_ADSENSE_CLIENT_ID',
    example: 'ca-pub-0000000000000000',
    note: '구글 애드센스 퍼블리셔 ID',
  },
  {
    group: '광고 · 공유 (선택)',
    keyName: 'VITE_KAKAO_JS_KEY',
    example: '카카오 JavaScript 앱 키',
    note: '카카오톡 네이티브 카드 공유용 (선택)',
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
    'subscribers' | 'memberships' | 'secrets'
  >('memberships');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [subscribers, setSubscribers] = useState<FirestoreSubscription[]>([]);
  const [memberships, setMemberships] = useState<AdminMembershipRecord[]>([]);
  const [tossConfigured, setTossConfigured] = useState(false);
  const [stripeConfigured, setStripeConfigured] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMemberships, setIsLoadingMemberships] = useState(false);
  const [search, setSearch] = useState('');
  const [confirmDeleteUid, setConfirmDeleteUid] = useState<string | null>(null);
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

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

  useEffect(() => {
    if (!isOpen || !authReady || !isAdmin) {
      setSubscribers([]);
      setMemberships([]);
      return;
    }

    setIsLoading(true);
    setActionError(null);
    void loadAdminMemberships();

    const unsubscribe = onSnapshot(
      collection(db, 'subscriptions'),
      (snapshot) => {
        const items = snapshot.docs
          .map((docSnap) => docSnap.data() as FirestoreSubscription)
          .sort((a, b) => {
            const aTime = a.updatedAt?.toMillis?.() ?? 0;
            const bTime = b.updatedAt?.toMillis?.() ?? 0;
            return bTime - aTime;
          });
        setSubscribers(items);
        setIsLoading(false);
      },
      (error) => {
        setIsLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'subscriptions');
      }
    );

    return () => unsubscribe();
  }, [isOpen, authReady, isAdmin, loadAdminMemberships]);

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
    const activeCount = subscribers.filter((s) => s.active).length;
    const proCount = memberships.filter(
      (m) => m.plan === 'pro' && m.status === 'active'
    ).length;
    const byCategory: Record<NewsCategory, number> = {
      전체: 0,
      정치: 0,
      경제: 0,
      'IT/과학': 0,
      사회: 0,
    };
    for (const s of subscribers) {
      if (s.active && s.category in byCategory) {
        byCategory[s.category] += 1;
      }
    }
    return {
      total: subscribers.length,
      active: activeCount,
      pro: proCount,
      byCategory,
    };
  }, [subscribers, memberships]);

  if (!isOpen || !isAdmin) return null;

  const handleToggleActive = async (item: FirestoreSubscription) => {
    setBusyUid(item.uid);
    setActionError(null);
    try {
      await adminSetSubscriptionActive(item.uid, !item.active);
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
      setConfirmDeleteUid(null);
    } catch {
      setActionError('구독자 기록을 삭제하지 못했습니다.');
    } finally {
      setBusyUid(null);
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

  const handleExportCsv = () => {
    const headers = [
      'UID',
      'Email',
      'Name',
      'Category',
      'NewsletterActive',
      'MembershipPlan',
      'UpdatedAt',
    ];
    const rows = filteredSubscribers.map((item) => {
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
          <div className="flex items-center gap-6">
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
                <span>업로드 스페이스 (1~20)</span>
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
                <div className="relative flex-1 sm:max-w-xs">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="이메일, 이름, 분야 검색"
                    className="min-h-[38px] w-full rounded-lg border border-neutral-200 bg-white pl-9 pr-3 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#4285F4] focus:outline-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleExportCsv}
                  disabled={filteredSubscribers.length === 0}
                  className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-neutral-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-neutral-700 transition-colors hover:border-[#4285F4] hover:text-[#1A73E8] disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>CSV 내보내기</span>
                </button>
              </div>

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
                        const isBusy = busyUid === item.uid;
                        const isConfirming = confirmDeleteUid === item.uid;
                        const mem = membershipByUid.get(item.uid);
                        const isPro =
                          mem?.plan === 'pro' && mem.status === 'active';
                        return (
                          <tr key={item.uid} className="hover:bg-neutral-50/70">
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

          {activeTab === 'secrets' && (
            <div className="mt-4 space-y-4">
              <div className="rounded-xl border border-[#4285F4]/35 bg-[#E8F0FE]/50 px-4 py-3.5 text-xs leading-relaxed text-neutral-700">
                <p className="font-bold text-neutral-900">
                  AI Studio Secrets 3단계 간편 저장 방법
                </p>
                <ol className="mt-1.5 list-decimal space-y-1 pl-4">
                  <li>
                    AI Studio 우측 상단 <strong>Secrets</strong> 탭 클릭 후{' '}
                    <strong>+ Add secret</strong> 버튼을 누릅니다.
                  </li>
                  <li>
                    아래 목록에서 <strong>이름 복사</strong>를 눌러{' '}
                    <strong>Name</strong> 칸에 붙여넣고, <strong>Value</strong>{' '}
                    칸에 본인 값을 입력합니다.
                  </li>
                  <li>
                    맨 아래 <strong>Apply changes</strong>를 클릭하면 앱에 자동
                    반영됩니다.
                  </li>
                </ol>
              </div>

              <div className="overflow-hidden rounded-xl border border-neutral-200">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-neutral-200 bg-neutral-50 text-neutral-500">
                      <th className="px-3.5 py-2.5 font-semibold">구분</th>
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
                            {item.group}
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
    </div>
  );
}
