import React, { useEffect, useState } from 'react';
import {
  Layers,
  Plus,
  ExternalLink,
  Copy,
  QrCode,
  Trash2,
  ArrowUp,
  ArrowDown,
  Star,
  Eye,
  Save,
  CheckCircle2,
  Github,
  Linkedin,
  Instagram,
  Globe,
} from 'lucide-react';
import type { HubButtonStyle, HubSocialLinks, HubTheme, LinkHub } from '../types';
import { api } from '../api';
import { HackLabMark } from './HackLabBrand';
import { HUB_ICON_OPTIONS, HubLinkIcon } from './hubIcons';

interface LinkHubsTabProps {
  hubs: LinkHub[];
  isGuest: boolean;
  onOpenAuth: () => void;
  onGuestCreated: (hub: LinkHub) => void;
  onGuestUpdated: (hub: LinkHub) => void;
  onRefresh: () => Promise<void>;
  onToast: (msg: string, type?: 'success' | 'error') => void;
  onGenerateQr: (url: string, label: string) => void;
}

const HUB_THEMES: Array<{ id: HubTheme; name: string; accent: string }> = [
  { id: 'electric', name: 'HackLab Electric', accent: '#0066FF' },
  { id: 'cyber', name: 'Cyber Cyan', accent: '#00A6FF' },
  { id: 'obsidian', name: 'Obsidian Pro', accent: '#6366F1' },
  { id: 'minimal', name: 'Minimal Slate', accent: '#E4E4E7' },
];

export const LinkHubsTab: React.FC<LinkHubsTabProps> = ({
  hubs,
  isGuest,
  onOpenAuth,
  onGuestCreated,
  onGuestUpdated,
  onRefresh,
  onToast,
  onGenerateQr,
}) => {
  const [selectedId, setSelectedId] = useState<string>(hubs[0]?.id ?? '');
  const [showNewHub, setShowNewHub] = useState(false);

  // New Hub Form
  const [newTitle, setNewTitle] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [newHandle, setNewHandle] = useState('');
  const [newBio, setNewBio] = useState('');

  // Selected Hub Edit State
  const selectedHub = hubs.find((h) => h.id === selectedId) ?? hubs[0];
  const [editTitle, setEditTitle] = useState('');
  const [editHandle, setEditHandle] = useState('');
  const [editBadge, setEditBadge] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editAvatar, setEditAvatar] = useState('');
  const [editTheme, setEditTheme] = useState<HubTheme>('electric');
  const [editAccent, setEditAccent] = useState('#0066FF');
  const [editButtonStyle, setEditButtonStyle] = useState<HubButtonStyle>('glass');
  const [editSocials, setEditSocials] = useState<HubSocialLinks>({});

  // New Link inside Hub
  const [linkLabel, setLinkLabel] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkDesc, setLinkDesc] = useState('');
  const [linkIcon, setLinkIcon] = useState('link');
  const [linkFeatured, setLinkFeatured] = useState(false);

  useEffect(() => {
    if (!selectedId && hubs[0]) {
      setSelectedId(hubs[0].id);
    }
  }, [hubs, selectedId]);

  useEffect(() => {
    if (selectedHub) {
      setEditTitle(selectedHub.title);
      setEditHandle(selectedHub.handle);
      setEditBadge(selectedHub.badge);
      setEditBio(selectedHub.bio);
      setEditAvatar(selectedHub.avatar_text);
      setEditTheme(selectedHub.theme);
      setEditAccent(selectedHub.accent_color);
      setEditButtonStyle(selectedHub.button_style || 'glass');
      try {
        const parsed =
          typeof selectedHub.social_links === 'string'
            ? (JSON.parse(selectedHub.social_links || '{}') as HubSocialLinks)
            : selectedHub.social_links || {};
        setEditSocials(parsed);
      } catch {
        setEditSocials({});
      }
    }
  }, [selectedHub?.id]);

  const origin = window.location.origin;

  const handleCreateHub = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await api.createHub({
        title: newTitle.trim(),
        slug: newSlug.trim(),
        handle: newHandle.trim() || undefined,
        bio: newBio.trim() || undefined,
      });
      setNewTitle('');
      setNewSlug('');
      setNewHandle('');
      setNewBio('');
      setShowNewHub(false);
      if (isGuest) {
        onGuestCreated(created);
      } else {
        await onRefresh();
      }
      setSelectedId(created.id);
      onToast(`Created LinkHub /h/${created.slug}`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to create LinkHub', 'error');
    }
  };

  const handleSaveHub = async () => {
    if (!selectedHub) return;
    try {
      const updated = await api.updateHub(selectedHub.id, {
        title: editTitle,
        handle: editHandle,
        badge: editBadge,
        bio: editBio,
        avatar_text: editAvatar,
        theme: editTheme,
        accent_color: editAccent,
        button_style: editButtonStyle,
        social_links: JSON.stringify(editSocials),
      });
      if (isGuest) {
        onGuestUpdated(updated);
      } else {
        await onRefresh();
      }
      onToast('Saved LinkHub profile');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Save failed', 'error');
    }
  };

  const handleDeleteHub = async () => {
    if (!selectedHub) return;
    try {
      await api.deleteHub(selectedHub.id);
      setSelectedId('');
      await onRefresh();
      onToast(`Deleted /h/${selectedHub.slug}`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  const handleAddLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedHub) return;
    try {
      const added = await api.addHubLink(selectedHub.id, {
        label: linkLabel.trim(),
        url: linkUrl.trim(),
        description: linkDesc.trim(),
        icon: linkIcon,
        is_featured: linkFeatured,
      });
      setLinkLabel('');
      setLinkUrl('');
      setLinkDesc('');
      setLinkFeatured(false);
      if (isGuest) {
        onGuestUpdated({ ...selectedHub, links: [...selectedHub.links, added] });
      } else {
        await onRefresh();
      }
      onToast('Added link to hub');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to add link', 'error');
    }
  };

  const handleMoveLink = async (index: number, direction: -1 | 1) => {
    if (!selectedHub) return;
    const links = [...selectedHub.links];
    const target = index + direction;
    if (target < 0 || target >= links.length) return;
    [links[index], links[target]] = [links[target], links[index]];
    try {
      await api.reorderHubLinks(
        selectedHub.id,
        links.map((l) => l.id)
      );
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Reorder failed', 'error');
    }
  };

  const handleToggleFeatured = async (linkId: string, current: number) => {
    try {
      await api.updateHubLink(linkId, { is_featured: !current });
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  const handleDeleteLink = async (linkId: string) => {
    try {
      await api.deleteHubLink(linkId);
      await onRefresh();
      onToast('Removed link');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {isGuest && (
        <div className="rounded-2xl border border-[#0066FF]/30 bg-[#0066FF]/10 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-zinc-200">
            <strong className="text-white">Guest session:</strong> You can build &amp; publish a LinkHub right now. Sign
            in to keep your hubs in persistent history.
          </p>
          <button
            onClick={onOpenAuth}
            className="px-3 py-1.5 rounded-lg bg-[#0066FF] hover:bg-[#007AFF] text-white text-xs font-semibold shrink-0 cursor-pointer"
          >
            Sign In for History
          </button>
        </div>
      )}

      {/* Top Hub Selector Bar */}
      <div className="glass-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {hubs.map((hub) => {
            const active = hub.id === selectedHub?.id;
            return (
              <button
                key={hub.id}
                onClick={() => setSelectedId(hub.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 cursor-pointer border ${
                  active
                    ? 'bg-[#0066FF]/15 border-[#0066FF] text-white shadow-[0_0_16px_-4px_rgba(0,102,255,0.4)]'
                    : 'bg-[#050507] border-[#1B2232] text-zinc-400 hover:text-white'
                }`}
              >
                <Layers className="w-3.5 h-3.5 text-[#38BDF8]" />
                <span>{hub.title}</span>
                <span className="font-mono text-[10px] text-zinc-500">/h/{hub.slug}</span>
              </button>
            );
          })}
        </div>

        <button
          onClick={() => setShowNewHub((v) => !v)}
          className="px-3.5 py-2 rounded-xl bg-[#0066FF] hover:bg-[#0088FF] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New LinkHub</span>
        </button>
      </div>

      {/* Create New Hub Drawer */}
      {showNewHub && (
        <form onSubmit={handleCreateHub} className="glass-card rounded-2xl p-6 space-y-4 border-[#0066FF]/40">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white">Create New HackLab LinkHub</h3>
            <button
              type="button"
              onClick={() => setShowNewHub(false)}
              className="text-xs text-zinc-400 hover:text-white cursor-pointer"
            >
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input
              required
              placeholder="Hub Title (e.g. AI Division)"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-[#050507] border border-[#1B2232] focus:border-[#0066FF] outline-none text-sm text-white"
            />
            <input
              required
              placeholder="URL Slug (e.g. ai-division)"
              value={newSlug}
              onChange={(e) => setNewSlug(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-[#050507] border border-[#1B2232] focus:border-[#0066FF] outline-none text-sm font-mono text-white"
            />
            <input
              placeholder="Handle (e.g. @hacklab-ai)"
              value={newHandle}
              onChange={(e) => setNewHandle(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-[#050507] border border-[#1B2232] focus:border-[#0066FF] outline-none text-sm font-mono text-white"
            />
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              placeholder="Short bio..."
              value={newBio}
              onChange={(e) => setNewBio(e.target.value)}
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#050507] border border-[#1B2232] focus:border-[#0066FF] outline-none text-sm text-white"
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#0066FF] hover:bg-[#0088FF] text-white text-sm font-semibold cursor-pointer"
            >
              Create Hub
            </button>
          </div>
        </form>
      )}

      {!selectedHub ? (
        <div className="glass-card rounded-2xl p-12 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#050507] border border-white/10 flex items-center justify-center mx-auto">
            <HackLabMark className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-white">No LinkHubs yet</h3>
            <p className="text-xs text-zinc-400">Create a HackLab-branded hub page at /h/your-slug.</p>
          </div>
          {!showNewHub && (
            <button
              onClick={() => setShowNewHub(true)}
              className="px-4 py-2 rounded-xl bg-[#0066FF] hover:bg-[#007AFF] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create First LinkHub</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Editor */}
          <div className="lg:col-span-7 space-y-6">
            {/* Profile & Branding */}
            <div className="glass-card rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#1B2232]">
                <div>
                  <h2 className="text-base font-bold text-white">Hub Identity &amp; Theme</h2>
                  <p className="text-xs text-zinc-400 font-mono">/h/{selectedHub.slug}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleSaveHub}
                    className="px-3.5 py-1.5 rounded-lg bg-[#0066FF] hover:bg-[#0088FF] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save</span>
                  </button>
                  {hubs.length > 1 && (
                    <button
                      onClick={handleDeleteHub}
                      className="p-1.5 rounded-lg bg-[#050507] border border-[#1B2232] hover:border-red-500/40 text-zinc-400 hover:text-red-400 cursor-pointer"
                      title="Delete LinkHub"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono text-zinc-400 mb-1">Display Title</label>
                  <input
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#050507] border border-[#1B2232] focus:border-[#0066FF] outline-none text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono text-zinc-400 mb-1">Handle</label>
                  <input
                    value={editHandle}
                    onChange={(e) => setEditHandle(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#050507] border border-[#1B2232] focus:border-[#0066FF] outline-none text-sm font-mono text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono text-zinc-400 mb-1">Verified Badge Text</label>
                  <input
                    value={editBadge}
                    onChange={(e) => setEditBadge(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#050507] border border-[#1B2232] focus:border-[#0066FF] outline-none text-xs font-mono uppercase text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono text-zinc-400 mb-1">Monogram (2-3 chars)</label>
                  <input
                    value={editAvatar}
                    maxLength={3}
                    onChange={(e) => setEditAvatar(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 rounded-xl bg-[#050507] border border-[#1B2232] focus:border-[#0066FF] outline-none text-sm font-mono uppercase text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono text-zinc-400 mb-1">Bio</label>
                <textarea
                  rows={2}
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#050507] border border-[#1B2232] focus:border-[#0066FF] outline-none text-sm text-white resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-zinc-400 mb-2">Theme Preset</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {HUB_THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setEditTheme(t.id);
                        setEditAccent(t.accent);
                      }}
                      className={`px-3 py-2 rounded-xl border text-xs font-medium flex items-center gap-2 cursor-pointer ${
                        editTheme === t.id
                          ? 'bg-[#0066FF]/15 border-[#0066FF] text-white'
                          : 'bg-[#050507] border-[#1B2232] text-zinc-400 hover:text-white'
                      }`}
                    >
                      <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: t.accent }} />
                      <span className="truncate">{t.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/[0.06]">
                <div>
                  <label className="block text-xs font-mono text-zinc-400 mb-2">Button Style</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['glass', 'solid', 'outline'] as HubButtonStyle[]).map((style) => (
                      <button
                        key={style}
                        type="button"
                        onClick={() => setEditButtonStyle(style)}
                        className={`px-2.5 py-2 rounded-xl border text-xs font-medium capitalize cursor-pointer ${
                          editButtonStyle === style
                            ? 'bg-[#0066FF]/15 border-[#0066FF] text-white'
                            : 'bg-[#050507] border-[#1B2232] text-zinc-400 hover:text-white'
                        }`}
                      >
                        {style}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="block text-xs font-mono text-zinc-400">Social Links (Optional)</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      placeholder="GitHub URL"
                      value={editSocials.github || ''}
                      onChange={(e) => setEditSocials((s) => ({ ...s, github: e.target.value }))}
                      className="px-2.5 py-1.5 rounded-lg bg-[#050507] border border-[#1B2232] text-xs text-white"
                    />
                    <input
                      placeholder="LinkedIn URL"
                      value={editSocials.linkedin || ''}
                      onChange={(e) => setEditSocials((s) => ({ ...s, linkedin: e.target.value }))}
                      className="px-2.5 py-1.5 rounded-lg bg-[#050507] border border-[#1B2232] text-xs text-white"
                    />
                    <input
                      placeholder="Instagram URL"
                      value={editSocials.instagram || ''}
                      onChange={(e) => setEditSocials((s) => ({ ...s, instagram: e.target.value }))}
                      className="px-2.5 py-1.5 rounded-lg bg-[#050507] border border-[#1B2232] text-xs text-white"
                    />
                    <input
                      placeholder="Website URL"
                      value={editSocials.website || ''}
                      onChange={(e) => setEditSocials((s) => ({ ...s, website: e.target.value }))}
                      className="px-2.5 py-1.5 rounded-lg bg-[#050507] border border-[#1B2232] text-xs text-white"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Add Link Block */}
            <form onSubmit={handleAddLink} className="glass-card rounded-2xl p-6 space-y-4">
              <h3 className="text-base font-bold text-white">Add Link to Hub</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Button Label (e.g. Join Discord)"
                  value={linkLabel}
                  onChange={(e) => setLinkLabel(e.target.value)}
                  className="px-3.5 py-2 rounded-xl bg-[#050507] border border-[#1B2232] focus:border-[#0066FF] outline-none text-sm text-white"
                />
                <input
                  required
                  type="url"
                  placeholder="https://..."
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  className="px-3.5 py-2 rounded-xl bg-[#050507] border border-[#1B2232] focus:border-[#0066FF] outline-none text-sm text-white"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                <input
                  placeholder="Short subtitle (optional)"
                  value={linkDesc}
                  onChange={(e) => setLinkDesc(e.target.value)}
                  className="sm:col-span-2 px-3.5 py-2 rounded-xl bg-[#050507] border border-[#1B2232] focus:border-[#0066FF] outline-none text-sm text-white"
                />
                <select
                  value={linkIcon}
                  onChange={(e) => setLinkIcon(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-[#050507] border border-[#1B2232] focus:border-[#0066FF] outline-none text-sm text-white"
                >
                  {HUB_ICON_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      Icon: {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center justify-between pt-1">
                <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={linkFeatured}
                    onChange={(e) => setLinkFeatured(e.target.checked)}
                    className="accent-[#0066FF]"
                  />
                  <span>Highlight as Featured CTA</span>
                </label>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#0066FF] hover:bg-[#0088FF] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Link</span>
                </button>
              </div>
            </form>

            {/* Existing Links */}
            <div className="glass-card rounded-2xl p-6 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white">Hub Links ({selectedHub.links.length})</h3>
                <span className="text-xs font-mono text-zinc-500">Order &amp; Clicks</span>
              </div>

              {selectedHub.links.length === 0 ? (
                <p className="text-sm text-zinc-500 py-4">No links yet. Add your first link above.</p>
              ) : (
                <div className="space-y-2.5">
                  {selectedHub.links.map((item, idx) => (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-xl bg-[#050507] border border-[#1B2232] flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-[#0D1017] border border-[#1B2232] flex items-center justify-center text-[#38BDF8] shrink-0">
                          <HubLinkIcon icon={item.icon} className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-white truncate flex items-center gap-1.5">
                            <span>{item.label}</span>
                            {item.is_featured === 1 && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-[#0066FF]/20 text-[#38BDF8]">
                                FEATURED
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-zinc-500 truncate">{item.url}</div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-xs font-mono text-zinc-400 mr-2">{item.clicks} clicks</span>
                        <button
                          onClick={() => handleMoveLink(idx, -1)}
                          disabled={idx === 0}
                          className="p-1.5 rounded-lg border border-[#1B2232] text-zinc-400 hover:text-white disabled:opacity-30 cursor-pointer"
                          title="Move up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleMoveLink(idx, 1)}
                          disabled={idx === selectedHub.links.length - 1}
                          className="p-1.5 rounded-lg border border-[#1B2232] text-zinc-400 hover:text-white disabled:opacity-30 cursor-pointer"
                          title="Move down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleToggleFeatured(item.id, item.is_featured)}
                          className={`p-1.5 rounded-lg border cursor-pointer ${
                            item.is_featured
                              ? 'border-[#0066FF]/50 bg-[#0066FF]/15 text-[#38BDF8]'
                              : 'border-[#1B2232] text-zinc-500 hover:text-white'
                          }`}
                          title="Toggle featured"
                        >
                          <Star className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteLink(item.id)}
                          className="p-1.5 rounded-lg border border-[#1B2232] text-zinc-400 hover:text-red-400 hover:border-red-500/40 cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: Live Mobile Preview */}
          <div className="lg:col-span-5">
            <div className="glass-card rounded-2xl p-5 sticky top-24 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
                  <Eye className="w-4 h-4 text-[#38BDF8]" />
                  <span>LIVE MOBILE PREVIEW</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      const url = `${origin}/h/${selectedHub.slug}`;
                      navigator.clipboard.writeText(url);
                      onToast(`Copied ${url}`);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-[#050507] border border-[#1B2232] text-xs text-zinc-200 hover:text-white flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Copy URL</span>
                  </button>
                  <button
                    onClick={() => onGenerateQr(`${origin}/h/${selectedHub.slug}`, selectedHub.title)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#0066FF]/15 border border-[#0066FF]/35 text-xs text-[#38BDF8] flex items-center gap-1 cursor-pointer"
                  >
                    <QrCode className="w-3 h-3" />
                    <span>Hub QR</span>
                  </button>
                  <a
                    href={`/h/${selectedHub.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-2.5 py-1.5 rounded-lg bg-[#0066FF] text-white text-xs font-semibold flex items-center gap-1"
                  >
                    <span>Open</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>

              {/* Phone Frame */}
              <div className="mx-auto max-w-[340px] rounded-[2rem] border-[4px] border-[#1B2232] bg-[#050507] p-5 shadow-2xl relative overflow-hidden">
                <div
                  className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-56 h-56 rounded-full blur-3xl opacity-25"
                  style={{ backgroundColor: editAccent }}
                />

                <div className="relative space-y-5">
                  <div className="flex flex-col items-center text-center space-y-2.5 pt-2">
                    <div
                      className="w-16 h-16 rounded-2xl flex items-center justify-center font-extrabold text-lg text-white border shadow-lg"
                      style={{
                        background: `linear-gradient(135deg, ${editAccent}33, #0D1017)`,
                        borderColor: `${editAccent}66`,
                      }}
                    >
                      {editAvatar === 'HL' ? <HackLabMark className="w-9 h-9" /> : editAvatar || 'HL'}
                    </div>

                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[9px] font-mono uppercase tracking-widest border border-[#0066FF]/35 bg-[#0066FF]/10 text-[#38BDF8]">
                      <CheckCircle2 className="w-2.5 h-2.5" />
                      <span>{editBadge || 'HACKLAB HUB'}</span>
                    </div>

                    <div>
                      <h4 className="text-lg font-extrabold text-white">{editTitle}</h4>
                      <p className="text-xs font-mono text-zinc-400">{editHandle}</p>
                    </div>

                    {editBio && <p className="text-xs text-zinc-400 leading-relaxed">{editBio}</p>}

                    {(editSocials.github || editSocials.linkedin || editSocials.instagram || editSocials.website) && (
                      <div className="flex items-center justify-center gap-2 pt-1">
                        {editSocials.github && (
                          <span className="w-7 h-7 rounded-lg bg-[#0D1017] border border-white/10 flex items-center justify-center text-zinc-300">
                            <Github className="w-3.5 h-3.5" />
                          </span>
                        )}
                        {editSocials.linkedin && (
                          <span className="w-7 h-7 rounded-lg bg-[#0D1017] border border-white/10 flex items-center justify-center text-zinc-300">
                            <Linkedin className="w-3.5 h-3.5" />
                          </span>
                        )}
                        {editSocials.instagram && (
                          <span className="w-7 h-7 rounded-lg bg-[#0D1017] border border-white/10 flex items-center justify-center text-zinc-300">
                            <Instagram className="w-3.5 h-3.5" />
                          </span>
                        )}
                        {editSocials.website && (
                          <span className="w-7 h-7 rounded-lg bg-[#0D1017] border border-white/10 flex items-center justify-center text-zinc-300">
                            <Globe className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2.5">
                    {selectedHub.links.map((item) => (
                      <div
                        key={item.id}
                        className={`p-3 rounded-xl border transition-all flex items-center gap-3 ${
                          editButtonStyle === 'solid'
                            ? 'bg-[#0066FF] border-[#007AFF] text-white'
                            : editButtonStyle === 'outline'
                            ? 'bg-transparent border-white/25'
                            : item.is_featured
                            ? 'bg-gradient-to-r from-[#0066FF]/20 to-[#00A6FF]/10 border-[#0066FF]/50'
                            : 'bg-[#0D1017] border-[#1B2232]'
                        }`}
                      >
                        <div
                          className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                          style={{ backgroundColor: `${editAccent}22`, color: editAccent }}
                        >
                          <HubLinkIcon icon={item.icon} className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-white truncate flex items-center gap-1.5">
                            <span>{item.label}</span>
                            {item.is_featured === 1 && (
                              <span className="w-1.5 h-1.5 rounded-full bg-[#38BDF8] shrink-0" />
                            )}
                          </div>
                          {item.description && <div className="text-[10px] text-zinc-400 truncate">{item.description}</div>}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="pt-3 border-t border-[#1B2232] flex items-center justify-center gap-2 text-[10px] font-mono text-zinc-500">
                    <HackLabMark className="w-3.5 h-3.5" />
                    <span>POWERED BY HACKLAB</span>
                  </div>
                </div>
              </div>

              {/* WhatsApp / Social Share Card Preview */}
              <div className="pt-4 border-t border-white/[0.06] space-y-2.5">
                <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                  WhatsApp / Social Share Preview
                </div>
                <div className="rounded-xl overflow-hidden border border-white/10 bg-[#050507]">
                  <div className="p-4 bg-gradient-to-br from-[#0066FF]/20 via-[#0B0E15] to-[#050507] border-b border-white/[0.06] flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[9px] font-mono uppercase tracking-widest text-[#38BDF8]">
                        {editBadge || 'HACKLAB HUB'}
                      </div>
                      <div className="text-sm font-bold text-white truncate mt-0.5">{editTitle}</div>
                      <div className="text-[11px] font-mono text-zinc-400 truncate">{editHandle}</div>
                    </div>
                    <HackLabMark className="w-8 h-8 shrink-0" />
                  </div>
                  <div className="px-3.5 py-2.5 space-y-0.5">
                    <div className="text-xs font-semibold text-white truncate">
                      {editTitle} ({editHandle}) | HackLab LinkHub
                    </div>
                    <div className="text-[11px] text-zinc-400 line-clamp-1">
                      {editBio || `Check out ${editTitle}'s links on HackLab Link & QR.`}
                    </div>
                    <div className="text-[10px] font-mono text-zinc-500 truncate">
                      {origin.replace(/^https?:\/\//, '')}/h/{selectedHub.slug}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
