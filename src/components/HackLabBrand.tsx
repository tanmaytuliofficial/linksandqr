import React, { useId } from 'react';

export const HackLabMark: React.FC<{ className?: string }> = ({ className = 'w-8 h-8' }) => {
  const uid = useId().replace(/:/g, '');
  const pillarId = `hl-pillar-${uid}`;
  const ribbonVId = `hl-ribbon-v-${uid}`;
  const ribbonHId = `hl-ribbon-h-${uid}`;
  const edgeId = `hl-edge-${uid}`;
  const shadowId = `hl-shadow-${uid}`;

  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={pillarId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E6EAF2" />
        </linearGradient>
        <linearGradient id={ribbonVId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#020B38" stopOpacity="0" />
          <stop offset="22%" stopColor="#0026A8" stopOpacity="0.92" />
          <stop offset="68%" stopColor="#0055FF" stopOpacity="1" />
          <stop offset="100%" stopColor="#009EFF" stopOpacity="1" />
        </linearGradient>
        <linearGradient id={ribbonHId} x1="0%" y1="50%" x2="100%" y2="50%">
          <stop offset="0%" stopColor="#0077FF" stopOpacity="0.35" />
          <stop offset="45%" stopColor="#00AAFF" stopOpacity="0.7" />
          <stop offset="80%" stopColor="#0038CC" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#001470" stopOpacity="0.9" />
        </linearGradient>
        <linearGradient id={edgeId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#0088FF" />
          <stop offset="50%" stopColor="#1EC8FF" />
          <stop offset="100%" stopColor="#0044DD" />
        </linearGradient>
        <linearGradient id={shadowId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#000000" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x="14" y="11" width="23" height="78" fill={`url(#${pillarId})`} />
      <rect x="63" y="11" width="23" height="78" fill={`url(#${pillarId})`} />
      <path d="M 63 58 L 86 58 L 86 70 C 78 63 69 61 63 61 Z" fill={`url(#${shadowId})`} />
      <path
        d="M 37 10 L 47.5 10 L 47.5 38 C 47.5 44.5 50 47 56.5 47 L 65.5 47 C 75.5 47 82 51.5 85 59 L 49.5 59 C 41.5 59 37 55 37 47.5 Z"
        fill={`url(#${ribbonVId})`}
      />
      <path
        d="M 37 10 L 47.5 10 L 47.5 38 C 47.5 44.5 50 47 56.5 47 L 65.5 47 C 75.5 47 82 51.5 85 59 L 49.5 59 C 41.5 59 37 55 37 47.5 Z"
        fill={`url(#${ribbonHId})`}
      />
      <path
        d="M 38.5 50.5 C 40.5 56 44.5 58.2 50 58.2 L 84 58.2"
        stroke={`url(#${edgeId})`}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
};

export const HackLabWordmark: React.FC<{ className?: string }> = ({ className = 'h-3 w-auto' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 324 26" fill="none" className={className} aria-label="HACKLAB">
    <g stroke="#FFFFFF" strokeWidth="3.1" strokeLinecap="round" strokeLinejoin="round">
      <path d="M 4 5 V 21 M 24 5 V 21 M 4 13 H 24" />
      <path d="M 52 21 L 63 5 L 74 21" />
      <path d="M 123 7.5 C 120.5 5.6 116.5 5 112.5 5 C 105.5 5 102 8.2 102 13 C 102 17.8 105.5 21 112.5 21 C 116.5 21 120.5 20.4 123 18.5" />
      <path d="M 152 5 V 21 M 172 5 L 152.5 13.2 M 157 11.5 L 173 21" />
      <path d="M 201 5 V 21 H 221" />
      <path d="M 248 21 L 259 5 L 270 21" />
      <path d="M 298 5 V 21 M 298 5 H 311 C 315.5 5 317.5 6.8 317.5 9 C 317.5 11.2 315.5 12.8 311 12.8 H 298 M 311 12.8 C 316 12.8 318.5 14.5 318.5 17 C 318.5 19.5 316 21 311 21 H 298" />
    </g>
  </svg>
);

export const HackLabLogo: React.FC = () => (
  <div className="inline-flex items-center gap-3 select-none">
    <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#0C0F16] border border-white/10">
      <HackLabMark className="w-5 h-5" />
    </div>
    <div className="flex items-center gap-2.5">
      <HackLabWordmark className="h-2.5 w-auto" />
      <span className="h-3.5 w-px bg-white/10" />
      <span className="text-[11px] font-mono tracking-[0.16em] text-zinc-400 uppercase">Link &amp; QR</span>
    </div>
  </div>
);
