import React, { useState } from 'react';
import { KeyRound, Swords } from 'lucide-react';
import type { Product } from '../types/store';
import { useStore } from '../context/StoreContext';
import { filterCrateKeyProducts } from '../utils/storeLogic';
import { StoreHero } from '../components/StoreHero';
import { FeaturedBundleSection } from '../components/FeaturedBundleSection';
import { ProductCard } from '../components/ProductCard';

interface CratesPageProps {
  onSelectProduct: (product: Product, opts?: { gamemode?: string }) => void;
}

export function CratesPage({ onSelectProduct }: CratesPageProps) {
  const { products, settings } = useStore();
  const availableModes =
    settings.availableGamemodes.length > 0 ? settings.availableGamemodes : ['Lifesteal'];
  const [gamemode, setGamemode] = useState<string>(availableModes[0] || 'Lifesteal');

  const crateProducts = filterCrateKeyProducts(products, gamemode);

  return (
    <div className="ember-volcanic-canvas">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
        {/* 1. Store Hero with 3D EmberCube Emblem */}
        <StoreHero activeCategory="Crate Keys" />

        {/* 2. Featured Bundle Section between Hero and Crate Key Products */}
        <FeaturedBundleSection selectedGamemode={gamemode} compact />

        {/* 3. Compact Gamemode Filter */}
        <div className="rounded-2xl bg-[#111519]/95 border border-white/12 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 shadow-[0_12px_32px_rgba(0,0,0,0.35)]">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A5ADB5] uppercase tracking-wider">
              <Swords className="w-3.5 h-3.5 text-[#F0A52B]" />
              <span>Target Realm</span>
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

          <div className="inline-flex items-center gap-2 text-xs font-mono text-[#A5ADB5] tabular-nums">
            <KeyRound className="w-3.5 h-3.5 text-[#F0A52B]" />
            <span>
              <span className="text-white font-semibold">{crateProducts.length}</span> collectible key tiers · Redeem at /warp crates
            </span>
          </div>
        </div>

        {/* 4. Crate Keys Grid */}
        {crateProducts.length === 0 ? (
          <div className="rounded-2xl bg-[#111519] border border-white/10 p-12 text-center">
            <p className="font-display text-lg font-bold text-white">
              No crate keys configured for {gamemode}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {crateProducts.map((crate) => (
              <ProductCard
                key={crate.id}
                product={crate}
                selectedGamemode={gamemode}
                onInspect={(p) => onSelectProduct(p, { gamemode })}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
