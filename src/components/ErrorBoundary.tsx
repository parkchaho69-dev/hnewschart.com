import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertCircle, ExternalLink, RefreshCw } from 'lucide-react';
import {
  getFirebaseQuotaHelpUrl,
  isQuotaExceededMessage,
} from '../lib/firebase';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  public state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || '예기치 않은 오류가 발생했습니다.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught application error:', error, errorInfo);
  }

  private handleReload = () => {
    window.location.reload();
  };

  public render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const isQuotaError = isQuotaExceededMessage(this.state.errorMessage);
    let displayMessage =
      '일시적인 데이터 처리 오류가 발생했습니다. 페이지를 새로고침해 주세요.';

    if (isQuotaError) {
      displayMessage =
        '일일 무료 데이터베이스 읽기 할당량을 초과했습니다. 할당량은 다음 날 초기화되며, Firebase 콘솔에서 요금제 정보를 확인할 수 있습니다.';
    } else {
      try {
        const parsed = JSON.parse(this.state.errorMessage) as {
          error?: string;
        };
        if (parsed?.error) {
          displayMessage =
            '데이터베이스 접근 권한 또는 연결 상태를 확인한 뒤 다시 시도해 주세요.';
        }
      } catch {
        // Keep friendly Korean default message
      }
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F9FA] px-4">
        <div className="w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-7 text-center shadow-sm">
          <AlertCircle
            className="mx-auto mb-3 h-10 w-10 text-[#EA4335]"
            aria-hidden="true"
          />
          <h1 className="text-lg font-bold text-neutral-900">
            문제가 발생했습니다
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-neutral-600">
            {displayMessage}
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#1A73E8] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1557B0] focus-visible:outline-2 focus-visible:outline-[#1A73E8]"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>새로고침</span>
            </button>

            {isQuotaError && (
              <a
                href={getFirebaseQuotaHelpUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-4 py-2 text-sm font-semibold text-neutral-700 transition-colors hover:bg-neutral-50"
              >
                <span>사용량 확인</span>
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </div>
    );
  }
}
