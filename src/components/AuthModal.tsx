import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import type { AuthUser } from '../types';
import { api, setAuthToken } from '../api';
import { HackLabMark, HackLabWordmark } from './HackLabBrand';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthSuccess: (user: AuthUser) => void;
  onStartSso: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ open, onClose, onAuthSuccess, onStartSso }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res =
        mode === 'register'
          ? await api.register({ name: name.trim(), email: email.trim(), password })
          : await api.login({ email: email.trim(), password });
      setAuthToken(res.token);
      onAuthSuccess(res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#050507] text-white grid grid-cols-1 lg:grid-cols-2 overflow-y-auto">
      {/* Left Brand Pane */}
      <div className="relative flex flex-col justify-between p-8 sm:p-12 border-b lg:border-b-0 lg:border-r border-white/[0.06] overflow-hidden min-h-[280px]">
        <div
          className="pointer-events-none absolute -top-24 left-1/4 w-[480px] h-[480px] rounded-full blur-[130px] opacity-25"
          style={{ backgroundColor: '#0066FF' }}
        />

        {/* Top Bar */}
        <div className="relative flex items-center justify-between gap-4">
          <div className="inline-flex items-center gap-3">
            <HackLabMark className="w-7 h-7" />
            <HackLabWordmark className="h-3 w-auto" />
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#0C0F16] hover:bg-[#131823] border border-white/10 text-xs font-medium text-zinc-300 hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Website</span>
          </button>
        </div>

        {/* Center Headline */}
        <div className="relative py-12 lg:py-0 max-w-lg space-y-3">
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.08] text-white">
            Share smarter with
            <span className="block italic bg-gradient-to-r from-[#0066FF] via-[#38BDF8] to-[#00A6FF] bg-clip-text text-transparent mt-1">
              HackLab Links &amp; QRs.
            </span>
          </h1>
          <p className="text-sm text-zinc-400">
            Save your LinkHubs, short redirects, and QR history across sessions.
          </p>
        </div>

        {/* Bottom Copyright */}
        <div className="relative text-xs text-zinc-500">
          © 2026 HackLab Link &amp; QR
        </div>
      </div>

      {/* Right Login Pane */}
      <div className="flex items-center justify-center p-6 sm:p-12 bg-[#06080D]">
        <div className="w-full max-w-sm space-y-6">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold tracking-tight text-white">
              {mode === 'login' ? 'Log into HackLab Link & QR' : 'Create Free Account'}
            </h2>
            <p className="text-xs text-zinc-400">
              {mode === 'login'
                ? 'Sign in to access your saved links, hubs, and QR presets.'
                : 'Normal accounts save history (ad-supported). Use HackLab SSO for ad-free.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <input
                required
                placeholder="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-[#0B0E16] border border-white/10 focus:border-[#0066FF] outline-none text-sm text-white placeholder:text-zinc-500"
              />
            )}

            <input
              required
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-[#0B0E16] border border-white/10 focus:border-[#0066FF] outline-none text-sm text-white placeholder:text-zinc-500"
            />

            <div className="relative">
              <input
                required
                type={showPass ? 'text' : 'password'}
                minLength={6}
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-4 pr-11 py-3 rounded-xl bg-[#0B0E16] border border-white/10 focus:border-[#0066FF] outline-none text-sm text-white placeholder:text-zinc-500"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? 'Hide password' : 'Show password'}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 cursor-pointer"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {error && <p className="text-xs text-red-400">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#0066FF] to-[#0088FF] hover:from-[#0073FF] hover:to-[#1A96FF] text-white text-sm font-semibold shadow-[0_0_28px_-6px_rgba(0,102,255,0.65)] transition-all cursor-pointer"
            >
              {loading ? 'Please wait...' : mode === 'login' ? 'Log in' : 'Create Account'}
            </button>
          </form>

          <div className="flex items-center gap-3 text-[10px] font-mono uppercase tracking-widest text-zinc-500">
            <span className="flex-1 h-px bg-white/[0.08]" />
            <span>or</span>
            <span className="flex-1 h-px bg-white/[0.08]" />
          </div>

          {/* Continue with HackLab (with Logo) */}
          <button
            type="button"
            onClick={onStartSso}
            className="w-full py-3 px-4 rounded-xl bg-[#0C0F16] hover:bg-[#131823] border border-white/10 hover:border-[#0066FF]/50 text-white text-sm font-semibold flex items-center justify-center gap-2.5 transition-all cursor-pointer"
          >
            <HackLabMark className="w-4 h-4" />
            <span>Continue with HackLab</span>
            <span className="ml-1 px-2 py-0.5 rounded-full text-[9px] font-mono uppercase tracking-wider bg-[#0066FF]/20 text-[#38BDF8] border border-[#0066FF]/35">
              Ad-Free
            </span>
          </button>

          <div className="flex items-center justify-between text-xs text-zinc-400 pt-1">
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'login' ? 'register' : 'login');
                setError(null);
              }}
              className="hover:text-white transition-colors cursor-pointer"
            >
              {mode === 'login' ? 'Need an account? Register' : 'Already have an account? Log in'}
            </button>
            <button type="button" onClick={onClose} className="hover:text-white transition-colors cursor-pointer">
              Continue as Guest
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
