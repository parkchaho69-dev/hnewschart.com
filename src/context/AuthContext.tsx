import {
  ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import {
  ADMIN_EMAIL,
  FirestoreSubscription,
  WatchlistKeyword,
  addWatchlistKeywordToFirestore,
  auth,
  batchRemoveBookmarksFromFirestore,
  clearCachedUserProfile,
  ensureUserProfile,
  fetchUserBookmarksCount,
  fetchUserBookmarksPage,
  fetchUserSubscription,
  fetchWatchlistKeywordsFromFirestore,
  googleAuthProvider,
  isQuotaExceededMessage,
  removeBookmarkFromFirestore,
  removeWatchlistKeywordFromFirestore,
  saveBookmarkToFirestore,
} from '../lib/firebase';
import { NewsArticle } from '../types/news';

export interface MembershipState {
  plan: 'free' | 'pro';
  status: 'inactive' | 'active' | 'canceled' | 'past_due';
  source: 'toss' | 'stripe' | 'admin' | null;
  currentPeriodEnd: string | null;
  latestReceiptUrl: string | null;
  latestInvoiceId: string | null;
  hasBillingPortal: boolean;
  tossConfigured: boolean;
  stripeConfigured: boolean;
  proPriceUsd: number;
  proPriceKrw: number;
  usdKrwRate: number;
}

const DEFAULT_MEMBERSHIP: MembershipState = {
  plan: 'free',
  status: 'inactive',
  source: null,
  currentPeriodEnd: null,
  latestReceiptUrl: null,
  latestInvoiceId: null,
  hasBillingPortal: false,
  tossConfigured: false,
  stripeConfigured: false,
  proPriceUsd: 10,
  proPriceKrw: 14500,
  usdKrwRate: 1450,
};

export interface EmailAuthActionResult {
  ok: boolean;
  needsVerification?: boolean;
  error?: string;
  providerDisabled?: boolean;
}

function mapFirebaseAuthError(error: unknown): {
  message: string;
  providerDisabled: boolean;
} {
  const code =
    typeof (error as { code?: unknown })?.code === 'string'
      ? (error as { code: string }).code
      : '';
  const rawMessage = error instanceof Error ? error.message : String(error || '');

  if (
    code === 'auth/operation-not-allowed' ||
    rawMessage.includes('PASSWORD_LOGIN_DISABLED') ||
    rawMessage.includes('operation-not-allowed')
  ) {
    return {
      message:
        'Firebase 콘솔에서 이메일/비밀번호 로그인이 아직 활성화되지 않았습니다. 아래 안내에 따라 사용 설정을 켜 주세요.',
      providerDisabled: true,
    };
  }
  if (code === 'auth/invalid-email') {
    return {
      message: '올바른 이메일 주소 형식이 아닙니다.',
      providerDisabled: false,
    };
  }
  if (
    code === 'auth/user-not-found' ||
    code === 'auth/wrong-password' ||
    code === 'auth/invalid-credential'
  ) {
    return {
      message: '이메일 또는 비밀번호가 올바르지 않습니다.',
      providerDisabled: false,
    };
  }
  if (code === 'auth/email-already-in-use') {
    return {
      message:
        '이미 가입된 이메일 주소입니다. 로그인하거나 비밀번호 찾기를 이용해 주세요.',
      providerDisabled: false,
    };
  }
  if (code === 'auth/weak-password') {
    return {
      message: '비밀번호는 영문·숫자 포함 6자 이상으로 입력해 주세요.',
      providerDisabled: false,
    };
  }
  if (code === 'auth/too-many-requests') {
    return {
      message: '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.',
      providerDisabled: false,
    };
  }
  if (code === 'auth/network-request-failed') {
    return {
      message: '네트워크 연결을 확인한 뒤 다시 시도해 주세요.',
      providerDisabled: false,
    };
  }
  return {
    message: '이메일 인증 처리 중 문제가 발생했습니다. 잠시 후 다시 시도해 주세요.',
    providerDisabled: false,
  };
}

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isEmailVerified: boolean;
  isAdmin: boolean;
  isSigningIn: boolean;
  authError: string | null;
  isAuthModalOpen: boolean;
  isEmailAuthDisabledInConsole: boolean;
  subscription: FirestoreSubscription | null;
  firestoreBookmarks: NewsArticle[];
  bookmarkCount: number;
  bookmarksLoaded: boolean;
  hasMoreBookmarks: boolean;
  isLoadingBookmarks: boolean;
  watchlistKeywords: WatchlistKeyword[];
  membership: MembershipState;
  isMembershipLoading: boolean;
  checkoutNotice: string | null;
  clearCheckoutNotice: () => void;
  refreshMembership: () => Promise<void>;
  refreshSubscription: () => Promise<void>;
  ensureBookmarksLoaded: () => Promise<void>;
  loadMoreBookmarks: () => Promise<void>;
  saveBookmark: (article: NewsArticle) => Promise<void>;
  removeBookmark: (articleId: string) => Promise<void>;
  batchRemoveBookmarks: (articleIds: string[]) => Promise<void>;
  addWatchlistKeyword: (keyword: string) => Promise<void>;
  removeWatchlistKeyword: (keywordId: string) => Promise<void>;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  signInWithGoogle: () => Promise<User | null>;
  signInWithEmail: (
    email: string,
    password: string
  ) => Promise<EmailAuthActionResult>;
  signUpWithEmail: (
    email: string,
    password: string,
    displayName?: string
  ) => Promise<EmailAuthActionResult>;
  resendVerificationEmail: () => Promise<EmailAuthActionResult>;
  sendPasswordReset: (email: string) => Promise<EmailAuthActionResult>;
  reloadAuthUser: () => Promise<boolean>;
  signOutUser: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authRevision, setAuthRevision] = useState(0);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isEmailAuthDisabledInConsole, setIsEmailAuthDisabledInConsole] =
    useState(false);
  const [subscription, setSubscription] =
    useState<FirestoreSubscription | null>(null);
  const [firestoreBookmarks, setFirestoreBookmarks] = useState<NewsArticle[]>(
    []
  );
  const [bookmarkCount, setBookmarkCount] = useState(0);
  const [bookmarksLoaded, setBookmarksLoaded] = useState(false);
  const [hasMoreBookmarks, setHasMoreBookmarks] = useState(false);
  const [isLoadingBookmarks, setIsLoadingBookmarks] = useState(false);
  const lastBookmarkDocRef =
    useRef<QueryDocumentSnapshot<DocumentData> | null>(null);
  const loadedUidRef = useRef<string | null>(null);
  const watchlistLoadedUidRef = useRef<string | null>(null);

  const [watchlistKeywords, setWatchlistKeywords] = useState<
    WatchlistKeyword[]
  >([]);
  const [membership, setMembership] =
    useState<MembershipState>(DEFAULT_MEMBERSHIP);
  const [isMembershipLoading, setIsMembershipLoading] = useState(false);
  const [checkoutNotice, setCheckoutNotice] = useState<string | null>(null);

  const isEmailVerified = Boolean(user?.emailVerified);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      setAuthRevision((r) => r + 1);
      if (!firebaseUser) {
        clearCachedUserProfile();
        loadedUidRef.current = null;
        watchlistLoadedUidRef.current = null;
        lastBookmarkDocRef.current = null;
        setSubscription(null);
        setFirestoreBookmarks([]);
        setBookmarkCount(0);
        setBookmarksLoaded(false);
        setHasMoreBookmarks(false);
        setIsLoadingBookmarks(false);
        setWatchlistKeywords([]);
        setMembership(DEFAULT_MEMBERSHIP);
      }
    });
    return () => unsubscribe();
  }, []);

  const openAuthModal = useCallback(() => {
    setAuthError(null);
    setIsAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthError(null);
    setIsAuthModalOpen(false);
  }, []);

  const refreshMembership = useCallback(async () => {
    if (!auth.currentUser || !auth.currentUser.emailVerified) {
      setMembership(DEFAULT_MEMBERSHIP);
      return;
    }

    setIsMembershipLoading(true);
    try {
      const idToken = await auth.currentUser.getIdToken();
      const response = await fetch('/api/membership', {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (!response.ok) return;
      const data = (await response.json()) as Partial<MembershipState>;
      setMembership({
        plan: data.plan === 'pro' ? 'pro' : 'free',
        status: data.status ?? 'inactive',
        source: data.source ?? null,
        currentPeriodEnd: data.currentPeriodEnd ?? null,
        latestReceiptUrl: data.latestReceiptUrl ?? null,
        latestInvoiceId: data.latestInvoiceId ?? null,
        hasBillingPortal: Boolean(data.hasBillingPortal),
        tossConfigured: Boolean(data.tossConfigured),
        stripeConfigured: Boolean(data.stripeConfigured),
        proPriceUsd:
          typeof data.proPriceUsd === 'number' && data.proPriceUsd > 0
            ? data.proPriceUsd
            : 10,
        proPriceKrw:
          typeof data.proPriceKrw === 'number' && data.proPriceKrw > 0
            ? data.proPriceKrw
            : 14500,
        usdKrwRate:
          typeof data.usdKrwRate === 'number' && data.usdKrwRate > 0
            ? data.usdKrwRate
            : 1450,
      });
    } catch {
      // Keep default free tier on transient network failure
    } finally {
      setIsMembershipLoading(false);
    }
  }, []);

  const refreshSubscription = useCallback(async () => {
    if (!auth.currentUser || !auth.currentUser.emailVerified) {
      setSubscription(null);
      return;
    }
    try {
      const sub = await fetchUserSubscription(auth.currentUser);
      setSubscription(sub);
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      if (isQuotaExceededMessage(message)) {
        setAuthError(
          '일일 무료 데이터베이스 할당량을 초과했습니다. 내일 다시 시도해 주세요.'
        );
      }
    }
  }, []);

  useEffect(() => {
    if (!authReady || !user || !isEmailVerified) {
      setMembership(DEFAULT_MEMBERSHIP);
      return;
    }

    let cancelled = false;
    const syncAndVerifyCheckout = async () => {
      const params = new URLSearchParams(window.location.search);
      const tossState = params.get('toss');
      const tossPaymentKey = params.get('paymentKey');
      const tossOrderId = params.get('orderId');
      const tossAmount = params.get('amount');

      const checkoutState = params.get('checkout');
      const sessionId = params.get('session_id');

      if (
        tossState === 'success' &&
        tossPaymentKey &&
        tossOrderId &&
        tossAmount
      ) {
        try {
          const idToken = await user.getIdToken();
          const res = await fetch('/api/billing/toss/confirm', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${idToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              paymentKey: tossPaymentKey,
              orderId: tossOrderId,
              amount: Number(tossAmount),
            }),
          });
          if (res.ok && !cancelled) {
            setCheckoutNotice(
              '토스페이먼츠 결제가 승인되어 H뉴스차트 Pro 멤버십이 활성화되었습니다.'
            );
          } else if (!cancelled) {
            const errData = (await res.json().catch(() => ({}))) as {
              error?: string;
            };
            setCheckoutNotice(
              errData.error || '결제 승인 확인 중 문제가 발생했습니다.'
            );
          }
        } catch {
          if (!cancelled) {
            setCheckoutNotice(
              '결제 승인 확인 중 네트워크 오류가 발생했습니다.'
            );
          }
        } finally {
          window.history.replaceState({}, '', window.location.pathname);
        }
      } else if (tossState === 'fail') {
        const failMessage = params.get('message');
        if (!cancelled) {
          setCheckoutNotice(
            failMessage
              ? `결제가 완료되지 않았습니다: ${failMessage.slice(0, 100)}`
              : '결제가 취소되었거나 완료되지 않았습니다.'
          );
        }
        window.history.replaceState({}, '', window.location.pathname);
      } else if (checkoutState === 'success' && sessionId) {
        try {
          const idToken = await user.getIdToken();
          const res = await fetch('/api/billing/verify-session', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${idToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ sessionId }),
          });
          if (res.ok && !cancelled) {
            setCheckoutNotice(
              'H뉴스차트 Pro 유료 멤버십 결제가 확인되어 활성화되었습니다.'
            );
          }
        } catch {
          // Ignore verification network error; webhook also updates state
        } finally {
          window.history.replaceState({}, '', window.location.pathname);
        }
      } else if (checkoutState === 'cancel') {
        if (!cancelled) {
          setCheckoutNotice(
            '결제가 취소되었습니다. 언제든 다시 멤버십을 시작할 수 있습니다.'
          );
        }
        window.history.replaceState({}, '', window.location.pathname);
      }

      if (!cancelled) {
        await refreshMembership();
      }
    };

    void syncAndVerifyCheckout();
    return () => {
      cancelled = true;
    };
  }, [authReady, user, isEmailVerified, authRevision, refreshMembership]);

  // Lightweight session sync: ensure user profile (cached) and fetch bookmark count aggregate only
  useEffect(() => {
    if (!authReady || !user || !isEmailVerified) {
      loadedUidRef.current = null;
      watchlistLoadedUidRef.current = null;
      lastBookmarkDocRef.current = null;
      setSubscription(null);
      setFirestoreBookmarks([]);
      setBookmarkCount(0);
      setBookmarksLoaded(false);
      setHasMoreBookmarks(false);
      setWatchlistKeywords([]);
      return;
    }

    let isCancelled = false;
    const isNewSessionUser = loadedUidRef.current !== user.uid;
    if (isNewSessionUser) {
      loadedUidRef.current = user.uid;
      lastBookmarkDocRef.current = null;
      setFirestoreBookmarks([]);
      setBookmarksLoaded(false);
      setHasMoreBookmarks(false);
    }

    void ensureUserProfile(user).catch((err) => {
      if (isCancelled) return;
      const message = err instanceof Error ? err.message : '';
      if (isQuotaExceededMessage(message)) {
        setAuthError(
          '일일 무료 데이터베이스 할당량을 초과했습니다. 내일 다시 시도해 주세요.'
        );
      }
    });

    if (isNewSessionUser) {
      void fetchUserBookmarksCount(user)
        .then((count) => {
          if (!isCancelled) {
            setBookmarkCount(count);
          }
        })
        .catch((err) => {
          if (isCancelled) return;
          const message = err instanceof Error ? err.message : '';
          if (isQuotaExceededMessage(message)) {
            setAuthError(
              '일일 무료 데이터베이스 할당량을 초과했습니다. 내일 다시 시도해 주세요.'
            );
          }
        });
    }

    return () => {
      isCancelled = true;
    };
  }, [authReady, user, isEmailVerified, authRevision]);

  // Pro-gated watchlist fetch: never reads watchlist docs for free or unauthenticated accounts
  useEffect(() => {
    const isProActive =
      membership.plan === 'pro' && membership.status === 'active';
    if (!authReady || !user || !isEmailVerified || !isProActive) {
      watchlistLoadedUidRef.current = null;
      setWatchlistKeywords([]);
      return;
    }

    if (watchlistLoadedUidRef.current === user.uid) {
      return;
    }

    let cancelled = false;
    watchlistLoadedUidRef.current = user.uid;
    void fetchWatchlistKeywordsFromFirestore(user)
      .then((items) => {
        if (!cancelled) {
          setWatchlistKeywords(items);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          watchlistLoadedUidRef.current = null;
          console.warn('Unable to load watchlist keywords:', err);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    authReady,
    user,
    isEmailVerified,
    membership.plan,
    membership.status,
  ]);

  const ensureBookmarksLoaded = useCallback(async () => {
    const currentUser = auth.currentUser;
    if (!currentUser || !currentUser.emailVerified) return;
    if (bookmarksLoaded || isLoadingBookmarks) return;

    setIsLoadingBookmarks(true);
    try {
      const page = await fetchUserBookmarksPage(currentUser);
      setFirestoreBookmarks(page.items);
      lastBookmarkDocRef.current = page.lastDoc;
      setHasMoreBookmarks(page.hasMore);
      setBookmarksLoaded(true);
      if (!page.hasMore) {
        setBookmarkCount(page.items.length);
      }
    } finally {
      setIsLoadingBookmarks(false);
    }
  }, [bookmarksLoaded, isLoadingBookmarks]);

  const loadMoreBookmarks = useCallback(async () => {
    const currentUser = auth.currentUser;
    if (!currentUser || !currentUser.emailVerified) return;
    if (!hasMoreBookmarks || isLoadingBookmarks) return;

    setIsLoadingBookmarks(true);
    try {
      const page = await fetchUserBookmarksPage(currentUser, {
        cursor: lastBookmarkDocRef.current,
      });
      setFirestoreBookmarks((prev) => {
        const seen = new Set(prev.map((item) => item.id));
        const next = page.items.filter((item) => !seen.has(item.id));
        return [...prev, ...next];
      });
      lastBookmarkDocRef.current = page.lastDoc;
      setHasMoreBookmarks(page.hasMore);
    } finally {
      setIsLoadingBookmarks(false);
    }
  }, [hasMoreBookmarks, isLoadingBookmarks]);

  const saveBookmark = useCallback(
    async (article: NewsArticle) => {
      const currentUser = auth.currentUser;
      if (!currentUser || !currentUser.emailVerified) return;

      const wasLoaded = firestoreBookmarks.some(
        (item) => item.id === article.id
      );
      const saved = await saveBookmarkToFirestore(currentUser, article);
      setFirestoreBookmarks((prev) => [
        saved,
        ...prev.filter((item) => item.id !== saved.id),
      ]);

      if (!wasLoaded) {
        if (bookmarksLoaded && !hasMoreBookmarks) {
          setBookmarkCount((prev) => prev + 1);
        } else {
          void fetchUserBookmarksCount(currentUser)
            .then(setBookmarkCount)
            .catch(() => {});
        }
      }
    },
    [firestoreBookmarks, bookmarksLoaded, hasMoreBookmarks]
  );

  const removeBookmark = useCallback(
    async (articleId: string) => {
      const currentUser = auth.currentUser;
      if (!currentUser || !currentUser.emailVerified) return;

      const wasLoaded = firestoreBookmarks.some(
        (item) => item.id === articleId
      );
      await removeBookmarkFromFirestore(currentUser, articleId);
      setFirestoreBookmarks((prev) =>
        prev.filter((item) => item.id !== articleId)
      );

      if (wasLoaded) {
        setBookmarkCount((prev) => Math.max(0, prev - 1));
      } else {
        void fetchUserBookmarksCount(currentUser)
          .then(setBookmarkCount)
          .catch(() => {});
      }
    },
    [firestoreBookmarks]
  );

  const batchRemoveBookmarks = useCallback(
    async (articleIds: string[]) => {
      const currentUser = auth.currentUser;
      if (
        !currentUser ||
        !currentUser.emailVerified ||
        articleIds.length === 0
      ) {
        return;
      }

      const uniqueIds = Array.from(new Set(articleIds));
      await batchRemoveBookmarksFromFirestore(currentUser, uniqueIds);
      const idSet = new Set(uniqueIds);
      setFirestoreBookmarks((prev) =>
        prev.filter((item) => !idSet.has(item.id))
      );

      if (bookmarksLoaded && !hasMoreBookmarks) {
        setBookmarkCount((prev) => Math.max(0, prev - uniqueIds.length));
      } else {
        void fetchUserBookmarksCount(currentUser)
          .then(setBookmarkCount)
          .catch(() => {});
      }
    },
    [bookmarksLoaded, hasMoreBookmarks]
  );

  const addWatchlistKeyword = useCallback(async (keyword: string) => {
    const currentUser = auth.currentUser;
    if (!currentUser || !currentUser.emailVerified) return;
    const created = await addWatchlistKeywordToFirestore(currentUser, keyword);
    setWatchlistKeywords((prev) =>
      [
        created,
        ...prev.filter((item) => item.keywordId !== created.keywordId),
      ].slice(0, 10)
    );
  }, []);

  const removeWatchlistKeyword = useCallback(async (keywordId: string) => {
    const currentUser = auth.currentUser;
    if (!currentUser || !currentUser.emailVerified) return;
    await removeWatchlistKeywordFromFirestore(currentUser, keywordId);
    setWatchlistKeywords((prev) =>
      prev.filter((item) => item.keywordId !== keywordId)
    );
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<User | null> => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleAuthProvider);
      if (result.user && result.user.emailVerified) {
        await ensureUserProfile(result.user).catch(() => {});
      }
      setIsAuthModalOpen(false);
      return result.user;
    } catch (error) {
      const code =
        typeof (error as { code?: unknown })?.code === 'string'
          ? (error as { code: string }).code
          : '';
      const msg = error instanceof Error ? error.message : '';
      if (
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request' ||
        msg.includes('popup-closed-by-user')
      ) {
        setAuthError(null);
      } else if (
        code === 'auth/popup-blocked' ||
        msg.includes('popup-blocked')
      ) {
        setAuthError('브라우저 팝업 차단을 해제한 뒤 다시 로그인해 주세요.');
      } else if (
        code === 'auth/unauthorized-domain' ||
        msg.includes('unauthorized-domain')
      ) {
        const host =
          typeof window !== 'undefined' ? window.location.hostname : '현재 도메인';
        setAuthError(
          `현재 도메인(${host})이 Firebase 승인 도메인에 등록되지 않았습니다. Firebase 콘솔 → Authentication → Settings → 승인된 도메인에 ${host} 을 추가하거나 아래 이메일 로그인을 이용해 주세요.`
        );
      } else if (code === 'auth/network-request-failed') {
        setAuthError('네트워크 연결을 확인한 뒤 다시 로그인해 주세요.');
      } else {
        setAuthError('Google 로그인 중 문제가 발생했습니다. 다시 시도해 주세요.');
      }
      return null;
    } finally {
      setIsSigningIn(false);
    }
  }, []);

  const signInWithEmail = useCallback(
    async (
      rawEmail: string,
      password: string
    ): Promise<EmailAuthActionResult> => {
      const email = rawEmail.trim().toLowerCase();
      setIsSigningIn(true);
      setAuthError(null);
      try {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        if (!cred.user.emailVerified) {
          setAuthRevision((r) => r + 1);
          return { ok: true, needsVerification: true };
        }
        await ensureUserProfile(cred.user).catch(() => {});
        setAuthRevision((r) => r + 1);
        setIsAuthModalOpen(false);
        return { ok: true, needsVerification: false };
      } catch (error) {
        const mapped = mapFirebaseAuthError(error);
        if (mapped.providerDisabled) {
          setIsEmailAuthDisabledInConsole(true);
        }
        setAuthError(mapped.message);
        return {
          ok: false,
          error: mapped.message,
          providerDisabled: mapped.providerDisabled,
        };
      } finally {
        setIsSigningIn(false);
      }
    },
    []
  );

  const signUpWithEmail = useCallback(
    async (
      rawEmail: string,
      password: string,
      displayName?: string
    ): Promise<EmailAuthActionResult> => {
      const email = rawEmail.trim().toLowerCase();
      setIsSigningIn(true);
      setAuthError(null);
      try {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        const cleanName = displayName?.trim().slice(0, 60);
        if (cleanName) {
          await updateProfile(cred.user, { displayName: cleanName }).catch(
            () => {}
          );
        }
        auth.languageCode = 'ko';
        await sendEmailVerification(cred.user);
        setAuthRevision((r) => r + 1);
        return { ok: true, needsVerification: !cred.user.emailVerified };
      } catch (error) {
        const mapped = mapFirebaseAuthError(error);
        if (mapped.providerDisabled) {
          setIsEmailAuthDisabledInConsole(true);
        }
        setAuthError(mapped.message);
        return {
          ok: false,
          error: mapped.message,
          providerDisabled: mapped.providerDisabled,
        };
      } finally {
        setIsSigningIn(false);
      }
    },
    []
  );

  const resendVerificationEmail =
    useCallback(async (): Promise<EmailAuthActionResult> => {
      if (!auth.currentUser) {
        return { ok: false, error: '로그인된 계정이 없습니다.' };
      }
      setIsSigningIn(true);
      setAuthError(null);
      try {
        auth.languageCode = 'ko';
        await sendEmailVerification(auth.currentUser);
        return { ok: true, needsVerification: true };
      } catch (error) {
        const mapped = mapFirebaseAuthError(error);
        setAuthError(mapped.message);
        return { ok: false, error: mapped.message };
      } finally {
        setIsSigningIn(false);
      }
    }, []);

  const sendPasswordReset = useCallback(
    async (rawEmail: string): Promise<EmailAuthActionResult> => {
      const email = rawEmail.trim().toLowerCase();
      setIsSigningIn(true);
      setAuthError(null);
      try {
        auth.languageCode = 'ko';
        await sendPasswordResetEmail(auth, email);
        return { ok: true };
      } catch (error) {
        const mapped = mapFirebaseAuthError(error);
        if (mapped.providerDisabled) {
          setIsEmailAuthDisabledInConsole(true);
        }
        setAuthError(mapped.message);
        return {
          ok: false,
          error: mapped.message,
          providerDisabled: mapped.providerDisabled,
        };
      } finally {
        setIsSigningIn(false);
      }
    },
    []
  );

  const reloadAuthUser = useCallback(async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    setIsSigningIn(true);
    setAuthError(null);
    try {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      setUser(auth.currentUser);
      setAuthRevision((r) => r + 1);
      if (auth.currentUser.emailVerified) {
        await ensureUserProfile(auth.currentUser).catch(() => {});
        setIsAuthModalOpen(false);
        return true;
      }
      return false;
    } catch {
      setAuthError('인증 상태를 새로고침하지 못했습니다. 잠시 후 다시 시도해 주세요.');
      return false;
    } finally {
      setIsSigningIn(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    clearCachedUserProfile();
    await signOut(auth);
  }, []);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const clearCheckoutNotice = useCallback(() => {
    setCheckoutNotice(null);
  }, []);

  const isAdmin = Boolean(
    user && isEmailVerified && user.email === ADMIN_EMAIL
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        isEmailVerified,
        isAdmin,
        isSigningIn,
        authError,
        isAuthModalOpen,
        isEmailAuthDisabledInConsole,
        subscription,
        firestoreBookmarks,
        bookmarkCount,
        bookmarksLoaded,
        hasMoreBookmarks,
        isLoadingBookmarks,
        watchlistKeywords,
        membership,
        isMembershipLoading,
        checkoutNotice,
        clearCheckoutNotice,
        refreshMembership,
        refreshSubscription,
        ensureBookmarksLoaded,
        loadMoreBookmarks,
        saveBookmark,
        removeBookmark,
        batchRemoveBookmarks,
        addWatchlistKeyword,
        removeWatchlistKeyword,
        openAuthModal,
        closeAuthModal,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        resendVerificationEmail,
        sendPasswordReset,
        reloadAuthUser,
        signOutUser,
        clearAuthError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
