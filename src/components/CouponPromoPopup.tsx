import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, Copy, Flame, Sparkles, Tag, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

const FIVE_MINUTES_MS = 5 * 60 * 1000;
const INITIAL_DELAY_MS = 3000;

export function CouponPromoPopup() {
  const { appliedCoupon, applyCoupon, cart, customerOrders, navigate, pushToast, setCartOpen } = useStore();
  const prefersReduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [applying, setApplying] = useState(false);
  const [errorText, setErrorText] = useState('');

  const hasPaidWithCoupon = customerOrders.some(
    (order) => order.couponCode === 'EMBER20' && order.paymentStatus === 'paid'
  );

  useEffect(() => {
    // Applying a coupon or placing an unpaid order does not count as redemption.
    // Hide the promo only after the customer's coupon order is marked paid.
    if (hasPaidWithCoupon || appliedCoupon === 'EMBER20') {
      setOpen(false);
      return;
    }

    const initialTimer = window.setTimeout(() => {
      setOpen(true);
    }, INITIAL_DELAY_MS);

    const intervalTimer = window.setInterval(() => {
      setErrorText('');
      setOpen(true);
    }, FIVE_MINUTES_MS);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalTimer);
    };
  }, [appliedCoupon, hasPaidWithCoupon]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText('EMBER20');
      setCopied(true);
      pushToast('Copied coupon code EMBER20!', 'success');
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      pushToast('Use code EMBER20 at checkout for 20% off.', 'info');
    }
  };

  const handleApply = async () => {
    setErrorText('');
    setApplying(true);
    try {
      const res = await applyCoupon('EMBER20');
      if (!res.ok) {
        setErrorText(res.error || 'Coupon EMBER20 cannot be applied.');
        return;
      }
      setOpen(false);
      if (cart.length > 0) {
        setCartOpen(true);
      } else {
        navigate('/store/ranks');
      }
    } finally {
      setApplying(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="ember20-promo-backdrop"
          initial={prefersReduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReduced ? undefined : { opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm no-print"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ember20-popup-title"
          onClick={() => setOpen(false)}
        >
          <motion.div
            key="ember20-promo-card"
            initial={prefersReduced ? false : { opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReduced ? undefined : { opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[340px] rounded-xl bg-[#111519] border border-[#F0A52B]/45 shadow-[0_0_50px_rgba(240,165,43,0.25)] overflow-hidden"
          >
            <div className="h-1.5 w-full bg-gradient-to-r from-[#E85D04] via-[#F0A52B] to-[#FFCA66]" />

            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close offer popup"
              className="absolute top-4 right-4 w-8 h-8 rounded-lg bg-[#151A1F] border border-white/10 flex items-center justify-center text-[#A5ADB5] hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="p-4 sm:p-5 space-y-3.5 text-center">
              <div className="mx-auto w-10 h-10 rounded-xl bg-gradient-to-br from-[#F0A52B]/25 to-[#E85D04]/20 border border-[#F0A52B]/40 flex items-center justify-center shadow-[0_0_24px_rgba(240,165,43,0.25)]">
                <Flame className="w-5 h-5 text-[#FFCA66]" />
              </div>

              <div className="space-y-1.5">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-widest text-[#FFCA66]">
                  <Sparkles className="w-3.5 h-3.5 text-[#F0A52B]" />
                  <span>Limited Store Offer</span>
                </p>
                <h2
                  id="ember20-popup-title"
                  className="font-display text-xl sm:text-2xl font-extrabold text-white"
                >
                  Flat <span className="text-[#FFCA66]">20% OFF</span> Any Product
                </h2>
                <p className="text-xs sm:text-sm text-[#A5ADB5] leading-relaxed">
                  Use coupon code <strong className="text-white">EMBER20</strong> at checkout on any Rank, Crate Key, or Bundle. One-time offer per player after successful payment.
                </p>
              </div>

              <div className="p-2.5 rounded-lg bg-[#0B0D0F] border border-dashed border-[#F0A52B]/50 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Tag className="w-4 h-4 text-[#F0A52B] shrink-0" />
                  <span className="font-mono text-base font-black tracking-widest text-[#FFCA66] select-all">
                    EMBER20
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#151A1F] hover:bg-[#1E252D] border border-white/15 text-xs font-semibold text-white cursor-pointer shrink-0"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#45C878]" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#F0A52B]" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              {errorText && (
                <p className="text-xs text-[#EF5350]" role="alert">
                  {errorText}
                </p>
              )}

              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  disabled={applying}
                  onClick={() => void handleApply()}
                  className="flex-1 py-2.5 px-4 rounded-lg bg-gradient-to-r from-[#F0A52B] to-[#FFCA66] hover:from-[#FFCA66] hover:to-[#F0A52B] disabled:opacity-60 text-[#0B0D0F] font-extrabold text-sm shadow-[0_4px_18px_rgba(240,165,43,0.35)] cursor-pointer"
                >
                  {applying ? 'Applying...' : 'Apply EMBER20 (20% OFF)'}
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="py-2.5 px-3 rounded-lg bg-[#151A1F] hover:bg-[#1E252D] border border-white/10 text-xs font-semibold text-[#A5ADB5] hover:text-white cursor-pointer"
                >
                  Later
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
