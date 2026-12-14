import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Compass, Sparkles, X } from 'lucide-react';
import type { AppTab } from '../types';

interface TourStep {
  tabId: AppTab;
  title: string;
  description: string;
  badge: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    tabId: 'hubs',
    badge: '1 / 3 • LINKHUBS',
    title: 'HackLab LinkHubs',
    description:
      'Put all your important links on one custom /h/slug page with your own theme and live mobile preview.',
  },
  {
    tabId: 'shortener',
    badge: '2 / 3 • SHORTENER',
    title: 'Link Shortener',
    description:
      'Turn long URLs into clean /s/code short links, track clicks, and generate a QR in one tap.',
  },
  {
    tabId: 'qr',
    badge: '3 / 3 • QR STUDIO',
    title: 'QR Code Studio',
    description:
      '12 QR types including URL, Wi-Fi, UPI payments, WhatsApp & Contacts — export in PNG, JPEG, WebP, or SVG.',
  },
];

const DRAG_REACTIONS = [
  'Hands off the merch!',
  'Okay, we flying.',
  'Zero chill!',
  'Watch the hair!',
];

const IDLE_JOKES = [
  'Still sharing 300-char URLs? Brave.',
  'One /h/slug beats 10 bio links.',
  'Login with HackLab = zero ads.',
  '12 QR types. Zero paywalls.',
  'Scan it before you print it!',
  'Ctrl+C is free, use it.',
];

interface HackLabBuddyProps {
  onNavigateTab?: (tabId: AppTab) => void;
}

export const HackLabBuddy: React.FC<HackLabBuddyProps> = ({ onNavigateTab }) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const buddyRef = useRef<HTMLDivElement>(null);
  const posRef = useRef<{ x: number; y: number }>({
    x: typeof window !== 'undefined' ? Math.max(16, window.innerWidth - 124) : 24,
    y: typeof window !== 'undefined' ? Math.max(80, window.innerHeight - 140) : 24,
  });

  const [pos, setPos] = useState<{ x: number; y: number }>(() => posRef.current);
  const [dragging, setDragging] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [reaction, setReaction] = useState<string | null>(null);
  const [jokeBubble, setJokeBubble] = useState<string | null>(null);
  const [wink, setWink] = useState(false);
  const [dismissedBubble, setDismissedBubble] = useState(false);

  const dragMeta = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    lastX: number;
    lastY: number;
    vx: number;
    vy: number;
    moved: boolean;
    rafId: number;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
    lastX: 0,
    lastY: 0,
    vx: 0,
    vy: 0,
    moved: false,
    rafId: 0,
  });

  const applyTransform = (x: number, y: number, tiltDeg = 0, scale = 1) => {
    posRef.current = { x, y };
    if (hostRef.current) {
      hostRef.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    }
    if (buddyRef.current) {
      buddyRef.current.style.transform = `rotate(${tiltDeg}deg) scale(${scale})`;
    }
  };

  useEffect(() => {
    applyTransform(posRef.current.x, posRef.current.y, 0, 1);
    const onResize = () => {
      const cx = Math.min(Math.max(12, posRef.current.x), window.innerWidth - 110);
      const cy = Math.min(Math.max(72, posRef.current.y), window.innerHeight - 120);
      applyTransform(cx, cy, 0, 1);
      setPos({ x: cx, y: cy });
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(dragMeta.current.rafId);
    };
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setWink(true);
      setTimeout(() => setWink(false), 220);
    }, 4200);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    let jokeIdx = Math.floor(Math.random() * IDLE_JOKES.length);
    const interval = setInterval(() => {
      if (dragMeta.current.active || tourOpen) return;
      setDismissedBubble(true);
      setJokeBubble(IDLE_JOKES[jokeIdx % IDLE_JOKES.length]);
      jokeIdx += 1;
      setTimeout(() => setJokeBubble(null), 4500);
    }, 16000);
    return () => clearInterval(interval);
  }, [tourOpen]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    cancelAnimationFrame(dragMeta.current.rafId);
    if (hostRef.current) hostRef.current.style.transition = 'none';
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragMeta.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: posRef.current.x,
      origY: posRef.current.y,
      lastX: e.clientX,
      lastY: e.clientY,
      vx: 0,
      vy: 0,
      moved: false,
      rafId: 0,
    };
    setDragging(true);
    setDismissedBubble(true);
    setJokeBubble(null);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const m = dragMeta.current;
    if (!m.active) return;
    const dx = e.clientX - m.startX;
    const dy = e.clientY - m.startY;
    if (!m.moved && Math.hypot(dx, dy) > 4) {
      m.moved = true;
      setReaction(DRAG_REACTIONS[Math.floor(Math.random() * DRAG_REACTIONS.length)]);
    }
    const stepX = e.clientX - m.lastX;
    const stepY = e.clientY - m.lastY;
    m.vx = m.vx * 0.4 + stepX * 0.6;
    m.vy = m.vy * 0.4 + stepY * 0.6;
    m.lastX = e.clientX;
    m.lastY = e.clientY;

    const nextX = Math.min(Math.max(12, m.origX + dx), window.innerWidth - 110);
    const nextY = Math.min(Math.max(72, m.origY + dy), window.innerHeight - 120);
    const tiltDeg = Math.max(-22, Math.min(22, stepX * 1.6));
    applyTransform(nextX, nextY, tiltDeg, 1.07);
  };

  const handlePointerUp = () => {
    const m = dragMeta.current;
    if (!m.active) return;
    m.active = false;
    setDragging(false);

    if (!m.moved) {
      applyTransform(posRef.current.x, posRef.current.y, 0, 1);
      setReaction(null);
      setPos({ ...posRef.current });
      setTourOpen((prev) => !prev);
      return;
    }

    let vx = m.vx;
    let vy = m.vy;
    const stepInertia = () => {
      vx *= 0.92;
      vy *= 0.92;
      let nx = posRef.current.x + vx;
      let ny = posRef.current.y + vy;
      const maxX = window.innerWidth - 110;
      const maxY = window.innerHeight - 120;

      if (nx <= 12) {
        nx = 12;
        vx = -vx * 0.55;
      } else if (nx >= maxX) {
        nx = maxX;
        vx = -vx * 0.55;
      }
      if (ny <= 72) {
        ny = 72;
        vy = -vy * 0.55;
      } else if (ny >= maxY) {
        ny = maxY;
        vy = -vy * 0.55;
      }

      const tiltDeg = Math.max(-16, Math.min(16, vx * 1.2));
      applyTransform(nx, ny, tiltDeg, 1);

      if (Math.hypot(vx, vy) > 0.45) {
        m.rafId = requestAnimationFrame(stepInertia);
      } else {
        applyTransform(nx, ny, 0, 1);
        setPos({ x: nx, y: ny });
        setReaction('Smooth landing.');
        setTimeout(() => setReaction(null), 800);
      }
    };

    m.rafId = requestAnimationFrame(stepInertia);
  };

  const currentStep = TOUR_STEPS[stepIndex] || TOUR_STEPS[0];
  const openLeft = typeof window !== 'undefined' ? pos.x > window.innerWidth / 2 : true;
  const openAbove = typeof window !== 'undefined' ? pos.y > window.innerHeight / 2 : true;

  return (
    <div ref={hostRef} style={{ left: 0, top: 0, willChange: 'transform' }} className="fixed z-50 select-none">
      <div className="relative">
        {tourOpen && (
          <div
            className={`absolute w-72 sm:w-80 rounded-2xl border border-white/15 bg-[#0B0D14]/95 backdrop-blur-xl p-4 shadow-[0_24px_50px_-12px_rgba(0,0,0,0.9),0_0_24px_-6px_rgba(0,102,255,0.4)] text-white space-y-3 ${
              openLeft ? 'right-0' : 'left-0'
            } ${openAbove ? 'bottom-28' : 'top-28'}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-[#38BDF8]">
                <Sparkles className="w-3 h-3" />
                <span>{currentStep.badge}</span>
              </span>
              <button
                type="button"
                onClick={() => setTourOpen(false)}
                className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
                aria-label="Close HackLab Buddy tour"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div>
              <h3 className="text-sm font-bold text-white">{currentStep.title}</h3>
              <p className="text-xs text-zinc-300 mt-1 leading-relaxed">{currentStep.description}</p>
            </div>

            <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={stepIndex === 0}
                  onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                  className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/15 disabled:opacity-35 text-white cursor-pointer"
                  aria-label="Previous step"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setStepIndex((i) => (i + 1) % TOUR_STEPS.length)}
                  className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/15 text-white cursor-pointer"
                  aria-label="Next step"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setTourOpen(false);
                  onNavigateTab?.(currentStep.tabId);
                }}
                className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#0055FF] to-[#0099FF] text-white text-[11px] font-bold inline-flex items-center gap-1 hover:brightness-110 cursor-pointer"
              >
                <Compass className="w-3 h-3" />
                <span>Take Me There</span>
              </button>
            </div>
          </div>
        )}

        {!tourOpen && !dismissedBubble && !dragging && !jokeBubble && (
          <div
            onClick={() => {
              setDismissedBubble(true);
              setTourOpen(true);
            }}
            className={`absolute bottom-26 ${
              openLeft ? 'right-0' : 'left-0'
            } whitespace-nowrap px-3 py-1.5 rounded-full bg-[#0B0D14]/95 border border-[#0066FF]/40 text-[11px] font-medium text-white shadow-lg cursor-pointer hover:border-[#38BDF8] transition-all flex items-center gap-1.5`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#38BDF8] animate-pulse" />
            <span>Lost? Tap me. Bored? Throw me.</span>
          </div>
        )}

        {!tourOpen && !dragging && jokeBubble && !reaction && (
          <div
            onClick={() => {
              setJokeBubble(null);
              setTourOpen(true);
            }}
            className={`absolute bottom-26 ${
              openLeft ? 'right-0' : 'left-0'
            } whitespace-nowrap px-3.5 py-1.5 rounded-2xl bg-[#0B0D14]/95 border border-[#38BDF8]/40 text-[11px] font-medium text-white shadow-lg cursor-pointer`}
          >
            {jokeBubble}
          </div>
        )}

        {reaction && (
          <div className="absolute -top-7 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-[#0055FF] text-white text-[10px] font-mono font-bold shadow-md whitespace-nowrap">
            {reaction}
          </div>
        )}

        <div
          ref={buddyRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{
            transition: dragging ? 'none' : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
          className={`w-[88px] h-[88px] touch-none ${
            dragging ? 'cursor-grabbing' : 'cursor-grab hover:scale-105'
          } drop-shadow-[0_14px_24px_rgba(0,102,255,0.42)]`}
          title="HackLab Buddy — Drag me around or click for a quick tour!"
        >
          <BuddyMascotSvg dragging={dragging} wink={wink} />
        </div>
      </div>
    </div>
  );
};

export const BuddyMascotSvg: React.FC<{ dragging?: boolean; wink?: boolean; className?: string }> = ({
  dragging = false,
  wink = false,
  className = 'w-full h-full overflow-visible',
}) => (
  <svg viewBox="0 0 120 120" className={className}>
    <defs>
      <linearGradient id="buddy-blue" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#60A5FA" />
        <stop offset="55%" stopColor="#3B82F6" />
        <stop offset="100%" stopColor="#1D4ED8" />
      </linearGradient>
      <linearGradient id="buddy-visor" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#16213E" />
        <stop offset="100%" stopColor="#0A0F1E" />
      </linearGradient>
    </defs>

    <ellipse cx="60" cy="112" rx="22" ry="4.5" fill="rgba(0,0,0,0.38)" />

    <rect
      x="43"
      y="92"
      width="12"
      height="16"
      rx="6"
      fill="url(#buddy-blue)"
      transform={dragging ? 'rotate(-14 49 92)' : undefined}
    />
    <rect
      x="65"
      y="92"
      width="12"
      height="16"
      rx="6"
      fill="url(#buddy-blue)"
      transform={dragging ? 'rotate(14 71 92)' : undefined}
    />

    <rect
      x="18"
      y="69"
      width="20"
      height="11"
      rx="5.5"
      fill="url(#buddy-blue)"
      transform={dragging ? 'rotate(24 28 74)' : 'rotate(-14 28 74)'}
    />
    <rect
      x="82"
      y="69"
      width="20"
      height="11"
      rx="5.5"
      fill="url(#buddy-blue)"
      transform={dragging ? 'rotate(-24 92 74)' : 'rotate(14 92 74)'}
    />

    <rect x="36" y="64" width="48" height="34" rx="16" fill="url(#buddy-blue)" />
    <rect x="52.5" y="72.5" width="4.2" height="16" rx="0.8" fill="#FFFFFF" />
    <rect x="63.3" y="72.5" width="4.2" height="16" rx="0.8" fill="#FFFFFF" />
    <path
      d="M56.7 72.5 H58.8 V78.3 C58.8 79.8 59.5 80.5 61 80.5 H63.3 C65.2 80.5 66.8 81.4 67.5 83.1 H59.5 C57.8 83.1 56.7 82.1 56.7 80.4 Z"
      fill="#67E8F9"
    />

    <circle cx="44" cy="30" r="20" fill="url(#buddy-blue)" />
    <circle cx="67" cy="24" r="21" fill="url(#buddy-blue)" />
    <circle cx="84" cy="40" r="18" fill="url(#buddy-blue)" />
    <circle cx="34" cy="46" r="17" fill="url(#buddy-blue)" />
    <rect x="28" y="26" width="64" height="44" rx="20" fill="url(#buddy-blue)" />

    <rect
      x="38"
      y="34"
      width="52"
      height="30"
      rx="9"
      fill="url(#buddy-visor)"
      stroke="#1E3A8A"
      strokeWidth="1.5"
    />

    <path
      d="M48 44 L56 49 L48 54"
      fill="none"
      stroke="#67E8F9"
      strokeWidth="3.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {wink ? (
      <path
        d="M66 53 Q72 48 78 53"
        fill="none"
        stroke="#67E8F9"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
    ) : (
      <line
        x1="66"
        y1="54"
        x2="78"
        y2="54"
        stroke="#67E8F9"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
    )}
  </svg>
);
