import type {SignVisualKind} from '../data/roadSigns';

interface RoadSignGraphicProps {
  kind: SignVisualKind;
  value?: number;
  size?: number;
  className?: string;
}

/** Authentic inline SVG regulatory, zone, and warning road signs. */
export function RoadSignGraphic({
  kind,
  value,
  size = 56,
  className = '',
}: RoadSignGraphicProps) {
  const s = size;

  switch (kind) {
    case 'speed_limit':
      return (
        <svg
          width={s}
          height={s}
          viewBox="0 0 64 64"
          className={className}
          aria-hidden="true"
        >
          <circle cx="32" cy="32" r="29" fill="#FFFFFF" stroke="#DC2626" strokeWidth="6" />
          <text
            x="32"
            y="33"
            textAnchor="middle"
            dominantBaseline="central"
            fill="#111827"
            fontFamily="JetBrains Mono, Manrope, sans-serif"
            fontWeight="700"
            fontSize={value && value >= 100 ? '20' : '24'}
          >
            {value ?? 60}
          </text>
        </svg>
      );

    case 'end_speed_limit':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="29" fill="#FFFFFF" stroke="#334155" strokeWidth="4" />
          <text
            x="32"
            y="33"
            textAnchor="middle"
            dominantBaseline="central"
            fill="#64748B"
            fontFamily="JetBrains Mono, Manrope, sans-serif"
            fontWeight="700"
            fontSize="22"
          >
            {value ?? 60}
          </text>
          <line x1="14" y1="50" x2="50" y2="14" stroke="#1E293B" strokeWidth="3.5" />
          <line x1="18" y1="53" x2="53" y2="18" stroke="#1E293B" strokeWidth="2.5" />
        </svg>
      );

    case 'urban_enter':
    case 'urban_exit':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect
            x="4"
            y="12"
            width="56"
            height="40"
            rx="5"
            fill="#FFFFFF"
            stroke="#1D4ED8"
            strokeWidth="3.5"
          />
          <rect x="12" y="34" width="12" height="12" fill="#0F172A" />
          <rect x="26" y="24" width="12" height="22" fill="#0F172A" />
          <rect x="40" y="30" width="12" height="16" fill="#0F172A" />
          <path d="M10 34 L18 26 L26 34 Z" fill="#0F172A" />
          <rect x="30" y="28" width="4" height="4" fill="#FFFFFF" />
          <rect x="30" y="35" width="4" height="4" fill="#FFFFFF" />
          {kind === 'urban_exit' && (
            <line x1="8" y1="49" x2="56" y2="15" stroke="#DC2626" strokeWidth="4.5" />
          )}
        </svg>
      );

    case 'no_overtaking':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="29" fill="#FFFFFF" stroke="#DC2626" strokeWidth="6" />
          <rect x="16" y="28" width="13" height="11" rx="2" fill="#DC2626" />
          <rect x="19" y="24" width="7" height="5" rx="1" fill="#DC2626" />
          <circle cx="19" cy="41" r="2.2" fill="#DC2626" />
          <circle cx="26" cy="41" r="2.2" fill="#DC2626" />
          <rect x="35" y="28" width="13" height="11" rx="2" fill="#111827" />
          <rect x="38" y="24" width="7" height="5" rx="1" fill="#111827" />
          <circle cx="38" cy="41" r="2.2" fill="#111827" />
          <circle cx="45" cy="41" r="2.2" fill="#111827" />
        </svg>
      );

    case 'no_uturn':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="29" fill="#FFFFFF" stroke="#DC2626" strokeWidth="6" />
          <path
            d="M40 45 V26 A8 8 0 0 0 24 26 V40"
            fill="none"
            stroke="#111827"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <path d="M18 35 L24 43 L30 35 Z" fill="#111827" />
          <line x1="15" y1="15" x2="49" y2="49" stroke="#DC2626" strokeWidth="5.5" />
        </svg>
      );

    case 'no_entry':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="29" fill="#DC2626" />
          <rect x="13" y="26" width="38" height="12" rx="2" fill="#FFFFFF" />
        </svg>
      );

    case 'no_motorbike':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="29" fill="#FFFFFF" stroke="#DC2626" strokeWidth="6" />
          <circle cx="21" cy="40" r="6" fill="none" stroke="#111827" strokeWidth="3.5" />
          <circle cx="43" cy="40" r="6" fill="none" stroke="#111827" strokeWidth="3.5" />
          <path d="M21 40 L29 28 H38 L43 40 M27 28 L35 22" fill="none" stroke="#111827" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="15" y1="15" x2="49" y2="49" stroke="#DC2626" strokeWidth="5.5" />
        </svg>
      );

    case 'stop':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" className={className} aria-hidden="true">
          <polygon
            points="21,4 43,4 60,21 60,43 43,60 21,60 4,43 4,21"
            fill="#DC2626"
            stroke="#FFFFFF"
            strokeWidth="2.5"
          />
          <text
            x="32"
            y="33"
            textAnchor="middle"
            dominantBaseline="central"
            fill="#FFFFFF"
            fontFamily="Manrope, sans-serif"
            fontWeight="800"
            fontSize="14.5"
            letterSpacing="0.8"
          >
            STOP
          </text>
        </svg>
      );

    case 'yield':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" className={className} aria-hidden="true">
          <polygon
            points="32,57 6,11 58,11"
            fill="#FFFFFF"
            stroke="#DC2626"
            strokeWidth="5.5"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'school_zone':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" className={className} aria-hidden="true">
          <polygon
            points="32,6 6,54 58,54"
            fill="#FEF3C7"
            stroke="#DC2626"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <circle cx="28" cy="27" r="3.2" fill="#111827" />
          <path d="M25 32 L28 32 L32 39 L30 47 M25 32 L22 40 M27 38 L24 47" stroke="#111827" strokeWidth="3" fill="none" strokeLinecap="round" />
          <circle cx="39" cy="31" r="2.6" fill="#111827" />
          <path d="M36 35 L39 35 L42 42 L40 47 M37 40 L35 47" stroke="#111827" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        </svg>
      );

    case 'pedestrian':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" className={className} aria-hidden="true">
          <polygon
            points="32,6 6,54 58,54"
            fill="#FEF3C7"
            stroke="#DC2626"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="24" r="3" fill="#111827" />
          <path d="M26 36 L32 29 L38 35 M32 29 L29 41 L24 46 M32 41 L37 46" stroke="#111827" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="18" y1="49" x2="23" y2="49" stroke="#111827" strokeWidth="2.8" />
          <line x1="27" y1="49" x2="32" y2="49" stroke="#111827" strokeWidth="2.8" />
          <line x1="36" y1="49" x2="41" y2="49" stroke="#111827" strokeWidth="2.8" />
          <line x1="45" y1="49" x2="48" y2="49" stroke="#111827" strokeWidth="2.8" />
        </svg>
      );

    case 'curve':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" className={className} aria-hidden="true">
          <polygon
            points="32,6 6,54 58,54"
            fill="#FEF3C7"
            stroke="#DC2626"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <path d="M25 48 V36 Q25 27 39 27" fill="none" stroke="#111827" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M35 22 L43 27 L35 32 Z" fill="#111827" />
        </svg>
      );

    case 'speed_bump':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" className={className} aria-hidden="true">
          <polygon
            points="32,6 6,54 58,54"
            fill="#FEF3C7"
            stroke="#DC2626"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <path d="M16 46 Q32 24 48 46 Z" fill="#111827" />
        </svg>
      );

    case 'slippery':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" className={className} aria-hidden="true">
          <polygon
            points="32,6 6,54 58,54"
            fill="#FEF3C7"
            stroke="#DC2626"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <rect x="23" y="25" width="18" height="10" rx="2" fill="#111827" />
          <path d="M22 40 Q27 44 22 48 M39 40 Q44 44 39 48" stroke="#111827" strokeWidth="2.8" fill="none" strokeLinecap="round" />
        </svg>
      );

    case 'camera':
      return (
        <svg width={s} height={s} viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="6" y="10" width="52" height="44" rx="8" fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="2.5" />
          <rect x="15" y="23" width="24" height="18" rx="3" fill="#FFFFFF" />
          <circle cx="27" cy="32" r="5" fill="#1D4ED8" />
          <polygon points="40,29 50,23 50,41 40,35" fill="#FFFFFF" />
        </svg>
      );
  }
}
