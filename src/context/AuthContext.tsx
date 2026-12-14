import {
  ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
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
import {
  Timestamp,
  collection,
  doc,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import {
  ADMIN_EMAIL,
  FirestoreSubscription,
  WatchlistKeyword,
  auth,
  db,
  ensureUserProfile,
  googleAuthProvider,
  isQuotaExceededMessage,
} from '../lib/firebase';
import { NewsArticle } from '../types/news';

export interface MembershipState {
  plan: 'free' | 'pro';
  status: 'inactive' | 'active' | 'canceled' | 'past_due';
  source: 'toss' | 'stripe' | 'admin' | null;
  currentPeriodEnd: string | null;
  hasBillingPortal: boolean;
  tossConfigured: boolean;
  stripeConfigured: boolean;
}

const DEFAULT_MEMBERSHIP: MembershipState = {
  plan: 'free',
  status: 'inactive',
  source: null,
  currentPeriodEnd: null,
  hasBillingPortal: false,
  tossConfigured: false,
  stripeConfigured: false,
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
  watchlistKeywords: WatchlistKeyword[];
  membership: MembershipState;
  isMembershipLoading: boolean;
  checkoutNotice: string | null;
  clearCheckoutNotice: () => void;
  refreshMembership: () => Promise<void>;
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
        setSubscription(null);
        setFirestoreBookmarks([]);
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
        hasBillingPortal: Boolean(data.hasBillingPortal),
        tossConfigured: Boolean(data.tossConfigured),
        stripeConfigured: Boolean(data.stripeConfigured),
      });
    } catch {
      // Keep default free tier on transient network failure
    } finally {
      setIsMembershipLoading(false);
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

  useEffect(() => {
    if (!authReady || !user || !isEmailVerified) {
      setSubscription(null);
      setFirestoreBookmarks([]);
      setWatchlistKeywords([]);
      return;
    }

    let isCancelled = false;
    void ensureUserProfile(user).catch((err) => {
      if (isCancelled) return;
      const message = err instanceof Error ? err.message : '';
      if (isQuotaExceededMessage(message)) {
        setAuthError(
          '일일 무료 데이터베이스 할당량을 초과했습니다. 내일 다시 시도해 주세요.'
        );
      }
    });

    const subPath = `subscriptions/${user.uid}`;
    const unsubSubscription = onSnapshot(
      doc(db, 'subscriptions', user.uid),
      (snapshot) => {
        if (!snapshot.exists()) {
          setSubscription(null);
          return;
        }
        setSubscription(snapshot.data() as FirestoreSubscription);
      },
      (error) => {
        console.warn(`Firestore listener error (${subPath}):`, error);
        if (isQuotaExceededMessage(error?.message || '')) {
          setAuthError(
            '일일 무료 데이터베이스 할당량을 초과했습니다. 내일 다시 시도해 주세요.'
          );
        }
      }
    );

    const bookmarksPath = `users/${user.uid}/bookmarks`;
    const bookmarksQuery = query(
      collection(db, 'users', user.uid, 'bookmarks'),
      where('uid', '==', user.uid)
    );

    const unsubBookmarks = onSnapshot(
      bookmarksQuery,
      (snapshot) => {
        const docs = snapshot.docs
          .map((item) => {
            const data = item.data();
            const savedAt = data.savedAt as Timestamp | undefined;
            const savedMillis = savedAt?.toMillis?.() ?? 0;
            const article: NewsArticle & { _savedMillis: number } = {
              id: String(data.articleId || item.id),
              category: data.category,
              press: String(data.press || ''),
              pressInitial: String(data.pressInitial || ''),
              title: String(data.title || ''),
              summary: String(data.summary || ''),
              content: Array.isArray(data.content)
                ? data.content.filter(
                    (line): line is string => typeof line === 'string'
                  )
                : [],
              publishedAt: String(data.publishedAt || ''),
              publishedMinutesAgo: Number(data.publishedMinutesAgo ?? 0),
              readMinutes: Number(data.readMinutes ?? 2),
              chartRank: Number(data.chartRank ?? 1),
              reporter: String(data.reporter || ''),
              url: data.url ? String(data.url) : undefined,
              imageUrl: data.imageUrl ? String(data.imageUrl) : undefined,
              imageAlt: String(data.imageAlt || ''),
              _savedMillis: savedMillis,
            };
            return article;
          })
          .sort((a, b) => b._savedMillis - a._savedMillis)
          .map(({ _savedMillis: _omit, ...article }) => article);

        setFirestoreBookmarks(docs);
      },
      (error) => {
        console.warn(`Firestore listener error (${bookmarksPath}):`, error);
      }
    );

    const watchlistPath = `users/${user.uid}/watchlist`;
    const watchlistQuery = query(
      collection(db, 'users', user.uid, 'watchlist'),
      where('uid', '==', user.uid)
    );

    const unsubWatchlist = onSnapshot(
      watchlistQuery,
      (snapshot) => {
        const items = snapshot.docs
          .map((item) => {
            const data = item.data();
            return {
              keywordId: String(data.keywordId || item.id),
              keyword: String(data.keyword || ''),
              createdAt: data.createdAt as Timestamp | undefined,
            };
          })
          .filter((item) => Boolean(item.keyword))
          .sort((a, b) => {
            const aMs = a.createdAt?.toMillis?.() ?? 0;
            const bMs = b.createdAt?.toMillis?.() ?? 0;
            return bMs - aMs;
          });
        setWatchlistKeywords(items);
      },
      (error) => {
        console.warn(`Firestore listener error (${watchlistPath}):`, error);
      }
    );

    return () => {
      isCancelled = true;
      unsubSubscription();
      unsubBookmarks();
      unsubWatchlist();
    };
  }, [authReady, user, isEmailVerified, authRevision]);

  const signInWithGoogle = useCallback(async (): Promise<User | null> => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleAuthProvider);
      if (result.user && result.user.emailVerified) {
        await ensureUserProfile(result.user);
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
        await ensureUserProfile(cred.user);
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
        watchlistKeywords,
        membership,
        isMembershipLoading,
        checkoutNotice,
        clearCheckoutNotice,
        refreshMembership,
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
