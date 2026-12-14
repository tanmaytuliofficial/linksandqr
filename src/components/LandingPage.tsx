import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Layers,
  Link2,
  QrCode,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
} from 'lucide-react';
import type { AppTab, AuthUser } from '../types';
import { HackLabMark } from './HackLabBrand';
import { HackLabFooter, type InfoRoute } from './HackLabFooter';
import { AdSlot } from './AdBanner';

interface LandingPageProps {
  user: AuthUser | null;
  onEnterWorkspace: (initialTab?: AppTab) => void;
  onOpenAuth: () => void;
  onStartSso: () => void;
  onNavigateInfo: (route: InfoRoute) => void;
}

const FEATURE_DECK = [
  {
    id: 'hubs' as AppTab,
    badge: 'LINKHUBS',
    title: 'One branded /h/slug hub for everything you ship.',
    desc: 'Curate links for hackathons, chapters, or builder profiles with custom themes, featured CTAs, and live mobile preview.',
    metaLabel: 'CUSTOMIZABLE PAGES',
    metaValue: 'Unlimited Links & Themes',
    num: '01/03',
    icon: Layers,
  },
  {
    id: 'shortener' as AppTab,
    badge: 'SHORTENER',
    title: 'Turn long URLs into clean /s/code short links.',
    desc: 'Create custom short links in seconds, see how many people clicked them, and pause or edit anytime.',
    metaLabel: 'FAST LINKS',
    metaValue: 'Instant Redirects',
    num: '02/03',
    icon: Link2,
  },
  {
    id: 'qr' as AppTab,
    badge: 'QR STUDIO',
    title: '12 QR types with HackLab Mark & instant download.',
    desc: 'Make custom QRs for links, Wi-Fi, UPI payments, WhatsApp, and contacts — download in PNG, JPEG, WebP, or SVG.',
    metaLabel: 'EXPORT FORMATS',
    metaValue: 'PNG • JPEG • WebP • SVG',
    num: '03/03',
    icon: QrCode,
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  user,
  onEnterWorkspace,
  onOpenAuth,
  onStartSso,
  onNavigateInfo,
}) => {
  const [activeCard, setActiveCard] = useState(0);
  const [activeStep, setActiveStep] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const workflowRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const onScroll = () => {
      const el = workflowRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const scrollable = rect.height - window.innerHeight;
      if (scrollable <= 0) return;
      const progress = Math.min(1, Math.max(0, -rect.top / scrollable));
      const nextStep = progress < 0.33 ? 0 : progress < 0.67 ? 1 : 2;
      setActiveStep(nextStep);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollToStep = (idx: number) => {
    setActiveStep(idx);
    const el = workflowRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const scrollable = rect.height - window.innerHeight;
    if (scrollable <= 0) return;
    const targetTop = window.scrollY + rect.top + scrollable * (idx === 0 ? 0.05 : idx === 1 ? 0.5 : 0.9);
    window.scrollTo({ top: targetTop, behavior: 'smooth' });
  };

  const prevCard = () => setActiveCard((i) => (i - 1 + FEATURE_DECK.length) % FEATURE_DECK.length);
  const nextCard = () => setActiveCard((i) => (i + 1) % FEATURE_DECK.length);
  return (
    <div className="min-h-screen bg-[#050507] hacklab-grid-bg text-[#F4F4F5] flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 glass-panel">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="inline-flex items-center gap-3 select-none">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-[#0C0F16] border border-white/10">
              <HackLabMark className="w-5 h-5" />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold tracking-tight text-white leading-none">Link &amp; QR</span>
              <span className="text-[9px] font-mono tracking-[0.2em] text-zinc-400 uppercase mt-1">
                BY HACKLAB
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0C0F16] border border-white/10 text-xs font-mono text-zinc-300">
                <span className={`w-1.5 h-1.5 rounded-full ${user.adFree ? 'bg-[#0066FF]' : 'bg-amber-400'}`} />
                {user.name} {user.adFree ? '• Ad-Free' : ''}
              </span>
            ) : (
              <button
                onClick={onOpenAuth}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-zinc-300 hover:text-white transition-colors cursor-pointer"
              >
                Sign In
              </button>
            )}
            <button
              onClick={() => onEnterWorkspace('overview')}
              className="px-4 py-2 rounded-xl bg-[#0066FF] hover:bg-[#007AFF] text-white text-xs sm:text-sm font-semibold transition-all shadow-[0_0_24px_-6px_rgba(0,102,255,0.6)] flex items-center gap-1.5 cursor-pointer"
            >
              <span>Launch Utility</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-14 pb-20 lg:pt-20 lg:pb-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-7 space-y-7">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0C0F16] border border-white/10 text-[11px] font-mono uppercase tracking-[0.16em] text-zinc-300">
                <span className="w-1.5 h-1.5 rounded-full bg-[#0066FF]" />
                <span>HackLab Ecosystem Utility</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.06] text-white">
                Share smarter with{' '}
                <span className="bg-gradient-to-r from-[#0066FF] via-[#38BDF8] to-[#00A6FF] bg-clip-text text-transparent">
                  HackLab Links &amp; QRs.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-zinc-400 leading-relaxed max-w-xl">
                Build branded <span className="text-zinc-200 font-mono text-sm">/h/slug</span> LinkHubs, create
                instant <span className="text-zinc-200 font-mono text-sm">/s/code</span> short links with click
                stats, and export custom HackLab QR codes in PNG or SVG.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <button
                  onClick={() => onEnterWorkspace('overview')}
                  className="px-6 py-3.5 rounded-xl bg-[#0066FF] hover:bg-[#007AFF] text-white text-sm font-bold transition-all shadow-[0_0_32px_-6px_rgba(0,102,255,0.65)] flex items-center gap-2 cursor-pointer"
                >
                  <span>Get Started Free</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  onClick={user ? () => onEnterWorkspace('overview') : onStartSso}
                  className="px-5 py-3.5 rounded-xl bg-[#0C0F16] hover:bg-[#131823] border border-white/10 text-white text-sm font-semibold transition-colors flex items-center gap-2.5 cursor-pointer"
                >
                  <HackLabMark className="w-4 h-4" />
                  <span>{user ? 'Open My History' : 'Continue with HackLab SSO'}</span>
                </button>
              </div>
            </div>

            {/* Right Interactive Preview Mockup (Hackradar-style phone/card) */}
            <div className="lg:col-span-5 flex justify-center lg:justify-end">
              <div className="relative w-full max-w-[360px]">
                <div className="pointer-events-none absolute -inset-6 rounded-full bg-[#0066FF]/15 blur-3xl" />

                <div className="relative rounded-[2.2rem] border-[4px] border-white/10 bg-[#080A0F] p-5 shadow-2xl space-y-4">
                  {/* Mockup Status Bar */}
                  <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400 px-1">
                    <span>hacklab.link</span>
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-400">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      LIVE
                    </span>
                  </div>

                  {/* Mockup Hub Card */}
                  <div className="rounded-2xl bg-[#0D1017] border border-white/[0.08] p-4 space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#0066FF]/15 border border-[#0066FF]/40 flex items-center justify-center shrink-0">
                        <HackLabMark className="w-6 h-6" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-white truncate">HackLab LinkHub</div>
                        <div className="text-[11px] font-mono text-[#38BDF8]">/h/your-hub</div>
                      </div>
                    </div>

                    <div className="space-y-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onEnterWorkspace('hubs')}
                        className="w-full p-2.5 rounded-xl bg-[#0066FF]/15 border border-[#0066FF]/40 flex items-center justify-between text-left hover:bg-[#0066FF]/20 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <Layers className="w-3.5 h-3.5 text-[#38BDF8]" />
                          <span className="text-xs font-semibold text-white">Custom LinkHub Pages</span>
                        </div>
                        <ArrowUpRight className="w-3.5 h-3.5 text-[#38BDF8]" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onEnterWorkspace('shortener')}
                        className="w-full p-2.5 rounded-xl bg-[#050507] border border-white/[0.07] flex items-center justify-between text-left hover:border-[#0066FF]/40 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <Link2 className="w-3.5 h-3.5 text-zinc-400" />
                          <span className="text-xs font-medium text-zinc-200">/s/custom-short-link</span>
                        </div>
                        <span className="text-[10px] font-mono text-zinc-500">FAST</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onEnterWorkspace('qr')}
                        className="w-full p-2.5 rounded-xl bg-[#050507] border border-white/[0.07] flex items-center justify-between text-left hover:border-[#0066FF]/40 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <QrCode className="w-3.5 h-3.5 text-zinc-400" />
                          <span className="text-xs font-medium text-zinc-200">Branded HackLab QR</span>
                        </div>
                        <span className="text-[10px] font-mono text-zinc-500">PNG / SVG</span>
                      </button>
                    </div>
                  </div>

                  {/* Mockup QR Strip */}
                  <div className="rounded-2xl bg-[#0D1017] border border-white/[0.08] p-3.5 flex items-center justify-between">
                    <div>
                      <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">QR Studio</div>
                      <div className="text-xs font-semibold text-white mt-0.5">URL • Wi-Fi • vCard • Email</div>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-white p-1.5 flex items-center justify-center">
                      <QrCode className="w-full h-full text-[#0066FF]" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3-Card Spotlight Deck (Settlr-style overlapping stacked carousel) */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-24">
          <div className="flex flex-col items-center space-y-8">
            <div className="relative w-full h-[330px] flex items-center justify-center overflow-hidden">
              {[-1, 0, 1].map((offset) => {
                const idx = (activeCard + offset + FEATURE_DECK.length) % FEATURE_DECK.length;
                const card = FEATURE_DECK[idx];
                const Icon = card.icon;
                const isCenter = offset === 0;
                const positionClass =
                  offset === 0
                    ? 'z-20 translate-x-0 scale-100 opacity-100 bg-[#0B0E16] border-[#0066FF]/75 shadow-[0_0_60px_-14px_rgba(0,102,255,0.55)]'
                    : offset === -1
                    ? 'z-10 -translate-x-[62%] sm:-translate-x-[58%] scale-[0.88] opacity-25 hover:opacity-45 bg-[#080A0F] border-white/[0.07] hidden md:flex'
                    : 'z-10 translate-x-[62%] sm:translate-x-[58%] scale-[0.88] opacity-25 hover:opacity-45 bg-[#080A0F] border-white/[0.07] hidden md:flex';

                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => (isCenter ? onEnterWorkspace(card.id) : setActiveCard(idx))}
                    className={`absolute w-full max-w-[420px] text-left rounded-3xl p-7 border transition-all duration-500 ease-out cursor-pointer flex flex-col justify-between min-h-[295px] ${positionClass}`}
                  >
                    <div className="space-y-5">
                      <div className="flex items-center justify-between">
                        <div className="w-10 h-10 rounded-xl bg-[#0066FF]/15 border border-[#0066FF]/35 flex items-center justify-center text-[#38BDF8]">
                          <Icon className="w-5 h-5" />
                        </div>
                        <span className="px-3 py-1 rounded-full text-[10px] font-mono uppercase tracking-[0.16em] bg-white/[0.04] border border-white/10 text-zinc-300">
                          {card.badge}
                        </span>
                      </div>

                      <div className="space-y-2.5">
                        <h2 className="text-xl font-bold text-white leading-snug">{card.title}</h2>
                        <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">{card.desc}</p>
                      </div>
                    </div>

                    <div className="pt-5 mt-6 border-t border-white/[0.07] flex items-end justify-between">
                      <div>
                        <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                          {card.metaLabel}
                        </div>
                        <div className="text-sm font-bold text-white mt-0.5">{card.metaValue}</div>
                      </div>
                      <span className="text-xs font-mono text-zinc-500">{card.num}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Carousel Controls */}
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={prevCard}
                aria-label="Previous feature"
                className="w-10 h-10 rounded-full bg-[#0C0F16] hover:bg-[#131823] border border-white/10 flex items-center justify-center text-zinc-300 hover:text-white transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-mono tracking-widest text-zinc-400">
                0{activeCard + 1} / 0{FEATURE_DECK.length}
              </span>
              <button
                type="button"
                onClick={nextCard}
                aria-label="Next feature"
                className="w-10 h-10 rounded-full bg-[#0C0F16] hover:bg-[#131823] border border-white/10 flex items-center justify-center text-zinc-300 hover:text-white transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>

        {/* In-between segments Ad Slot (hidden for HackLab SSO users) */}
        {!user?.adFree && (
          <section className="max-w-5xl mx-auto px-4 sm:px-6 pb-20">
            <AdSlot variant="inline" onUpgradeSso={onStartSso} />
          </section>
        )}

        {/* How It Works — Scroll-Driven Sticky Showcase */}
        <section
          ref={workflowRef}
          className="max-w-7xl mx-auto px-4 sm:px-6 pb-24 lg:h-[230vh] relative"
        >
          <div className="lg:sticky lg:top-24 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Left: Interactive Stepper */}
            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-2">
                <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#38BDF8]">Core Tools</span>
                <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight">
                  Three tools, one clean workspace.
                </h2>
              </div>

              <div className="space-y-3">
                {[
                  {
                    num: '01',
                    title: 'Link Shortener',
                    desc: 'Turn long URLs into clean /s/code links, track every click, and pause or edit them anytime.',
                  },
                  {
                    num: '02',
                    title: 'LinkHubs',
                    desc: 'Put all your important links on one custom /h/slug page with your own theme and live preview.',
                  },
                  {
                    num: '03',
                    title: 'QR Studio',
                    desc: 'Generate 12 types of custom QR codes for links, Wi-Fi, UPI, and contacts with instant download.',
                  },
                ].map((step, idx) => {
                  const active = activeStep === idx;
                  return (
                    <button
                      key={step.num}
                      type="button"
                      onClick={() => scrollToStep(idx)}
                      className={`w-full text-left p-4 rounded-2xl border transition-all duration-300 cursor-pointer flex items-start gap-4 ${
                        active
                          ? 'bg-[#0C1018] border-[#0066FF]/60 shadow-[0_0_30px_-10px_rgba(0,102,255,0.45)]'
                          : 'bg-transparent border-white/[0.05] hover:border-white/15 opacity-60 hover:opacity-90'
                      }`}
                    >
                      <span
                        className={`text-xs font-mono font-bold px-2 py-1 rounded-lg transition-colors shrink-0 ${
                          active ? 'bg-[#0066FF] text-white' : 'bg-white/[0.05] text-zinc-400'
                        }`}
                      >
                        {step.num}
                      </span>
                      <div className="space-y-1">
                        <div className="text-sm font-bold text-white">{step.title}</div>
                        <p className="text-xs text-zinc-400 leading-relaxed">{step.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: Animated Live Stage */}
            <div className="lg:col-span-7">
              <div className="relative rounded-3xl border border-white/10 bg-[#080A0F] p-6 sm:p-8 overflow-hidden min-h-[340px] flex flex-col justify-between shadow-2xl">
                <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#0066FF]/15 blur-3xl transition-all duration-700" />

                {/* Stage Chrome */}
                <div className="relative flex items-center justify-between pb-4 border-b border-white/[0.06]">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
                    <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
                    <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
                  </div>
                  <div className="flex items-center gap-1.5">
                    {[0, 1, 2].map((dot) => (
                      <span
                        key={dot}
                        className={`h-1.5 rounded-full transition-all duration-300 ${
                          activeStep === dot ? 'w-6 bg-[#0066FF]' : 'w-1.5 bg-white/15'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Animated Scene Body */}
                <div className="relative flex-1 flex items-center justify-center py-6">
                  {activeStep === 0 && (
                    <div className="w-full max-w-md space-y-4">
                      <div className="p-3.5 rounded-xl bg-[#050507] border border-white/10 flex items-center justify-between gap-3">
                        <span className="text-xs font-mono text-zinc-400 truncate">
                          https://hacklab.in/events/sprint-2026/register
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-[#0066FF] text-white text-[10px] font-semibold shrink-0">
                          Shorten
                        </span>
                      </div>
                      <div className="flex justify-center">
                        <span className="h-6 w-px bg-gradient-to-b from-[#0066FF] to-[#38BDF8]" />
                      </div>
                      <div className="p-4 rounded-2xl bg-[#0D1017] border border-[#0066FF]/50 shadow-[0_0_28px_-8px_rgba(0,102,255,0.45)] flex items-center justify-between">
                        <div className="space-y-0.5">
                          <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                            Short Link Ready • 142 Clicks
                          </div>
                          <div className="text-sm font-mono font-bold text-[#38BDF8]">/s/sprint-26</div>
                        </div>
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-[11px] font-mono text-emerald-400">
                          Active
                        </span>
                      </div>
                    </div>
                  )}

                  {activeStep === 1 && (
                    <div className="w-full max-w-md space-y-3">
                      <div className="p-4 rounded-2xl bg-[#0D1017] border border-[#0066FF]/45 flex items-center gap-3.5">
                        <div className="w-11 h-11 rounded-xl bg-[#0066FF]/15 border border-[#0066FF]/40 flex items-center justify-center shrink-0">
                          <HackLabMark className="w-6 h-6" />
                        </div>
                        <div>
                          <div className="text-sm font-bold text-white">HackLab Collective</div>
                          <div className="text-xs font-mono text-[#38BDF8]">/h/hacklab • 318 views</div>
                        </div>
                      </div>
                      {[
                        { label: 'Apply to Builder Cohort', clicks: '128 clicks' },
                        { label: 'HackRadar — Live Feed', clicks: '89 clicks' },
                        { label: 'GitHub Repositories', clicks: '52 clicks' },
                      ].map((row) => (
                        <div
                          key={row.label}
                          className="p-3 rounded-xl bg-[#050507] border border-white/[0.08] flex items-center justify-between"
                        >
                          <span className="text-xs font-semibold text-white">{row.label}</span>
                          <span className="text-[11px] font-mono text-zinc-400">{row.clicks}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {activeStep === 2 && (
                    <div className="w-full max-w-md space-y-4">
                      <div className="p-5 rounded-2xl bg-[#0D1017] border border-[#0066FF]/55 shadow-[0_0_36px_-10px_rgba(0,102,255,0.45)] flex items-center justify-between gap-4">
                        <div className="space-y-2">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase bg-[#0066FF]/15 text-[#38BDF8] border border-[#0066FF]/35">
                            12 QR Types
                          </span>
                          <div className="text-base font-bold text-white">URL • Wi-Fi • UPI • Contact</div>
                          <div className="text-xs text-zinc-400">Download in PNG, JPEG, WebP, or SVG</div>
                        </div>
                        <div className="w-16 h-16 rounded-2xl bg-white p-2 flex items-center justify-center shrink-0">
                          <QrCode className="w-full h-full text-[#0066FF]" />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="relative pt-3 border-t border-white/[0.06] flex items-center justify-between text-[11px] font-mono text-zinc-500">
                  <span>0{activeStep + 1} / 03</span>
                  <button
                    type="button"
                    onClick={() => onEnterWorkspace(activeStep === 0 ? 'shortener' : activeStep === 1 ? 'hubs' : 'qr')}
                    className="text-[#38BDF8] hover:text-white transition-colors cursor-pointer"
                  >
                    Open in Workspace →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ Accordion */}
        <section className="max-w-4xl mx-auto px-4 sm:px-6 pb-20">
          <div className="space-y-6">
            <div className="space-y-1.5">
              <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#38BDF8]">FAQ</span>
              <h2 className="text-2xl font-bold text-white">Frequently Asked Questions</h2>
            </div>

            <div className="space-y-2.5">
              {[
                {
                  q: 'Do I need an account to shorten a link or make a QR?',
                  a: 'No. You can use the Link Shortener, LinkHubs, and QR Studio immediately as a guest. Signing in is only required if you want to save and manage your history across sessions.',
                },
                {
                  q: 'How do I remove ads in the workspace?',
                  a: 'Click "Continue with HackLab SSO" to sign in with your HackLab community account. All HackLab SSO accounts enjoy an ad-free workspace.',
                },
                {
                  q: 'What QR formats and payloads are supported?',
                  a: 'QR Studio supports 12 payload types: Text, URL, Email, SMS, Phone, WhatsApp, Wi-Fi, Contact (vCard), Location coordinates, Calendar events, Indian UPI payments, and Crypto addresses (BTC, ETH, SOL), with optional HackLab Mark embedding and PNG, JPEG, WebP, or vector SVG export.',
                },
                {
                  q: 'Are short links and LinkHubs permanent?',
                  a: 'Yes, every /s/code redirect and /h/slug LinkHub is stored in SQLite and works immediately. Logged-in owners can pause, edit, or delete their links anytime.',
                },
              ].map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={item.q}
                    className={`rounded-2xl border transition-colors ${
                      isOpen
                        ? 'bg-[#0B0E16] border-[#0066FF]/40'
                        : 'bg-[#080A0F] border-white/[0.07] hover:border-white/15'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                    >
                      <span className="text-sm font-semibold text-white">{item.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-zinc-400 shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-[#38BDF8]' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-xs sm:text-sm text-zinc-400 leading-relaxed border-t border-white/[0.05] pt-3">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <HackLabFooter
        onNavigateInfo={onNavigateInfo}
        onNavigateHome={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        onNavigateTool={(tab) => onEnterWorkspace(tab)}
      />
    </div>
  );
};
