import React from 'react';
import { Layers, Link2, QrCode, MousePointerClick, ArrowUpRight, Plus, Activity, Smartphone, Monitor } from 'lucide-react';
import type { AppTab, OverviewStats } from '../types';
import { HackLabMark } from './HackLabBrand';

interface OverviewTabProps {
  stats: OverviewStats | null;
  isGuest: boolean;
  onNavigate: (tab: AppTab) => void;
  onOpenAuth: () => void;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({ stats, isGuest, onNavigate, onOpenAuth }) => {
  const metrics = [
    {
      label: 'LinkHubs',
      value: stats?.linkHubs ?? 0,
      meta: `${stats?.hubViews ?? 0} views`,
      icon: Layers,
      tab: 'hubs' as AppTab,
    },
    {
      label: 'Short Links',
      value: stats?.shortLinks ?? 0,
      meta: `${stats?.shortClicks ?? 0} redirects`,
      icon: Link2,
      tab: 'shortener' as AppTab,
    },
    {
      label: 'Hub Clicks',
      value: stats?.hubClicks ?? 0,
      meta: 'Outbound taps',
      icon: MousePointerClick,
      tab: 'hubs' as AppTab,
    },
    {
      label: 'Saved QRs',
      value: stats?.savedQrs ?? 0,
      meta: 'PNG & SVG ready',
      icon: QrCode,
      tab: 'qr' as AppTab,
    },
  ];

  const modules = [
    {
      tab: 'hubs' as AppTab,
      route: '/h/:slug',
      title: 'LinkHubs',
      desc: 'Branded link pages for HackLab chapters, events, and builders.',
      icon: Layers,
    },
    {
      tab: 'shortener' as AppTab,
      route: '/s/:code',
      title: 'Link Shortener',
      desc: 'Custom short links with live click tracking.',
      icon: Link2,
    },
    {
      tab: 'qr' as AppTab,
      route: 'PNG / SVG',
      title: 'QR Studio',
      desc: 'High-contrast QR codes with HackLab Mark overlay and frames.',
      icon: QrCode,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Workspace Header */}
      <div className="glass-card rounded-2xl p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#050507] border border-white/10 flex items-center justify-center shrink-0">
            <HackLabMark className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.16em] text-zinc-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                HackLab Utility
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Link &amp; QR Workspace
            </h1>
            <p className="text-sm text-zinc-400">
              Manage HackLab LinkHubs, short redirects, and branded QR assets from one place.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={() => onNavigate('hubs')}
            className="px-4 py-2.5 rounded-xl bg-[#0066FF] hover:bg-[#007AFF] text-white text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New LinkHub</span>
          </button>
          <button
            onClick={() => onNavigate('shortener')}
            className="px-4 py-2.5 rounded-xl bg-[#050507] hover:bg-[#0E121B] border border-white/10 text-zinc-200 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Link2 className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span>Shorten URL</span>
          </button>
          <button
            onClick={() => onNavigate('qr')}
            className="px-4 py-2.5 rounded-xl bg-[#050507] hover:bg-[#0E121B] border border-white/10 text-zinc-200 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <QrCode className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span>Generate QR</span>
          </button>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {metrics.map((m) => {
          const Icon = m.icon;
          return (
            <button
              key={m.label}
              onClick={() => onNavigate(m.tab)}
              className="glass-card rounded-xl p-4 text-left group cursor-pointer"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">{m.label}</span>
                <Icon className="w-3.5 h-3.5 text-zinc-500 group-hover:text-[#0066FF] transition-colors" />
              </div>
              <div className="text-2xl font-bold tracking-tight text-white tabular-nums">{m.value}</div>
              <div className="text-[11px] font-mono text-zinc-500 mt-0.5">{m.meta}</div>
            </button>
          );
        })}
      </div>

      {/* Modules + Telemetry */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-3">
          {modules.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.title}
                onClick={() => onNavigate(mod.tab)}
                className="w-full glass-card rounded-2xl p-5 text-left flex items-center justify-between gap-4 group cursor-pointer"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#050507] border border-white/10 flex items-center justify-center text-[#0066FF] shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-bold text-white">{mod.title}</h2>
                      <span className="text-[10px] font-mono text-zinc-500 px-1.5 py-0.5 rounded bg-white/[0.04] border border-white/[0.06]">
                        {mod.route}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400 mt-1 leading-relaxed">{mod.desc}</p>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-zinc-600 group-hover:text-white transition-colors shrink-0" />
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-7 glass-card rounded-2xl p-6 flex flex-col">
          <div className="flex items-center justify-between pb-4 border-b border-white/[0.06]">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#0066FF]" />
              <h3 className="text-sm font-bold text-white">Recent Redirects</h3>
            </div>
            <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Live Log</span>
          </div>

          {isGuest ? (
            <div className="flex-1 flex flex-col items-center justify-center py-10 text-center space-y-3">
              <p className="text-sm font-medium text-zinc-200">History &amp; telemetry require an account</p>
              <p className="text-xs text-zinc-400 max-w-sm">
                You can still shorten links, build LinkHubs, and export QRs as a guest. Sign in to save history across
                sessions — or login with HackLab for an ad-free workspace.
              </p>
              <button
                onClick={onOpenAuth}
                className="px-4 py-2 rounded-xl bg-[#0066FF] hover:bg-[#007AFF] text-white text-xs font-semibold cursor-pointer"
              >
                Sign In to Save History
              </button>
            </div>
          ) : !stats?.recentClicks?.length ? (
            <div className="flex-1 flex flex-col items-center justify-center py-12 text-center">
              <p className="text-sm font-medium text-zinc-300">No redirects recorded yet</p>
              <p className="text-xs text-zinc-500 mt-1">
                Create a short link in Shortener and visit <span className="font-mono text-zinc-400">/s/code</span> to
                track clicks.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06] mt-2">
              {stats.recentClicks.map((c) => (
                <div key={c.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2.5">
                    <span className="px-2 py-0.5 rounded bg-[#0066FF]/15 border border-[#0066FF]/30 text-[#38BDF8] font-mono">
                      /s/{c.code}
                    </span>
                    <span className="text-zinc-200 font-medium">{c.title}</span>
                  </div>
                  <div className="flex items-center gap-4 font-mono text-zinc-500">
                    <span className="truncate max-w-[180px]">{c.referrer}</span>
                    <span>{new Date(c.clicked_at + 'Z').toLocaleString()}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Click & Scan Analytics Charts */}
      {!isGuest && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* 7-Day Activity Chart */}
          <div className="lg:col-span-7 glass-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">7-Day Click &amp; Scan Activity</h3>
              <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Last 7 Days</span>
            </div>
            {(() => {
              const days = stats?.dailyClicks ?? [];
              const maxVal = Math.max(1, ...days.map((d) => d.count));
              return (
                <div className="h-36 flex items-end gap-2 pt-4">
                  {days.map((d) => {
                    const pct = Math.max(6, Math.round((d.count / maxVal) * 100));
                    return (
                      <div key={d.day} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                        <span className="text-[10px] font-mono text-zinc-400">{d.count}</span>
                        <div className="w-full max-w-[36px] rounded-t-lg bg-[#0066FF]/20 border border-[#0066FF]/40 relative overflow-hidden flex items-end h-full">
                          <div
                            className="w-full bg-gradient-to-t from-[#0066FF] to-[#38BDF8] rounded-t-md transition-all duration-500"
                            style={{ height: `${d.count === 0 ? 4 : pct}%` }}
                          />
                        </div>
                        <span className="text-[10px] font-mono text-zinc-500">{d.day.slice(5)}</span>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>

          {/* Device Split + Top Referrers */}
          <div className="lg:col-span-5 glass-card rounded-2xl p-6 space-y-5">
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-white">Device Breakdown</h3>
              {(() => {
                const mob = stats?.deviceSplit?.mobile ?? 0;
                const desk = stats?.deviceSplit?.desktop ?? 0;
                const total = Math.max(1, mob + desk);
                const mobPct = Math.round((mob / total) * 100);
                const deskPct = mob + desk === 0 ? 0 : 100 - mobPct;
                return (
                  <div className="space-y-2">
                    <div className="h-2.5 rounded-full bg-white/[0.06] overflow-hidden flex">
                      <div className="bg-[#0066FF] h-full" style={{ width: `${mobPct}%` }} />
                      <div className="bg-[#38BDF8] h-full" style={{ width: `${deskPct}%` }} />
                    </div>
                    <div className="flex items-center justify-between text-xs font-mono text-zinc-400">
                      <span className="inline-flex items-center gap-1.5">
                        <Smartphone className="w-3.5 h-3.5 text-[#0066FF]" />
                        Mobile: {mob} ({mobPct}%)
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Monitor className="w-3.5 h-3.5 text-[#38BDF8]" />
                        Desktop: {desk} ({deskPct}%)
                      </span>
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="space-y-2 pt-3 border-t border-white/[0.06]">
              <h3 className="text-xs font-mono uppercase tracking-wider text-zinc-400">Top Referrers</h3>
              {!stats?.topReferrers?.length ? (
                <p className="text-xs text-zinc-500">No referrer data yet.</p>
              ) : (
                <div className="space-y-1.5">
                  {stats.topReferrers.map((r) => (
                    <div key={r.referrer} className="flex items-center justify-between text-xs">
                      <span className="text-zinc-300 truncate max-w-[200px]">{r.referrer}</span>
                      <span className="font-mono text-[#38BDF8]">{r.count}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
