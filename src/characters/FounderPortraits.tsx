import React from 'react';

interface PortraitProps {
  variant: 'zuck' | 'bezos' | 'ambani' | 'huang' | 'musk';
  className?: string;
}

export const FounderPortraitSvg: React.FC<PortraitProps> = ({ variant, className = 'w-full h-full' }) => {
  return (
    <svg
      viewBox="0 0 160 160"
      className={className}
      role="img"
      aria-label={`${variant} monochrome arcade portrait`}
    >
      <rect width="160" height="160" fill="#f5f5f5" />
      {/* Subtle halftone corner arcs */}
      <circle cx="145" cy="18" r="24" fill="none" stroke="#d4d4d4" strokeWidth="2" strokeDasharray="3 4" />
      <circle cx="18" cy="142" r="20" fill="none" stroke="#d4d4d4" strokeWidth="2" strokeDasharray="3 4" />

      {variant === 'zuck' && (
        <g>
          {/* Hoodie shoulders */}
          <path d="M24 160 C26 118, 52 108, 80 108 C108 108, 134 118, 136 160 Z" fill="#171717" />
          <path d="M56 110 L80 132 L104 110" fill="none" stroke="#ffffff" strokeWidth="3" />
          <line x1="80" y1="132" x2="80" y2="160" stroke="#ffffff" strokeWidth="2.5" />
          {/* Neck & Head */}
          <rect x="69" y="92" width="22" height="22" rx="6" fill="#ffffff" stroke="#111111" strokeWidth="3.5" />
          <rect x="50" y="34" width="60" height="68" rx="26" fill="#ffffff" stroke="#111111" strokeWidth="4" />
          {/* Curly short crop hair */}
          <path d="M48 56 C46 28, 66 20, 82 20 C102 20, 114 32, 112 56 C106 44, 96 40, 80 42 C64 44, 54 44, 48 56 Z" fill="#111111" />
          <circle cx="62" cy="28" r="6" fill="#111111" />
          <circle cx="77" cy="24" r="7" fill="#111111" />
          <circle cx="94" cy="27" r="6" fill="#111111" />
          {/* VR/brawler brow & intense eyes */}
          <path d="M58 58 L72 60" stroke="#111111" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M88 60 L102 58" stroke="#111111" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="66" cy="67" r="3.5" fill="#111111" />
          <circle cx="94" cy="67" r="3.5" fill="#111111" />
          {/* Confident smirk */}
          <path d="M69 83 Q81 88 92 81" fill="none" stroke="#111111" strokeWidth="3" strokeLinecap="round" />
          {/* Minimalist VR headband badge */}
          <rect x="115" y="122" width="14" height="8" rx="2" fill="#ffffff" />
        </g>
      )}

      {variant === 'bezos' && (
        <g>
          {/* Bomber flight jacket */}
          <path d="M22 160 C26 116, 52 106, 80 106 C108 106, 134 116, 138 160 Z" fill="#111111" />
          <path d="M55 108 L80 134 L105 108" fill="#ffffff" stroke="#111111" strokeWidth="3" />
          <path d="M62 106 L80 124 L98 106" fill="#111111" />
          {/* Neck & bold bald cranium */}
          <rect x="68" y="92" width="24" height="20" fill="#ffffff" stroke="#111111" strokeWidth="3.5" />
          <ellipse cx="80" cy="64" rx="31" ry="37" fill="#ffffff" stroke="#111111" strokeWidth="4" />
          {/* Glossy shine line on head */}
          <path d="M62 38 Q72 32 82 35" fill="none" stroke="#111111" strokeWidth="2.5" strokeLinecap="round" />
          {/* Determined brows + rocket grin */}
          <path d="M57 57 L73 61" stroke="#111111" strokeWidth="4" strokeLinecap="round" />
          <path d="M87 61 L103 57" stroke="#111111" strokeWidth="4" strokeLinecap="round" />
          <circle cx="66" cy="67" r="3.8" fill="#111111" />
          <circle cx="94" cy="67" r="3.8" fill="#111111" />
          {/* Signature Prime arrow grin */}
          <path d="M64 81 Q80 92 96 80" fill="none" stroke="#111111" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M92 78 L98 80 L94 86" fill="none" stroke="#111111" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}

      {variant === 'ambani' && (
        <g>
          {/* Crisp collar + Nehru vest */}
          <path d="M22 160 C26 116, 52 106, 80 106 C108 106, 134 116, 138 160 Z" fill="#262626" />
          <path d="M64 106 L80 144 L96 106 Z" fill="#ffffff" stroke="#111111" strokeWidth="3" />
          <line x1="80" y1="112" x2="80" y2="160" stroke="#111111" strokeWidth="3" />
          <circle cx="80" cy="126" r="2.5" fill="#111111" />
          <circle cx="80" cy="142" r="2.5" fill="#111111" />
          {/* Head */}
          <rect x="68" y="92" width="24" height="18" fill="#ffffff" stroke="#111111" strokeWidth="3.5" />
          <rect x="49" y="33" width="62" height="67" rx="28" fill="#ffffff" stroke="#111111" strokeWidth="4" />
          {/* Side-parted hair */}
          <path d="M48 56 C46 28, 66 20, 84 21 C104 22, 114 34, 112 56 C106 42, 92 38, 72 40 C58 42, 52 46, 48 56 Z" fill="#111111" />
          {/* Rectangular glasses */}
          <rect x="55" y="57" width="21" height="14" rx="3" fill="none" stroke="#111111" strokeWidth="3" />
          <rect x="84" y="57" width="21" height="14" rx="3" fill="none" stroke="#111111" strokeWidth="3" />
          <line x1="76" y1="63" x2="84" y2="63" stroke="#111111" strokeWidth="3" />
          <circle cx="66" cy="64" r="3" fill="#111111" />
          <circle cx="94" cy="64" r="3" fill="#111111" />
          {/* Calm powerhouse smile */}
          <path d="M68 83 Q80 88 92 83" fill="none" stroke="#111111" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}

      {variant === 'huang' && (
        <g>
          {/* Iconic black leather biker jacket with silver zips */}
          <path d="M20 160 C24 115, 50 105, 80 105 C110 105, 136 115, 140 160 Z" fill="#0a0a0a" />
          <polygon points="56,106 72,126 60,136" fill="#262626" stroke="#ffffff" strokeWidth="2" />
          <polygon points="104,106 88,126 100,136" fill="#262626" stroke="#ffffff" strokeWidth="2" />
          <line x1="80" y1="110" x2="80" y2="160" stroke="#ffffff" strokeWidth="2.5" strokeDasharray="4 3" />
          {/* Neck & Head */}
          <rect x="69" y="92" width="22" height="18" fill="#ffffff" stroke="#111111" strokeWidth="3.5" />
          <rect x="50" y="34" width="60" height="66" rx="25" fill="#ffffff" stroke="#111111" strokeWidth="4" />
          {/* Swept silver-streaked hair */}
          <path d="M47 56 C46 25, 68 18, 86 20 C105 22, 115 34, 113 56 C105 40, 92 36, 75 37 C60 38, 52 44, 47 56 Z" fill="#262626" />
          <path d="M60 28 Q80 22 100 30" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
          {/* Sharp tech glasses */}
          <rect x="55" y="57" width="21" height="13" rx="2" fill="none" stroke="#111111" strokeWidth="3.2" />
          <rect x="84" y="57" width="21" height="13" rx="2" fill="none" stroke="#111111" strokeWidth="3.2" />
          <line x1="76" y1="62" x2="84" y2="62" stroke="#111111" strokeWidth="3" />
          <circle cx="65" cy="63" r="3" fill="#111111" />
          <circle cx="95" cy="63" r="3" fill="#111111" />
          {/* Fierce grin */}
          <path d="M68 82 L80 86 L92 81" fill="none" stroke="#111111" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}

      {variant === 'musk' && (
        <g>
          {/* Futuristic spaceflight collar jacket */}
          <path d="M22 160 C25 114, 52 106, 80 106 C108 106, 135 114, 138 160 Z" fill="#111111" />
          <path d="M54 106 L64 90 L96 90 L106 106" fill="#262626" stroke="#ffffff" strokeWidth="2.5" />
          <path d="M68 122 L92 122 L80 144 Z" fill="none" stroke="#ffffff" strokeWidth="2.5" />
          {/* Head */}
          <rect x="68" y="92" width="24" height="18" fill="#ffffff" stroke="#111111" strokeWidth="3.5" />
          <path d="M51 54 C51 32, 109 32, 109 54 L106 82 C104 94, 92 101, 80 101 C68 101, 56 94, 54 82 Z" fill="#ffffff" stroke="#111111" strokeWidth="4" />
          {/* Swept hair */}
          <path d="M49 54 C48 26, 70 18, 92 22 C106 25, 113 38, 110 54 C101 40, 88 37, 74 39 C60 41, 53 46, 49 54 Z" fill="#111111" />
          {/* Visionary intense gaze */}
          <path d="M58 58 L73 61" stroke="#111111" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M87 61 L102 58" stroke="#111111" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="66" cy="67" r="3.5" fill="#111111" />
          <circle cx="94" cy="67" r="3.5" fill="#111111" />
          <path d="M69 83 Q80 86 91 82" fill="none" stroke="#111111" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
};

interface JamJarProps {
  lidOpen?: boolean;
  size?: number;
  className?: string;
}

export const JamJarMascot: React.FC<JamJarProps> = ({ lidOpen = false, size = 96, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      className={className}
      role="img"
      aria-label="Jammie jam jar mascot"
    >
      {/* Jar Lid (animates up & tilts when open) */}
      <g className={lidOpen ? 'animate-lid-pop origin-left' : ''}>
        <rect x="28" y="14" width="64" height="14" rx="4" fill="#ffffff" stroke="#000000" strokeWidth="3.5" />
        <line x1="38" y1="14" x2="38" y2="28" stroke="#000000" strokeWidth="2.5" />
        <line x1="50" y1="14" x2="50" y2="28" stroke="#000000" strokeWidth="2.5" />
        <line x1="62" y1="14" x2="62" y2="28" stroke="#000000" strokeWidth="2.5" />
        <line x1="74" y1="14" x2="74" y2="28" stroke="#000000" strokeWidth="2.5" />
        <line x1="84" y1="14" x2="84" y2="28" stroke="#000000" strokeWidth="2.5" />
      </g>

      {/* Jar Neck */}
      <rect x="33" y="29" width="54" height="9" rx="2" fill="#e5e5e5" stroke="#000000" strokeWidth="3" />

      {/* Jar Glass Body */}
      <path
        d="M24 44 C24 38, 30 37, 36 37 L84 37 C90 37, 96 38, 96 44 L96 98 C96 105, 90 110, 82 110 L38 110 C30 110, 24 105, 24 98 Z"
        fill="#ffffff"
        stroke="#000000"
        strokeWidth="4"
      />

      {/* Jam Fill Wave inside */}
      <path
        d="M27 58 Q43 52 60 58 T93 58 L93 97 C93 103, 88 107, 82 107 L38 107 C32 107, 27 103, 27 97 Z"
        fill="#141414"
      />

      {/* Playful Jam Eyes & Grin on Label */}
      <rect x="36" y="64" width="48" height="30" rx="5" fill="#ffffff" stroke="#000000" strokeWidth="2.5" />
      <circle cx="50" cy="75" r="3.5" fill="#000000" />
      <circle cx="70" cy="75" r="3.5" fill="#000000" />
      <path d="M52 83 Q60 90 68 83" fill="none" stroke="#000000" strokeWidth="2.8" strokeLinecap="round" />

      {/* Glass highlight */}
      <line x1="31" y1="46" x2="31" y2="68" stroke="#000000" strokeWidth="2" strokeLinecap="round" opacity="0.25" />
    </svg>
  );
};
