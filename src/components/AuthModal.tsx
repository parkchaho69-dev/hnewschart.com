import { FormEvent, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  LogIn,
  LogOut,
  Mail,
  RefreshCw,
  UserPlus,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import firebaseConfig from '../../firebase-applet-config.json';

type AuthMode = 'login' | 'signup' | 'reset';

const DOMESTIC_MAIL_DOMAINS = [
  'naver.com',
  'daum.net',
  'kakao.com',
  'nate.com',
  'hanmail.net',
  'gmail.com',
];

const FIREBASE_PROVIDERS_URL = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/providers`;

export function AuthModal() {
  const {
    user,
    isEmailVerified,
    isAuthModalOpen,
    isSigningIn,
    isEmailAuthDisabledInConsole,
    closeAuthModal,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    resendVerificationEmail,
    sendPasswordReset,
    reloadAuthUser,
    signOutUser,
  } = useAuth();

  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);
  const [showConsoleGuide, setShowConsoleGuide] = useState(false);

  useEffect(() => {
    if (!isAuthModalOpen) return;
    setStatusMessage(null);
    setShowConsoleGuide(isEmailAuthDisabledInConsole);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAuthModal();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isAuthModalOpen, isEmailAuthDisabledInConsole, closeAuthModal]);

  if (!isAuthModalOpen) return null;

  const applyDomainShortcut = (domain: string) => {
    const trimmed = email.trim();
    const localPart = trimmed.includes('@')
      ? trimmed.split('@')[0]
      : trimmed;
    setEmail(`${localPart}@${domain}`);
    setStatusMessage(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      setStatusMessage({
        type: 'error',
        text: '올바른 이메일 주소(예: id@naver.com, id@daum.net)를 입력해 주세요.',
      });
      return;
    }

    if (mode === 'reset') {
      const res = await sendPasswordReset(cleanEmail);
      if (res.providerDisabled) setShowConsoleGuide(true);
      if (res.ok) {
        setStatusMessage({
          type: 'success',
          text: `${cleanEmail} 주소로 비밀번호 재설정 안내 메일을 발송했습니다. 메일함을 확인해 주세요.`,
        });
      } else {
        setStatusMessage({
          type: 'error',
          text: res.error || '비밀번호 재설정 메일을 보내지 못했습니다.',
        });
      }
      return;
    }

    if (!password || password.length < 6) {
      setStatusMessage({
        type: 'error',
        text: '비밀번호를 6자 이상 입력해 주세요.',
      });
      return;
    }

    if (mode === 'signup') {
      const res = await signUpWithEmail(cleanEmail, password, displayName);
      if (res.providerDisabled) setShowConsoleGuide(true);
      if (res.ok) {
        setStatusMessage({
          type: 'info',
          text: `${cleanEmail} 주소로 이메일 인증 링크를 발송했습니다. 메일함(스팸함 포함)에서 링크를 클릭한 뒤 아래 "인증 완료 확인"을 눌러 주세요.`,
        });
      } else {
        setStatusMessage({
          type: 'error',
          text: res.error || '이메일 회원가입을 완료하지 못했습니다.',
        });
      }
      return;
    }

    const res = await signInWithEmail(cleanEmail, password);
    if (res.providerDisabled) setShowConsoleGuide(true);
    if (res.ok) {
      if (res.needsVerification) {
        setStatusMessage({
          type: 'info',
          text: '이메일 인증이 아직 완료되지 않았습니다. 받은편지함의 인증 링크를 누른 뒤 "인증 완료 확인" 버튼을 클릭해 주세요.',
        });
      }
    } else {
      setStatusMessage({
        type: 'error',
        text: res.error || '로그인에 실패했습니다.',
      });
    }
  };

  const handleCheckVerification = async () => {
    const verified = await reloadAuthUser();
    if (!verified) {
      setStatusMessage({
        type: 'error',
        text: '아직 이메일 인증이 확인되지 않았습니다. 메일함의 인증 링크를 클릭한 후 다시 눌러 주세요.',
      });
    }
  };

  const handleResendVerification = async () => {
    const res = await resendVerificationEmail();
    if (res.ok) {
      setStatusMessage({
        type: 'success',
        text: `${user?.email || ''} 주소로 인증 메일을 다시 보냈습니다. 스팸함도 함께 확인해 주세요.`,
      });
    } else {
      setStatusMessage({
        type: 'error',
        text: res.error || '인증 메일 재발송에 실패했습니다.',
      });
    }
  };

  const showVerificationPendingCard = Boolean(user && !isEmailVerified);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-neutral-950/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={closeAuthModal}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4 sm:px-6">
          <div>
            <h2
              id="auth-modal-title"
              className="text-lg font-bold text-neutral-900"
            >
              H뉴스차트 로그인
            </h2>
            <p className="mt-0.5 text-xs text-neutral-500">
              네이버·다음·카카오·네이트 등 국내 이메일 및 Google 계정 모두 접속 가능
            </p>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            aria-label="로그인 창 닫기"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-5 sm:px-6">
          {showVerificationPendingCard ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#4285F4]/40 bg-[#E8F0FE]/50 p-4">
                <div className="flex items-start gap-2.5">
                  <Mail
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#1A73E8]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-bold text-neutral-900">
                      이메일 인증 대기 중
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-neutral-700">
                      <span className="font-semibold text-[#1A73E8]">
                        {user?.email}
                      </span>
                      {' '}주소로 인증 메일을 보냈습니다. 메일함(스팸함 포함)에서
                      인증 링크를 클릭한 뒤 아래 버튼을 눌러 주세요.
                    </p>
                  </div>
                </div>
              </div>

              {statusMessage && (
                <div
                  role="status"
                  className={`flex items-start gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
                    statusMessage.type === 'success'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : statusMessage.type === 'info'
                        ? 'border-blue-200 bg-blue-50 text-[#1A73E8]'
                        : 'border-red-200 bg-red-50 text-[#C5221F]'
                  }`}
                >
                  {statusMessage.type === 'success' ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>{statusMessage.text}</span>
                </div>
              )}

              <div className="space-y-2">
                <button
                  type="button"
                  disabled={isSigningIn}
                  onClick={() => void handleCheckVerification()}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#1A73E8] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1557B0] disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${isSigningIn ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>이메일 인증 완료 확인</span>
                </button>

                <button
                  type="button"
                  disabled={isSigningIn}
                  onClick={() => void handleResendVerification()}
                  className="flex min-h-[40px] w-full items-center justify-center rounded-lg border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-700 transition-colors hover:bg-neutral-50 disabled:opacity-50"
                >
                  인증 메일 다시 보내기
                </button>

                <button
                  type="button"
                  disabled={isSigningIn}
                  onClick={() => {
                    setStatusMessage(null);
                    void signOutUser();
                  }}
                  className="flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg text-xs font-medium text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>다른 이메일 · Google 계정으로 로그인</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Mode Tabs */}
              <div
                role="tablist"
                aria-label="이메일 로그인 방식 선택"
                className="mb-4 grid grid-cols-2 rounded-lg border border-neutral-200 bg-neutral-100 p-0.5"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  onClick={() => {
                    setMode('login');
                    setStatusMessage(null);
                  }}
                  className={`min-h-[36px] rounded-md text-xs font-semibold transition-colors ${
                    mode === 'login'
                      ? 'bg-white text-neutral-900 shadow-sm'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  이메일 로그인
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'signup'}
                  onClick={() => {
                    setMode('signup');
                    setStatusMessage(null);
                  }}
                  className={`min-h-[36px] rounded-md text-xs font-semibold transition-colors ${
                    mode === 'signup'
                      ? 'bg-white text-neutral-900 shadow-sm'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  국내메일 회원가입
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
                {mode === 'signup' && (
                  <div>
                    <label
                      htmlFor="auth-display-name"
                      className="mb-1 block text-xs font-semibold text-neutral-700"
                    >
                      이름 또는 닉네임 (선택)
                    </label>
                    <input
                      id="auth-display-name"
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="예: 홍길동"
                      maxLength={40}
                      className="min-h-[42px] w-full rounded-lg border border-neutral-200 bg-white px-3.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#4285F4] focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="auth-email-input"
                    className="mb-1 block text-xs font-semibold text-neutral-700"
                  >
                    이메일 주소
                  </label>
                  <input
                    id="auth-email-input"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (statusMessage) setStatusMessage(null);
                    }}
                    placeholder="id@naver.com / id@daum.net"
                    className="min-h-[42px] w-full rounded-lg border border-neutral-200 bg-white px-3.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#4285F4] focus:outline-none"
                  />
                  <div
                    className="mt-2 flex flex-wrap gap-1.5"
                    aria-label="국내 주요 이메일 도메인 빠른 입력"
                  >
                    {DOMESTIC_MAIL_DOMAINS.map((domain) => (
                      <button
                        key={domain}
                        type="button"
                        onClick={() => applyDomainShortcut(domain)}
                        className="rounded border border-neutral-200 bg-neutral-50 px-2 py-1 text-[11px] font-medium text-neutral-600 transition-colors hover:border-[#4285F4] hover:bg-[#E8F0FE]/50 hover:text-[#1A73E8]"
                      >
                        @{domain}
                      </button>
                    ))}
                  </div>
                </div>

                {mode !== 'reset' && (
                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label
                        htmlFor="auth-password-input"
                        className="text-xs font-semibold text-neutral-700"
                      >
                        비밀번호
                      </label>
                      {mode === 'login' && (
                        <button
                          type="button"
                          onClick={() => {
                            setMode('reset');
                            setStatusMessage(null);
                          }}
                          className="text-[11px] font-medium text-[#1A73E8] hover:underline"
                        >
                          비밀번호 찾기
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        id="auth-password-input"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete={
                          mode === 'signup' ? 'new-password' : 'current-password'
                        }
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (statusMessage) setStatusMessage(null);
                        }}
                        placeholder={
                          mode === 'signup' ? '6자 이상 입력' : '비밀번호 입력'
                        }
                        className="min-h-[42px] w-full rounded-lg border border-neutral-200 bg-white pl-3.5 pr-10 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#4285F4] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={
                          showPassword ? '비밀번호 숨기기' : '비밀번호 보기'
                        }
                        className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded text-neutral-400 hover:text-neutral-700"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {statusMessage && (
                  <div
                    role="status"
                    className={`flex items-start gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
                      statusMessage.type === 'success'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : statusMessage.type === 'info'
                          ? 'border-blue-200 bg-blue-50 text-[#1A73E8]'
                          : 'border-red-200 bg-red-50 text-[#C5221F]'
                    }`}
                  >
                    {statusMessage.type === 'success' ? (
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                    ) : (
                      <AlertCircle
                        className="mt-0.5 h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    <span>{statusMessage.text}</span>
                  </div>
                )}

                {showConsoleGuide && (
                  <div className="rounded-xl border border-amber-300 bg-amber-50/80 p-3.5 text-xs text-neutral-800">
                    <p className="font-bold text-amber-900">
                      관리자 1회 설정 필요 (이메일 로그인 활성화)
                    </p>
                    <p className="mt-1 leading-relaxed text-neutral-700">
                      Firebase 콘솔에서 <strong>이메일/비밀번호</strong> 제공업체를
                      사용 설정하면 네이버·다음·카카오 등 모든 국내 메일 접속이 즉시
                      작동합니다.
                    </p>
                    <ol className="mt-1.5 list-inside list-decimal space-y-0.5 text-[11px] text-neutral-700">
                      <li>아래 Firebase 인증 설정 열기 클릭</li>
                      <li>&quot;새 제공업체 추가&quot; → &quot;이메일/비밀번호&quot; 선택</li>
                      <li>&quot;사용 설정&quot; 스위치 켜고 저장</li>
                    </ol>
                    <a
                      href={FIREBASE_PROVIDERS_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1 font-semibold text-[#1A73E8] hover:underline"
                    >
                      <span>Firebase 이메일/비밀번호 설정 바로가기</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSigningIn}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#1A73E8] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1557B0] disabled:opacity-50"
                >
                  {mode === 'signup' ? (
                    <UserPlus className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>
                    {isSigningIn
                      ? '처리 중...'
                      : mode === 'signup'
                        ? '이메일로 가입 및 인증 메일 받기'
                        : mode === 'reset'
                          ? '비밀번호 재설정 메일 보내기'
                          : '이메일로 로그인'}
                  </span>
                </button>

                {mode === 'reset' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setStatusMessage(null);
                    }}
                    className="w-full text-center text-xs font-medium text-neutral-500 hover:text-neutral-800"
                  >
                    ← 로그인 화면으로 돌아가기
                  </button>
                )}
              </form>

              <div className="my-4 flex items-center gap-3">
                <div className="h-px flex-1 bg-neutral-200" />
                <span className="text-[11px] font-medium text-neutral-400">
                  또는
                </span>
                <div className="h-px flex-1 bg-neutral-200" />
              </div>

              <button
                type="button"
                disabled={isSigningIn}
                onClick={() => void signInWithGoogle()}
                className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-semibold text-neutral-800 transition-colors hover:bg-neutral-50 disabled:opacity-50"
              >
                <span
                  className="flex h-5 w-5 items-center justify-center rounded-full border border-neutral-200 text-xs font-bold text-[#4285F4]"
                  aria-hidden="true"
                >
                  G
                </span>
                <span>Google 계정으로 간편 로그인</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
