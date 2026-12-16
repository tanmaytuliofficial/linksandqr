import React, { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Layers,
  Link2,
  QrCode,
  CheckCircle2,
  AlertCircle,
  LogOut,
  ShieldCheck,
  User as UserIcon,
  Mail,
  Menu,
  X,
  History,
  Lock,
} from 'lucide-react';
import type { AppTab, AuthUser, LinkHub, OverviewStats, QrCodePreset, ShortLink } from './types';
import { api, getAuthToken, setAuthToken } from './api';
import { HackLabLogo, HackLabMark } from './components/HackLabBrand';
import { OverviewTab } from './components/OverviewTab';
import { LinkHubsTab } from './components/LinkHubsTab';
import { LinkShortenerTab } from './components/LinkShortenerTab';
import { QrStudioTab } from './components/QrStudioTab';
import { PublicHubPage } from './components/PublicHubPage';
import { LandingPage } from './components/LandingPage';
import { AuthModal } from './components/AuthModal';
import { AdSlot, AdInterstitialModal } from './components/AdBanner';
import { HackLabFooter, type InfoRoute } from './components/HackLabFooter';
import { InfoPages } from './components/InfoPages';
import { HackLabBuddy } from './components/HackLabBuddy';

const HACKLAB_SSO_URL = import.meta.env.VITE_HACKLAB_SSO_URL || 'https://hacklab-5tg.pages.dev/sso';

function getInitialInfoRoute(pathname: string): InfoRoute | null {
  if (pathname === '/privacy') return 'privacy';
  if (pathname === '/terms') return 'terms';
  if (pathname === '/about') return 'about';
  if (pathname === '/contact') return 'contact';
  return null;
}

function getInitialToolRoute(pathname: string): AppTab | null {
  if (pathname === '/qr-generator') return 'qr';
  if (pathname === '/link-shortener') return 'shortener';
  if (pathname === '/linkhub') return 'hubs';
  return null;
}

const ROUTE_SEO: Record<string, { title: string; desc: string }> = {
  home: {
    title: 'Free QR Code Generator, Link Shortener & LinkHub | HackLab Link & QR',
    desc: 'Free QR code generator (URL, UPI, Wi-Fi, vCard, WhatsApp in PNG/SVG), fast link shortener with click tracking, and custom LinkHub link-in-bio pages.',
  },
  qr: {
    title: 'Free QR Code Generator (URL, UPI, Wi-Fi, PNG/SVG) | HackLab',
    desc: 'Generate free custom QR codes for URLs, UPI payments, Wi-Fi, WhatsApp, SMS, vCards & more. Export in PNG, JPEG, WebP, or vector SVG.',
  },
  shortener: {
    title: 'Free URL & Link Shortener with Click Tracking | HackLab',
    desc: 'Shorten long URLs into clean custom /s/code links for free with real-time click analytics and HackLab branded redirects.',
  },
  hubs: {
    title: 'Free LinkHub — Link-in-Bio Page Builder | HackLab',
    desc: 'Create a free custom /h/slug LinkHub page for all your social links, projects, and events with live mobile preview.',
  },
  about: {
    title: 'About HackLab Link & QR Utility',
    desc: 'Learn how HackLab builds free developer tools including LinkHubs, URL Shortener, and QR Code Studio.',
  },
  privacy: {
    title: 'Privacy Policy | HackLab Link & QR',
    desc: 'Privacy Policy for HackLab Link & QR Utility covering Guest Mode, accounts, analytics, and advertising.',
  },
  terms: {
    title: 'Terms of Service | HackLab Link & QR',
    desc: 'Terms of Service and acceptable use policy for HackLab Link & QR Utility.',
  },
  contact: {
    title: 'Contact Us | HackLab Link & QR',
    desc: 'Contact the HackLab team for support, feedback, or link takedown requests.',
  },
};

export function App() {
  const pathname = window.location.pathname;
  const hubMatch = pathname.match(/^\/h\/([a-zA-Z0-9-_]+)/);
  const initialTool = getInitialToolRoute(pathname);

  const [user, setUser] = useState<AuthUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [entered, setEntered] = useState(Boolean(initialTool));
  const [initialTab, setInitialTab] = useState<AppTab>(initialTool ?? 'overview');
  const [infoRoute, setInfoRoute] = useState<InfoRoute | null>(() => getInitialInfoRoute(pathname));
  const [authModalOpen, setAuthModalOpen] = useState(false);

  useEffect(() => {
    const key = infoRoute ? infoRoute : entered ? initialTab : 'home';
    const meta = ROUTE_SEO[key] ?? ROUTE_SEO.home;
    document.title = meta.title;
    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) descEl.setAttribute('content', meta.desc);
  }, [infoRoute, entered, initialTab]);

  const navigateInfo = useCallback((route: InfoRoute | null) => {
    setInfoRoute(route);
    const nextPath = route ? `/${route}` : '/';
    window.history.pushState(null, '', nextPath);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const startHackLabSso = useCallback(() => {
    const redirect = `${window.location.origin}/?sso=1`;
    const url = `${HACKLAB_SSO_URL}?app=${encodeURIComponent('HackLab Link & QR')}&redirect=${encodeURIComponent(
      redirect
    )}`;
    window.location.href = url;
  }, []);

  useEffect(() => {
    const hash = window.location.hash;
    const search = window.location.search;
    const hashParams = new URLSearchParams(hash.startsWith('#') ? hash.slice(1) : hash);
    const searchParams = new URLSearchParams(search);

    const shortCode = searchParams.get('short');
    if (shortCode) {
      try {
        const raw = localStorage.getItem('hl_local_links');
        const list = raw ? (JSON.parse(raw) as Array<{ code: string; target_url: string; clicks: number; is_active: number }>) : [];
        const match = list.find((l) => l.code === shortCode && l.is_active);
        if (match) {
          localStorage.setItem(
            'hl_local_links',
            JSON.stringify(list.map((l) => (l.code === shortCode ? { ...l, clicks: l.clicks + 1 } : l)))
          );
          window.location.replace(match.target_url);
          return;
        }
      } catch {
        // Ignore storage errors
      }
    }

    const accessToken = hashParams.get('access_token') || searchParams.get('access_token');

    if (accessToken) {
      window.history.replaceState(null, '', window.location.pathname);
      api
        .ssoCallback({ access_token: accessToken })
        .then((res) => {
          setAuthToken(res.token);
          setUser(res.user);
          setEntered(true);
          setAuthReady(true);
        })
        .catch(() => {
          setAuthReady(true);
        });
      return;
    }

    if (getAuthToken()) {
      api
        .getMe()
        .then((res) => {
          setUser(res.user);
          if (res.user) setEntered(true);
        })
        .catch(() => {
          setAuthToken(null);
        })
        .finally(() => setAuthReady(true));
    } else {
      setAuthReady(true);
    }
  }, []);

  if (hubMatch) {
    return <PublicHubPage slug={hubMatch[1]} />;
  }

  if (infoRoute) {
    return (
      <InfoPages
        route={infoRoute}
        onBack={() => navigateInfo(null)}
        onNavigateInfo={(r) => navigateInfo(r)}
      />
    );
  }

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#050507] flex items-center justify-center">
        <HackLabMark className="w-8 h-8 animate-pulse" />
      </div>
    );
  }

  const handleAuthSuccess = (authedUser: AuthUser) => {
    setUser(authedUser);
    setEntered(true);
  };

  const handleSignOut = () => {
    setAuthToken(null);
    setUser(null);
    setEntered(false);
  };

  if (!entered) {
    return (
      <>
        <LandingPage
          user={user}
          onEnterWorkspace={(tab = 'overview') => {
            setInitialTab(tab);
            setEntered(true);
          }}
          onOpenAuth={() => setAuthModalOpen(true)}
          onStartSso={startHackLabSso}
          onNavigateInfo={(r) => navigateInfo(r)}
        />
        <AuthModal
          open={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          onAuthSuccess={handleAuthSuccess}
          onStartSso={startHackLabSso}
        />
        <HackLabBuddy
          onNavigateTab={(tab) => {
            setInitialTab(tab);
            setEntered(true);
          }}
        />
      </>
    );
  }

  return (
    <>
      <DashboardShell
        user={user}
        initialTab={initialTab}
        onBackToLanding={() => setEntered(false)}
        onOpenAuth={() => setAuthModalOpen(true)}
        onStartSso={startHackLabSso}
        onSignOut={handleSignOut}
        onNavigateInfo={(r) => navigateInfo(r)}
      />
      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
        onStartSso={startHackLabSso}
      />
    </>
  );
}

const DashboardShell: React.FC<{
  user: AuthUser | null;
  initialTab: AppTab;
  onBackToLanding: () => void;
  onOpenAuth: () => void;
  onStartSso: () => void;
  onSignOut: () => void;
  onNavigateInfo: (route: InfoRoute) => void;
}> = ({ user, initialTab, onBackToLanding, onOpenAuth, onStartSso, onSignOut, onNavigateInfo }) => {
  const [activeTab, setActiveTab] = useState<AppTab>(initialTab);
  const [overview, setOverview] = useState<OverviewStats | null>(null);
  const [links, setLinks] = useState<ShortLink[]>([]);
  const [hubs, setHubs] = useState<LinkHub[]>([]);
  const [qrs, setQrs] = useState<QrCodePreset[]>([]);

  // Session-only guest items (not saved to user history)
  const [guestLinks, setGuestLinks] = useState<ShortLink[]>([]);
  const [guestHubs, setGuestHubs] = useState<LinkHub[]>([]);

  const [qrPrefill, setQrPrefill] = useState<{ url: string; label: string } | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [adModalOpen, setAdModalOpen] = useState(false);
  const [adShownOnce, setAdShownOnce] = useState(false);

  const isGuest = !user;

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3200);
  }, []);

  const refreshAll = useCallback(async () => {
    if (!user) {
      setOverview(null);
      setLinks([]);
      setHubs([]);
      setQrs([]);
      return;
    }
    try {
      const [ov, lnk, hb, qr] = await Promise.all([
        api.getOverview(),
        api.getLinks(),
        api.getHubs(),
        api.getQrs(),
      ]);
      setOverview(ov);
      setLinks(lnk);
      setHubs(hb);
      setQrs(qr);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load HackLab data', 'error');
    }
  }, [user, showToast]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const handleGenerateQr = useCallback((url: string, label: string) => {
    setQrPrefill({ url, label });
    setActiveTab('qr');
  }, []);

  const createItems: Array<{ id: AppTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'hubs', label: 'LinkHub', icon: Layers },
    { id: 'shortener', label: 'Short Link', icon: Link2 },
    { id: 'qr', label: 'QR Code', icon: QrCode },
  ];

  const historyItems: Array<{
    id: AppTab;
    label: string;
    count: number;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'hubs', label: 'Hub History', count: hubs.length, icon: History },
    { id: 'shortener', label: 'Link History', count: links.length, icon: Link2 },
    { id: 'qr', label: 'Saved QRs', count: qrs.length, icon: QrCode },
  ];

  const visibleLinks = isGuest ? guestLinks : links;
  const visibleHubs = isGuest ? guestHubs : hubs;

  const selectTab = (tab: AppTab) => {
    if (!user?.adFree && !adShownOnce && tab !== 'overview') {
      setAdModalOpen(true);
      setAdShownOnce(true);
    }
    setActiveTab(tab);
    setSidebarOpen(false);
  };

  const tabTitles: Record<AppTab, string> = {
    overview: 'Overview',
    hubs: 'LinkHubs',
    shortener: 'Link Shortener',
    qr: 'QR Studio',
  };

  return (
    <div className="min-h-screen bg-[#050507] text-[#F4F4F5] flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 shrink-0 bg-[#07090E] border-r border-white/[0.06] flex flex-col justify-between transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-4 space-y-6 overflow-y-auto">
          {/* Brand */}
          <div className="flex items-center justify-between px-1">
            <button
              onClick={onBackToLanding}
              className="text-left cursor-pointer"
              aria-label="HackLab Link and QR Utility Landing"
            >
              <HackLabLogo />
            </button>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-zinc-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Overview */}
          <div>
            <button
              onClick={() => selectTab('overview')}
              className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2.5 transition-colors cursor-pointer ${
                activeTab === 'overview'
                  ? 'bg-[#0066FF] text-white'
                  : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Overview</span>
            </button>
          </div>

          {/* Create (3 options) */}
          <div className="space-y-1.5">
            <div className="px-3 text-[10px] font-mono uppercase tracking-[0.18em] text-zinc-500">Create</div>
            {createItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={`create-${item.id}`}
                  onClick={() => selectTab(item.id)}
                  className={`w-full px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-2.5 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0066FF]/15 text-[#38BDF8] border border-[#0066FF]/35'
                      : 'text-zinc-300 hover:text-white hover:bg-white/[0.04] border border-transparent'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* History (3 options) */}
          <div className="space-y-1.5">
            <div className="px-3 flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.18em] text-zinc-500">
              <span>History</span>
              {isGuest && <Lock className="w-3 h-3 text-zinc-600" />}
            </div>
            {historyItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={`history-${item.id}`}
                  onClick={() => (isGuest ? onOpenAuth() : selectTab(item.id))}
                  className="w-full px-3 py-2 rounded-xl text-xs font-medium text-zinc-400 hover:text-white hover:bg-white/[0.04] flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-3.5 h-3.5 text-zinc-500" />
                    <span>{item.label}</span>
                  </span>
                  <span className="text-[10px] font-mono text-zinc-500">
                    {isGuest ? 'Sign in' : item.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Sidebar Actions */}
        <div className="p-4 border-t border-white/[0.06] space-y-2">
          <a
            href="https://hacklab-5tg.pages.dev/be-a-part"
            target="_blank"
            rel="noreferrer"
            className="w-full px-3 py-2.5 rounded-xl bg-[#0066FF]/12 hover:bg-[#0066FF]/20 border border-[#0066FF]/35 flex items-center justify-between gap-2 text-xs font-semibold text-white transition-colors"
          >
            <span className="flex items-center gap-2 min-w-0">
              <HackLabMark className="w-4 h-4 shrink-0" />
              <span className="truncate">Want to be a part of HackLab?</span>
            </span>
          </a>

          <a
            href="mailto:Career.tanmaytuli@gmail.com"
            className="w-full px-3 py-2.5 rounded-xl bg-[#0B0E16] hover:bg-[#111623] border border-white/[0.07] flex items-center gap-2 text-xs font-semibold text-zinc-300 hover:text-white transition-colors"
          >
            <Mail className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
            <span>Need Support</span>
          </a>
        </div>
      </aside>

      {/* Right Content Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Slim Top Header */}
        <header className="sticky top-0 z-30 glass-panel h-14 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg bg-[#0C0F16] border border-white/10 text-zinc-300 cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <span className="text-sm font-bold text-white">{tabTitles[activeTab]}</span>
          </div>

          <div className="flex items-center gap-2">
            {user ? (
              <div className="flex items-center gap-2">
                <div
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-mono ${
                    user.adFree
                      ? 'bg-[#0066FF]/15 border-[#0066FF]/40 text-[#38BDF8]'
                      : 'bg-white/[0.04] border-white/10 text-zinc-300'
                  }`}
                >
                  {user.adFree ? <ShieldCheck className="w-3.5 h-3.5" /> : <UserIcon className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">{user.name}</span>
                  <span className="hidden sm:inline text-zinc-500">•</span>
                  <span>{user.adFree ? 'Ad-Free' : 'Free'}</span>
                </div>
                <button
                  onClick={onSignOut}
                  className="p-2 rounded-lg bg-[#0C0F16] border border-white/10 text-zinc-400 hover:text-white cursor-pointer"
                  title="Sign out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={onOpenAuth}
                className="px-3.5 py-1.5 rounded-xl bg-[#0C0F16] hover:bg-[#131823] border border-white/10 text-xs font-semibold text-white cursor-pointer"
              >
                Sign In
              </button>
            )}
          </div>
        </header>

        {/* Main Workspace */}
        <main
          className={`flex-1 w-full mx-auto px-4 sm:px-6 py-6 ${
            user?.adFree ? 'max-w-5xl' : 'max-w-6xl'
          }`}
        >
        <div className={!user?.adFree ? 'grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_260px] gap-6 items-start' : ''}>
          <div className="space-y-6 min-w-0">
            {activeTab === 'overview' && (
              <OverviewTab
                stats={overview}
                isGuest={isGuest}
                onNavigate={setActiveTab}
                onOpenAuth={onOpenAuth}
              />
            )}
            {activeTab === 'hubs' && (
              <LinkHubsTab
                hubs={visibleHubs}
                isGuest={isGuest}
                onOpenAuth={onOpenAuth}
                onGuestCreated={(hub) => setGuestHubs((prev) => [hub, ...prev])}
                onGuestUpdated={(hub) =>
                  setGuestHubs((prev) => prev.map((h) => (h.id === hub.id ? hub : h)))
                }
                onRefresh={refreshAll}
                onToast={showToast}
                onGenerateQr={handleGenerateQr}
              />
            )}
            {activeTab === 'shortener' && (
              <LinkShortenerTab
                links={visibleLinks}
                isGuest={isGuest}
                onOpenAuth={onOpenAuth}
                onGuestCreated={(lnk) => setGuestLinks((prev) => [lnk, ...prev])}
                onRefresh={refreshAll}
                onToast={showToast}
                onGenerateQr={handleGenerateQr}
              />
            )}
            {activeTab === 'qr' && (
              <QrStudioTab
                qrs={qrs}
                links={visibleLinks}
                hubs={visibleHubs}
                isGuest={isGuest}
                onOpenAuth={onOpenAuth}
                prefillUrl={qrPrefill}
                onClearPrefill={() => setQrPrefill(null)}
                onRefresh={refreshAll}
                onToast={showToast}
              />
            )}

            {/* In-between / bottom segment ad on smaller screens */}
            {!user?.adFree && (
              <div className="xl:hidden pt-2">
                <AdSlot variant="inline" onUpgradeSso={onStartSso} />
              </div>
            )}
          </div>

          {/* Right Side-Rail Ad in empty margin space on desktop (hidden for HackLab SSO) */}
          {!user?.adFree && (
            <div className="hidden xl:block">
              <AdSlot variant="rail" onUpgradeSso={onStartSso} />
            </div>
          )}
        </div>
      </main>

        {/* Footer */}
        <HackLabFooter
          onNavigateInfo={onNavigateInfo}
          onNavigateHome={onBackToLanding}
          onNavigateTool={(tab) => setActiveTab(tab)}
        />
      </div>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#0D1017] border border-[#0066FF]/50 shadow-2xl text-sm text-white">
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-[#38BDF8] shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      <AdInterstitialModal
        open={adModalOpen && !user?.adFree}
        onClose={() => setAdModalOpen(false)}
        onUpgradeSso={onStartSso}
      />
      <HackLabBuddy onNavigateTab={(tab) => selectTab(tab)} />
    </div>
  );
};

export default App;
