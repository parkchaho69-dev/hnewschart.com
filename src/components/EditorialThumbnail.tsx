import { Newspaper } from 'lucide-react';
import { EditorialArtworkType } from '../types/news';

interface EditorialThumbnailProps {
  imageUrl?: string;
  artworkType?: EditorialArtworkType;
  alt: string;
  press: string;
  category: string;
  className?: string;
}

function EditorialSvgArtwork({ type }: { type: EditorialArtworkType }) {
  switch (type) {
    case 'economy-trade':
      return (
        <svg
          viewBox="0 0 400 300"
          className="h-full w-full"
          aria-hidden="true"
          preserveAspectRatio="xMidYMid slice"
        >
          <rect width="400" height="300" fill="#F4F6FA" />
          <path
            d="M0 240 H400 M0 180 H400 M0 120 H400 M0 60 H400"
            stroke="#E1E6F0"
            strokeWidth="1"
          />
          <path
            d="M80 0 V300 M160 0 V300 M240 0 V300 M320 0 V300"
            stroke="#E1E6F0"
            strokeWidth="1"
          />
          <rect x="64" y="168" width="32" height="72" rx="2" fill="#CBD5E1" />
          <rect x="128" y="142" width="32" height="98" rx="2" fill="#93C5FD" />
          <rect x="192" y="114" width="32" height="126" rx="2" fill="#60A5FA" />
          <rect x="256" y="88" width="32" height="152" rx="2" fill="#4285F4" />
          <rect x="320" y="56" width="32" height="184" rx="2" fill="#1A73E8" />
          <path
            d="M72 152 L144 126 L208 98 L272 74 L336 42"
            fill="none"
            stroke="#111827"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="336" cy="42" r="5" fill="#4285F4" stroke="#111827" strokeWidth="2" />
        </svg>
      );

    case 'economy-market':
      return (
        <svg
          viewBox="0 0 400 300"
          className="h-full w-full"
          aria-hidden="true"
          preserveAspectRatio="xMidYMid slice"
        >
          <rect width="400" height="300" fill="#F4F6FA" />
          <path
            d="M40 230 H360 M40 175 H360 M40 120 H360 M40 65 H360"
            stroke="#E2E6EC"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
          <path
            d="M40 190 C90 185, 115 110, 165 118 C215 126, 240 165, 290 140 C320 125, 340 86, 360 76 L360 230 L40 230 Z"
            fill="#4285F4"
            fillOpacity="0.14"
          />
          <path
            d="M40 190 C90 185, 115 110, 165 118 C215 126, 240 165, 290 140 C320 125, 340 86, 360 76"
            fill="none"
            stroke="#1A73E8"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <line x1="290" y1="65" x2="290" y2="230" stroke="#9CA3AF" strokeWidth="1" />
          <circle cx="290" cy="140" r="6" fill="#FFFFFF" stroke="#1A73E8" strokeWidth="3" />
          <circle cx="165" cy="118" r="4.5" fill="#FFFFFF" stroke="#EA4335" strokeWidth="2" />
        </svg>
      );

    case 'politics-diplomacy':
      return (
        <svg
          viewBox="0 0 400 300"
          className="h-full w-full"
          aria-hidden="true"
          preserveAspectRatio="xMidYMid slice"
        >
          <rect width="400" height="300" fill="#F4F6FA" />
          <circle cx="200" cy="150" r="96" fill="none" stroke="#CBD5E1" strokeWidth="1.5" />
          <circle cx="200" cy="150" r="64" fill="none" stroke="#94A3B8" strokeWidth="1.5" strokeDasharray="5 5" />
          <ellipse cx="200" cy="150" rx="44" ry="96" fill="none" stroke="#CBD5E1" strokeWidth="1.5" />
          <line x1="104" y1="150" x2="296" y2="150" stroke="#CBD5E1" strokeWidth="1.5" />
          <circle cx="152" cy="118" r="7" fill="#4285F4" />
          <circle cx="246" cy="134" r="7" fill="#EA4335" />
          <circle cx="206" cy="196" r="7" fill="#34A853" />
          <path
            d="M152 118 Q200 92 246 134 T206 196"
            fill="none"
            stroke="#1A73E8"
            strokeWidth="2.5"
          />
        </svg>
      );

    case 'politics-budget':
      return (
        <svg
          viewBox="0 0 400 300"
          className="h-full w-full"
          aria-hidden="true"
          preserveAspectRatio="xMidYMid slice"
        >
          <rect width="400" height="300" fill="#F4F6FA" />
          <rect x="68" y="64" width="264" height="172" rx="4" fill="#FFFFFF" stroke="#D6D9DE" strokeWidth="1.5" />
          <rect x="88" y="88" width="108" height="12" rx="2" fill="#1F2937" />
          <rect x="88" y="112" width="224" height="6" rx="2" fill="#E5E7EB" />
          <rect x="88" y="112" width="164" height="6" rx="2" fill="#4285F4" />
          <rect x="88" y="138" width="224" height="6" rx="2" fill="#E5E7EB" />
          <rect x="88" y="138" width="126" height="6" rx="2" fill="#FBBC05" />
          <rect x="88" y="164" width="224" height="6" rx="2" fill="#E5E7EB" />
          <rect x="88" y="164" width="190" height="6" rx="2" fill="#34A853" />
          <circle cx="294" cy="204" r="14" fill="#E8F0FE" stroke="#1A73E8" strokeWidth="2" />
          <path d="M288 204 L292 208 L301 199" fill="none" stroke="#1A73E8" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'tech-quantum':
      return (
        <svg
          viewBox="0 0 400 300"
          className="h-full w-full"
          aria-hidden="true"
          preserveAspectRatio="xMidYMid slice"
        >
          <rect width="400" height="300" fill="#111827" />
          <g stroke="#1F2937" strokeWidth="1">
            <line x1="0" y1="75" x2="400" y2="75" />
            <line x1="0" y1="150" x2="400" y2="150" />
            <line x1="0" y1="225" x2="400" y2="225" />
            <line x1="100" y1="0" x2="100" y2="300" />
            <line x1="200" y1="0" x2="200" y2="300" />
            <line x1="300" y1="0" x2="300" y2="300" />
          </g>
          <ellipse cx="200" cy="150" rx="105" ry="42" transform="rotate(-28 200 150)" fill="none" stroke="#4285F4" strokeOpacity="0.75" strokeWidth="2" />
          <ellipse cx="200" cy="150" rx="105" ry="42" transform="rotate(28 200 150)" fill="none" stroke="#34A853" strokeOpacity="0.6" strokeWidth="2" />
          <ellipse cx="200" cy="150" rx="105" ry="42" transform="rotate(90 200 150)" fill="none" stroke="#FBBC05" strokeOpacity="0.45" strokeWidth="1.5" />
          <circle cx="200" cy="150" r="12" fill="#4285F4" />
          <circle cx="292" cy="102" r="5" fill="#FFFFFF" />
          <circle cx="110" cy="198" r="5" fill="#EA4335" />
        </svg>
      );

    case 'society-housing':
    default:
      return (
        <svg
          viewBox="0 0 400 300"
          className="h-full w-full"
          aria-hidden="true"
          preserveAspectRatio="xMidYMid slice"
        >
          <rect width="400" height="300" fill="#F4F6FA" />
          <line x1="40" y1="236" x2="360" y2="236" stroke="#94A3B8" strokeWidth="2" />
          <rect x="84" y="102" width="110" height="134" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
          <rect x="194" y="72" width="122" height="164" fill="#E8F0FE" stroke="#93B4F7" strokeWidth="1.5" />
          <g fill="#CBD5E1">
            <rect x="104" y="122" width="24" height="22" rx="1" />
            <rect x="148" y="122" width="24" height="22" rx="1" />
            <rect x="104" y="160" width="24" height="22" rx="1" />
            <rect x="148" y="160" width="24" height="22" rx="1" />
          </g>
          <g fill="#4285F4" fillOpacity="0.78">
            <rect x="216" y="96" width="28" height="24" rx="1" />
            <rect x="264" y="96" width="28" height="24" rx="1" />
            <rect x="216" y="136" width="28" height="24" rx="1" />
            <rect x="264" y="136" width="28" height="24" rx="1" />
            <rect x="216" y="176" width="28" height="24" rx="1" />
            <rect x="264" y="176" width="28" height="24" rx="1" />
          </g>
          <circle cx="96" cy="72" r="16" fill="#FBBC05" fillOpacity="0.25" />
          <circle cx="96" cy="72" r="8" fill="#FBBC05" />
        </svg>
      );
  }
}

export function EditorialThumbnail({
  artworkType,
  press,
  category,
  className = '',
}: EditorialThumbnailProps) {
  if (artworkType) {
    return (
      <div className={`relative overflow-hidden bg-neutral-100 ${className}`}>
        <div className="h-full w-full transition-transform duration-300 ease-out group-hover:scale-[1.03]">
          <EditorialSvgArtwork type={artworkType} />
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col items-center justify-center gap-2 overflow-hidden bg-gradient-to-br from-neutral-100 to-neutral-200 px-4 text-center ${className}`}
    >
      <Newspaper className="h-7 w-7 text-neutral-400" aria-hidden="true" />
      <span className="text-xs font-medium text-neutral-600">
        {press} · {category}
      </span>
    </div>
  );
}
