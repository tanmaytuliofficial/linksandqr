import React, { useEffect, useState } from 'react';
import { ArrowUpRight, CheckCircle2, Share2, ArrowLeft, Github, Linkedin, Instagram, Globe } from 'lucide-react';
import type { HubSocialLinks, LinkHub } from '../types';
import { api } from '../api';
import { HackLabMark, HackLabWordmark } from './HackLabBrand';
import { HubLinkIcon } from './hubIcons';

interface PublicHubPageProps {
  slug: string;
}

export const PublicHubPage: React.FC<PublicHubPageProps> = ({ slug }) => {
  const [hub, setHub] = useState<LinkHub | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [splashDone, setSplashDone] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => setSplashDone(true), 3000);
    api
      .getHubBySlug(slug, true)
      .then(setHub)
      .catch((err) => setError(err instanceof Error ? err.message : 'Hub not found'));
    return () => window.clearTimeout(t);
  }, [slug]);

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!splashDone || (!hub && !error)) {
    return (
      <div className="min-h-screen bg-[#050507] text-white grid place-items-center relative overflow-hidden">
        <div
          className="pointer-events-none fixed w-[440px] h-[440px] rounded-full blur-3xl opacity-25 animate-pulse"
          style={{ background: 'radial-gradient(circle, #0066FF 0%, #00A6FF 45%, transparent 72%)' }}
        />
        <div className="relative z-10 flex flex-col items-center gap-5 text-center px-6">
          <div className="text-[11px] font-mono uppercase tracking-[0.28em] text-zinc-500">
            This LinkHub is powered by
          </div>
          <div className="inline-flex items-center gap-4">
            <HackLabMark className="w-11 h-11 drop-shadow-[0_0_22px_rgba(0,102,255,0.55)]" />
            <HackLabWordmark className="h-[18px] w-auto" />
          </div>
          <div className="inline-flex gap-1.5 pt-1">
            <span className="w-1.5 h-1.5 rounded-full bg-[#0066FF] animate-pulse" />
            <span className="w-1.5 h-1.5 rounded-full bg-[#38BDF8] animate-pulse" />
            <span className="w-1.5 h-1.5 rounded-full bg-[#0066FF] animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !hub) {
    return (
      <div className="min-h-screen bg-[#050507] text-white flex items-center justify-center p-6">
        <div className="max-w-md w-full glass-card rounded-2xl p-8 text-center space-y-4">
          <HackLabMark className="w-12 h-12 mx-auto" />
          <h1 className="text-xl font-bold">LinkHub Not Found</h1>
          <p className="text-sm text-zinc-400">No HackLab LinkHub exists at /h/{slug}.</p>
          <a
            href="/"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0066FF] text-white text-sm font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Open HackLab Link &amp; QR Utility</span>
          </a>
        </div>
      </div>
    );
  }

  const accent = hub.accent_color || '#0066FF';
  const btnStyle = hub.button_style || 'glass';
  let socials: HubSocialLinks = {};
  try {
    socials =
      typeof hub.social_links === 'string'
        ? (JSON.parse(hub.social_links || '{}') as HubSocialLinks)
        : hub.social_links || {};
  } catch {
    socials = {};
  }

  return (
    <div className="min-h-screen bg-[#050507] hacklab-grid-bg text-white relative overflow-hidden py-12 px-4">
      <div
        className="pointer-events-none fixed -top-32 left-1/2 -translate-x-1/2 w-[520px] h-[520px] rounded-full blur-[130px] opacity-20"
        style={{ backgroundColor: accent }}
      />

      <div className="relative max-w-lg mx-auto space-y-8">
        {/* Top Utility Bar */}
        <div className="flex items-center justify-between">
          <a
            href="/"
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#0D1017]/90 border border-[#1B2232] text-xs font-mono text-zinc-400 hover:text-white transition-colors"
          >
            <HackLabMark className="w-4 h-4" />
            <span>HACKLAB HUB</span>
          </a>
          <button
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0D1017]/90 border border-[#1B2232] text-xs font-mono text-zinc-300 hover:text-white cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span>{copied ? 'Copied!' : 'Share'}</span>
          </button>
        </div>

        {/* Profile Header */}
        <div className="text-center space-y-4">
          <div
            className="w-24 h-24 rounded-3xl mx-auto flex items-center justify-center text-2xl font-extrabold text-white border shadow-2xl"
            style={{
              background: `linear-gradient(135deg, ${accent}33, #0D1017)`,
              borderColor: `${accent}66`,
              boxShadow: `0 0 40px -10px ${accent}66`,
            }}
          >
            {hub.avatar_text === 'HL' ? <HackLabMark className="w-12 h-12" /> : hub.avatar_text}
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono uppercase tracking-widest border border-[#0066FF]/40 bg-[#0066FF]/15 text-[#38BDF8]">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{hub.badge}</span>
          </div>

          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">{hub.title}</h1>
            <p className="text-sm font-mono text-zinc-400 mt-1">{hub.handle}</p>
          </div>

          {hub.bio && <p className="text-sm text-zinc-300 leading-relaxed max-w-md mx-auto">{hub.bio}</p>}

          {(socials.github || socials.linkedin || socials.instagram || socials.website) && (
            <div className="flex items-center justify-center gap-2.5 pt-1">
              {socials.github && (
                <a
                  href={socials.github}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="GitHub"
                  className="w-9 h-9 rounded-xl bg-[#0D1017] border border-white/10 hover:border-[#0066FF]/50 flex items-center justify-center text-zinc-300 hover:text-white transition-colors"
                >
                  <Github className="w-4 h-4" />
                </a>
              )}
              {socials.linkedin && (
                <a
                  href={socials.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="LinkedIn"
                  className="w-9 h-9 rounded-xl bg-[#0D1017] border border-white/10 hover:border-[#0066FF]/50 flex items-center justify-center text-zinc-300 hover:text-white transition-colors"
                >
                  <Linkedin className="w-4 h-4" />
                </a>
              )}
              {socials.instagram && (
                <a
                  href={socials.instagram}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Instagram"
                  className="w-9 h-9 rounded-xl bg-[#0D1017] border border-white/10 hover:border-[#0066FF]/50 flex items-center justify-center text-zinc-300 hover:text-white transition-colors"
                >
                  <Instagram className="w-4 h-4" />
                </a>
              )}
              {socials.website && (
                <a
                  href={socials.website}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Website"
                  className="w-9 h-9 rounded-xl bg-[#0D1017] border border-white/10 hover:border-[#0066FF]/50 flex items-center justify-center text-zinc-300 hover:text-white transition-colors"
                >
                  <Globe className="w-4 h-4" />
                </a>
              )}
            </div>
          )}
        </div>

        {/* Links */}
        <div className="space-y-3">
          {hub.links
            .filter((l) => l.is_active === 1)
            .map((item) => (
              <a
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noreferrer"
                onClick={() => {
                  api.trackHubLinkClick(item.id).catch(() => {});
                }}
                className={`group block p-4 rounded-2xl border transition-all duration-200 hover:-translate-y-0.5 ${
                  btnStyle === 'solid'
                    ? 'bg-[#0066FF] hover:bg-[#007AFF] border-[#0088FF] text-white'
                    : btnStyle === 'outline'
                    ? 'bg-transparent border-white/25 hover:border-[#0066FF]'
                    : item.is_featured
                    ? 'bg-gradient-to-r from-[#0066FF]/20 via-[#0D1017] to-[#00A6FF]/15 border-[#0066FF]/50 hover:border-[#00A6FF]'
                    : 'bg-[#0D1017]/95 border-[#1B2232] hover:border-[#0066FF]/50'
                }`}
              >
                <div className="flex items-center gap-4">
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border"
                    style={{
                      backgroundColor: `${accent}1a`,
                      borderColor: `${accent}44`,
                      color: accent,
                    }}
                  >
                    <HubLinkIcon icon={item.icon} className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-base font-bold text-white flex items-center gap-2">
                      <span className="truncate">{item.label}</span>
                      {item.is_featured === 1 && (
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-mono uppercase tracking-wider bg-[#0066FF]/20 text-[#38BDF8] shrink-0">
                          Featured
                        </span>
                      )}
                    </div>
                    {item.description && (
                      <p className="text-xs text-zinc-400 mt-0.5 line-clamp-1">{item.description}</p>
                    )}
                  </div>
                  <ArrowUpRight className="w-5 h-5 text-zinc-500 group-hover:text-[#38BDF8] transition-colors shrink-0" />
                </div>
              </a>
            ))}
        </div>

        {/* Footer */}
        <div className="pt-6 border-t border-[#1B2232]/80 flex flex-col items-center gap-2 text-center">
          <div className="inline-flex items-center gap-2.5 opacity-80">
            <HackLabMark className="w-5 h-5" />
            <HackLabWordmark className="h-2.5 w-auto" />
          </div>
          <p className="text-[11px] font-mono text-zinc-500 uppercase tracking-widest">
            Powered by HackLab Link &amp; QR Utility
          </p>
        </div>
      </div>
    </div>
  );
};
