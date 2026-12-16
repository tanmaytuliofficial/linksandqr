import React, { useEffect, useState } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import { HackLabMark } from './HackLabBrand';

const HACKLAB_INSTA_POST = 'https://www.instagram.com/p/Delyxgxvqz6/';
const HACKLAB_INSTA_EMBED = 'https://www.instagram.com/p/Delyxgxvqz6/embed';
const HACKLAB_ADS_API = import.meta.env.VITE_HACKLAB_ADS_URL || 'https://hacklabads.onrender.com';

interface ServedAd {
  adId: string;
  impressionId: string;
  headline: string;
  primaryText: string;
  ctaLabel: string;
  destinationUrl: string;
  badgeText: string;
  advertiser: string;
}

interface AdSlotProps {
  variant?: 'inline' | 'rail';
  onUpgradeSso: () => void;
}

export const AdSlot: React.FC<AdSlotProps> = ({ variant = 'inline', onUpgradeSso }) => {
  const [servedAd, setServedAd] = useState<ServedAd | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`${HACKLAB_ADS_API}/api/serve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        appId: 'linksandqr',
        placement: variant === 'rail' ? 'sidebar_card' : 'in_feed',
        limit: 1,
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data?.ads?.[0]) {
          setServedAd(data.ads[0] as ServedAd);
        }
      })
      .catch(() => {
        // Fallback to HackLab Spotlight when HackLab Ads server is offline
      });
    return () => {
      cancelled = true;
    };
  }, [variant]);

  const placement = variant === 'rail' ? 'sidebar_card' : 'in_feed';

  const trackClick = () => {
    if (!servedAd) return;
    fetch(`${HACKLAB_ADS_API}/api/track/click`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({
        adId: servedAd.adId,
        impressionId: servedAd.impressionId,
        placement,
        appId: 'linksandqr',
      }),
    }).catch(() => {});
  };

  if (variant === 'rail') {
    return (
      <aside className="rounded-2xl border border-white/[0.06] bg-[#080A0F]/90 p-3.5 space-y-3 sticky top-20">
        <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-zinc-500">
          <span>{servedAd ? servedAd.badgeText : 'HackLab Spotlight'}</span>
          <button
            type="button"
            onClick={onUpgradeSso}
            className="text-zinc-400 hover:text-[#38BDF8] transition-colors cursor-pointer"
          >
            Go Ad-Free
          </button>
        </div>

        {servedAd ? (
          <div className="rounded-xl bg-[#050507] border border-white/[0.06] p-4 space-y-3">
            <div className="text-[10px] font-mono text-[#38BDF8] uppercase">{servedAd.advertiser}</div>
            <div className="text-sm font-bold text-white leading-snug">{servedAd.headline}</div>
            <p className="text-xs text-zinc-400 leading-relaxed">{servedAd.primaryText}</p>
            <a
              href={servedAd.destinationUrl}
              target="_blank"
              rel="noreferrer"
              onClick={trackClick}
              className="w-full py-2 px-3 rounded-lg bg-[#0066FF] hover:bg-[#007AFF] text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>{servedAd.ctaLabel}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>
        ) : (
          <>
            <div className="rounded-xl overflow-hidden border border-white/[0.06] bg-[#050507]">
              <iframe
                src={HACKLAB_INSTA_EMBED}
                title="HackLab Instagram"
                className="w-full h-[360px] border-0"
                loading="lazy"
                allow="autoplay; encrypted-media"
              />
            </div>

            <a
              href={HACKLAB_INSTA_POST}
              target="_blank"
              rel="noreferrer"
              className="w-full py-2 px-3 rounded-lg bg-white/[0.05] hover:bg-white/[0.09] border border-white/10 text-xs font-medium text-zinc-200 inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>Open on Instagram</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </>
        )}
      </aside>
    );
  }

  return (
    <div className="rounded-2xl border border-white/[0.06] bg-[#080A0F]/70 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 border border-white/10 rounded px-1.5 py-0.5 shrink-0">
          {servedAd ? 'Ad' : 'Spotlight'}
        </span>
        <p className="text-xs text-zinc-400 truncate">
          {servedAd ? (
            <>
              <span className="text-zinc-200 font-medium">{servedAd.headline}</span> — {servedAd.primaryText}
            </>
          ) : (
            <>
              <span className="text-zinc-200 font-medium">HackLab on Instagram</span> — Watch our latest build reel.
            </>
          )}
        </p>
      </div>

      <div className="flex items-center gap-3 shrink-0 text-xs">
        <a
          href={servedAd ? servedAd.destinationUrl : HACKLAB_INSTA_POST}
          target="_blank"
          rel="noreferrer"
          onClick={servedAd ? trackClick : undefined}
          className="text-zinc-300 hover:text-white inline-flex items-center gap-1 font-medium"
        >
          <span>{servedAd ? servedAd.ctaLabel : 'Watch'}</span>
          <ArrowUpRight className="w-3 h-3" />
        </a>
        <span className="text-zinc-700">•</span>
        <button
          type="button"
          onClick={onUpgradeSso}
          className="text-[#38BDF8] hover:text-white font-medium cursor-pointer"
        >
          Go Ad-Free • Login with HackLab
        </button>
      </div>
    </div>
  );
};

interface AdInterstitialModalProps {
  open: boolean;
  onClose: () => void;
  onUpgradeSso: () => void;
}

export const AdInterstitialModal: React.FC<AdInterstitialModalProps> = ({ open, onClose, onUpgradeSso }) => {
  const [servedAd, setServedAd] = useState<ServedAd | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const fetchAd = async () => {
      try {
        for (const placement of ['spotlight_popup', 'in_feed']) {
          const res = await fetch(`${HACKLAB_ADS_API}/api/serve`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ appId: 'linksandqr', placement, limit: 1 }),
          });
          if (!res.ok) continue;
          const data = await res.json();
          if (data?.ads?.[0]) {
            if (!cancelled) setServedAd(data.ads[0] as ServedAd);
            return;
          }
        }
      } catch {
        // Fallback to HackLab Spotlight when HackLab Ads server is offline
      }
    };
    fetchAd();
    return () => {
      cancelled = true;
    };
  }, [open]);

  if (!open) return null;

  const trackClick = () => {
    if (!servedAd) return;
    fetch(`${HACKLAB_ADS_API}/api/track/click`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({
        adId: servedAd.adId,
        impressionId: servedAd.impressionId,
        placement: 'spotlight_popup',
        appId: 'linksandqr',
      }),
    }).catch(() => {});
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-[#0B0E15] border border-white/10 shadow-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-white/[0.07] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HackLabMark className="w-4 h-4" />
            <span className="text-xs font-mono uppercase tracking-wider text-zinc-300">
              {servedAd ? `${servedAd.advertiser} • ${servedAd.badgeText}` : 'HackLab Spotlight'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-400 hover:text-white cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          {servedAd ? (
            <div className="rounded-xl bg-[#050507] border border-white/[0.08] p-5 space-y-4">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#38BDF8]">
                {servedAd.advertiser}
              </div>
              <div className="text-lg font-bold text-white leading-snug">{servedAd.headline}</div>
              <p className="text-sm text-zinc-300 leading-relaxed">{servedAd.primaryText}</p>
              <a
                href={servedAd.destinationUrl}
                target="_blank"
                rel="noreferrer"
                onClick={trackClick}
                className="w-full py-2.5 px-4 rounded-xl bg-[#0066FF] hover:bg-[#007AFF] text-sm font-semibold text-white inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span>{servedAd.ctaLabel}</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>
            </div>
          ) : (
            <div className="rounded-xl overflow-hidden border border-white/[0.08] bg-[#050507]">
              <iframe
                src={HACKLAB_INSTA_EMBED}
                title="HackLab Instagram Video"
                className="w-full h-[390px] border-0"
                allow="autoplay; encrypted-media"
              />
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={onUpgradeSso}
              className="px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.09] border border-white/10 text-xs font-medium text-[#38BDF8] inline-flex items-center gap-2 cursor-pointer"
            >
              <HackLabMark className="w-3.5 h-3.5" />
              <span>Login with HackLab (Ad-Free)</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-[#0066FF] hover:bg-[#007AFF] text-white text-xs font-semibold cursor-pointer"
            >
              Continue
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
