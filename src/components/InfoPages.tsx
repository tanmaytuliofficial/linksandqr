import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Mail, MapPin, ShieldCheck } from 'lucide-react';
import { HackLabMark } from './HackLabBrand';
import { HackLabFooter, type InfoRoute } from './HackLabFooter';

interface InfoPageProps {
  route: InfoRoute;
  onBack: () => void;
  onNavigateInfo: (route: InfoRoute) => void;
}

export const InfoPages: React.FC<InfoPageProps> = ({ route, onBack, onNavigateInfo }) => {
  const [contactSent, setContactSent] = useState(false);

  return (
    <div className="min-h-screen bg-[#050507] hacklab-grid-bg text-[#F4F4F5] flex flex-col">
      <header className="sticky top-0 z-40 glass-panel">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-300 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to HackLab Link &amp; QR</span>
          </button>
          <div className="flex items-center gap-2">
            <HackLabMark className="w-5 h-5" />
            <span className="text-xs font-mono text-zinc-400 uppercase tracking-widest">HackLab</span>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-12">
        {route === 'privacy' && (
          <article className="glass-card rounded-2xl p-6 sm:p-10 space-y-6">
            <div className="space-y-2 border-b border-white/[0.07] pb-6">
              <span className="text-[11px] font-mono uppercase tracking-widest text-[#38BDF8]">Legal</span>
              <h1 className="text-3xl font-extrabold text-white">Privacy Policy</h1>
              <p className="text-xs font-mono text-zinc-500">Effective Date: December 14, 2026</p>
            </div>

            <div className="space-y-5 text-sm text-zinc-300 leading-relaxed">
              <section className="space-y-2">
                <h2 className="text-base font-bold text-white">1. Information We Collect</h2>
                <p>
                  HackLab Link &amp; QR Utility can be used in Guest Mode without creating an account. If you choose to
                  register a standard account or sign in via HackLab SSO to save your link and QR history, we store your
                  name, email address, and the links, LinkHubs, and QR presets you create.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-bold text-white">2. Short Link Analytics</h2>
                <p>
                  When a visitor clicks a shortened link (<span className="font-mono text-zinc-200">/s/:code</span>), we
                  record basic aggregate click counts, HTTP referrer headers, and timestamp metadata to display redirect
                  telemetry to the link owner. We do not sell personal data to third parties.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-bold text-white">3. Advertising, Google AdSense &amp; Cookies</h2>
                <p>
                  Guest sessions and standard free accounts are ad-supported. Google, as a third-party vendor, uses
                  cookies (including the DoubleClick DART cookie) to serve ads on this site based on a user&apos;s
                  prior visits to this website or other websites on the Internet.
                </p>
                <p>
                  Users may opt out of personalized advertising by visiting{' '}
                  <a
                    href="https://adssettings.google.com"
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#38BDF8] underline"
                  >
                    Google Ads Settings
                  </a>{' '}
                  or{' '}
                  <a
                    href="https://www.aboutads.info/choices/"
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#38BDF8] underline"
                  >
                    aboutads.info
                  </a>
                  . Users who sign in via <strong className="text-white">HackLab SSO</strong> receive an ad-free
                  workspace.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-bold text-white">4. Data Retention &amp; Contact</h2>
                <p>
                  You may delete your short links, LinkHubs, or QR presets at any time from your workspace. For privacy
                  requests, contact <span className="text-[#38BDF8]">hello@hacklab.in</span>.
                </p>
              </section>
            </div>
          </article>
        )}

        {route === 'terms' && (
          <article className="glass-card rounded-2xl p-6 sm:p-10 space-y-6">
            <div className="space-y-2 border-b border-white/[0.07] pb-6">
              <span className="text-[11px] font-mono uppercase tracking-widest text-[#38BDF8]">Legal</span>
              <h1 className="text-3xl font-extrabold text-white">Terms of Service</h1>
              <p className="text-xs font-mono text-zinc-500">Effective Date: December 14, 2026</p>
            </div>

            <div className="space-y-5 text-sm text-zinc-300 leading-relaxed">
              <section className="space-y-2">
                <h2 className="text-base font-bold text-white">1. Acceptable Use</h2>
                <p>
                  By using HackLab Link &amp; QR Utility, you agree not to shorten URLs, build LinkHubs, or generate QR
                  codes that point to malware, phishing pages, illegal content, spam, or deceptive redirects. HackLab
                  reserves the right to disable any abusive short link or LinkHub without prior notice.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-bold text-white">2. Accounts, Guest Mode &amp; SSO</h2>
                <p>
                  Guest users may use the tools without registration, though persistent history is only available to
                  authenticated users. Accounts authenticated via HackLab SSO receive ad-free access to the workspace.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-bold text-white">3. Service Availability</h2>
                <p>
                  HackLab Link &amp; QR Utility is provided &ldquo;as is&rdquo; without warranties of uninterrupted
                  uptime. Always keep backups of critical destination URLs and exported QR assets.
                </p>
              </section>
            </div>
          </article>
        )}

        {route === 'about' && (
          <article className="glass-card rounded-2xl p-6 sm:p-10 space-y-6">
            <div className="space-y-2 border-b border-white/[0.07] pb-6">
              <span className="text-[11px] font-mono uppercase tracking-widest text-[#38BDF8]">About</span>
              <h1 className="text-3xl font-extrabold text-white">About HackLab Link &amp; QR</h1>
              <p className="text-sm text-zinc-400">Built by the HackLab engineering collective.</p>
            </div>

            <div className="space-y-5 text-sm text-zinc-300 leading-relaxed">
              <p>
                HackLab is an independent student-led collective of engineers, hackers, researchers, and founders
                building open developer tools, hackathon infrastructure, and AI systems.
              </p>
              <p>
                We built <strong className="text-white">HackLab Link &amp; QR Utility</strong> so builders, student
                chapters, and hackathon organizers can ship branded LinkHubs (<span className="font-mono">/h/slug</span>),
                fast 302 short links (<span className="font-mono">/s/code</span>), and print-ready vector QR codes in one
                unified workspace without paying for bloated link-in-bio SaaS subscriptions.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div className="p-4 rounded-xl bg-[#050507] border border-white/10">
                  <div className="text-xs font-mono text-[#38BDF8] uppercase">LinkHubs</div>
                  <div className="text-sm font-bold text-white mt-1">Custom /h/slug Pages</div>
                </div>
                <div className="p-4 rounded-xl bg-[#050507] border border-white/10">
                  <div className="text-xs font-mono text-[#38BDF8] uppercase">Shortener</div>
                  <div className="text-sm font-bold text-white mt-1">302 Redirects &amp; Logs</div>
                </div>
                <div className="p-4 rounded-xl bg-[#050507] border border-white/10">
                  <div className="text-xs font-mono text-[#38BDF8] uppercase">QR Studio</div>
                  <div className="text-sm font-bold text-white mt-1">PNG &amp; SVG Export</div>
                </div>
              </div>
            </div>
          </article>
        )}

        {route === 'contact' && (
          <article className="glass-card rounded-2xl p-6 sm:p-10 space-y-6">
            <div className="space-y-2 border-b border-white/[0.07] pb-6">
              <span className="text-[11px] font-mono uppercase tracking-widest text-[#38BDF8]">Support</span>
              <h1 className="text-3xl font-extrabold text-white">Contact HackLab</h1>
              <p className="text-sm text-zinc-400">
                Questions about LinkHubs, abuse reports, sponsorships, or HackLab SSO? Reach out below.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4 text-sm text-zinc-300">
                <div className="p-4 rounded-xl bg-[#050507] border border-white/10 flex items-start gap-3">
                  <Mail className="w-4 h-4 text-[#38BDF8] mt-0.5 shrink-0" />
                  <div>
                    <div className="font-semibold text-white">Email</div>
                    <div className="text-xs font-mono text-zinc-400 mt-0.5">hello@hacklab.in</div>
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-[#050507] border border-white/10 flex items-start gap-3">
                  <ShieldCheck className="w-4 h-4 text-[#38BDF8] mt-0.5 shrink-0" />
                  <div>
                    <div className="font-semibold text-white">Abuse &amp; Link Takedowns</div>
                    <div className="text-xs text-zinc-400 mt-0.5">Report suspicious /s/code links to safety@hacklab.in</div>
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-[#050507] border border-white/10 flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#38BDF8] mt-0.5 shrink-0" />
                  <div>
                    <div className="font-semibold text-white">Collective</div>
                    <div className="text-xs text-zinc-400 mt-0.5">HackLab Engineering Collective • India</div>
                  </div>
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setContactSent(true);
                }}
                className="space-y-3"
              >
                {contactSent ? (
                  <div className="p-6 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-2">
                    <CheckCircle2 className="w-6 h-6 text-emerald-400 mx-auto" />
                    <div className="text-sm font-bold text-white">Message received</div>
                    <p className="text-xs text-zinc-400">Our team will reply via email shortly.</p>
                  </div>
                ) : (
                  <>
                    <input
                      required
                      placeholder="Your Name"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#050507] border border-white/10 focus:border-[#0066FF] outline-none text-sm text-white"
                    />
                    <input
                      required
                      type="email"
                      placeholder="Your Email"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#050507] border border-white/10 focus:border-[#0066FF] outline-none text-sm text-white"
                    />
                    <textarea
                      required
                      rows={4}
                      placeholder="How can we help?"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#050507] border border-white/10 focus:border-[#0066FF] outline-none text-sm text-white resize-none"
                    />
                    <button
                      type="submit"
                      className="w-full py-2.5 rounded-xl bg-[#0066FF] hover:bg-[#007AFF] text-white text-xs font-semibold cursor-pointer"
                    >
                      Send Message
                    </button>
                  </>
                )}
              </form>
            </div>
          </article>
        )}
      </main>

      <HackLabFooter onNavigateInfo={onNavigateInfo} onNavigateHome={onBack} />
    </div>
  );
};
