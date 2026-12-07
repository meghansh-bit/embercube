import React, { useState } from 'react';
import { Check, Clock, Swords } from 'lucide-react';
import type { DurationOption, Product } from '../types/store';
import { useStore } from '../context/StoreContext';
import { filterRankProducts, formatINR, getProductUnitPrice } from '../utils/storeLogic';
import { StoreHero } from '../components/StoreHero';
import { FeaturedBundleSection } from '../components/FeaturedBundleSection';
import { ProductCard } from '../components/ProductCard';
import { RankPrefixPreview } from '../components/RankPrefixPreview';

interface RanksPageProps {
  onSelectProduct: (
    product: Product,
    opts?: { duration?: DurationOption; gamemode?: string }
  ) => void;
}

export function RanksPage({ onSelectProduct }: RanksPageProps) {
  const { products, settings } = useStore();
  const [duration, setDuration] = useState<DurationOption>('Lifetime');
  const availableModes =
    settings.availableGamemodes.length > 0 ? settings.availableGamemodes : ['Lifesteal'];
  const [gamemode, setGamemode] = useState<string>(availableModes[0] || 'Lifesteal');

  const filteredRanks = filterRankProducts(products, { duration, gamemode });

  return (
    <div className="ember-volcanic-canvas">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
        {/* 1. Store Hero with 3D EmberCube Emblem */}
        <StoreHero activeCategory="Ranks" />

        {/* 2. Featured Bundle Section between Hero and Store Products */}
        <FeaturedBundleSection selectedGamemode={gamemode} compact />

        {/* 3. Compact Premium Interactive Filters */}
        <div className="rounded-2xl bg-[#111519]/95 border border-white/12 p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3.5 shadow-[0_12px_32px_rgba(0,0,0,0.35)]">
          <div className="flex flex-wrap items-center gap-3 sm:gap-5">
            {/* Duration Segmented Control */}
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A5ADB5] uppercase tracking-wider">
                <Clock className="w-3.5 h-3.5 text-[#F0A52B]" />
                <span>Duration</span>
              </span>
              <div className="inline-flex p-1 rounded-xl bg-[#0B0D0F] border border-white/10">
                {(['Lifetime', '30 Days'] as DurationOption[]).map((dur) => {
                  const active = duration === dur;
                  return (
                    <button
                      key={dur}
                      type="button"
                      onClick={() => setDuration(dur)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer min-h-[34px] ${
                        active
                          ? 'bg-gradient-to-b from-[#FFCA66] to-[#F0A52B] text-[#0B0D0F] shadow-[0_2px_10px_rgba(240,165,43,0.3)]'
                          : 'text-[#A5ADB5] hover:text-white'
                      }`}
                    >
                      {dur}
                    </button>
                  );
                })}
              </div>
            </div>

            <span className="hidden sm:inline-block h-5 w-px bg-white/10" aria-hidden="true" />

            {/* Gamemode Segmented Control (Lifesteal) */}
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A5ADB5] uppercase tracking-wider">
                <Swords className="w-3.5 h-3.5 text-[#F0A52B]" />
                <span>Gamemode</span>
              </span>
              <div className="inline-flex flex-wrap p-1 rounded-xl bg-[#0B0D0F] border border-white/10 gap-1">
                {availableModes.map((mode) => {
                  const active = gamemode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setGamemode(mode)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer min-h-[34px] ${
                        active
                          ? 'bg-[#151A1F] text-[#FFCA66] border border-[#F0A52B]/60 shadow-[inset_0_1px_0_rgba(255,202,102,0.18)]'
                          : 'text-[#A5ADB5] hover:text-white border border-transparent'
                      }`}
                    >
                      {mode}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="text-xs font-mono text-[#A5ADB5] tabular-nums pl-1 md:pl-0">
            Showing <span className="text-white font-semibold">{filteredRanks.length}</span> ranks · {gamemode}
          </div>
        </div>

        {/* 4. Ranks Grid */}
        {filteredRanks.length === 0 ? (
          <div className="rounded-2xl bg-[#111519] border border-white/10 p-12 text-center space-y-3">
            <p className="font-display text-lg font-bold text-white">
              No ranks match {duration} on {gamemode}
            </p>
            <p className="text-sm text-[#A5ADB5]">
              Try switching duration or selecting another gamemode filter.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredRanks.map((rank) => (
              <ProductCard
                key={rank.id}
                product={rank}
                selectedDuration={duration}
                selectedGamemode={gamemode}
                onInspect={(p) => onSelectProduct(p, { duration, gamemode })}
              />
            ))}
          </div>
        )}

        {/* 5. Side-by-Side Rank Comparison Matrix */}
        {filteredRanks.length > 0 && (
          <section className="pt-4 space-y-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-white">
                Rank Prefix &amp; Price Comparison ({duration} · {gamemode})
              </h2>
              <p className="text-sm text-[#A5ADB5] mt-1">
                Compare chat prefixes, perk highlights, and INR pricing across tiers.
              </p>
            </div>

            <div className="overflow-x-auto rounded-2xl bg-[#111519] border border-white/10">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/10 text-xs text-[#A5ADB5] uppercase tracking-wider">
                    <th className="py-3.5 px-5">Rank</th>
                    <th className="py-3.5 px-5">Prefix Preview</th>
                    <th className="py-3.5 px-5">Key Perk</th>
                    <th className="py-3.5 px-5 text-right">Price</th>
                    <th className="py-3.5 px-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 text-sm">
                  {filteredRanks.map((rank) => {
                    const pricing = getProductUnitPrice(rank, duration);
                    return (
                      <tr key={rank.id} className="hover:bg-[#151A1F]/70 transition-colors">
                        <td className="py-4 px-5 font-display font-bold text-white">
                          {rank.name}
                        </td>
                        <td className="py-4 px-5 min-w-[240px]">
                          <RankPrefixPreview
                            rankName={rank.name}
                            prefixTextureUrl={rank.prefixTextureUrl}
                            prefixTagText={rank.prefixTagText}
                            prefixColors={rank.prefixColors}
                            size="sm"
                          />
                        </td>
                        <td className="py-4 px-5 text-[#A5ADB5]">
                          <span className="inline-flex items-center gap-1.5">
                            <Check className="w-3.5 h-3.5 text-[#45C878] shrink-0" />
                            <span>{rank.perks[1] || rank.perks[0] || 'Custom kit'}</span>
                          </span>
                        </td>
                        <td className="py-4 px-5 text-right font-mono font-bold text-[#FFCA66] tabular-nums whitespace-nowrap">
                          {formatINR(pricing.price)}
                        </td>
                        <td className="py-4 px-5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onSelectProduct(rank, { duration, gamemode })}
                            className="px-3.5 py-1.5 rounded-lg bg-[#F0A52B] hover:bg-[#FFCA66] text-[#0B0D0F] text-xs font-semibold transition-colors cursor-pointer"
                          >
                            View Perks
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
