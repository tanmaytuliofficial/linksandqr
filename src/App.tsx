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
import { AdSlot } from './components/AdBanner';
import { HackLabFooter, type InfoRoute } from './components/HackLabFooter';
import { InfoPages } from './components/InfoPages';

const HACKLAB_SSO_URL = import.meta.env.VITE_HACKLAB_SSO_URL || 'https://hacklab-5tg.pages.dev/sso';

function getInitialInfoRoute(pathname: string): InfoRoute | null {
  if (pathname === '/privacy') return 'privacy';
  if (pathname === '/terms') return 'terms';
  if (pathname === '/about') return 'about';
  if (pathname === '/contact') return 'contact';
  return null;
}

export function App() {
  const pathname = window.location.pathname;
  const hubMatch = pathname.match(/^\/h\/([a-zA-Z0-9-_]+)/);

  const [user, setUser] = useState<AuthUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [entered, setEntered] = useState(false);
  const [initialTab, setInitialTab] = useState<AppTab>('overview');
  const [infoRoute, setInfoRoute] = useState<InfoRoute | null>(() => getInitialInfoRoute(pathname));
  const [authModalOpen, setAuthModalOpen] = useState(false);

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

  const navItems: Array<{ id: AppTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'hubs', label: 'LinkHubs', icon: Layers },
    { id: 'shortener', label: 'Shortener', icon: Link2 },
    { id: 'qr', label: 'QR Studio', icon: QrCode },
  ];

  const visibleLinks = isGuest ? guestLinks : links;
  const visibleHubs = isGuest ? guestHubs : hubs;

  return (
    <div className="min-h-screen bg-[#050507] hacklab-grid-bg text-[#F4F4F5] flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 glass-panel">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            onClick={onBackToLanding}
            className="text-left cursor-pointer shrink-0"
            aria-label="HackLab Link and QR Utility Landing"
          >
            <HackLabLogo />
          </button>

          <nav className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`px-3 sm:px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 shrink-0 cursor-pointer border ${
                    active
                      ? 'bg-[#0066FF] border-[#0088FF] text-white shadow-[0_0_20px_-4px_rgba(0,102,255,0.55)]'
                      : 'bg-transparent border-transparent text-zinc-400 hover:text-white hover:bg-[#0D1017]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Auth Status */}
          <div className="flex items-center gap-2 shrink-0">
            {user ? (
              <div className="flex items-center gap-2">
                <div
                  className={`hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-mono ${
                    user.adFree
                      ? 'bg-[#0066FF]/15 border-[#0066FF]/40 text-[#38BDF8]'
                      : 'bg-white/[0.04] border-white/10 text-zinc-300'
                  }`}
                >
                  {user.adFree ? <ShieldCheck className="w-3.5 h-3.5" /> : <UserIcon className="w-3.5 h-3.5" />}
                  <span>{user.name}</span>
                  <span className="text-zinc-500">•</span>
                  <span>{user.adFree ? 'Ad-Free SSO' : 'Free (Ads)'}</span>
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
                className="px-3.5 py-2 rounded-xl bg-[#0C0F16] hover:bg-[#131823] border border-white/10 text-xs font-semibold text-white cursor-pointer"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main
        className={`flex-1 w-full mx-auto px-4 sm:px-6 py-7 ${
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
    </div>
  );
};

export default App;
