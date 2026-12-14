import React from 'react';
import { ArrowUpRight } from 'lucide-react';

interface AdSlotProps {
  variant?: 'inline' | 'rail';
  onUpgradeSso: () => void;
}

export const AdSlot: React.FC<AdSlotProps> = ({ variant = 'inline', onUpgradeSso }) => {
  if (variant === 'rail') {
    return (
      <aside className="rounded-2xl border border-white/[0.06] bg-[#080A0F]/80 p-4 space-y-4 sticky top-24">
        <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-zinc-500">
          <span>Ad</span>
          <button
            type="button"
            onClick={onUpgradeSso}
            className="text-zinc-500 hover:text-[#38BDF8] transition-colors cursor-pointer"
          >
            Hide via SSO
          </button>
        </div>

        {/* Google AdSense Vertical / Square Unit Container */}
        <div className="min-h-[250px] rounded-xl bg-[#050507] border border-white/[0.05] p-4 flex flex-col justify-between">
          <div className="space-y-2">
            <span className="inline-block px-2 py-0.5 rounded text-[9px] font-mono uppercase tracking-wider bg-white/[0.04] text-zinc-400">
              HackRadar
            </span>
            <p className="text-sm font-semibold text-white leading-snug">
              Live hackathon &amp; CTF radar refreshed hourly.
            </p>
            <p className="text-xs text-zinc-500 leading-relaxed">
              Track Devpost, Unstop, Devfolio, and Codeforces in one feed.
            </p>
          </div>

          <a
            href="https://hackradar.pages.dev/"
            target="_blank"
            rel="noreferrer"
            className="mt-4 w-full py-2 px-3 rounded-lg bg-white/[0.05] hover:bg-white/[0.09] border border-white/10 text-xs font-medium text-zinc-200 inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <span>Open HackRadar</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </aside>
    );
  }

  return (
    <div className="rounded-2xl border border-white/[0.06] bg-[#080A0F]/70 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 border border-white/10 rounded px-1.5 py-0.5 shrink-0">
          Ad
        </span>
        <p className="text-xs text-zinc-400 truncate">
          <span className="text-zinc-200 font-medium">HackRadar</span> — Live hackathon &amp; coding contest alerts
          across platforms.
        </p>
      </div>

      <div className="flex items-center gap-3 shrink-0 text-xs">
        <a
          href="https://hackradar.pages.dev/"
          target="_blank"
          rel="noreferrer"
          className="text-zinc-300 hover:text-white inline-flex items-center gap-1 font-medium"
        >
          <span>Explore</span>
          <ArrowUpRight className="w-3 h-3" />
        </a>
        <span className="text-zinc-700">•</span>
        <button
          type="button"
          onClick={onUpgradeSso}
          className="text-[#38BDF8] hover:text-white font-medium cursor-pointer"
        >
          Remove ads with HackLab SSO
        </button>
      </div>
    </div>
  );
};
