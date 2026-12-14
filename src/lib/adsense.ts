export const ADSENSE_CLIENT_ID = (
  (import.meta.env.VITE_ADSENSE_CLIENT_ID as string | undefined) ||
  (import.meta.env.VITE_ADSENSE_CLIENT as string | undefined) ||
  ''
).trim();

export const ADSENSE_MAIN_SLOT_ID = (
  (import.meta.env.VITE_ADSENSE_SLOT_MAIN as string | undefined) || ''
).trim();

const PLACEHOLDER_ADSENSE_IDS = new Set([
  'ca-pub-1234567890123456',
  'ca-pub-0000000000000000',
]);

export function isValidAdSenseClientId(clientId: string): boolean {
  return (
    /^ca-pub-\d{10,20}$/.test(clientId) &&
    !PLACEHOLDER_ADSENSE_IDS.has(clientId)
  );
}

export function initGoogleAdSense(): void {
  if (typeof document === 'undefined') return;
  if (!isValidAdSenseClientId(ADSENSE_CLIENT_ID)) return;

  const existingMeta = document.querySelector(
    'meta[name="google-adsense-account"]'
  );
  if (!existingMeta) {
    const meta = document.createElement('meta');
    meta.name = 'google-adsense-account';
    meta.content = ADSENSE_CLIENT_ID;
    document.head.appendChild(meta);
  }

  const existingScript = document.querySelector(
    `script[data-adsense-client="${ADSENSE_CLIENT_ID}"]`
  );
  if (!existingScript) {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
      ADSENSE_CLIENT_ID
    )}`;
    script.crossOrigin = 'anonymous';
    script.dataset.adsenseClient = ADSENSE_CLIENT_ID;
    document.head.appendChild(script);
  }
}
