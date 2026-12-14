export type AppTab = 'overview' | 'hubs' | 'shortener' | 'qr';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  authProvider: 'normal' | 'hacklab_sso';
  adFree: boolean;
}

export interface ShortLink {
  id: string;
  code: string;
  title: string;
  target_url: string;
  clicks: number;
  is_active: number;
  tags: string;
  created_at: string;
  updated_at: string;
}

export interface HubLink {
  id: string;
  hub_id: string;
  label: string;
  url: string;
  description: string;
  icon: string;
  sort_order: number;
  clicks: number;
  is_featured: number;
  is_active: number;
}

export type HubTheme = 'electric' | 'cyber' | 'obsidian' | 'minimal';

export interface LinkHub {
  id: string;
  slug: string;
  title: string;
  handle: string;
  bio: string;
  badge: string;
  theme: HubTheme;
  accent_color: string;
  avatar_text: string;
  is_published: number;
  views: number;
  created_at: string;
  updated_at: string;
  links: HubLink[];
}

export type QrPayloadType =
  | 'url'
  | 'text'
  | 'email'
  | 'sms'
  | 'phone'
  | 'whatsapp'
  | 'wifi'
  | 'vcard'
  | 'location'
  | 'calendar'
  | 'upi'
  | 'crypto';
export type QrFrameStyle = 'none' | 'badge' | 'card' | 'terminal';
export type QrErrorLevel = 'L' | 'M' | 'Q' | 'H';

export interface QrCodePreset {
  id: string;
  name: string;
  payload_type: QrPayloadType;
  payload_value: string;
  fg_color: string;
  bg_color: string;
  frame_style: QrFrameStyle;
  frame_label: string;
  include_logo: number;
  error_level: QrErrorLevel;
  created_at: string;
}

export interface OverviewStats {
  shortLinks: number;
  shortClicks: number;
  linkHubs: number;
  hubViews: number;
  hubClicks: number;
  savedQrs: number;
  recentClicks: Array<{
    id: string;
    referrer: string;
    clicked_at: string;
    code: string;
    title: string;
  }>;
}
