import React, { useState } from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../utils/storeLogic';
import { ProductArtwork } from './ProductArtwork';
import { RankPrefixPreview } from './RankPrefixPreview';

export function CartDrawer() {
  const {
    cart,
    cartTotals,
    cartOpen,
    setCartOpen,
    updateCartQuantity,
    removeFromCart,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    navigate,
  } = useStore();
  const prefersReduced = useReducedMotion();
  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState('');
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError('');
    setApplyingCoupon(true);
    try {
      const res = await applyCoupon(couponInput);
      if (!res.ok) {
        setCouponError(res.error || 'Invalid coupon code.');
      } else {
        setCouponInput('');
      }
    } finally {
      setApplyingCoupon(false);
    }
  };

  return (
    <AnimatePresence>
      {cartOpen && (
        <motion.div
          key="cart-drawer-backdrop"
          initial={prefersReduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReduced ? undefined : { opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Shopping Cart"
          onClick={() => setCartOpen(false)}
        >
          <motion.div
            key="cart-drawer-panel"
            initial={prefersReduced ? false : { x: '100%' }}
            animate={{ x: 0 }}
            exit={prefersReduced ? undefined : { x: '100%' }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-md h-full bg-[#111519] border-l border-white/10 flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-white">Shopping Cart</h2>
                <p className="text-xs text-[#A5ADB5] tabular-nums">
                  {cartTotals.itemCount} {cartTotals.itemCount === 1 ? 'item' : 'items'} selected
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                aria-label="Close shopping cart"
                className="w-9 h-9 rounded-lg bg-[#151A1F] border border-white/10 flex items-center justify-center text-[#A5ADB5] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Cart Items */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
                  <div className="w-14 h-14 rounded-2xl bg-[#151A1F] border border-white/10 flex items-center justify-center">
                    <ShoppingBag className="w-6 h-6 text-[#F0A52B]" />
                  </div>
                  <div>
                    <p className="font-display font-semibold text-white">Your cart is empty</p>
                    <p className="text-sm text-[#A5ADB5] mt-1">
                      Explore EmberCube ranks, crate keys, or bundle offers to get started.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCartOpen(false);
                      navigate('/store/ranks');
                    }}
                    className="px-5 py-2.5 rounded-lg bg-[#F0A52B] hover:bg-[#FFCA66] text-[#0B0D0F] text-sm font-semibold transition-colors cursor-pointer"
                  >
                    Explore Store
                  </button>
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-xl bg-[#151A1F] border border-white/10 space-y-3"
                  >
                    <div className="flex items-start gap-3.5">
                      <div className="w-16 h-16 rounded-lg overflow-hidden border border-white/10 shrink-0">
                        <ProductArtwork
                          artworkUrl={item.artworkUrl}
                          artworkTheme={item.name.toLowerCase().split(' ')[0]}
                          category={
                            item.categoryLabel === 'Crate Keys' ? 'Crate Keys' : 'Ranks'
                          }
                          name={item.name}
                          className="w-16 h-16"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-display font-semibold text-white text-sm truncate">
                            {item.name}
                          </h3>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.id)}
                            aria-label={`Remove ${item.name}`}
                            className="text-[#A5ADB5] hover:text-[#EF5350] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="text-xs text-[#A5ADB5] mt-0.5">
                          {item.categoryLabel}
                          {item.gamemode ? ` · ${item.gamemode}` : ''}
                          {item.duration ? ` · ${item.duration}` : ''}
                        </p>
                        <div className="flex items-center justify-between mt-3">
                          <div className="inline-flex items-center rounded-lg bg-[#0B0D0F] border border-white/10">
                            <button
                              type="button"
                              aria-label={`Decrease quantity of ${item.name}`}
                              onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                              className="w-7 h-7 flex items-center justify-center text-[#A5ADB5] hover:text-white cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-8 text-center font-mono text-xs text-white tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label={`Increase quantity of ${item.name}`}
                              onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                              className="w-7 h-7 flex items-center justify-center text-[#A5ADB5] hover:text-white cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <div className="text-right">
                            <span className="font-mono text-sm font-semibold text-[#FFCA66] tabular-nums">
                              {formatINR(item.unitPrice * item.quantity)}
                            </span>
                            {item.originalUnitPrice && (
                              <span className="block text-[11px] text-[#A5ADB5] line-through tabular-nums">
                                {formatINR(item.originalUnitPrice * item.quantity)}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {item.categoryLabel === 'Ranks' && (
                      <RankPrefixPreview
                        rankName={item.name}
                        prefixTextureUrl={item.prefixTextureUrl}
                        prefixTagText={item.prefixTagText}
                        prefixColors={item.prefixColors}
                        size="sm"
                      />
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Summary & Actions */}
            {cart.length > 0 && (
              <div className="p-6 border-t border-white/10 bg-[#0B0D0F] space-y-4">
                {/* Coupon Code Section */}
                <div className="space-y-2">
                  {cartTotals.couponCode ? (
                    <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#45C878]/10 border border-[#45C878]/35 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <Tag className="w-3.5 h-3.5 text-[#45C878] shrink-0" />
                        <span className="font-mono font-bold text-[#45C878]">
                          {cartTotals.couponCode}
                        </span>
                        <span className="text-[#A5ADB5] truncate">20% off applied</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          removeCoupon();
                          setCouponError('');
                        }}
                        aria-label="Remove coupon code"
                        className="text-[#A5ADB5] hover:text-white cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleApplyCoupon} className="flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => {
                          setCouponInput(e.target.value.toUpperCase());
                          if (couponError) setCouponError('');
                        }}
                        placeholder="Coupon code (e.g. EMBER20)"
                        aria-label="Coupon code"
                        className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-[#151A1F] border border-white/15 text-xs font-mono text-white placeholder:text-[#A5ADB5]/60 focus:outline-none focus:border-[#F0A52B]"
                      />
                      <button
                        type="submit"
                        disabled={applyingCoupon || !couponInput.trim()}
                        className="px-3.5 py-2 rounded-xl bg-[#151A1F] hover:bg-[#1E252D] disabled:opacity-50 border border-[#F0A52B]/40 text-xs font-bold text-[#FFCA66] cursor-pointer shrink-0"
                      >
                        {applyingCoupon ? '...' : 'Apply'}
                      </button>
                    </form>
                  )}
                  {couponError && (
                    <p className="text-[11px] text-[#EF5350]">{couponError}</p>
                  )}
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between text-[#A5ADB5]">
                    <span>Subtotal</span>
                    <span className="font-mono tabular-nums text-white">
                      {formatINR(cartTotals.subtotalBeforeDiscount)}
                    </span>
                  </div>
                  {cartTotals.itemDiscountTotal > 0 && (
                    <div className="flex justify-between text-[#45C878]">
                      <span>Product Savings</span>
                      <span className="font-mono tabular-nums">
                        -{formatINR(cartTotals.itemDiscountTotal)}
                      </span>
                    </div>
                  )}
                  {cartTotals.couponDiscount > 0 && cartTotals.couponCode && (
                    <div className="flex justify-between text-[#45C878]">
                      <span>Coupon ({cartTotals.couponCode} · 20% OFF)</span>
                      <span className="font-mono tabular-nums">
                        -{formatINR(cartTotals.couponDiscount)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-bold text-white pt-2 border-t border-white/10">
                    <span>Total (INR)</span>
                    <span className="font-mono tabular-nums text-[#FFCA66]">
                      {formatINR(cartTotals.finalTotal)}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCartOpen(false);
                      navigate('/checkout');
                    }}
                    className="w-full py-3 px-4 rounded-xl bg-[#F0A52B] hover:bg-[#FFCA66] text-[#0B0D0F] font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>Proceed to Checkout</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setCartOpen(false)}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#151A1F] hover:bg-[#1E252D] border border-white/10 text-white font-medium text-sm transition-colors cursor-pointer"
                  >
                    Continue Shopping
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
