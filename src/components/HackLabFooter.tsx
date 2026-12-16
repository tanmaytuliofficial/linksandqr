import React from 'react';
import { Github, Linkedin, Instagram } from 'lucide-react';
import { HackLabMark } from './HackLabBrand';

export type InfoRoute = 'privacy' | 'terms' | 'about' | 'contact';

interface HackLabFooterProps {
  onNavigateInfo: (route: InfoRoute) => void;
  onNavigateHome: () => void;
  onNavigateTool?: (tab: 'hubs' | 'shortener' | 'qr') => void;
}

export const HackLabFooter: React.FC<HackLabFooterProps> = ({
  onNavigateInfo,
  onNavigateHome,
  onNavigateTool,
}) => {
  return (
    <footer className="border-t border-white/[0.06] bg-[#050507] pt-14 pb-10 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          {/* Left: Brand & Bio */}
          <div className="md:col-span-6 space-y-5">
            <button
              type="button"
              onClick={onNavigateHome}
              className="inline-flex items-center gap-3 text-left cursor-pointer group"
            >
              <HackLabMark className="w-8 h-8 transition-transform group-hover:scale-105" />
              <div className="flex flex-col">
                <span className="text-base font-extrabold tracking-tight text-white leading-none">
                  HackLab Link &amp; QR
                </span>
                <span className="text-[9px] font-mono tracking-[0.22em] text-zinc-400 uppercase mt-1.5">
                  LINKHUBS • SHORTENER • QR STUDIO
                </span>
              </div>
            </button>

            <p className="text-sm text-zinc-400 leading-relaxed max-w-md">
              HackLab Link &amp; QR is a fast, clean utility for building custom LinkHubs, instant short links, and
              custom PNG/SVG QR codes — built by the HackLab collective.
            </p>

            <div className="flex items-center gap-2.5">
              <a
                href="https://github.com/hacklab"
                target="_blank"
                rel="noreferrer"
                aria-label="HackLab GitHub"
                className="w-9 h-9 rounded-lg bg-[#0C0F16] hover:bg-[#131823] border border-white/10 flex items-center justify-center text-zinc-400 hover:text-white transition-colors"
              >
                <Github className="w-4 h-4" />
              </a>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noreferrer"
                aria-label="HackLab LinkedIn"
                className="w-9 h-9 rounded-lg bg-[#0C0F16] hover:bg-[#131823] border border-white/10 flex items-center justify-center text-zinc-400 hover:text-white transition-colors"
              >
                <Linkedin className="w-4 h-4" />
              </a>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                aria-label="HackLab Instagram"
                className="w-9 h-9 rounded-lg bg-[#0C0F16] hover:bg-[#131823] border border-white/10 flex items-center justify-center text-zinc-400 hover:text-white transition-colors"
              >
                <Instagram className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Right Columns */}
          <div className="md:col-span-6 grid grid-cols-2 gap-8 md:justify-items-end">
            <div className="space-y-3.5">
              <h4 className="text-[11px] font-mono uppercase tracking-[0.18em] text-zinc-500">Platform</h4>
              <ul className="space-y-2.5 text-sm text-zinc-400">
                <li>
                  <a
                    href="/about"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigateInfo('about');
                    }}
                    className="hover:text-white transition-colors"
                  >
                    About HackLab
                  </a>
                </li>
                {onNavigateTool && (
                  <>
                    <li>
                      <a
                        href="/linkhub"
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigateTool('hubs');
                        }}
                        className="hover:text-white transition-colors"
                      >
                        Free LinkHub Builder
                      </a>
                    </li>
                    <li>
                      <a
                        href="/link-shortener"
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigateTool('shortener');
                        }}
                        className="hover:text-white transition-colors"
                      >
                        Free Link Shortener
                      </a>
                    </li>
                    <li>
                      <a
                        href="/qr-generator"
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigateTool('qr');
                        }}
                        className="hover:text-white transition-colors"
                      >
                        Free QR Code Generator
                      </a>
                    </li>
                  </>
                )}
                <li>
                  <a
                    href="/contact"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigateInfo('contact');
                    }}
                    className="hover:text-white transition-colors"
                  >
                    Contact Us
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-3.5">
              <h4 className="text-[11px] font-mono uppercase tracking-[0.18em] text-zinc-500">Legal</h4>
              <ul className="space-y-2.5 text-sm text-zinc-400">
                <li>
                  <a
                    href="/privacy"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigateInfo('privacy');
                    }}
                    className="hover:text-white transition-colors"
                  >
                    Privacy Policy
                  </a>
                </li>
                <li>
                  <a
                    href="/terms"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigateInfo('terms');
                    }}
                    className="hover:text-white transition-colors"
                  >
                    Terms of Service
                  </a>
                </li>
                <li>
                  <a
                    href="https://hacklab-5tg.pages.dev"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-white transition-colors"
                  >
                    HackLab Main Site
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="pt-8 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
          <span>© 2026 HackLab Link &amp; QR. All rights reserved.</span>
          <span className="font-mono text-[11px]">Built by HackLab</span>
        </div>
      </div>
    </footer>
  );
};
