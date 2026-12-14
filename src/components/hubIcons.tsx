import React from 'react';
import {
  Link2,
  Globe,
  Code2,
  Rocket,
  Sparkles,
  Radio,
  Wallet,
  Users,
  FileText,
  Terminal,
  Shield,
  Calendar,
} from 'lucide-react';

export const HUB_ICON_OPTIONS = [
  { id: 'link', label: 'Link' },
  { id: 'sparkles', label: 'Featured' },
  { id: 'globe', label: 'Website' },
  { id: 'code', label: 'GitHub / Code' },
  { id: 'rocket', label: 'Launch' },
  { id: 'radio', label: 'Radar / Live' },
  { id: 'wallet', label: 'Fintech' },
  { id: 'users', label: 'Community' },
  { id: 'file', label: 'Docs' },
  { id: 'terminal', label: 'CLI / Dev' },
  { id: 'shield', label: 'Security' },
  { id: 'calendar', label: 'Event' },
] as const;

export const HubLinkIcon: React.FC<{ icon: string; className?: string }> = ({
  icon,
  className = 'w-4 h-4',
}) => {
  switch (icon) {
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'globe':
      return <Globe className={className} />;
    case 'code':
      return <Code2 className={className} />;
    case 'rocket':
      return <Rocket className={className} />;
    case 'radio':
      return <Radio className={className} />;
    case 'wallet':
      return <Wallet className={className} />;
    case 'users':
      return <Users className={className} />;
    case 'file':
      return <FileText className={className} />;
    case 'terminal':
      return <Terminal className={className} />;
    case 'shield':
      return <Shield className={className} />;
    case 'calendar':
      return <Calendar className={className} />;
    default:
      return <Link2 className={className} />;
  }
};
