import React from 'react';
import { Check, Flame, Package, ShoppingCart, Zap } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useStore } from '../context/StoreContext';
import { calculateBundleMetrics, formatINR } from '../utils/storeLogic';

interface FeaturedBundleSectionProps {
  selectedGamemode?: string;
  compact?: boolean;
}

export function FeaturedBundleSection({
  selectedGamemode,
  compact = false,
}: FeaturedBundleSectionProps) {
  const { bundles, settings, addBundleToCart, setCartOpen, navigate } = useStore();
  const prefersReduced = useReducedMotion();

  const bundle = bundles.find((b) => b.enabled && b.featured) || bundles.find((b) => b.enabled);
  if (!bundle) return null;

  const metrics = calculateBundleMetrics(bundle);
  const realm = selectedGamemode || settings.availableGamemodes[0] || 'Lifesteal';

  return (
    <motion.section
      initial={prefersReduced ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      aria-label="Featured EmberCube Bundle Offer"
      className="relative ember-card-sheen rounded-2xl bg-[#111519] border border-[#F0A52B]/40 overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.58)]"
    >
      {/* Subtle molten top highlight hairline */}
      <div
        className="h-[2px] w-full pointer-events-none"
        style={{
          background: 'linear-gradient(90deg, rgba(229,124,36,0.1), #F0A52B 35%, #FFCA66 55%, rgba(229,124,36,0.1))',
        }}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Artwork Column */}
        <div
          className={`lg:col-span-5 relative bg-[#0B0D0F] overflow-hidden ${
            compact ? 'min-h-[220px] sm:min-h-[260px]' : 'min-h-[260px] sm:min-h-[320px]'
          }`}
        >
          <img
            src={bundle.artworkUrl || '/src/assets/images/ember_bundle_banner_1796544504947.jpg'}
            alt={bundle.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-500"
          />
          <div className="hidden lg:block absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-[#111519]/90 pointer-events-none" />
          <div className="lg:hidden absolute inset-0 bg-gradient-to-t from-[#111519] via-transparent to-transparent opacity-80 pointer-events-none" />
        </div>

        {/* Details & Rewards Column */}
        <div className={`${compact ? 'p-6 sm:p-8' : 'p-6 sm:p-10'} lg:col-span-7 flex flex-col justify-between space-y-5`}>
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#F0A52B] uppercase tracking-wider">
                <Flame className="w-4 h-4" />
                <span>Limited Offer · Main Server Bundle</span>
              </span>
              {metrics.discountPercent > 0 && (
                <>
                  <span className="text-white/25" aria-hidden="true">·</span>
                  <span className="font-mono font-semibold text-[#45C878] tabular-nums">
                    {metrics.discountPercent}% OFF · Save {formatINR(metrics.savingsAmount)}
                  </span>
                </>
              )}
              <span className="text-white/25" aria-hidden="true">·</span>
              <span className="font-mono text-[#A5ADB5]">{realm} Realm</span>
            </div>

            <div>
              <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
                {bundle.name}
              </h2>
              <p className="text-sm sm:text-base font-medium text-[#FFCA66] mt-1">
                {bundle.tagline}
              </p>
            </div>

            <p className="text-sm text-[#A5ADB5] leading-relaxed">
              {bundle.description}
            </p>

            {/* Included Bundle Rewards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
              {bundle.includedItems.map((inc, idx) => (
                <div
                  key={idx}
                  className="px-3.5 py-2.5 rounded-xl bg-[#151A1F] border border-white/10 flex flex-col justify-between"
                >
                  <div className="text-[11px] font-medium text-[#A5ADB5]">
                    {inc.category}
                    {inc.duration ? ` · ${inc.duration}` : ''}
                  </div>
                  <div className="text-sm font-semibold text-white mt-0.5 flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-[#45C878] shrink-0" />
                    <span className="truncate">
                      {inc.quantity}x {inc.productName}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-3xl font-bold text-[#FFCA66] tabular-nums">
                  {formatINR(metrics.bundlePrice)}
                </span>
                <span className="font-mono text-base text-[#A5ADB5] line-through tabular-nums">
                  {formatINR(metrics.originalPrice)}
                </span>
              </div>
              <p className="text-xs font-medium text-[#45C878] mt-0.5 tabular-nums">
                Limited seasonal value · Save {formatINR(metrics.savingsAmount)}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  addBundleToCart(bundle, realm, 1);
                  setCartOpen(true);
                }}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#151A1F] hover:bg-[#1E252D] border border-white/15 text-sm font-semibold text-white transition-colors cursor-pointer whitespace-nowrap min-h-[44px]"
              >
                <ShoppingCart className="w-4 h-4 text-[#F0A52B]" />
                <span>Add Bundle</span>
              </button>

              <motion.button
                type="button"
                whileTap={prefersReduced ? undefined : { scale: 0.98 }}
                onClick={() => {
                  addBundleToCart(bundle, realm, 1);
                  navigate('/checkout');
                }}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#F0A52B] hover:bg-[#FFCA66] text-[#0B0D0F] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap min-h-[44px] shadow-[0_8px_22px_rgba(240,165,43,0.22)]"
              >
                <Zap className="w-4 h-4" />
                <span>Purchase Bundle</span>
              </motion.button>

              <button
                type="button"
                onClick={() => navigate('/bundles')}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-3 rounded-xl text-xs font-semibold text-[#FFCA66] hover:text-white transition-colors cursor-pointer whitespace-nowrap min-h-[44px]"
              >
                <Package className="w-3.5 h-3.5" />
                <span>Details</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
