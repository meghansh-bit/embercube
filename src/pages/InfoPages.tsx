import React from 'react';
import {
  Ban,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  Gavel,
  HelpCircle,
  LifeBuoy,
  Lock,
  RefreshCw,
  Scale,
  ShieldAlert,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useStore } from '../context/StoreContext';
import { DiscordIcon } from '../components/DiscordIcon';

export type InfoPageType = 'rules' | 'terms' | 'privacy' | 'refunds' | 'faq';

interface PolicyArticle {
  code: string;
  heading: string;
  body: string;
  bullets?: string[];
  callout?: {
    title: string;
    items: string[];
    tone: 'allowed' | 'prohibited' | 'info';
  };
}

interface PolicyDocument {
  id: InfoPageType;
  navLabel: string;
  path: string;
  badge: string;
  title: string;
  subtitle: string;
  lastUpdated: string;
  icon: React.ComponentType<{ className?: string }>;
  articles: PolicyArticle[];
}

export function InfoPage({ page }: { page: InfoPageType }) {
  const { settings, navigate } = useStore();
  const prefersReduced = useReducedMotion();
  const discordUrl = settings.discordUrl || 'https://discord.gg/a2uQ2fQeZd';

  const documents: Record<InfoPageType, PolicyDocument> = {
    rules: {
      id: 'rules',
      navLabel: 'Server Rules',
      path: '/rules',
      badge: 'EmberCube Network Governance',
      title: 'Official Server Rules',
      subtitle:
        'Fair play, respectful conduct, and realm integrity standards across all EmberCube Java & Bedrock realms.',
      lastUpdated: 'December 2026',
      icon: Gavel,
      articles: [
        {
          code: '1.1',
          heading: 'Unfair Gameplay Advantages & Prohibited Modifications',
          body: 'Every player on EmberCube competes on equal footing. Using any third-party client, modification, macro, script, or external software that provides combat, movement, rendering, or automation advantages is strictly prohibited and triggers automated anti-cheat and staff enforcement.',
          callout: {
            title: 'Prohibited vs. Permitted Client Modifications',
            tone: 'prohibited',
            items: [
              'Strictly Prohibited: Hacked clients (Meteor, Wurst, Aristois, LiquidBounce), KillAura, Reach, Velocity/Anti-Knockback, AimAssist, TriggerBot, Auto-Clicker (>15 CPS / software clicking), Fly, Speed, Timer, Blink, X-Ray textures or mods, ChestESP, Freecam base-finding, Baritone, and packet-delay exploits.',
              'Permitted Quality-of-Life Mods: Performance mods (OptiFine, Sodium, Lithium, Iris), cosmetic shaders, Fullbright, Armor/Potion Status HUDs, ToggleSprint/ToggleSneak (vanilla behavior only), and ReplayMod (with entity radar disabled).',
            ],
          },
        },
        {
          code: '1.2',
          heading: 'Community Conduct, Chat Etiquette & Respect',
          body: 'Maintain a welcoming environment in global chat, private messages, party chat, signs, item renames, and Discord channels.',
          bullets: [
            'Zero tolerance for hate speech, slurs, discrimination, harassment, death threats, or targeted bullying.',
            'Sharing personal data (doxxing), IP addresses, private photos, or threatening DDoS/swatting results in an immediate permanent network blacklist.',
            'Avoid excessive spam, all-caps flooding, character repetition, chat bypasses, or intentionally provoking staff and players.',
            'Offensive player skins, capes, usernames, guild tags, or builds are subject to immediate removal and account suspension.',
          ],
        },
        {
          code: '1.3',
          heading: 'Advertising, Phishing & Real-Money Trading (RMT)',
          body: 'Protecting EmberCube players from scams, account theft, and external solicitation is a core network priority.',
          bullets: [
            'Do not advertise external Minecraft server IPs, Discord invite links (unless authorized by staff), or unapproved third-party stores.',
            'Real-Money Trading (buying or selling ranks, crate keys, coins, spawners, hearts, or accounts for UPI/INR/crypto/gift cards outside the official store) is strictly forbidden.',
            'Posting malicious links, session-stealer mods, or phishing forms results in permanent IP/account termination.',
          ],
        },
        {
          code: '1.4',
          heading: 'Bug Exploits, Duplication & Realm Integrity',
          body: 'Intentional exploitation of server mechanics, plugin bugs, or economy glitches undermines the entire network.',
          bullets: [
            'Any duplication glitch, economy exploit, or permission bug must be reported immediately via our Discord ticket system or Support Center—never abused or shared.',
            'Lag machines, excessive redstone clocks, chunk-loading crashes, and deliberate TPS degradation carry permanent bans.',
            'Realm Guidelines: Lifesteal permits tactical PvP and raiding within arena and wilderness rules; griefing spawn safezones or violating raid limits is prohibited.',
          ],
        },
        {
          code: '1.5',
          heading: 'Punishments, Evidence & Ban Appeals',
          body: 'Punishments scale based on severity and prior account history (Warning → Mute → Temporary Ban → Permanent Ban / Blacklist). Store rank ownership never exempts an account from server rules.',
          callout: {
            title: 'Appealing a Mute or Ban',
            tone: 'info',
            items: [
              'If you believe a punishment was issued in error, join the official EmberCube Discord and open a Ban Appeal ticket within 14 days.',
              'Ban evasion using alternate accounts automatically extends the original suspension across all linked accounts.',
            ],
          },
        },
      ],
    },
    terms: {
      id: 'terms',
      navLabel: 'Terms of Service',
      path: '/terms',
      badge: 'Legal Agreement',
      title: 'Terms of Service',
      subtitle:
        'Binding terms governing access to EmberCube Network and purchases made on the official EmberCube Store.',
      lastUpdated: 'December 2026',
      icon: Scale,
      articles: [
        {
          code: '2.1',
          heading: 'Acceptance of Terms & Eligibility',
          body: 'By accessing EmberCube.rybernt.net or completing any purchase on the EmberCube Store, you agree to comply with these Terms of Service and our Official Server Rules. If you are under 18 years of age (or the age of majority in your jurisdiction), you confirm that you have obtained permission from a parent or legal guardian to complete purchases.',
        },
        {
          code: '2.2',
          heading: 'Nature of Virtual Digital Goods',
          body: 'All Ranks, Crate Keys, and Bundle Offers sold on EmberCube Store are intangible, virtual digital licenses valid exclusively within the EmberCube Minecraft network.',
          bullets: [
            'Virtual items hold no real-world monetary value and cannot be redeemed, exchanged, or cashed out for INR or any fiat/crypto currency.',
            'Purchases are bound to the specified Minecraft Java or Bedrock username entered at checkout and are non-transferable between players.',
            'Rank perks, crate drop tables, kits, and seasonal cosmetics may be rebalanced periodically to maintain competitive fairness.',
          ],
        },
        {
          code: '2.3',
          heading: 'INR Pricing, Checkout Accuracy & Delivery',
          body: 'All storefront prices are displayed and billed in Indian Rupees (INR ₹). Order totals are calculated and verified strictly on our servers before gateway authorization.',
          bullets: [
            'Players are solely responsible for verifying exact Minecraft username spelling and edition (Java vs. Bedrock) before submitting checkout.',
            'Verified orders are queued automatically for in-game delivery within 1–5 minutes. If you do not receive items within 15 minutes, open a Rank Not Received ticket with your Order ID.',
          ],
        },
        {
          code: '2.4',
          heading: 'Zero-Tolerance Chargeback & Payment Fraud Policy',
          body: 'Because digital items are delivered electronically and immediately, filing an unauthorized payment dispute, UPI reversal, or bank chargeback constitutes a breach of contract.',
          callout: {
            title: 'Chargeback Enforcement',
            tone: 'prohibited',
            items: [
              'Any order disputed via chargeback or payment reversal results in immediate revocation of purchased perks and a permanent EmberCube Network & Store blacklist.',
              'Always contact EmberCube Support or Discord staff first to resolve billing mistakes or duplicate charges cleanly.',
            ],
          },
        },
        {
          code: '2.5',
          heading: 'Network Availability, Seasonal Resets & Rule Enforcement',
          body: 'EmberCube strives for 99.9% uptime across our Lifesteal realm, though scheduled maintenance or seasonal resets may occur.',
          bullets: [
            'Seasonal resets apply to realm progression (inventories, bases, balances, and seasonal keys). Lifetime Rank entitlements persist across resets unless explicitly stated as seasonal.',
            'Accounts suspended or permanently banned for violating Server Rules forfeit access to purchased ranks and items without refund eligibility.',
          ],
        },
        {
          code: '2.6',
          heading: 'Mojang & Microsoft Non-Affiliation Disclaimer',
          body: 'EmberCube is an independent Minecraft server network and is not affiliated with, endorsed by, or associated with Mojang AB or Microsoft Corporation. Minecraft is a registered trademark of Microsoft Corporation.',
        },
      ],
    },
    privacy: {
      id: 'privacy',
      navLabel: 'Privacy Policy',
      path: '/privacy',
      badge: 'Data Protection',
      title: 'Privacy Policy',
      subtitle:
        'How EmberCube collects, protects, and limits player account, payment verification, and support data.',
      lastUpdated: 'December 2026',
      icon: Lock,
      articles: [
        {
          code: '3.1',
          heading: 'Information We Collect',
          body: 'We minimize data collection strictly to what is required for order fulfillment, invoice verification, and account support:',
          bullets: [
            'Account & Order Details: Email address, Minecraft username, Java/Bedrock edition, purchased item snapshots, and INR invoice totals.',
            'Support Correspondence: Ticket messages and optional screenshots you attach when contacting EmberCube staff.',
            'Security Metadata: Encrypted session signatures and server-side webhook transaction IDs for fraud prevention.',
          ],
        },
        {
          code: '3.2',
          heading: 'Payment Security & Third-Party Gateways',
          body: 'EmberCube never stores raw debit/credit card numbers, CVV codes, or UPI PINs on our servers. All payment credentials are handled directly by the configured payment processor and verified server-to-server via cryptographic webhook signatures.',
        },
        {
          code: '3.3',
          heading: 'Data Retention & Deletion Requests',
          body: 'Order and invoice records are retained to maintain Lifetime Rank entitlements and prevent fraudulent chargebacks. You may request account profile updates or data inquiries at any time via a Support Ticket.',
        },
      ],
    },
    refunds: {
      id: 'refunds',
      navLabel: 'Refund Policy',
      path: '/refunds',
      badge: 'Billing & Disputes',
      title: 'Refund & Cancellation Policy',
      subtitle:
        'Clear guidelines covering digital item fulfillment, duplicate billing resolution, and non-refundable cases.',
      lastUpdated: 'December 2026',
      icon: RefreshCw,
      articles: [
        {
          code: '4.1',
          heading: 'Digital Goods Non-Refundable Standard',
          body: 'Because EmberCube Ranks, Crate Keys, and Bundle Offers are virtual digital items activated immediately on your Minecraft account upon payment verification, completed and delivered orders are generally final and non-refundable.',
        },
        {
          code: '4.2',
          heading: 'Eligible Refund or Credit Exceptions',
          body: 'We review billing issues fairly through our Support Center when verified evidence is provided:',
          bullets: [
            'Verified duplicate payment for the same order caused by a payment gateway timeout.',
            'Verified payment where items could not be delivered due to a confirmed technical failure on EmberCube servers.',
            'Incorrect username typos reported within 24 hours prior to crate key redemption or rank kit usage.',
          ],
        },
        {
          code: '4.3',
          heading: 'Ineligible Circumstances',
          body: 'Refunds are not granted for player bans resulting from Server Rule violations, loss of interest in a gamemode, accidental crate drops, or missed seasonal progression.',
        },
      ],
    },
    faq: {
      id: 'faq',
      navLabel: 'Store FAQ',
      path: '/faq',
      badge: 'Player Help',
      title: 'Frequently Asked Questions',
      subtitle:
        'Answers on joining EmberCube, automated rank delivery, crate key usage, and INR checkout.',
      lastUpdated: 'December 2026',
      icon: HelpCircle,
      articles: [
        {
          code: '5.1',
          heading: `How do I join ${settings.serverName}?`,
          body: `Launch Minecraft Java or Bedrock Edition and add server address ${settings.serverIp} in your Multiplayer server list. Both editions share seamless crossplay access.`,
        },
        {
          code: '5.2',
          heading: 'How long does rank or crate key delivery take?',
          body: 'Once our server confirms payment verification from the payment provider, ranks and crate keys are queued automatically and arrive in-game within 1–5 minutes. Use /warp crates to redeem keys.',
        },
        {
          code: '5.3',
          heading: 'What if I typed the wrong Minecraft username or changed my name?',
          body: 'If you have an EmberCube Store account, you can update your linked username inside Account Settings for future orders. For an existing order sent to a mistyped name, open a Support Ticket right away with your Order ID.',
        },
        {
          code: '5.4',
          heading: 'Where can I get fast live help or appeal a punishment?',
          body: 'Join our official Discord community for live announcements, realm updates, and ticket support, or submit a private web ticket directly in the Support Center.',
        },
      ],
    },
  };

  const doc = documents[page];
  const DocIcon = doc.icon;

  const navOrder: InfoPageType[] = ['rules', 'terms', 'refunds', 'privacy', 'faq'];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      {/* Top Authority Banner */}
      <div className="rounded-2xl bg-[#111519] border border-white/10 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#F0A52B] uppercase tracking-wider">
            <DocIcon className="w-4 h-4" />
            <span>{doc.badge}</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            {doc.title}
          </h1>
          <p className="text-sm text-[#A5ADB5] max-w-2xl leading-relaxed">
            {doc.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="px-3.5 py-2 rounded-xl bg-[#0B0D0F] border border-white/10 text-xs text-[#A5ADB5]">
            Updated <span className="text-white font-semibold">{doc.lastUpdated}</span>
          </div>
          <a
            href={discordUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#5865F2] hover:bg-[#4752C4] border border-[#7983F5]/50 text-xs font-semibold text-white shadow-[0_6px_18px_rgba(88,101,242,0.28)] transition-colors whitespace-nowrap"
          >
            <DiscordIcon className="w-4 h-4 text-white" />
            <span>Join Discord</span>
            <ExternalLink className="w-3.5 h-3.5 text-white/80" />
          </a>
        </div>
      </div>

      {/* Main Split Portal (inpvp.net-style sidebar + structured articles) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar Navigation */}
        <aside className="lg:col-span-3 space-y-4 lg:sticky lg:top-24">
          <nav
            aria-label="Policy and rules sections"
            className="rounded-2xl bg-[#111519] border border-white/10 p-2.5 flex lg:flex-col gap-1.5 overflow-x-auto"
          >
            {navOrder.map((key) => {
              const item = documents[key];
              const ItemIcon = item.icon;
              const active = key === page;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => navigate(item.path)}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer text-left ${
                    active
                      ? 'bg-[#F0A52B] text-[#0B0D0F]'
                      : 'text-[#A5ADB5] hover:text-white hover:bg-[#151A1F]'
                  }`}
                >
                  <ItemIcon
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-[#0B0D0F]' : 'text-[#F0A52B]'
                    }`}
                  />
                  <span>{item.navLabel}</span>
                </button>
              );
            })}
          </nav>

          {/* Quick Appeals & Billing Help Box */}
          <div className="hidden lg:block rounded-2xl bg-[#151A1F] border border-white/10 p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#FFCA66] uppercase tracking-wider">
              <FileCheck2 className="w-4 h-4" />
              <span>Need Staff Assistance?</span>
            </div>
            <p className="text-xs text-[#A5ADB5] leading-relaxed">
              Submit billing questions via the Support Center or open a ban appeal directly inside our official Discord.
            </p>
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => navigate('/support')}
                className="w-full py-2.5 px-3 rounded-xl bg-[#0B0D0F] hover:bg-[#111519] border border-white/10 text-xs font-semibold text-white inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <LifeBuoy className="w-3.5 h-3.5 text-[#F0A52B]" />
                <span>Support Center</span>
              </button>
              <a
                href={discordUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 px-3 rounded-xl bg-[#5865F2] hover:bg-[#4752C4] border border-[#7983F5]/40 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 shadow-[0_6px_18px_rgba(88,101,242,0.25)] transition-colors"
              >
                <DiscordIcon className="w-3.5 h-3.5 text-white" />
                <span>Discord Appeals</span>
              </a>
            </div>
          </div>
        </aside>

        {/* Policy Articles */}
        <motion.div
          key={page}
          initial={prefersReduced ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-9 space-y-5"
        >
          {doc.articles.map((article) => (
            <section
              key={article.code}
              className="rounded-2xl bg-[#111519] border border-white/10 p-6 sm:p-7 space-y-4 hover:border-white/15 transition-colors"
            >
              <div className="flex items-start gap-3.5">
                <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-[#151A1F] border border-[#F0A52B]/35 text-[#FFCA66] shrink-0 mt-0.5 tabular-nums">
                  § {article.code}
                </span>
                <h2 className="font-display text-lg sm:text-xl font-bold text-white leading-snug">
                  {article.heading}
                </h2>
              </div>

              <p className="text-sm text-[#A5ADB5] leading-relaxed">
                {article.body}
              </p>

              {article.bullets && article.bullets.length > 0 && (
                <ul className="space-y-2.5 pt-1">
                  {article.bullets.map((bullet, bIdx) => (
                    <li
                      key={bIdx}
                      className="flex items-start gap-2.5 text-sm text-white/90 leading-relaxed"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#F0A52B] shrink-0 mt-0.5" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              )}

              {article.callout && (
                <div
                  className={`rounded-xl p-4 sm:p-5 border space-y-2.5 ${
                    article.callout.tone === 'prohibited'
                      ? 'bg-[#181214] border-[#EF5350]/30'
                      : 'bg-[#151A1F] border-[#F0A52B]/30'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider">
                    {article.callout.tone === 'prohibited' ? (
                      <>
                        <Ban className="w-4 h-4 text-[#EF5350]" />
                        <span className="text-[#EF5350]">{article.callout.title}</span>
                      </>
                    ) : (
                      <>
                        <ShieldAlert className="w-4 h-4 text-[#FFCA66]" />
                        <span className="text-[#FFCA66]">{article.callout.title}</span>
                      </>
                    )}
                  </div>
                  <div className="space-y-2">
                    {article.callout.items.map((item, cIdx) => (
                      <p key={cIdx} className="text-xs sm:text-sm text-white/90 leading-relaxed">
                        {item}
                      </p>
                    ))}
                  </div>
                </div>
              )}
            </section>
          ))}

          {/* Bottom CTA */}
          <div className="rounded-2xl bg-[#151A1F] border border-white/10 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-bold text-white">
                Questions about EmberCube Rules or Store Policies?
              </h3>
              <p className="text-xs text-[#A5ADB5] mt-1">
                Reach our team through a private web support ticket or our official Discord server.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <a
                href={discordUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#5865F2] hover:bg-[#4752C4] border border-[#7983F5]/40 text-xs font-semibold text-white shadow-[0_6px_18px_rgba(88,101,242,0.25)] transition-colors whitespace-nowrap"
              >
                <DiscordIcon className="w-4 h-4 text-white" />
                <span>Discord Community</span>
              </a>
              <button
                type="button"
                onClick={() => navigate('/support')}
                className="px-4 py-2.5 rounded-xl bg-[#F0A52B] hover:bg-[#FFCA66] text-[#0B0D0F] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                Open Support Ticket
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
