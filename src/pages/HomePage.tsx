import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  Flame,
  Gavel,
  Globe,
  Scale,
  Shield,
  ShieldCheck,
  Swords,
  Zap,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useStore } from '../context/StoreContext';
import type { Product } from '../types/store';
import { EmberCubeLogo } from '../components/EmberCubeLogo';
import { EmberParticles } from '../components/EmberParticles';
import { DiscordIcon } from '../components/DiscordIcon';
import { FeaturedBundleSection } from '../components/FeaturedBundleSection';

interface HomePageProps {
  onSelectProduct?: (product: Product) => void;
}

function getEventRemaining(targetMs: number) {
  const diff = Math.max(0, targetMs - Date.now());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds };
}

export function HomePage(_props: HomePageProps) {
  const { settings, categories, bundles, navigate, pushToast } = useStore();
  const [ipCopied, setIpCopied] = useState(false);
  const [playerStatus, setPlayerStatus] = useState<{ online: number; max: number } | null>(null);
  const [playerStatusChecked, setPlayerStatusChecked] = useState(false);
  const prefersReduced = useReducedMotion();

  // Deterministic 14-day rolling event anchor anchored per UTC fortnight so countdown stays realistic & live
  const [eventTargetMs] = useState(() => {
    const cycleMs = 14 * 24 * 60 * 60 * 1000;
    const now = Date.now();
    return Math.ceil(now / cycleMs) * cycleMs;
  });
  const [countdown, setCountdown] = useState(() => getEventRemaining(eventTargetMs));

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdown(getEventRemaining(eventTargetMs));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [eventTargetMs]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const loadPlayerCount = async () => {
      try {
        const response = await fetch(`https://api.mcsrvstat.us/3/${encodeURIComponent(settings.serverIp)}`, { signal: controller.signal, cache: 'no-store' });
        if (!response.ok) throw new Error('Status unavailable');
        const data = await response.json();
        if (!active) return;
        setPlayerStatus(data.online && data.players ? { online: data.players.online, max: data.players.max } : null);
        setPlayerStatusChecked(true);
      } catch {
        if (active) setPlayerStatusChecked(true);
      }
    };
    void loadPlayerCount();
    const timer = window.setInterval(() => { void loadPlayerCount(); }, 60000);
    return () => { active = false; controller.abort(); window.clearInterval(timer); };
  }, [settings.serverIp]);

  const discordUrl = settings.discordUrl || 'https://discord.gg/a2uQ2fQeZd';
  const featuredBundle = bundles.find((b) => b.enabled && b.featured) || bundles[0];

  const handleCopyIp = async () => {
    try {
      await navigator.clipboard.writeText(settings.serverIp);
      setIpCopied(true);
      pushToast(`Copied IP ${settings.serverIp} — paste it in Minecraft Multiplayer!`, 'success');
      setTimeout(() => setIpCopied(false), 2500);
    } catch {
      pushToast(`Server IP: ${settings.serverIp}`, 'info');
    }
  };

  const highlights = [
    {
      icon: Zap,
      title: 'Instant Delivery',
      desc: 'Automated 1–5 min in-game dispatch',
    },
    {
      icon: Globe,
      title: 'Java & Bedrock',
      desc: 'Seamless crossplay on Lifesteal',
    },
    {
      icon: ShieldCheck,
      title: 'Verified INR Checkout',
      desc: 'Server-validated UPI verification',
    },
    {
      icon: Gavel,
      title: 'Fair Play Enforced',
      desc: 'Transparent rules & anti-cheat',
    },
  ];

  const pad2 = (n: number) => String(n).padStart(2, '0');

  return (
    <div className="ember-volcanic-canvas">
      {/* Slim optional Admin-configurable Promo Strip (<=40px) */}
      {settings.promoBannerEnabled && settings.promoBannerText && (
        <div className="bg-[#151A1F] border-b border-[#F0A52B]/25 px-4 py-2 text-center text-xs text-[#FFCA66] font-medium">
          {settings.promoBannerText}
        </div>
      )}

      {/* 1. CINEMATIC HERO SECTION */}
      <section className="relative overflow-hidden border-b border-white/10 bg-[#0B0D0F] ember-grid-bg">
        {/* Ambient rising voxel ember sparks */}
        <EmberParticles count={8} />

        {/* Ambient volcanic glow */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse 75% 60% at 72% 45%, rgba(240, 165, 43, 0.16) 0%, rgba(11, 13, 15, 0) 70%)',
          }}
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Left Copy & CTAs */}
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 flex flex-col justify-center space-y-6"
            >
              <div>
                <EmberCubeLogo variant="horizontal" />
              </div>

              <h1
                className="font-calligraphy text-5xl sm:text-6xl lg:text-[68px] font-semibold italic tracking-wide text-white leading-[0.98]"
                style={{ textWrap: 'balance' }}
              >
                {settings.heroHeading}
              </h1>

              <p className="text-base sm:text-lg text-[#A5ADB5] max-w-xl leading-relaxed">
                {settings.heroSubheading}
              </p>

              {/* Primary CTAs */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <motion.button
                  type="button"
                  whileHover={prefersReduced ? undefined : { y: -1 }}
                  whileTap={prefersReduced ? undefined : { scale: 0.98 }}
                  onClick={() => navigate('/store/ranks')}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#F0A52B] hover:bg-[#FFCA66] text-[#0B0D0F] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap shadow-[0_8px_24px_rgba(240,165,43,0.22)]"
                >
                  <span>Explore Store</span>
                  <ArrowRight className="w-4 h-4" />
                </motion.button>

                <motion.a
                  href={discordUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  whileHover={prefersReduced ? undefined : { y: -1 }}
                  whileTap={prefersReduced ? undefined : { scale: 0.98 }}
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-[#5865F2] hover:bg-[#4752C4] border border-[#7289DA]/40 text-white font-semibold text-sm transition-colors whitespace-nowrap shadow-[0_6px_18px_rgba(88,101,242,0.3)]"
                >
                  <DiscordIcon className="w-4 h-4 text-white" />
                  <span>Join Discord</span>
                </motion.a>
              </div>

              {/* Server IP Copy Box */}
              <div className="pt-1">
                <div className="inline-flex flex-wrap items-center gap-3 p-2 pl-4 rounded-xl bg-[#111519]/95 border border-white/10">
                  <div className="flex items-center gap-2.5">
                    <span className="text-xs text-[#A5ADB5] font-medium">Server IP</span>
                    <span className="font-mono text-sm font-semibold text-[#FFCA66] select-all">
                      {settings.serverIp}
                    </span>
                  </div>
                  <motion.button
                    type="button"
                    whileTap={prefersReduced ? undefined : { scale: 0.95 }}
                    onClick={handleCopyIp}
                    aria-label="Copy EmberCube Server IP"
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 cursor-pointer ${
                      ipCopied
                        ? 'bg-[#45C878]/15 border border-[#45C878]/50 text-[#45C878]'
                        : 'bg-[#151A1F] hover:bg-[#1E252D] border border-white/10 text-white'
                    }`}
                  >
                    {ipCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#45C878]" />
                        <span>IP Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-[#F0A52B]" />
                        <span>Copy IP</span>
                      </>
                    )}
                  </motion.button>
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#0B0D0F] px-2.5 py-1.5 text-xs font-semibold text-[#A5ADB5]" aria-live="polite">
                    <span className={playerStatus ? 'h-2 w-2 rounded-full bg-[#45C878]' : 'h-2 w-2 rounded-full bg-[#69737D]'} />
                    {playerStatus ? <><strong className="text-white tabular-nums">{playerStatus.online}</strong> / {playerStatus.max} online</> : playerStatusChecked ? 'Server offline' : 'Checking players…'}
                  </span>
                </div>
              </div>
            </motion.div>

            {/* Right Cinematic 3D Ember Cube Artwork */}
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1], delay: 0.05 }}
              className="lg:col-span-6 flex items-stretch"
            >
              <div className="group relative w-full min-h-[280px] sm:min-h-[360px] rounded-2xl overflow-hidden border border-white/15 bg-[#111519] shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
                <img
                  fetchPriority="high"
                  decoding="async"
                  src="/src/assets/images/hero_ember_cube_1796544504863.jpg"
                  alt="EmberCube molten obsidian cube floating in volcanic Minecraft cavern"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D0F]/85 via-transparent to-[#0B0D0F]/20 pointer-events-none" />
                <div className="absolute bottom-4 left-5 right-5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 text-xs">
                  <span className="font-medium text-white/90">
                    Java &amp; Bedrock Crossplay · INR (₹)
                  </span>
                  <span className="font-mono text-[#FFCA66]">
                    Flagship Lifesteal Realm
                  </span>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* TRUST & NETWORK GUARANTEES STRIP */}
      <section className="border-b border-white/10 bg-[#111519]/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {highlights.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[#151A1F] border border-white/10 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4 text-[#F0A52B]" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white leading-tight">
                      {item.title}
                    </p>
                    <p className="text-xs text-[#A5ADB5] mt-0.5">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2. STORE CATEGORIES (STRICTLY ONLY TWO: RANKS & CRATE KEYS) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-medium text-[#F0A52B] uppercase tracking-wider mb-1.5">
              Official Catalog
            </p>
            <h2 className="font-display text-3xl font-bold text-white">
              Store Categories
            </h2>
          </div>
          <p className="text-sm text-[#A5ADB5] max-w-md">
            Choose between Lifetime or 30-day Lifesteal Ranks and instant-open Crate Keys.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {categories.map((cat) => {
            const targetPath = cat.slug === 'ranks' ? '/store/ranks' : '/store/crates';
            return (
              <motion.button
                key={cat.id}
                type="button"
                whileHover={prefersReduced ? undefined : { y: -4 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                onClick={() => navigate(targetPath)}
                className="group ember-card-sheen text-left rounded-2xl bg-[#151A1F] border border-white/10 hover:border-[#F0A52B]/60 overflow-hidden transition-colors duration-200 shadow-[0_14px_34px_rgba(0,0,0,0.4)] cursor-pointer flex flex-col"
              >
                <div className="relative w-full aspect-[16/10] bg-[#0B0D0F] overflow-hidden">
                  <img
                    loading="lazy"
                    decoding="async"
                    src={cat.artworkUrl}
                    alt={`${cat.name} 3D Minecraft artwork`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#151A1F] via-transparent to-transparent opacity-80" />
                </div>

                <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="font-display text-2xl font-bold text-white group-hover:text-[#FFCA66] transition-colors">
                        {cat.name}
                      </h3>
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F0A52B]">
                        Browse {cat.name}
                        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                      </span>
                    </div>
                    <p className="text-sm text-[#A5ADB5] mt-2 leading-relaxed">
                      {cat.description}
                    </p>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* 3. SERVER EVENT DURATION & MAIN SERVER BUNDLE (NO INDIVIDUAL RANKS ON HOME) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 space-y-6">
        {/* Event Duration Banner */}
        <div className="rounded-2xl bg-[#111519] border border-[#F0A52B]/30 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 shadow-[0_14px_36px_rgba(0,0,0,0.45)]">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-[#151A1F] border border-[#F0A52B]/40 flex items-center justify-center shrink-0">
              <svg viewBox="0 0 32 32" className="h-6 w-6" role="img" aria-label="Minecraft clock" shapeRendering="crispEdges">
                <rect x="7" y="2" width="18" height="2" fill="#8B5A2B" />
                <rect x="4" y="4" width="24" height="2" fill="#D69A42" />
                <rect x="2" y="7" width="2" height="18" fill="#8B5A2B" />
                <rect x="4" y="6" width="24" height="20" fill="#F0C36A" />
                <rect x="6" y="8" width="20" height="16" fill="#FFF0B5" />
                <rect x="7" y="10" width="18" height="12" fill="#D89B43" />
                <rect x="9" y="11" width="14" height="10" fill="#F7D987" />
                <rect x="15" y="12" width="2" height="6" fill="#55351D" />
                <rect x="16" y="16" width="5" height="2" fill="#55351D" />
                <rect x="4" y="26" width="24" height="2" fill="#8B5A2B" />
                <rect x="7" y="28" width="18" height="2" fill="#D69A42" />
              </svg>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F0A52B]">
                <Flame className="w-3.5 h-3.5" />
                <span>Lifesteal Season Event Duration</span>
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white mt-0.5">
                Molten Launch Event · Main Bundle Window
              </h2>
              <p className="text-xs sm:text-sm text-[#A5ADB5] mt-0.5">
                Claim seasonal bundle savings before the event vault rotates out.
              </p>
            </div>
          </div>

          <div
            aria-label="Event duration remaining"
            className="grid grid-cols-4 gap-2 sm:gap-3 shrink-0"
          >
            {[
              { label: 'Days', value: pad2(countdown.days) },
              { label: 'Hours', value: pad2(countdown.hours) },
              { label: 'Mins', value: pad2(countdown.minutes) },
              { label: 'Secs', value: pad2(countdown.seconds) },
            ].map((unit) => (
              <div
                key={unit.label}
                className="min-w-[64px] sm:min-w-[74px] px-3 py-2.5 rounded-xl bg-[#0B0D0F] border border-white/10 text-center"
              >
                <div className="font-mono text-xl sm:text-2xl font-bold text-[#FFCA66] tabular-nums leading-none">
                  {unit.value}
                </div>
                <div className="text-[10px] uppercase tracking-wider text-[#A5ADB5] mt-1 font-medium">
                  {unit.label}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Main Server Bundle */}
        {featuredBundle && <FeaturedBundleSection />}
      </section>

      {/* 4. COMMUNITY, RULES & SUPPORT HUB */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Discord & Network Rules Card */}
          <div className="rounded-2xl bg-[#111519] border border-white/10 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-xl bg-[#5865F2]/15 border border-[#5865F2]/40 flex items-center justify-center shrink-0">
                <DiscordIcon className="w-5 h-5 text-[#7289DA]" />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-white">
                  Join the EmberCube Discord &amp; Review Rules
                </h3>
                <p className="text-sm text-[#A5ADB5] mt-1 leading-relaxed">
                  Get seasonal Lifesteal announcements, giveaways, ban appeals, and read our fair-play Rules &amp; Terms of Service before competing.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <a
                href={discordUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#5865F2] hover:bg-[#4752C4] border border-[#7289DA]/40 text-white text-sm font-semibold transition-colors whitespace-nowrap shadow-[0_4px_14px_rgba(88,101,242,0.28)]"
              >
                <DiscordIcon className="w-4 h-4 text-white" />
                <span>Join Discord Server</span>
                <ExternalLink className="w-3.5 h-3.5 text-white/85" />
              </a>
              <button
                type="button"
                onClick={() => navigate('/rules')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#151A1F] hover:bg-[#1E252D] border border-white/15 text-sm font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <Gavel className="w-4 h-4 text-[#F0A52B]" />
                <span>Server Rules</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/terms')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#151A1F] hover:bg-[#1E252D] border border-white/15 text-sm font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <Scale className="w-4 h-4 text-[#F0A52B]" />
                <span>Terms of Service</span>
              </button>
            </div>
          </div>

          {/* Support Center Card */}
          <div className="rounded-2xl bg-[#111519] border border-white/10 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-xl bg-[#151A1F] border border-white/10 flex items-center justify-center shrink-0">
                <Shield className="w-5 h-5 text-[#F0A52B]" />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-white">
                  Need help with a rank or crate order?
                </h3>
                <p className="text-sm text-[#A5ADB5] mt-1 leading-relaxed">
                  Open a private support ticket with your Order ID and Minecraft username to reach EmberCube billing and technical staff directly.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/support')}
                className="px-5 py-2.5 rounded-xl bg-[#151A1F] hover:bg-[#1E252D] border border-white/15 text-sm font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                Visit Support Center
              </button>
              <button
                type="button"
                onClick={() => navigate('/faq')}
                className="px-4 py-2.5 rounded-xl bg-[#0B0D0F] hover:bg-[#151A1F] border border-white/10 text-sm font-medium text-[#A5ADB5] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                Read Store FAQ
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
