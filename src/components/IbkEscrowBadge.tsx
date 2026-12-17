import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const IBK_AUTH_MARK_ACTION =
  'https://kiup.ibk.co.kr/uib/jsp/guest/esc/esc25/getAuthMark.jsp';
const IBK_AUTH_MARK_INFO = 'a8c6eb9482eeb8c8c56803bfb58ddef6';
const IBK_AUTH_MARK_IMAGE =
  'https://kiup.ibk.co.kr/IBK/uib/ecb/img/KO/esc/sub/imgIbkMark.gif';

interface IbkEscrowBadgeProps {
  compact?: boolean;
}

export function IbkEscrowBadge({ compact = false }: IbkEscrowBadgeProps) {
  const { lang } = useLanguage();
  const [imgFailed, setImgFailed] = useState(false);

  const label =
    lang === 'ko'
      ? 'IBK기업은행 안심이체(구매안전서비스) 인증마크 확인'
      : 'Verify IBK Purchase Safety (Escrow) Certificate';

  return (
    <form
      name="AUTHMARK_FORM"
      method="POST"
      action={IBK_AUTH_MARK_ACTION}
      target="_blank"
      className="inline-flex shrink-0 items-center"
    >
      <input type="hidden" name="authmarkinfo" value={IBK_AUTH_MARK_INFO} />
      <button
        type="submit"
        title={label}
        aria-label={label}
        className={`group inline-flex cursor-pointer items-center gap-2 rounded-lg border border-neutral-200 bg-white text-left transition-colors hover:border-[#1A73E8]/50 hover:bg-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-[#1A73E8] ${
          compact ? 'px-2.5 py-1.5' : 'px-3 py-2'
        }`}
      >
        {!imgFailed ? (
          <img
            src={IBK_AUTH_MARK_IMAGE}
            alt={
              lang === 'ko'
                ? 'IBK기업은행 안심이체 인증마크'
                : 'IBK Purchase Safety Certification Mark'
            }
            onError={() => setImgFailed(true)}
            className={`${compact ? 'h-7' : 'h-8'} w-auto shrink-0 object-contain`}
          />
        ) : (
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#E8F0FE] text-[#1A73E8]">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          </span>
        )}
        <span className="flex flex-col leading-tight">
          <span className="text-[11px] font-bold text-neutral-800 group-hover:text-[#1A73E8]">
            {lang === 'ko' ? 'IBK 안심이체' : 'IBK Purchase Safety'}
          </span>
          <span className="text-[10px] font-medium text-neutral-500">
            {lang === 'ko' ? '구매안전서비스 확인' : 'Escrow Verified'}
          </span>
        </span>
      </button>
    </form>
  );
}
