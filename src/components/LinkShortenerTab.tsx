import React, { useState } from 'react';
import {
  Link2,
  Copy,
  ExternalLink,
  QrCode,
  Trash2,
  Power,
  Search,
  Plus,
  BarChart3,
  Tag,
  Lock,
  Clock,
  ChevronDown,
} from 'lucide-react';
import type { ShortLink } from '../types';
import { api } from '../api';

interface LinkShortenerTabProps {
  links: ShortLink[];
  isGuest: boolean;
  onOpenAuth: () => void;
  onGuestCreated: (link: ShortLink) => void;
  onRefresh: () => Promise<void>;
  onToast: (msg: string, type?: 'success' | 'error') => void;
  onGenerateQr: (url: string, label: string) => void;
}

export const LinkShortenerTab: React.FC<LinkShortenerTabProps> = ({
  links,
  isGuest,
  onOpenAuth,
  onGuestCreated,
  onRefresh,
  onToast,
  onGenerateQr,
}) => {
  const [targetUrl, setTargetUrl] = useState('');
  const [customCode, setCustomCode] = useState('');
  const [title, setTitle] = useState('');
  const [tags, setTags] = useState('');
  const [showProtection, setShowProtection] = useState(false);
  const [password, setPassword] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [maxClicks, setMaxClicks] = useState('');
  const [search, setSearch] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const origin = window.location.origin;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetUrl.trim()) return;
    setSubmitting(true);
    try {
      const created = await api.createLink({
        target_url: targetUrl.trim(),
        code: customCode.trim() || undefined,
        title: title.trim() || undefined,
        tags: tags.trim() || undefined,
        password: password.trim() || undefined,
        expires_at: expiresAt || undefined,
        max_clicks: maxClicks ? Number(maxClicks) : undefined,
      });
      setTargetUrl('');
      setCustomCode('');
      setTitle('');
      setTags('');
      setPassword('');
      setExpiresAt('');
      setMaxClicks('');
      if (isGuest) {
        onGuestCreated(created);
      } else {
        await onRefresh();
      }
      onToast(`Created short link /s/${created.code}`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to create short link', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (link: ShortLink) => {
    try {
      await api.updateLink(link.id, { is_active: !link.is_active });
      await onRefresh();
      onToast(link.is_active ? `Paused /s/${link.code}` : `Activated /s/${link.code}`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  const handleDelete = async (link: ShortLink) => {
    try {
      await api.deleteLink(link.id);
      await onRefresh();
      onToast(`Deleted /s/${link.code}`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  const copyShortUrl = (code: string) => {
    const full = `${origin}/s/${code}`;
    navigator.clipboard.writeText(full);
    onToast(`Copied ${full}`);
  };

  const filtered = links.filter((l) => {
    const q = search.toLowerCase();
    return (
      l.code.toLowerCase().includes(q) ||
      l.title.toLowerCase().includes(q) ||
      l.target_url.toLowerCase().includes(q) ||
      l.tags.toLowerCase().includes(q)
    );
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Create Form */}
      <div className="lg:col-span-4">
        <form onSubmit={handleCreate} className="glass-card rounded-2xl p-6 space-y-4 sticky top-24">
          <div className="flex items-center gap-2.5 pb-2 border-b border-[#1B2232]">
            <div className="w-9 h-9 rounded-xl bg-[#0066FF]/15 border border-[#0066FF]/30 flex items-center justify-center text-[#38BDF8]">
              <Link2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Create Short Link</h2>
              <p className="text-xs text-zinc-400">Branded /s/code instant redirect</p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-zinc-400 mb-1.5">
              Destination URL *
            </label>
            <input
              type="url"
              required
              placeholder="https://hacklab.in/events/winter-sprint"
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#050507] border border-[#1B2232] focus:border-[#0066FF] outline-none text-sm text-white placeholder:text-zinc-600"
            />
          </div>

          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-zinc-400 mb-1.5">
              Custom Slug (optional)
            </label>
            <div className="flex items-center rounded-xl bg-[#050507] border border-[#1B2232] focus-within:border-[#0066FF] overflow-hidden">
              <span className="px-3 py-2.5 text-xs font-mono text-[#38BDF8] bg-[#0D1017] border-r border-[#1B2232]">
                /s/
              </span>
              <input
                type="text"
                placeholder="hl-sprint"
                value={customCode}
                onChange={(e) => setCustomCode(e.target.value)}
                className="w-full px-3 py-2.5 bg-transparent outline-none text-sm font-mono text-white placeholder:text-zinc-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-zinc-400 mb-1.5">
              Link Title
            </label>
            <input
              type="text"
              placeholder="Winter Sprint Registration"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#050507] border border-[#1B2232] focus:border-[#0066FF] outline-none text-sm text-white placeholder:text-zinc-600"
            />
          </div>

          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-zinc-400 mb-1.5">
              Tags (comma separated)
            </label>
            <input
              type="text"
              placeholder="event, sprint, 2026"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#050507] border border-[#1B2232] focus:border-[#0066FF] outline-none text-sm text-white placeholder:text-zinc-600"
            />
          </div>

          <div className="pt-1 border-t border-white/[0.06]">
            <button
              type="button"
              onClick={() => setShowProtection((v) => !v)}
              className="w-full flex items-center justify-between text-xs font-mono text-zinc-400 hover:text-white py-1 cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[#38BDF8]" />
                <span>Protection &amp; Expiry (Optional)</span>
              </span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showProtection ? 'rotate-180' : ''}`} />
            </button>

            {showProtection && (
              <div className="space-y-2.5 pt-2.5">
                <input
                  type="password"
                  placeholder="Access PIN / Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#050507] border border-[#1B2232] focus:border-[#0066FF] outline-none text-xs text-white placeholder:text-zinc-600"
                />
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-mono text-zinc-500 mb-1">Expires At</label>
                    <input
                      type="datetime-local"
                      value={expiresAt}
                      onChange={(e) => setExpiresAt(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl bg-[#050507] border border-[#1B2232] text-[11px] text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-zinc-500 mb-1">Max Clicks</label>
                    <input
                      type="number"
                      min={1}
                      placeholder="e.g. 100"
                      value={maxClicks}
                      onChange={(e) => setMaxClicks(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl bg-[#050507] border border-[#1B2232] text-xs text-white"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-xl bg-[#0066FF] hover:bg-[#0088FF] disabled:opacity-50 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{submitting ? 'Minting...' : 'Shorten & Brand Link'}</span>
          </button>
        </form>
      </div>

      {/* Links List */}
      <div className="lg:col-span-8 space-y-4">
        {isGuest && (
          <div className="rounded-2xl border border-[#0066FF]/30 bg-[#0066FF]/10 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-zinc-200">
              <strong className="text-white">Guest session:</strong> Links you create now work immediately, but saved
              history requires signing in.
            </p>
            <button
              onClick={onOpenAuth}
              className="px-3 py-1.5 rounded-lg bg-[#0066FF] hover:bg-[#007AFF] text-white text-xs font-semibold shrink-0 cursor-pointer"
            >
              Sign In for History
            </button>
          </div>
        )}

        <div className="glass-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by slug, title, URL, or tag..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#050507] border border-[#1B2232] focus:border-[#0066FF] outline-none text-sm text-white placeholder:text-zinc-600"
            />
          </div>
          <div className="text-xs font-mono text-zinc-400 shrink-0">
            {filtered.length} {filtered.length === 1 ? 'link' : 'links'}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="glass-card rounded-2xl p-12 text-center space-y-2">
            <Link2 className="w-8 h-8 text-zinc-600 mx-auto" />
            <p className="text-sm font-medium text-zinc-300">No short links match your filter.</p>
            <p className="text-xs text-zinc-500">Create your first HackLab short link on the left.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((link) => {
              const shortUrl = `${origin}/s/${link.code}`;
              return (
                <div key={link.id} className="glass-card rounded-2xl p-5 flex flex-col gap-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-white truncate">{link.title}</h3>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider border ${
                            link.is_active
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                              : 'bg-zinc-800 text-zinc-400 border-zinc-700'
                          }`}
                        >
                          {link.is_active ? 'Active' : 'Paused'}
                        </span>
                        {(link.has_password || link.password_hash) && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono bg-amber-500/10 text-amber-300 border border-amber-500/30">
                            <Lock className="w-2.5 h-2.5" /> PIN
                          </span>
                        )}
                        {link.expires_at && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono bg-[#0066FF]/10 text-[#38BDF8] border border-[#0066FF]/30">
                            <Clock className="w-2.5 h-2.5" /> Expiring
                          </span>
                        )}
                        {link.max_clicks && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-white/[0.05] text-zinc-300 border border-white/10">
                            Max {link.max_clicks}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 text-sm font-mono text-[#38BDF8]">
                        <a
                          href={`/s/${link.code}`}
                          target="_blank"
                          rel="noreferrer"
                          className="hover:underline truncate"
                        >
                          {shortUrl}
                        </a>
                      </div>

                      <p className="text-xs text-zinc-500 truncate">{link.target_url}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 bg-[#050507] border border-[#1B2232] rounded-xl px-3 py-2">
                      <BarChart3 className="w-4 h-4 text-[#00A6FF]" />
                      <span className="text-sm font-bold text-white">{link.clicks}</span>
                      <span className="text-xs text-zinc-500">clicks</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#1B2232]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {link.tags
                        .split(',')
                        .map((t) => t.trim())
                        .filter(Boolean)
                        .map((tag) => (
                          <span
                            key={tag}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#050507] border border-[#1B2232] text-[11px] font-mono text-zinc-400"
                          >
                            <Tag className="w-2.5 h-2.5 text-[#0066FF]" />
                            {tag}
                          </span>
                        ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => copyShortUrl(link.code)}
                        className="px-3 py-1.5 rounded-lg bg-[#050507] hover:bg-[#131823] border border-[#1B2232] text-xs font-medium text-zinc-200 flex items-center gap-1.5 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </button>
                      <button
                        onClick={() => onGenerateQr(shortUrl, link.title)}
                        className="px-3 py-1.5 rounded-lg bg-[#0066FF]/15 hover:bg-[#0066FF]/25 border border-[#0066FF]/35 text-xs font-medium text-[#38BDF8] flex items-center gap-1.5 cursor-pointer"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        <span>QR Code</span>
                      </button>
                      <a
                        href={`/s/${link.code}`}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded-lg bg-[#050507] hover:bg-[#131823] border border-[#1B2232] text-zinc-400 hover:text-white"
                        title="Test redirect"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                      <button
                        onClick={() => handleToggle(link)}
                        className="p-1.5 rounded-lg bg-[#050507] hover:bg-[#131823] border border-[#1B2232] text-zinc-400 hover:text-white cursor-pointer"
                        title={link.is_active ? 'Pause link' : 'Activate link'}
                      >
                        <Power className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(link)}
                        className="p-1.5 rounded-lg bg-[#050507] hover:bg-red-500/15 border border-[#1B2232] hover:border-red-500/30 text-zinc-400 hover:text-red-400 cursor-pointer"
                        title="Delete link"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
