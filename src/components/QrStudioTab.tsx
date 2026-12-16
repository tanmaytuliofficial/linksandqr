import React, { useEffect, useMemo, useRef, useState } from 'react';
import { QRCodeCanvas, QRCodeSVG } from 'qrcode.react';
import {
  QrCode,
  Download,
  BookmarkPlus,
  Trash2,
  Wifi,
  Globe,
  FileText,
  Mail,
  Contact,
  Palette,
  MessageSquare,
  Phone,
  MessageCircle,
  MapPin,
  Calendar,
  IndianRupee,
  Bitcoin,
  ChevronDown,
  Search,
  Check,
  Copy,
} from 'lucide-react';
import type {
  LinkHub,
  QrCodePreset,
  QrErrorLevel,
  QrFrameStyle,
  QrPayloadType,
  ShortLink,
} from '../types';
import { api } from '../api';
import { HackLabMark, HackLabWordmark } from './HackLabBrand';

interface QrStudioTabProps {
  qrs: QrCodePreset[];
  links: ShortLink[];
  hubs: LinkHub[];
  isGuest: boolean;
  onOpenAuth: () => void;
  prefillUrl?: { url: string; label: string } | null;
  onClearPrefill?: () => void;
  onRefresh: () => Promise<void>;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

const COLOR_PRESETS = [
  { name: 'HackLab Electric', fg: '#0066FF', bg: '#FFFFFF' },
  { name: 'Obsidian Classic', fg: '#050507', bg: '#FFFFFF' },
  { name: 'Cyber Cyan', fg: '#00A6FF', bg: '#090B10' },
  { name: 'Dark Matrix', fg: '#FFFFFF', bg: '#050507' },
];

const QR_TYPE_META: Array<{
  id: QrPayloadType;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'text', label: 'Text', desc: 'Any plain text', icon: FileText },
  { id: 'url', label: 'URL', desc: 'A website link', icon: Globe },
  { id: 'email', label: 'Email', desc: 'Pre-filled email draft', icon: Mail },
  { id: 'sms', label: 'SMS', desc: 'Pre-filled text message', icon: MessageSquare },
  { id: 'phone', label: 'Phone', desc: 'Dial a number', icon: Phone },
  { id: 'whatsapp', label: 'WhatsApp', desc: 'Start a WhatsApp chat', icon: MessageCircle },
  { id: 'wifi', label: 'WiFi', desc: 'Join a WiFi network', icon: Wifi },
  { id: 'vcard', label: 'Contact', desc: 'Shareable vCard contact', icon: Contact },
  { id: 'location', label: 'Location', desc: 'A map coordinate', icon: MapPin },
  { id: 'calendar', label: 'Calendar event', desc: 'Add to calendar', icon: Calendar },
  { id: 'upi', label: 'UPI payment', desc: 'Indian UPI payment request', icon: IndianRupee },
  { id: 'crypto', label: 'Crypto payment', desc: 'A cryptocurrency address', icon: Bitcoin },
];

export const QrStudioTab: React.FC<QrStudioTabProps> = ({
  qrs,
  links,
  hubs,
  isGuest,
  onOpenAuth,
  prefillUrl,
  onClearPrefill,
  onRefresh,
  onToast,
}) => {
  const [name, setName] = useState('HackLab QR');
  const [payloadType, setPayloadType] = useState<QrPayloadType>('url');
  const [typeMenuOpen, setTypeMenuOpen] = useState(false);
  const [typeSearch, setTypeSearch] = useState('');

  // Payload builders for all 12 types
  const [urlValue, setUrlValue] = useState('https://hacklab.in');
  const [textValue, setTextValue] = useState('');
  const [emailAddr, setEmailAddr] = useState('');
  const [emailSubj, setEmailSubj] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [smsPhone, setSmsPhone] = useState('');
  const [smsBody, setSmsBody] = useState('');
  const [phoneNum, setPhoneNum] = useState('');
  const [waPhone, setWaPhone] = useState('');
  const [waText, setWaText] = useState('');
  const [wifiSsid, setWifiSsid] = useState('');
  const [wifiPass, setWifiPass] = useState('');
  const [wifiSecurity, setWifiSecurity] = useState<'WPA' | 'WEP' | 'nopass'>('WPA');
  const [vcardName, setVcardName] = useState('');
  const [vcardOrg, setVcardOrg] = useState('HackLab');
  const [vcardPhone, setVcardPhone] = useState('');
  const [vcardEmail, setVcardEmail] = useState('');
  const [locLat, setLocLat] = useState('');
  const [locLng, setLocLng] = useState('');
  const [calTitle, setCalTitle] = useState('');
  const [calLocation, setCalLocation] = useState('');
  const [calStart, setCalStart] = useState('');
  const [calEnd, setCalEnd] = useState('');
  const [upiId, setUpiId] = useState('');
  const [upiName, setUpiName] = useState('');
  const [upiAmount, setUpiAmount] = useState('');
  const [upiNote, setUpiNote] = useState('');
  const [cryptoChain, setCryptoChain] = useState<'bitcoin' | 'ethereum' | 'solana'>('bitcoin');
  const [cryptoAddr, setCryptoAddr] = useState('');
  const [cryptoAmount, setCryptoAmount] = useState('');

  // Visual options
  const [fgColor, setFgColor] = useState('#0066FF');
  const [bgColor, setBgColor] = useState('#FFFFFF');
  const [frameStyle, setFrameStyle] = useState<QrFrameStyle>('badge');
  const [frameLabel, setFrameLabel] = useState('POWERED BY HACKLAB');
  const [includeLogo, setIncludeLogo] = useState(true);
  const [useQrSplash, setUseQrSplash] = useState(true);
  const [trackingLinkBusy, setTrackingLinkBusy] = useState(false);
  const [errorLevel, setErrorLevel] = useState<QrErrorLevel>('H');
  const [saving, setSaving] = useState(false);

  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const svgWrapRef = useRef<HTMLDivElement | null>(null);
  const pickerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setTypeMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => {
    if (prefillUrl) {
      setPayloadType('url');
      setUrlValue(prefillUrl.url);
      setName(`${prefillUrl.label} QR`);
      onClearPrefill?.();
    }
  }, [prefillUrl, onClearPrefill]);

  const computedPayload = useMemo(() => {
    switch (payloadType) {
      case 'url': {
        const raw = urlValue.trim() || 'https://hacklab.in';
        if (!useQrSplash) return raw;
        try {
          const parsed = new URL(raw);
          const origin = window.location.origin;
          if (parsed.origin === origin && parsed.pathname.startsWith('/s/')) {
            parsed.searchParams.set('src', 'qr');
            return parsed.toString();
          }
          if (parsed.origin === origin && parsed.pathname.startsWith('/h/')) {
            return parsed.toString();
          }
          return `${origin}/q?u=${encodeURIComponent(raw)}`;
        } catch {
          return raw;
        }
      }
      case 'text':
        return textValue.trim() || 'HackLab';
      case 'email': {
        const params = new URLSearchParams();
        if (emailSubj.trim()) params.set('subject', emailSubj.trim());
        if (emailBody.trim()) params.set('body', emailBody.trim());
        const qs = params.toString();
        return `mailto:${emailAddr.trim()}${qs ? `?${qs}` : ''}`;
      }
      case 'sms':
        return `SMSTO:${smsPhone.trim()}:${smsBody.trim()}`;
      case 'phone':
        return `tel:${phoneNum.trim()}`;
      case 'whatsapp': {
        const digits = waPhone.replace(/[^0-9]/g, '');
        const text = waText.trim() ? `?text=${encodeURIComponent(waText.trim())}` : '';
        return `https://wa.me/${digits}${text}`;
      }
      case 'wifi':
        return `WIFI:T:${wifiSecurity};S:${wifiSsid};P:${wifiSecurity === 'nopass' ? '' : wifiPass};;`;
      case 'vcard':
        return [
          'BEGIN:VCARD',
          'VERSION:3.0',
          `FN:${vcardName}`,
          `ORG:${vcardOrg}`,
          `TEL:${vcardPhone}`,
          `EMAIL:${vcardEmail}`,
          'END:VCARD',
        ].join('\n');
      case 'location':
        return `geo:${locLat.trim() || '0'},${locLng.trim() || '0'}`;
      case 'calendar': {
        const fmt = (val: string) => val.replace(/[-:]/g, '').replace('T', 'T') + (val ? '00' : '');
        return [
          'BEGIN:VEVENT',
          `SUMMARY:${calTitle.trim() || 'HackLab Event'}`,
          calLocation.trim() ? `LOCATION:${calLocation.trim()}` : '',
          calStart ? `DTSTART:${fmt(calStart)}` : '',
          calEnd ? `DTEND:${fmt(calEnd)}` : '',
          'END:VEVENT',
        ]
          .filter(Boolean)
          .join('\n');
      }
      case 'upi': {
        const params = new URLSearchParams();
        params.set('pa', upiId.trim());
        if (upiName.trim()) params.set('pn', upiName.trim());
        if (upiAmount.trim()) params.set('am', upiAmount.trim());
        params.set('cu', 'INR');
        if (upiNote.trim()) params.set('tn', upiNote.trim());
        return `upi://pay?${params.toString()}`;
      }
      case 'crypto': {
        const amt = cryptoAmount.trim() ? `?amount=${encodeURIComponent(cryptoAmount.trim())}` : '';
        return `${cryptoChain}:${cryptoAddr.trim()}${amt}`;
      }
    }
  }, [
    payloadType,
    urlValue,
    useQrSplash,
    textValue,
    emailAddr,
    emailSubj,
    emailBody,
    smsPhone,
    smsBody,
    phoneNum,
    waPhone,
    waText,
    wifiSsid,
    wifiPass,
    wifiSecurity,
    vcardName,
    vcardOrg,
    vcardPhone,
    vcardEmail,
    locLat,
    locLng,
    calTitle,
    calLocation,
    calStart,
    calEnd,
    upiId,
    upiName,
    upiAmount,
    upiNote,
    cryptoChain,
    cryptoAddr,
    cryptoAmount,
  ]);

  const effectiveLevel: QrErrorLevel = includeLogo ? 'H' : errorLevel;

  const imageSettings = includeLogo
    ? {
        src: '/hacklab-mark-qr.svg',
        height: 56,
        width: 56,
        excavate: true,
      }
    : undefined;

  const downloadRaster = (format: 'png' | 'jpeg' | 'webp') => {
    const canvas = canvasWrapRef.current?.querySelector('canvas');
    if (!canvas) return;
    const mime = `image/${format}`;
    const url = canvas.toDataURL(mime, 0.95);
    const a = document.createElement('a');
    a.href = url;
    const base = name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'hacklab-qr';
    a.download = `${base}.${format}`;
    a.click();
    onToast(`Downloaded ${format.toUpperCase()} QR code`);
  };

  const handleDownloadSvg = () => {
    const svg = svgWrapRef.current?.querySelector('svg');
    if (!svg) return;
    const serializer = new XMLSerializer();
    const svgText = serializer.serializeToString(svg);
    const blob = new Blob([svgText], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'hacklab-qr'}.svg`;
    a.click();
    URL.revokeObjectURL(url);
    onToast('Downloaded SVG QR code');
  };

  const handleCopyQrImage = async () => {
    const canvas = canvasWrapRef.current?.querySelector('canvas');
    if (!canvas) return;
    try {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (blob && typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        onToast('Copied QR image to clipboard');
        return;
      }
    } catch {
      // Fallback to payload copy
    }
    navigator.clipboard.writeText(computedPayload);
    onToast('Copied QR payload text');
  };

  const handleMakeTrackableQr = async () => {
    const target = urlValue.trim();
    if (!target || target.startsWith(`${origin}/s/`)) return;
    setTrackingLinkBusy(true);
    try {
      const created = await api.createLink({
        target_url: target,
        title: `${name.trim() || 'QR'} (Tracked)`,
        tags: 'qr-tracked',
      });
      setUrlValue(`${origin}/s/${created.code}`);
      await onRefresh();
      onToast(`Tracked QR ready via /s/${created.code}`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to create tracked QR link', 'error');
    } finally {
      setTrackingLinkBusy(false);
    }
  };

  const handleSavePreset = async () => {
    if (isGuest) {
      onOpenAuth();
      return;
    }
    setSaving(true);
    try {
      await api.createQr({
        name: name.trim() || 'HackLab QR',
        payload_type: payloadType,
        payload_value: computedPayload,
        fg_color: fgColor,
        bg_color: bgColor,
        frame_style: frameStyle,
        frame_label: frameLabel,
        include_logo: includeLogo,
        error_level: effectiveLevel,
      });
      await onRefresh();
      onToast('Saved QR preset to HackLab library');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to save QR', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleLoadPreset = (preset: QrCodePreset) => {
    setName(preset.name);
    setFgColor(preset.fg_color);
    setBgColor(preset.bg_color);
    setFrameStyle(preset.frame_style);
    setFrameLabel(preset.frame_label);
    setIncludeLogo(preset.include_logo === 1);
    setErrorLevel(preset.error_level);
    if (preset.payload_type === 'url') {
      setPayloadType('url');
      setUrlValue(preset.payload_value);
    } else {
      setPayloadType('text');
      setTextValue(preset.payload_value);
    }
    onToast(`Loaded "${preset.name}"`);
  };

  const handleDeletePreset = async (id: string) => {
    try {
      await api.deleteQr(id);
      await onRefresh();
      onToast('Removed QR preset');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  const activeMeta = QR_TYPE_META.find((t) => t.id === payloadType) ?? QR_TYPE_META[1];
  const ActiveIcon = activeMeta.icon;
  const filteredTypes = QR_TYPE_META.filter(
    (t) =>
      t.label.toLowerCase().includes(typeSearch.toLowerCase()) ||
      t.desc.toLowerCase().includes(typeSearch.toLowerCase())
  );

  const origin = window.location.origin;

  const qrCanvasElement = (
    <div ref={canvasWrapRef} className="inline-block rounded-xl overflow-hidden">
      <QRCodeCanvas
        value={computedPayload}
        size={260}
        level={effectiveLevel}
        fgColor={fgColor}
        bgColor={bgColor}
        marginSize={2}
        imageSettings={imageSettings}
      />
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div ref={svgWrapRef} className="hidden" aria-hidden="true">
        <QRCodeSVG
          value={computedPayload}
          size={260}
          level={effectiveLevel}
          fgColor={fgColor}
          bgColor={bgColor}
          marginSize={2}
          imageSettings={imageSettings}
        />
      </div>

      {/* Left: Configuration */}
      <div className="lg:col-span-7 space-y-6">
        <div className="glass-card rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#0066FF]/15 border border-[#0066FF]/30 flex items-center justify-center text-[#38BDF8]">
                <QrCode className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white">HackLab QR Studio</h2>
                <p className="text-xs text-zinc-400">12 payload types • PNG, JPEG, WebP &amp; SVG</p>
              </div>
            </div>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Preset Name"
              className="px-3 py-1.5 rounded-lg bg-[#050507] border border-white/10 focus:border-[#0066FF] outline-none text-xs font-medium text-white w-44"
            />
          </div>

          {/* Searchable QR Type Selector (EtchQR style) */}
          <div className="relative" ref={pickerRef}>
            <button
              type="button"
              onClick={() => setTypeMenuOpen((v) => !v)}
              className="w-full p-3.5 rounded-xl bg-[#050507] border border-white/10 hover:border-[#0066FF]/50 flex items-center justify-between transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#0066FF]/15 border border-[#0066FF]/35 flex items-center justify-center text-[#38BDF8]">
                  <ActiveIcon className="w-4 h-4" />
                </div>
                <div className="text-left">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">QR Type</div>
                  <div className="text-sm font-bold text-white">{activeMeta.label}</div>
                </div>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-zinc-400 transition-transform ${typeMenuOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {typeMenuOpen && (
              <div className="absolute left-0 right-0 mt-2 z-30 rounded-2xl bg-[#0B0E15] border border-white/10 shadow-2xl p-3 space-y-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    autoFocus
                    value={typeSearch}
                    onChange={(e) => setTypeSearch(e.target.value)}
                    placeholder="Search types..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#050507] border border-[#0066FF]/60 outline-none text-xs text-white placeholder:text-zinc-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-80 overflow-y-auto">
                  {filteredTypes.map((item) => {
                    const Icon = item.icon;
                    const selected = item.id === payloadType;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setPayloadType(item.id);
                          setTypeMenuOpen(false);
                          setTypeSearch('');
                        }}
                        className={`p-2.5 rounded-xl flex items-center justify-between gap-2 text-left transition-colors cursor-pointer border ${
                          selected
                            ? 'bg-[#0066FF]/15 border-[#0066FF]/45 text-white'
                            : 'bg-transparent border-transparent hover:bg-white/[0.04] text-zinc-300'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Icon className={`w-4 h-4 shrink-0 ${selected ? 'text-[#38BDF8]' : 'text-zinc-400'}`} />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold truncate">{item.label}</div>
                            <div className="text-[11px] text-zinc-500 truncate">{item.desc}</div>
                          </div>
                        </div>
                        {selected && <Check className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Dynamic Payload Forms for All 12 Types */}
          {payloadType === 'url' && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-mono text-zinc-400 mb-1.5">Destination URL</label>
                <input
                  type="url"
                  value={urlValue}
                  onChange={(e) => setUrlValue(e.target.value)}
                  placeholder="https://hacklab.in"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#050507] border border-white/10 focus:border-[#0066FF] outline-none text-sm text-white"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={useQrSplash}
                    onChange={(e) => setUseQrSplash(e.target.checked)}
                    className="accent-[#0066FF]"
                  />
                  <span>Show &ldquo;This QR is powered by HackLab&rdquo; splash (3.2s)</span>
                </label>

                <button
                  type="button"
                  disabled={trackingLinkBusy || urlValue.trim().startsWith(`${origin}/s/`)}
                  onClick={handleMakeTrackableQr}
                  className="px-3 py-1.5 rounded-lg bg-[#0066FF]/15 hover:bg-[#0066FF]/25 border border-[#0066FF]/40 text-[11px] font-semibold text-[#38BDF8] disabled:opacity-40 cursor-pointer"
                >
                  {trackingLinkBusy
                    ? 'Creating...'
                    : urlValue.trim().startsWith(`${origin}/s/`)
                    ? 'Scan Tracking Active'
                    : 'Auto-Track Scans'}
                </button>
              </div>

              {(links.length > 0 || hubs.length > 0) && (
                <div>
                  <span className="block text-[11px] font-mono text-zinc-500 mb-1.5">
                    QUICK PICK FROM YOUR ASSETS
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {hubs.map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => {
                          setUrlValue(`${origin}/h/${h.slug}`);
                          setName(`${h.title} Hub QR`);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#050507] hover:bg-[#131823] border border-white/10 text-[11px] font-mono text-[#38BDF8] cursor-pointer"
                      >
                        /h/{h.slug}
                      </button>
                    ))}
                    {links.slice(0, 5).map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => {
                          setUrlValue(`${origin}/s/${l.code}`);
                          setName(`${l.title} QR`);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#050507] hover:bg-[#131823] border border-white/10 text-[11px] font-mono text-zinc-300 cursor-pointer"
                      >
                        /s/{l.code}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {payloadType === 'text' && (
            <div>
              <label className="block text-xs font-mono text-zinc-400 mb-1.5">Plain Text Content</label>
              <textarea
                rows={3}
                value={textValue}
                onChange={(e) => setTextValue(e.target.value)}
                placeholder="Enter any text, note, or code..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#050507] border border-white/10 focus:border-[#0066FF] outline-none text-sm text-white resize-none"
              />
            </div>
          )}

          {payloadType === 'email' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="email"
                  placeholder="Recipient Email"
                  value={emailAddr}
                  onChange={(e) => setEmailAddr(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl bg-[#050507] border border-white/10 text-sm text-white"
                />
                <input
                  placeholder="Email Subject"
                  value={emailSubj}
                  onChange={(e) => setEmailSubj(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl bg-[#050507] border border-white/10 text-sm text-white"
                />
              </div>
              <textarea
                rows={2}
                placeholder="Email message body (optional)"
                value={emailBody}
                onChange={(e) => setEmailBody(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#050507] border border-white/10 text-sm text-white resize-none"
              />
            </div>
          )}

          {payloadType === 'sms' && (
            <div className="space-y-3">
              <input
                type="tel"
                placeholder="Phone number (e.g. +91 98765 43210)"
                value={smsPhone}
                onChange={(e) => setSmsPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#050507] border border-white/10 text-sm text-white"
              />
              <textarea
                rows={2}
                placeholder="Pre-filled SMS text..."
                value={smsBody}
                onChange={(e) => setSmsBody(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#050507] border border-white/10 text-sm text-white resize-none"
              />
            </div>
          )}

          {payloadType === 'phone' && (
            <input
              type="tel"
              placeholder="Phone number to dial (e.g. +91 98765 43210)"
              value={phoneNum}
              onChange={(e) => setPhoneNum(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#050507] border border-white/10 text-sm text-white"
            />
          )}

          {payloadType === 'whatsapp' && (
            <div className="space-y-3">
              <input
                type="tel"
                placeholder="WhatsApp number with country code (e.g. 919876543210)"
                value={waPhone}
                onChange={(e) => setWaPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#050507] border border-white/10 text-sm text-white"
              />
              <textarea
                rows={2}
                placeholder="Pre-filled WhatsApp message..."
                value={waText}
                onChange={(e) => setWaText(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#050507] border border-white/10 text-sm text-white resize-none"
              />
            </div>
          )}

          {payloadType === 'wifi' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-mono text-zinc-400 mb-1">Network SSID</label>
                <input
                  placeholder="WiFi Name"
                  value={wifiSsid}
                  onChange={(e) => setWifiSsid(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#050507] border border-white/10 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-mono text-zinc-400 mb-1">Password</label>
                <input
                  placeholder="Password"
                  value={wifiPass}
                  disabled={wifiSecurity === 'nopass'}
                  onChange={(e) => setWifiPass(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#050507] border border-white/10 text-sm text-white disabled:opacity-40"
                />
              </div>
              <div>
                <label className="block text-xs font-mono text-zinc-400 mb-1">Encryption</label>
                <select
                  value={wifiSecurity}
                  onChange={(e) => setWifiSecurity(e.target.value as 'WPA' | 'WEP' | 'nopass')}
                  className="w-full px-3 py-2 rounded-xl bg-[#050507] border border-white/10 text-sm text-white"
                >
                  <option value="WPA">WPA / WPA2</option>
                  <option value="WEP">WEP</option>
                  <option value="nopass">Open</option>
                </select>
              </div>
            </div>
          )}

          {payloadType === 'vcard' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                placeholder="Full Name"
                value={vcardName}
                onChange={(e) => setVcardName(e.target.value)}
                className="px-3.5 py-2 rounded-xl bg-[#050507] border border-white/10 text-sm text-white"
              />
              <input
                placeholder="Organization"
                value={vcardOrg}
                onChange={(e) => setVcardOrg(e.target.value)}
                className="px-3.5 py-2 rounded-xl bg-[#050507] border border-white/10 text-sm text-white"
              />
              <input
                placeholder="Phone"
                value={vcardPhone}
                onChange={(e) => setVcardPhone(e.target.value)}
                className="px-3.5 py-2 rounded-xl bg-[#050507] border border-white/10 text-sm text-white"
              />
              <input
                placeholder="Email"
                value={vcardEmail}
                onChange={(e) => setVcardEmail(e.target.value)}
                className="px-3.5 py-2 rounded-xl bg-[#050507] border border-white/10 text-sm text-white"
              />
            </div>
          )}

          {payloadType === 'location' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                placeholder="Latitude (e.g. 28.6139)"
                value={locLat}
                onChange={(e) => setLocLat(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl bg-[#050507] border border-white/10 text-sm font-mono text-white"
              />
              <input
                placeholder="Longitude (e.g. 77.2090)"
                value={locLng}
                onChange={(e) => setLocLng(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl bg-[#050507] border border-white/10 text-sm font-mono text-white"
              />
            </div>
          )}

          {payloadType === 'calendar' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                placeholder="Event Title"
                value={calTitle}
                onChange={(e) => setCalTitle(e.target.value)}
                className="px-3.5 py-2 rounded-xl bg-[#050507] border border-white/10 text-sm text-white"
              />
              <input
                placeholder="Location / Venue"
                value={calLocation}
                onChange={(e) => setCalLocation(e.target.value)}
                className="px-3.5 py-2 rounded-xl bg-[#050507] border border-white/10 text-sm text-white"
              />
              <div>
                <label className="block text-[10px] font-mono text-zinc-500 mb-1">Start</label>
                <input
                  type="datetime-local"
                  value={calStart}
                  onChange={(e) => setCalStart(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#050507] border border-white/10 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono text-zinc-500 mb-1">End</label>
                <input
                  type="datetime-local"
                  value={calEnd}
                  onChange={(e) => setCalEnd(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#050507] border border-white/10 text-xs text-white"
                />
              </div>
            </div>
          )}

          {payloadType === 'upi' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                placeholder="UPI ID (e.g. name@okaxis)"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                className="px-3.5 py-2 rounded-xl bg-[#050507] border border-white/10 text-sm font-mono text-white"
              />
              <input
                placeholder="Payee Name"
                value={upiName}
                onChange={(e) => setUpiName(e.target.value)}
                className="px-3.5 py-2 rounded-xl bg-[#050507] border border-white/10 text-sm text-white"
              />
              <input
                type="number"
                placeholder="Amount in INR (optional)"
                value={upiAmount}
                onChange={(e) => setUpiAmount(e.target.value)}
                className="px-3.5 py-2 rounded-xl bg-[#050507] border border-white/10 text-sm text-white"
              />
              <input
                placeholder="Payment Note (optional)"
                value={upiNote}
                onChange={(e) => setUpiNote(e.target.value)}
                className="px-3.5 py-2 rounded-xl bg-[#050507] border border-white/10 text-sm text-white"
              />
            </div>
          )}

          {payloadType === 'crypto' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={cryptoChain}
                onChange={(e) => setCryptoChain(e.target.value as 'bitcoin' | 'ethereum' | 'solana')}
                className="px-3 py-2 rounded-xl bg-[#050507] border border-white/10 text-sm text-white"
              >
                <option value="bitcoin">Bitcoin (BTC)</option>
                <option value="ethereum">Ethereum (ETH)</option>
                <option value="solana">Solana (SOL)</option>
              </select>
              <input
                placeholder="Wallet Address"
                value={cryptoAddr}
                onChange={(e) => setCryptoAddr(e.target.value)}
                className="sm:col-span-2 px-3.5 py-2 rounded-xl bg-[#050507] border border-white/10 text-sm font-mono text-white"
              />
              <input
                placeholder="Amount (optional)"
                value={cryptoAmount}
                onChange={(e) => setCryptoAmount(e.target.value)}
                className="sm:col-span-3 px-3.5 py-2 rounded-xl bg-[#050507] border border-white/10 text-sm text-white"
              />
            </div>
          )}
        </div>

        {/* HackLab Styling */}
        <div className="glass-card rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Palette className="w-4 h-4 text-[#38BDF8]" />
            <span>HackLab Branding &amp; Frame</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {COLOR_PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => {
                  setFgColor(preset.fg);
                  setBgColor(preset.bg);
                }}
                className="px-3 py-2 rounded-xl bg-[#050507] border border-white/10 hover:border-[#0066FF]/60 text-left cursor-pointer"
              >
                <div className="flex items-center gap-1.5 mb-1">
                  <span className="w-3 h-3 rounded-full border border-white/20" style={{ backgroundColor: preset.fg }} />
                  <span className="w-3 h-3 rounded-full border border-white/20" style={{ backgroundColor: preset.bg }} />
                </div>
                <div className="text-[11px] font-medium text-zinc-200 truncate">{preset.name}</div>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-mono text-zinc-400 mb-1">QR Foreground</label>
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#050507] border border-white/10">
                <input
                  type="color"
                  value={fgColor}
                  onChange={(e) => setFgColor(e.target.value)}
                  className="w-6 h-6 bg-transparent cursor-pointer"
                />
                <span className="text-xs font-mono text-zinc-300">{fgColor.toUpperCase()}</span>
              </div>
            </div>
            <div>
              <label className="block text-xs font-mono text-zinc-400 mb-1">QR Background</label>
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#050507] border border-white/10">
                <input
                  type="color"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                  className="w-6 h-6 bg-transparent cursor-pointer"
                />
                <span className="text-xs font-mono text-zinc-300">{bgColor.toUpperCase()}</span>
              </div>
            </div>
            <div>
              <label className="block text-xs font-mono text-zinc-400 mb-1">Frame Style</label>
              <select
                value={frameStyle}
                onChange={(e) => setFrameStyle(e.target.value as QrFrameStyle)}
                className="w-full px-3 py-2 rounded-xl bg-[#050507] border border-white/10 text-xs text-white"
              >
                <option value="badge">HackLab Badge</option>
                <option value="card">HackLab Poster Card</option>
                <option value="terminal">Terminal Frame</option>
                <option value="none">No Frame</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-white/[0.06]">
            <label className="inline-flex items-center gap-2 text-xs text-zinc-200 cursor-pointer">
              <input
                type="checkbox"
                checked={includeLogo}
                onChange={(e) => setIncludeLogo(e.target.checked)}
                className="accent-[#0066FF]"
              />
              <span>Embed HackLab Mark in center (High ECC)</span>
            </label>

            {frameStyle !== 'none' && (
              <input
                value={frameLabel}
                onChange={(e) => setFrameLabel(e.target.value)}
                placeholder="Frame CTA label"
                className="px-3 py-1.5 rounded-lg bg-[#050507] border border-white/10 text-xs font-mono uppercase text-white w-48"
              />
            )}
          </div>
        </div>

        {/* Saved QR Library */}
        <div className="glass-card rounded-2xl p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">Saved HackLab QR Library ({qrs.length})</h3>
            <span className="text-[11px] font-mono text-zinc-500">CLICK TO LOAD</span>
          </div>
          {isGuest ? (
            <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <p className="text-xs text-zinc-400">Sign in to save &amp; reload QR presets from your account history.</p>
              <button
                type="button"
                onClick={onOpenAuth}
                className="px-3 py-1.5 rounded-lg bg-[#0066FF] hover:bg-[#007AFF] text-white text-xs font-semibold shrink-0 cursor-pointer"
              >
                Sign In
              </button>
            </div>
          ) : qrs.length === 0 ? (
            <p className="text-xs text-zinc-500">No saved presets yet.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {qrs.map((preset) => (
                <div
                  key={preset.id}
                  className="p-3 rounded-xl bg-[#050507] border border-white/10 flex items-center justify-between gap-2"
                >
                  <button
                    type="button"
                    onClick={() => handleLoadPreset(preset)}
                    className="text-left min-w-0 flex-1 cursor-pointer"
                  >
                    <div className="text-xs font-semibold text-white truncate">{preset.name}</div>
                    <div className="text-[11px] font-mono text-zinc-500 truncate">{preset.payload_value}</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeletePreset(preset.id)}
                    className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 cursor-pointer"
                    title="Delete preset"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right: Live Branded Preview & Export */}
      <div className="lg:col-span-5">
        <div className="glass-card rounded-2xl p-6 sticky top-24 space-y-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-zinc-400 uppercase tracking-wider flex items-center gap-2">
              <HackLabMark className="w-4 h-4" />
              <span>Live Preview</span>
            </span>
            <span className="text-[11px] font-mono text-zinc-500">ECC: {effectiveLevel}</span>
          </div>

          <div className="flex justify-center py-2">
            {frameStyle === 'card' ? (
              <div className="p-5 rounded-3xl bg-gradient-to-b from-[#0D1017] to-[#050507] border border-[#0066FF]/40 shadow-[0_0_40px_-10px_rgba(0,102,255,0.35)] text-center space-y-4">
                <div className="flex items-center justify-center gap-2">
                  <HackLabMark className="w-5 h-5" />
                  <HackLabWordmark className="h-2.5 w-auto" />
                </div>
                <div className="p-2 rounded-2xl bg-white/5 border border-white/10 inline-block">
                  {qrCanvasElement}
                </div>
                <div className="px-4 py-1.5 rounded-full bg-[#0066FF] text-white text-xs font-mono font-bold tracking-widest uppercase">
                  {frameLabel || 'SCAN • HACKLAB'}
                </div>
              </div>
            ) : frameStyle === 'terminal' ? (
              <div className="p-4 rounded-2xl bg-[#050507] border border-white/10 shadow-2xl space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-white/[0.07]">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-500/70" />
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500/70" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/70" />
                  </div>
                  <span className="text-[10px] font-mono text-zinc-400">hacklab://qr-utility</span>
                </div>
                <div className="flex justify-center">{qrCanvasElement}</div>
                <div className="text-center text-xs font-mono text-[#38BDF8] tracking-wider">
                  &gt; {frameLabel || 'SCAN • HACKLAB'}
                </div>
              </div>
            ) : frameStyle === 'badge' ? (
              <div className="p-4 rounded-2xl bg-[#0D1017] border border-white/10 text-center space-y-3">
                <div>{qrCanvasElement}</div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0066FF]/15 border border-[#0066FF]/40 text-[#38BDF8] text-[11px] font-mono tracking-widest uppercase">
                  <HackLabMark className="w-3.5 h-3.5" />
                  <span>{frameLabel || 'SCAN • HACKLAB'}</span>
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-2xl bg-[#050507] border border-white/10">{qrCanvasElement}</div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => downloadRaster('png')}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#0066FF] hover:bg-[#007AFF] text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Download PNG</span>
            </button>
            <button
              type="button"
              onClick={handleCopyQrImage}
              className="p-2.5 rounded-xl bg-[#050507] hover:bg-[#131823] border border-white/10 text-zinc-300 hover:text-white cursor-pointer"
              title="Copy QR image"
            >
              <Copy className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-zinc-500 font-mono">Also as</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => downloadRaster('jpeg')}
                className="px-2.5 py-1 rounded-lg bg-[#050507] hover:bg-[#131823] border border-white/10 font-mono text-[11px] text-zinc-300 cursor-pointer"
              >
                JPEG
              </button>
              <button
                type="button"
                onClick={() => downloadRaster('webp')}
                className="px-2.5 py-1 rounded-lg bg-[#050507] hover:bg-[#131823] border border-white/10 font-mono text-[11px] text-zinc-300 cursor-pointer"
              >
                WebP
              </button>
              <button
                type="button"
                onClick={handleDownloadSvg}
                className="px-2.5 py-1 rounded-lg bg-[#050507] hover:bg-[#131823] border border-white/10 font-mono text-[11px] text-[#38BDF8] cursor-pointer"
              >
                SVG
              </button>
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={handleSavePreset}
            className="w-full py-2.5 px-4 rounded-xl bg-[#0D1017] hover:bg-[#131823] border border-white/10 hover:border-[#0066FF]/40 text-zinc-200 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
          >
            <BookmarkPlus className="w-4 h-4 text-[#38BDF8]" />
            <span>{saving ? 'Saving...' : 'Save Preset to HackLab Library'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
