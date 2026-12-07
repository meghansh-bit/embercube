import React, { useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { EmberCubeLogo } from './EmberCubeLogo';
import { DiscordIcon } from './DiscordIcon';

export function Footer() {
  const { settings, navigate, pushToast } = useStore();
  const [copied, setCopied] = useState(false);

  const discordUrl = settings.discordUrl || 'https://discord.gg/a2uQ2fQeZd';

  const handleCopyIp = async () => {
    try {
      await navigator.clipboard.writeText(settings.serverIp);
      setCopied(true);
      pushToast(`Copied server IP: ${settings.serverIp}`, 'success');
      setTimeout(() => setCopied(false), 2200);
    } catch {
      pushToast(`Server IP: ${settings.serverIp}`, 'info');
    }
  };

  return (
    <footer className="bg-[#0B0D0F] border-t border-white/10 mt-20 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Branding + IP */}
          <div className="space-y-4">
            <EmberCubeLogo variant="footer" />
            <p className="text-sm text-[#A5ADB5] leading-relaxed">
              The official storefront for EmberCube Network. Instant automated in-game delivery for our flagship Lifesteal realm.
            </p>
            <div className="flex items-center gap-2 pt-1">
              <div className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#111519] border border-white/10 font-mono text-xs text-[#FFCA66] truncate">
                {settings.serverIp}
              </div>
              <button
                type="button"
                onClick={handleCopyIp}
                aria-label="Copy Server IP"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#151A1F] hover:bg-[#1E252C] border border-white/10 text-xs font-medium text-white transition-colors shrink-0 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#45C878]" />
                    <span className="text-[#45C878]">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[#F0A52B]" />
                    <span>Copy IP</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Store */}
          <div>
            <h3 className="font-display font-semibold text-white text-sm tracking-wide uppercase mb-4">
              Store
            </h3>
            <ul className="space-y-2.5 text-sm text-[#A5ADB5]">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/store/ranks')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Ranks
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/store/crates')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Crate Keys
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/bundles')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Bundle Offers
                </button>
              </li>
            </ul>
          </div>

          {/* Rules, Legal & Support */}
          <div>
            <h3 className="font-display font-semibold text-white text-sm tracking-wide uppercase mb-4">
              Rules &amp; Legal
            </h3>
            <ul className="space-y-2.5 text-sm text-[#A5ADB5]">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/rules')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Server Rules
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/terms')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Terms of Service
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/refunds')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Refund Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/privacy')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/faq')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  FAQ
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/support')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Open a Ticket
                </button>
              </li>
            </ul>
          </div>

          {/* Community & Payments */}
          <div className="space-y-4">
            <div>
              <h3 className="font-display font-semibold text-white text-sm tracking-wide uppercase mb-4">
                Community
              </h3>
              <a
                href={discordUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#5865F2] hover:bg-[#4752C4] border border-[#7289DA]/40 text-xs font-semibold text-white transition-colors mb-3 shadow-[0_4px_14px_rgba(88,101,242,0.28)]"
              >
                <DiscordIcon className="w-4 h-4 text-white" />
                <span>Join EmberCube Discord</span>
                <ExternalLink className="w-3.5 h-3.5 text-white/85" />
              </a>
              <ul className="space-y-2 text-sm text-[#A5ADB5]">
                <li>
                  <a
                    href={settings.youtubeUrl || 'https://youtube.com/@embercube'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-white transition-colors"
                  >
                    YouTube
                  </a>
                </li>
                <li>
                  <a
                    href={settings.twitterUrl || 'https://x.com/embercubemc'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-white transition-colors"
                  >
                    X (Twitter)
                  </a>
                </li>
              </ul>
            </div>

            {settings.paymentProviderConfigured &&
              settings.supportedPaymentMethods.length > 0 && (
                <div className="pt-4 border-t border-white/10">
                  <p className="text-xs text-[#A5ADB5] mb-1.5">
                    Verified Payment Methods ({settings.paymentProviderName})
                  </p>
                  <p className="text-xs font-mono text-white">
                    {settings.supportedPaymentMethods.join(' · ')}
                  </p>
                </div>
              )}
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#A5ADB5]">
          <p>
            EmberCube is not affiliated with, endorsed by, or associated with Mojang Studios or Microsoft. Minecraft is a trademark of Microsoft.
          </p>
          <div className="flex items-center gap-4 shrink-0">
            <a
              href="https://discord.gg/rybernt"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-semibold text-[#FFCA66] hover:text-[#F0A52B] transition-colors"
            >
              <span>Powered by RyberntCloud</span>
            </a>
            <span className="font-mono text-[#A5ADB5]">
              &copy; {new Date().getFullYear()} EmberCube Network
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
