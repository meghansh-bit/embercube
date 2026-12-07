import React, { useState } from 'react';
import { Check, Flame, Package, ShoppingCart, Zap } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { calculateBundleMetrics, formatINR } from '../utils/storeLogic';

export function BundlesPage() {
  const { bundles, settings, addBundleToCart, setCartOpen, navigate } = useStore();
  const [selectedGamemode, setSelectedGamemode] = useState<string>(
    settings.availableGamemodes[0] || 'Lifesteal'
  );

  const activeBundles = bundles.filter((b) => b.enabled);

  return (
    <div className="ember-volcanic-canvas">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-white/10">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs text-[#F0A52B] font-semibold uppercase tracking-wider">
              <Flame className="w-4 h-4" />
              <span>Limited Promotional Offers</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white">
              Bundle Offers
            </h1>
            <p className="text-sm text-[#A5ADB5] max-w-2xl">
              Curated Lifesteal rank and crate key packages priced below individual store value. Claim the seasonal bundle discount below.
            </p>
          </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#A5ADB5] mr-1">Realm:</span>
          {settings.availableGamemodes.map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setSelectedGamemode(mode)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                selectedGamemode === mode
                  ? 'bg-[#F0A52B] border-[#F0A52B] text-[#0B0D0F]'
                  : 'bg-[#111519] border-white/10 text-[#A5ADB5] hover:text-white'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {activeBundles.length === 0 ? (
        <div className="rounded-2xl bg-[#111519] border border-white/10 p-12 text-center space-y-3">
          <p className="font-display text-lg font-bold text-white">
            No active bundle promotions right now
          </p>
          <button
            type="button"
            onClick={() => navigate('/store/ranks')}
            className="px-5 py-2.5 rounded-xl bg-[#F0A52B] text-[#0B0D0F] text-sm font-semibold cursor-pointer"
          >
            Browse Ranks &amp; Crates
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {activeBundles.map((bundle) => {
            const metrics = calculateBundleMetrics(bundle);
            return (
              <div
                key={bundle.id}
                className="rounded-2xl bg-[#151A1F] border border-white/10 overflow-hidden shadow-2xl"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                  <div className="lg:col-span-5 bg-[#0B0D0F] min-h-[280px]">
                    <img
                      src={bundle.artworkUrl}
                      alt={bundle.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="lg:col-span-7 p-6 sm:p-9 flex flex-col justify-between space-y-6">
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#F0A52B] uppercase tracking-wider">
                          <Package className="w-4 h-4" />
                          Special Bundle Package
                        </span>
                        {metrics.discountPercent > 0 && (
                          <>
                            <span className="text-[#A5ADB5]" aria-hidden="true">·</span>
                            <span className="font-mono font-semibold text-[#45C878]">
                              {metrics.discountPercent}% OFF · Save{' '}
                              {formatINR(metrics.savingsAmount)}
                            </span>
                          </>
                        )}
                      </div>

                      <div>
                        <h2 className="font-display text-3xl font-extrabold text-white">
                          {bundle.name}
                        </h2>
                        <p className="text-base text-[#FFCA66] font-medium mt-1">
                          {bundle.tagline}
                        </p>
                      </div>

                      <p className="text-sm text-[#A5ADB5] leading-relaxed">
                        {bundle.description}
                      </p>

                      <div className="rounded-xl bg-[#0B0D0F] border border-white/10 p-4 space-y-2.5">
                        <p className="text-xs font-semibold text-[#A5ADB5] uppercase tracking-wider">
                          Bundle Contents ({selectedGamemode})
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {bundle.includedItems.map((inc, idx) => (
                            <div
                              key={idx}
                              className="flex items-center gap-2 text-sm text-white"
                            >
                              <Check className="w-4 h-4 text-[#45C878] shrink-0" />
                              <span>
                                {inc.quantity}x {inc.productName}
                                {inc.duration ? ` (${inc.duration})` : ''}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="pt-5 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <div className="flex items-baseline gap-3">
                          <span className="font-mono text-3xl font-bold text-[#FFCA66] tabular-nums">
                            {formatINR(metrics.bundlePrice)}
                          </span>
                          <span className="font-mono text-base text-[#A5ADB5] line-through tabular-nums">
                            {formatINR(metrics.originalPrice)}
                          </span>
                        </div>
                        <p className="text-xs text-[#45C878] mt-0.5 tabular-nums">
                          Total bundle savings: {formatINR(metrics.savingsAmount)}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            addBundleToCart(bundle, selectedGamemode, 1);
                            setCartOpen(true);
                          }}
                          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#111519] hover:bg-[#1C2229] border border-white/15 text-sm font-semibold text-white cursor-pointer"
                        >
                          <ShoppingCart className="w-4 h-4 text-[#F0A52B]" />
                          <span>Add to Cart</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            addBundleToCart(bundle, selectedGamemode, 1);
                            navigate('/checkout');
                          }}
                          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#F0A52B] hover:bg-[#FFCA66] text-sm font-semibold text-[#0B0D0F] cursor-pointer"
                        >
                          <Zap className="w-4 h-4" />
                          <span>Buy Now</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      </div>
    </div>
  );
}
