import { useState } from 'react';
import { DrinkRecipe, GlassStyle } from '../types';

interface DrinkVisualProps {
  drink: DrinkRecipe;
  className?: string;
}

function GlassSilhouette({ style, accent }: { style: GlassStyle; accent: string }) {
  switch (style) {
    case 'coupe':
      return (
        <svg viewBox="0 0 160 160" className="w-28 h-28" aria-hidden="true">
          <path
            d="M36 52 H124 C124 84 102 98 80 98 C58 98 36 84 36 52 Z"
            fill={accent}
            fillOpacity="0.18"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M41 62 H119 C117 82 100 94 80 94 C60 94 43 82 41 62 Z" fill={accent} fillOpacity="0.45" />
          <line x1="80" y1="98" x2="80" y2="136" stroke="currentColor" strokeWidth="1.5" />
          <line x1="56" y1="136" x2="104" y2="136" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <ellipse cx="80" cy="62" rx="39" ry="4" fill={accent} fillOpacity="0.25" />
        </svg>
      );
    case 'wine':
      return (
        <svg viewBox="0 0 160 160" className="w-28 h-28" aria-hidden="true">
          <path
            d="M54 34 H106 C113 64 114 96 80 98 C46 96 47 64 54 34 Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M51 58 H109 C111 79 103 95 80 96 C57 95 49 79 51 58 Z"
            fill={accent}
            fillOpacity="0.42"
          />
          <circle cx="72" cy="74" r="6" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="0.9" />
          <circle cx="88" cy="79" r="5" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="0.9" />
          <line x1="80" y1="98" x2="80" y2="136" stroke="currentColor" strokeWidth="1.5" />
          <line x1="58" y1="136" x2="102" y2="136" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="94" y1="54" x2="112" y2="26" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="107" cy="34" r="2.2" fill={accent} />
          <circle cx="103" cy="40" r="2.2" fill={accent} />
          <circle cx="99" cy="46" r="2.2" fill={accent} />
        </svg>
      );
    case 'copper':
      return (
        <svg viewBox="0 0 160 160" className="w-28 h-28" aria-hidden="true">
          <path
            d="M48 48 H104 V122 C104 128 99 132 93 132 H59 C53 132 48 128 48 122 V48 Z"
            fill={accent}
            fillOpacity="0.32"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M104 60 H116 C123 60 128 66 128 74 V98 C128 106 123 112 116 112 H104"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M48 48 C56 41 66 39 76 41 C86 38 97 41 104 48 Z"
            fill="currentColor"
            fillOpacity="0.16"
            stroke="currentColor"
            strokeWidth="1.2"
          />
          <circle cx="62" cy="45" r="7" fill="none" stroke={accent} strokeWidth="1.6" />
        </svg>
      );
    case 'margarita':
      return (
        <svg viewBox="0 0 160 160" className="w-28 h-28" aria-hidden="true">
          <path
            d="M32 46 H128 L106 70 C102 74 96 76 92 84 C89 92 86 98 80 98 C74 98 71 92 68 84 C64 76 58 74 54 70 L32 46 Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M42 54 H118 L102 70 C98 74 94 76 90 84 C87 90 85 95 80 95 C75 95 73 90 70 84 C66 76 62 74 58 70 L42 54 Z"
            fill={accent}
            fillOpacity="0.42"
          />
          <line x1="80" y1="98" x2="80" y2="136" stroke="currentColor" strokeWidth="1.5" />
          <line x1="56" y1="136" x2="104" y2="136" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M32 46 H78" stroke="currentColor" strokeWidth="3.2" strokeDasharray="3 4" strokeLinecap="round" />
        </svg>
      );
    case 'hurricane':
      return (
        <svg viewBox="0 0 160 160" className="w-28 h-28" aria-hidden="true">
          <path
            d="M62 28 H98 C96 48 108 66 106 86 C104 102 92 108 80 108 C68 108 56 102 54 86 C52 66 64 48 62 28 Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M61 52 H99 C104 68 105 82 103 88 C100 100 90 105 80 105 C70 105 60 100 57 88 C55 82 56 68 61 52 Z"
            fill={accent}
            fillOpacity="0.42"
          />
          <line x1="80" y1="108" x2="80" y2="134" stroke="currentColor" strokeWidth="1.5" />
          <line x1="58" y1="134" x2="102" y2="134" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <polygon points="94,30 116,24 104,42" fill={accent} fillOpacity="0.65" stroke="currentColor" strokeWidth="1" />
        </svg>
      );
    case 'highball':
      return (
        <svg viewBox="0 0 160 160" className="w-28 h-28" aria-hidden="true">
          <rect
            x="56"
            y="28"
            width="48"
            height="108"
            rx="4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <rect x="59" y="54" width="42" height="72" rx="2" fill={accent} fillOpacity="0.4" />
          <rect x="64" y="64" width="14" height="14" rx="2" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="0.9" />
          <rect x="81" y="82" width="14" height="14" rx="2" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="0.9" />
          <rect x="65" y="102" width="14" height="14" rx="2" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="0.9" />
          <line x1="90" y1="18" x2="72" y2="112" stroke="currentColor" strokeWidth="1.4" strokeOpacity="0.65" strokeLinecap="round" />
        </svg>
      );
    case 'rocks':
    default:
      return (
        <svg viewBox="0 0 160 160" className="w-28 h-28" aria-hidden="true">
          <rect x="46" y="46" width="68" height="84" rx="4" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <rect x="49" y="72" width="62" height="44" fill={accent} fillOpacity="0.42" />
          <rect x="60" y="68" width="38" height="36" rx="3" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1" />
          <line x1="46" y1="118" x2="114" y2="118" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
  }
}

export function DrinkVisual({ drink, className = '' }: DrinkVisualProps) {
  const [failed, setFailed] = useState(false);

  if (drink.image && !failed) {
    return (
      <div className={`relative overflow-hidden bg-[#ECEAE4] dark:bg-[#191920] ${className}`}>
        <img
          src={drink.image}
          alt={drink.name}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden flex flex-col items-center justify-center p-6 transition-colors duration-200 ${className}`}
      style={{
        backgroundColor: drink.accentSoftLight,
      }}
    >
      {/* Dark mode surface layer via CSS opacity */}
      <div
        className="absolute inset-0 opacity-0 dark:opacity-100 transition-opacity duration-200 pointer-events-none"
        style={{ backgroundColor: drink.accentSoftDark }}
      />
      {/* Subtle geometric linework */}
      <div
        className="absolute inset-4 border border-black/8 dark:border-white/10 pointer-events-none"
        aria-hidden="true"
      />
      <div className="relative z-10 flex flex-col items-center text-[#1B1A18] dark:text-[#F4F1EA]">
        <GlassSilhouette style={drink.glassStyle} accent={drink.accentHex} />
        <span className="mt-1 text-xs tracking-wide text-[#5E5B55] dark:text-[#A9A59C] whitespace-nowrap">
          {drink.glass}
        </span>
      </div>
    </div>
  );
}
