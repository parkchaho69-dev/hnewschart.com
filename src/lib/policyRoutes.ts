import type { PolicyDocType } from '../components/PolicyModal';

export const POLICY_CANONICAL_PATHS: Record<PolicyDocType, string> = {
  about: '/about',
  terms: '/terms',
  refund: '/refund',
  privacy: '/privacy',
  ip: '/ip',
  partner: '/partner',
};

const PATH_TO_POLICY: Record<string, PolicyDocType> = {
  '/about': 'about',
  '/terms': 'terms',
  '/terms-of-service': 'terms',
  '/refund': 'refund',
  '/refund-policy': 'refund',
  '/refund.html': 'refund',
  '/privacy': 'privacy',
  '/privacy-policy': 'privacy',
  '/ip': 'ip',
  '/ip-policy': 'ip',
  '/copyright': 'ip',
  '/partner': 'partner',
  '/partnership': 'partner',
};

const VALID_POLICY_DOCS = new Set<PolicyDocType>([
  'about',
  'terms',
  'refund',
  'privacy',
  'ip',
  'partner',
]);

export function parsePolicyRouteFromLocation(
  pathname = typeof window !== 'undefined' ? window.location.pathname : '/',
  search = typeof window !== 'undefined' ? window.location.search : ''
): PolicyDocType | null {
  const normalizedPath = pathname.trim().toLowerCase().replace(/\/+$/, '') || '/';
  if (PATH_TO_POLICY[normalizedPath]) {
    return PATH_TO_POLICY[normalizedPath];
  }

  try {
    const params = new URLSearchParams(search);
    const policyParam = params.get('policy')?.trim().toLowerCase();
    if (policyParam && VALID_POLICY_DOCS.has(policyParam as PolicyDocType)) {
      return policyParam as PolicyDocType;
    }
  } catch {
    // Ignore invalid query strings
  }

  return null;
}

export function getPolicyPath(docType: PolicyDocType): string {
  return POLICY_CANONICAL_PATHS[docType];
}

export function getPolicyFullUrl(
  docType: PolicyDocType,
  originOverride?: string
): string {
  const path = getPolicyPath(docType);
  if (originOverride) {
    return `${originOverride.replace(/\/+$/, '')}${path}`;
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}${path}`;
  }
  return `https://hnewschart.com${path}`;
}
