import React, { useState } from 'react';
import { Check, Eye, Minus, Plus, ShoppingCart, Sparkles } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import type { DurationOption, Product } from '../types/store';
import { useStore } from '../context/StoreContext';
import { formatINR, getProductUnitPrice, sanitizeQuantity } from '../utils/storeLogic';
import { ProductArtwork, THEME_PALETTES } from './ProductArtwork';
import { RankPrefixPreview } from './RankPrefixPreview';

interface ProductCardProps {
  product: Product;
  selectedDuration?: DurationOption;
  selectedGamemode?: string;
  onInspect: (product: Product) => void;
}

export function ProductCard({
  product,
  selectedDuration = 'Lifetime',
  selectedGamemode = 'Lifesteal',
  onInspect,
}: ProductCardProps) {
  const { addProductToCart, setCartOpen } = useStore();
  const [crateQty, setCrateQty] = useState(1);
  const prefersReduced = useReducedMotion();

  const effectiveDuration: DurationOption =
    product.category === 'Ranks' && product.durationsSupported.includes(selectedDuration)
      ? selectedDuration
      : 'Lifetime';

  const pricing = getProductUnitPrice(product, effectiveDuration);
  const safeCrateQty = sanitizeQuantity(crateQty);
  const palette = THEME_PALETTES[product.artworkTheme] || THEME_PALETTES.emperor;

  const targetMode =
    selectedGamemode &&
    selectedGamemode !== 'All' &&
    product.gamemodesSupported.includes(selectedGamemode)
      ? selectedGamemode
      : product.gamemodesSupported[0] || 'Lifesteal';

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    addProductToCart(product, {
      duration: effectiveDuration,
      gamemode: targetMode,
      quantity: product.category === 'Crate Keys' ? safeCrateQty : 1,
    });
    setCartOpen(true);
  };

  const displayPrice =
    product.category === 'Crate Keys' ? pricing.price * safeCrateQty : pricing.price;
  const displayOriginalPrice = pricing.originalPrice
    ? product.category === 'Crate Keys'
      ? pricing.originalPrice * safeCrateQty
      : pricing.originalPrice
    : undefined;

  return (
    <motion.article
      whileHover={prefersReduced ? undefined : { y: -4 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className={`group ember-card-sheen flex flex-col rounded-2xl bg-[#151A1F] border ${palette.border} ${palette.hoverBorder} ${palette.shadow} transition-all duration-200 shadow-[0_14px_34px_rgba(0,0,0,0.45)] overflow-hidden`}
    >
      {/* Top Metallic Rim Accent Bar */}
      <div
        className="h-[2px] w-full pointer-events-none"
        style={{
          background: `linear-gradient(90deg, transparent, ${palette.primary} 35%, ${palette.secondary} 50%, ${palette.primary} 65%, transparent)`,
        }}
      />

      {/* Collectible Artwork Stage */}
      <button
        type="button"
        onClick={() => onInspect(product)}
        aria-label={`View ${product.name} ${product.category === 'Ranks' ? 'perks' : 'drops'}`}
        className="relative w-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F0A52B] overflow-hidden"
      >
        <div className="transition-transform duration-300 group-hover:scale-[1.03]">
          <ProductArtwork
            artworkUrl={product.artworkUrl}
            artworkTheme={product.artworkTheme}
            category={product.category}
            name={product.name}
            className="w-full aspect-[4/3]"
          />
        </div>
      </button>

      {/* Card Body */}
      <div className="flex-1 p-5 flex flex-col justify-between space-y-4">
        <div className="space-y-3.5">
          {/* Quiet unboxed gamemode, duration & discount line */}
          <div className="flex items-center justify-between gap-2 text-xs text-[#A5ADB5]">
            <span className="font-medium truncate">
              {targetMode}
              {product.category === 'Ranks'
                ? ` · ${effectiveDuration}`
                : palette.rarityLabel
                ? ` · ${palette.rarityLabel}`
                : ''}
              {product.isDemoData ? ' · Example' : ''}
            </span>
            {pricing.discountPercent > 0 && (
              <span className="font-mono font-semibold text-[#45C878] tabular-nums shrink-0">
                -{pricing.discountPercent}% OFF
              </span>
            )}
          </div>

          {/* Title & INR Pricing */}
          <div className="flex items-baseline justify-between gap-3">
            <button
              type="button"
              onClick={() => onInspect(product)}
              className="font-display text-xl font-bold text-white hover:text-[#FFCA66] transition-colors text-left cursor-pointer"
            >
              {product.name}
            </button>
            <div className="text-right shrink-0">
              <div className="font-mono text-xl font-bold text-[#FFCA66] tabular-nums">
                {formatINR(displayPrice)}
              </div>
              {displayOriginalPrice && (
                <div className="font-mono text-xs text-[#A5ADB5] line-through tabular-nums">
                  {formatINR(displayOriginalPrice)}
                </div>
              )}
            </div>
          </div>

          {/* Rank Prefix Preview OR Collectible Drop Highlight */}
          {product.category === 'Ranks' ? (
            <RankPrefixPreview
              rankName={product.name}
              prefixTextureUrl={product.prefixTextureUrl}
              prefixTagText={product.prefixTagText}
              prefixColors={product.prefixColors}
              size="sm"
            />
          ) : (
            <div className="px-3 py-2 rounded-lg bg-[#0B0D0F] border border-white/10 flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 text-[#A5ADB5]">
                <Sparkles className="w-3.5 h-3.5" style={{ color: palette.primary }} />
                <span>Collectible Crate Key</span>
              </span>
              <span className="font-mono font-semibold" style={{ color: palette.secondary }}>
                /warp crates
              </span>
            </div>
          )}

          <p className="text-sm text-[#A5ADB5] leading-relaxed line-clamp-2">
            {product.shortDescription}
          </p>

          {/* Darker Perks / Crate Contents Panel */}
          <div className="rounded-xl bg-[#0E1216] border border-white/8 p-3.5 space-y-2">
            {(product.perks || []).slice(0, 4).map((perk, idx) => (
              <div key={idx} className="flex items-start gap-2 text-xs text-white/90">
                <Check className="w-3.5 h-3.5 text-[#45C878] shrink-0 mt-0.5" />
                <span className="leading-snug">{perk}</span>
              </div>
            ))}
            {product.perks.length > 4 && (
              <button
                type="button"
                onClick={() => onInspect(product)}
                className="text-xs font-medium text-[#F0A52B] hover:text-[#FFCA66] pt-1 cursor-pointer"
              >
                +{product.perks.length - 4} more {product.category === 'Ranks' ? 'perks' : 'drops'}
              </button>
            )}
          </div>
        </div>

        {/* Footer Controls */}
        <div className="pt-2 space-y-2.5">
          {product.category === 'Crate Keys' && (
            <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-[#0B0D0F] border border-white/10">
              <span className="text-xs text-[#A5ADB5]">Key Quantity</span>
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  aria-label={`Decrease quantity for ${product.name}`}
                  onClick={() => setCrateQty((q) => Math.max(1, q - 1))}
                  className="w-8 h-8 flex items-center justify-center rounded text-[#A5ADB5] hover:text-white hover:bg-[#151A1F] cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-7 text-center font-mono text-xs font-semibold text-white tabular-nums">
                  {safeCrateQty}
                </span>
                <button
                  type="button"
                  aria-label={`Increase quantity for ${product.name}`}
                  onClick={() => setCrateQty((q) => Math.min(50, q + 1))}
                  className="w-8 h-8 flex items-center justify-center rounded text-[#A5ADB5] hover:text-white hover:bg-[#151A1F] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onInspect(product)}
              className="py-2.5 px-3 rounded-xl bg-[#0B0D0F] hover:bg-[#111519] border border-white/12 hover:border-white/25 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap min-h-[44px]"
            >
              <Eye className="w-3.5 h-3.5 text-[#A5ADB5]" />
              <span>{product.category === 'Ranks' ? 'View Perks' : 'View Drops'}</span>
            </button>
            <motion.button
              type="button"
              whileTap={prefersReduced ? undefined : { scale: 0.97 }}
              onClick={handleAddToCart}
              className="py-2.5 px-3 rounded-xl bg-[#F0A52B] hover:bg-[#FFCA66] text-xs font-semibold text-[#0B0D0F] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap min-h-[44px] shadow-[0_6px_18px_rgba(240,165,43,0.2)]"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>Add to Cart</span>
            </motion.button>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
