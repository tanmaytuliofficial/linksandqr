import React from 'react';
import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import { HackLabMark } from './HackLabBrand';

interface AdBannerProps {
  onUpgradeSso: () => void;
}

export const AdBanner: React.FC<AdBannerProps> = ({ onUpgradeSso }) => {
  return (
    <div className="rounded-2xl border border-amber-500/20 bg-gradient-to-r from-[#0C0F16] via-[#0E121B] to-[#0C0F16] px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <span className="px-2 py-0.5 rounded text-[9px] font-mono uppercase tracking-widest bg-amber-500/15 text-amber-300 border border-amber-500/30 shrink-0">
          Sponsored
        </span>
        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-semibold text-white truncate">
            HackRadar — Never miss a hackathon, CTF, or engineering sprint again.
          </p>
          <p className="text-[11px] text-zinc-400 truncate">
            Ad-supported mode. Sign in with HackLab SSO to remove all ads and unlock full history.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <a
          href="https://hackradar.pages.dev/"
          target="_blank"
          rel="noreferrer"
          className="px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.09] border border-white/10 text-xs font-medium text-zinc-200 inline-flex items-center gap-1"
        >
          <span>Visit</span>
          <ArrowUpRight className="w-3 h-3" />
        </a>
        <button
          onClick={onUpgradeSso}
          className="px-3 py-1.5 rounded-lg bg-[#0066FF] hover:bg-[#007AFF] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <HackLabMark className="w-3.5 h-3.5" />
          <ShieldCheck className="w-3.5 h-3.5 hidden sm:inline" />
          <span>Go Ad-Free (SSO)</span>
        </button>
      </div>
    </div>
  );
};
