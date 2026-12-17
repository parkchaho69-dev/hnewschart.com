export interface BusinessInfoConfig {
  companyName: string;
  ceo: string;
  registrationNumber: string;
  ecommerceNumber: string;
  address: string;
  supportEmail: string;
  supportPhone: string;
  siteDomain: string;
  siteUrl: string;
}

function normalizeSiteDomain(): string {
  const raw =
    (import.meta.env.VITE_SITE_DOMAIN as string | undefined)?.trim() ||
    'hnewschart.com';
  return raw.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
}

const resolvedDomain = normalizeSiteDomain();

export const BUSINESS_INFO: BusinessInfoConfig = {
  companyName:
    (import.meta.env.VITE_BIZ_NAME as string | undefined)?.trim() ||
    '(H)뉴스차트(Hnewschart.com)',
  ceo:
    (import.meta.env.VITE_BIZ_CEO as string | undefined)?.trim() ||
    '박차호',
  registrationNumber:
    (import.meta.env.VITE_BIZ_REG_NO as string | undefined)?.trim() ||
    '302-10-55749',
  ecommerceNumber:
    (import.meta.env.VITE_BIZ_ECOM_NO as string | undefined)?.trim() ||
    '제 2026-경기시흥-2888 호',
  address:
    (import.meta.env.VITE_BIZ_ADDRESS as string | undefined)?.trim() ||
    '경기도 시흥시 소망공원로 232, 101동 913호(정왕동, 시화동원베네스트)',
  supportEmail:
    (import.meta.env.VITE_BIZ_EMAIL as string | undefined)?.trim() ||
    'a01063521475@gmail.com',
  supportPhone:
    (import.meta.env.VITE_BIZ_PHONE as string | undefined)?.trim() ||
    '010-3298-5125',
  siteDomain: resolvedDomain,
  siteUrl: `https://${resolvedDomain}`,
};
