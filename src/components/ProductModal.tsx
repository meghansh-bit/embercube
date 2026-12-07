import React, { useEffect, useState } from 'react';
import { Check, Minus, Plus, ShieldCheck, ShoppingCart, X, Zap } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { DurationOption, Product } from '../types/store';
import { useStore } from '../context/StoreContext';
import { formatINR, getProductUnitPrice, sanitizeQuantity } from '../utils/storeLogic';
import { ProductArtwork } from './ProductArtwork';
import { RankPrefixPreview } from './RankPrefixPreview';

interface ProductModalProps {
  product: Product | null;
  initialDuration?: DurationOption;
  initialGamemode?: string;
  onClose: () => void;
}

export function ProductModal({
  product,
  initialDuration,
  initialGamemode,
  onClose,
}: ProductModalProps) {
  const { addProductToCart, setCartOpen, navigate, customerProfile } = useStore();
  const prefersReduced = useReducedMotion();

  const [duration, setDuration] = useState<DurationOption>('Lifetime');
  const [gamemode, setGamemode] = useState<string>('Lifesteal');
  const [quantity, setQuantity] = useState<number>(1);

  useEffect(() => {
    if (!product) return;
    const defaultDur =
      initialDuration && product.durationsSupported.includes(initialDuration)
        ? initialDuration
        : product.durationsSupported.includes('Lifetime')
        ? 'Lifetime'
        : product.durationsSupported[0] || 'Lifetime';
    setDuration(defaultDur);

    const defaultMode =
      initialGamemode &&
      initialGamemode !== 'All' &&
      product.gamemodesSupported.includes(initialGamemode)
        ? initialGamemode
        : product.gamemodesSupported[0] || 'Lifesteal';
    setGamemode(defaultMode);
    setQuantity(1);
  }, [product, initialDuration, initialGamemode]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  const pricing = product ? getProductUnitPrice(product, duration) : null;
  const safeQty = sanitizeQuantity(quantity);
  const totalINR = pricing ? pricing.price * safeQty : 0;
  const originalTotalINR =
    pricing && pricing.originalPrice ? pricing.originalPrice * safeQty : undefined;

  const handleAddToCart = () => {
    if (!product) return;
    addProductToCart(product, {
      duration: product.category === 'Ranks' ? duration : 'Lifetime',
      gamemode,
      quantity: safeQty,
    });
    onClose();
    setCartOpen(true);
  };

  const handleBuyNow = () => {
    if (!product) return;
    addProductToCart(product, {
      duration: product.category === 'Ranks' ? duration : 'Lifetime',
      gamemode,
      quantity: safeQty,
    });
    onClose();
    navigate('/checkout');
  };

  return (
    <AnimatePresence>
      {product && pricing && (
        <motion.div
          key="product-modal-backdrop"
          initial={prefersReduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReduced ? undefined : { opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-modal-title"
          onClick={onClose}
        >
          <motion.div
            key={product.id}
            initial={prefersReduced ? false : { opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReduced ? undefined : { opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#111519] border border-white/15 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close product modal"
              className="absolute top-4 right-4 z-10 inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#0B0D0F]/85 border border-white/10 text-[#A5ADB5] hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="grid grid-cols-1 md:grid-cols-12">
              {/* Left Visual Column */}
              <div className="md:col-span-5 bg-[#0B0D0F] p-6 flex flex-col justify-between border-b md:border-b-0 md:border-r border-white/10">
                <div>
                  <div className="rounded-xl overflow-hidden border border-white/10">
                    <ProductArtwork
                      artworkUrl={product.artworkUrl}
                      artworkTheme={product.artworkTheme}
                      category={product.category}
                      name={product.name}
                      className="w-full h-52"
                    />
                  </div>

                  <div className="mt-4 space-y-2">
                    <div className="flex items-center gap-2 text-xs text-[#A5ADB5]">
                      <span>{product.category}</span>
                      {product.isDemoData && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Demo Listing</span>
                        </>
                      )}
                    </div>
                    <h2
                      id="product-modal-title"
                      className="font-display text-2xl font-bold text-white"
                    >
                      {product.name}
                    </h2>
                    <p className="text-sm text-[#A5ADB5] leading-relaxed">
                      {product.shortDescription}
                    </p>
                  </div>
                </div>

                {product.category === 'Ranks' && (
                  <div className="mt-5">
                    <p className="text-xs font-medium text-[#A5ADB5] mb-2">
                      In-Game Chat Prefix Preview
                    </p>
                    <RankPrefixPreview
                      rankName={product.name}
                      prefixTextureUrl={product.prefixTextureUrl}
                      prefixTagText={product.prefixTagText}
                      prefixColors={product.prefixColors}
                      size="lg"
                      samplePlayer={customerProfile?.minecraftUsername || 'EmberPlayer'}
                    />
                  </div>
                )}
              </div>

              {/* Right Configuration & Checkout Column */}
              <div className="md:col-span-7 p-6 flex flex-col justify-between space-y-5">
                <div className="space-y-5">
                  {/* Price Display */}
                  <div className="flex items-baseline justify-between gap-4 pb-4 pr-11 border-b border-white/10">
                    <div className="flex items-baseline gap-3">
                      <span className="font-display text-3xl font-bold text-white tabular-nums">
                        {formatINR(totalINR)}
                      </span>
                      {originalTotalINR && (
                        <span className="text-base text-[#A5ADB5] line-through tabular-nums">
                          {formatINR(originalTotalINR)}
                        </span>
                      )}
                    </div>
                    {pricing.discountPercent > 0 && (
                      <span className="text-xs font-semibold text-[#45C878] tabular-nums">
                        Save {pricing.discountPercent}%
                      </span>
                    )}
                  </div>

                  {/* Duration Selector for Ranks */}
                  {product.category === 'Ranks' && product.durationsSupported.length > 0 && (
                    <div>
                      <label className="block text-xs font-medium text-[#A5ADB5] mb-2">
                        Select Duration
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {product.durationsSupported.map((dur) => {
                          const active = duration === dur;
                          const durPricing = getProductUnitPrice(product, dur);
                          return (
                            <button
                              key={dur}
                              type="button"
                              onClick={() => setDuration(dur)}
                              className={`px-3 py-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#151A1F] border-[#F0A52B] text-white'
                                  : 'bg-[#0B0D0F] border-white/10 text-[#A5ADB5] hover:text-white'
                              }`}
                            >
                              <div className="text-xs font-medium">{dur}</div>
                              <div className="text-sm font-semibold text-[#FFCA66] tabular-nums mt-0.5">
                                {formatINR(durPricing.price)}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Gamemode Selector */}
                  {product.gamemodesSupported.length > 0 && (
                    <div>
                      <label className="block text-xs font-medium text-[#A5ADB5] mb-2">
                        Select Gamemode Realm
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {product.gamemodesSupported.map((mode) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => setGamemode(mode)}
                            className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                              gamemode === mode
                                ? 'bg-[#F0A52B] border-[#F0A52B] text-[#0B0D0F] font-semibold'
                                : 'bg-[#0B0D0F] border-white/10 text-[#A5ADB5] hover:text-white'
                            }`}
                          >
                            {mode}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Scrollable Perks or Crate Rewards */}
                  <div>
                    <p className="text-xs font-medium text-[#A5ADB5] mb-2">
                      {product.category === 'Ranks' ? 'Included Rank Perks' : 'Crate Details & Possible Rewards'}
                    </p>
                    <div className="max-h-40 overflow-y-auto rounded-xl bg-[#0B0D0F] border border-white/10 p-3.5 space-y-2">
                      {product.perks.map((perk, idx) => (
                        <div key={idx} className="flex items-start gap-2.5 text-sm text-white/90">
                          <Check className="w-4 h-4 text-[#45C878] shrink-0 mt-0.5" />
                          <span>{perk}</span>
                        </div>
                      ))}
                      {product.crateRewards && product.crateRewards.length > 0 && (
                        <div className="pt-2 mt-2 border-t border-white/10 space-y-1.5">
                          <p className="text-xs font-semibold text-[#FFCA66]">
                            Drop Table Preview
                          </p>
                          {product.crateRewards.map((rw, idx) => (
                            <div
                              key={idx}
                              className="flex items-center justify-between text-xs gap-2 py-1"
                            >
                              <span className="text-white">{rw.item}</span>
                              <span className="text-[#A5ADB5] font-mono tabular-nums shrink-0">
                                {rw.rarity} · {rw.chance}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Quantity Selector */}
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#A5ADB5]">Quantity</span>
                    <div className="inline-flex items-center rounded-lg bg-[#0B0D0F] border border-white/10">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        className="w-9 h-9 flex items-center justify-center text-[#A5ADB5] hover:text-white cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-10 text-center font-mono text-sm font-semibold text-white tabular-nums">
                        {safeQty}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => setQuantity((q) => Math.min(50, q + 1))}
                        className="w-9 h-9 flex items-center justify-center text-[#A5ADB5] hover:text-white cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="pt-4 border-t border-white/10 space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={handleAddToCart}
                      className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#151A1F] hover:bg-[#1E252D] border border-white/15 text-sm font-semibold text-white transition-colors cursor-pointer"
                    >
                      <ShoppingCart className="w-4 h-4 text-[#F0A52B]" />
                      <span>Add to Cart</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleBuyNow}
                      className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#F0A52B] hover:bg-[#FFCA66] text-sm font-semibold text-[#0B0D0F] transition-colors cursor-pointer"
                    >
                      <Zap className="w-4 h-4" />
                      <span>Buy Now</span>
                    </button>
                  </div>
                  <p className="flex items-center justify-center gap-1.5 text-xs text-[#A5ADB5]">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#45C878]" />
                    <span>Server-verified pricing in INR · Automated delivery after payment verification</span>
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
