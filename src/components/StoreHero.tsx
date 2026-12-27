/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Check, Copy, Crown, KeyRound, Server, Flame } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useStore } from '../context/StoreContext';
import { EmberParticles } from './EmberParticles';
import { EmberCube3DEmblem } from './EmberCube3DEmblem';

interface StoreHeroProps {
  activeCategory: 'Ranks' | 'Crate Keys';
}

export function StoreHero({ activeCategory }: StoreHeroProps) {
  const { settings, navigate, pushToast } = useStore();
  const [ipCopied, setIpCopied] = useState(false);
  const prefersReduced = useReducedMotion();

  const handleCopyIp = async () => {
    try {
      await navigator.clipboard.writeText(settings.serverIp);
      setIpCopied(true);
      pushToast(`Copied IP ${settings.serverIp} — join EmberCube in Minecraft!`, 'success');
      setTimeout(() => setIpCopied(false), 2400);
    } catch {
      pushToast(`Server IP: ${settings.serverIp}`, 'info');
    }
  };

  return (
    <section className="relative overflow-hidden rounded-3xl border border-[#F0A52B]/35 bg-[#0B0D0F] shadow-[0_30px_90px_rgba(0,0,0,0.7)]">
      <EmberParticles count={12} />

      {/* Organic Volcanic Lava Background Layers */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 70% 80% at 85% 40%, rgba(220, 38, 38, 0.22) 0%, rgba(240, 165, 43, 0.14) 40%, rgba(11, 13, 15, 0.95) 75%)',
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none opacity-50"
        style={{
          backgroundImage:
            'linear-gradient(135deg, rgba(240, 165, 43, 0.08) 0%, transparent 50%, rgba(220, 38, 38, 0.12) 100%)',
        }}
      />

      <div className="relative p-6 sm:p-12 lg:p-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* 3D EmberCube Emblem: above on mobile, right on desktop */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
          className="order-1 lg:order-2 lg:col-span-5 flex items-center justify-center"
        >
          <div className="relative p-6 rounded-3xl bg-[#111519]/80 border border-white/10 shadow-[0_12px_40px_rgba(240,165,43,0.15)] backdrop-blur-xl">
            <EmberCube3DEmblem />
          </div>
        </motion.div>

        {/* Left Content Column */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="order-2 lg:order-1 lg:col-span-7 space-y-6"
        >
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F0A52B]/15 border border-[#F0A52B]/40 text-xs font-bold text-[#FFCA66] uppercase tracking-widest shadow-sm">
            <Flame className="w-4 h-4 text-[#F0A52B]" />
            <span>Official EmberCube Lifesteal Store</span>
          </div>

          <div className="space-y-3">
            <h1
              className="font-calligraphy text-5xl sm:text-7xl lg:text-[5.5rem] font-semibold italic tracking-tight text-white leading-[0.88] drop-shadow-[0_8px_28px_rgba(240,165,43,0.16)]"
              style={{ textWrap: 'balance' }}
            >
              <span className="block text-[#F6E7C8]">Claim Your</span><span className="block text-transparent bg-clip-text bg-gradient-to-r from-[#FFF0C2] via-[#F0A52B] to-[#D97706]">Legacy.</span>
            </h1>
            <p className="text-base sm:text-lg text-[#A5ADB5] max-w-xl leading-relaxed">
              Choose your legacy. Discover exclusive ranks, rare crate keys, and rewards forged for the EmberCube world.
            </p>
          </div>

          {/* Server IP Copy Box + Category Switch */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 pt-2">
            <div className="inline-flex items-center justify-between sm:justify-start gap-3 p-2 pl-4 rounded-2xl bg-[#111519]/90 border border-white/15 shadow-md">
              <div className="flex items-center gap-2.5 min-w-0">
                <Server className="w-4 h-4 text-[#F0A52B] shrink-0" />
                <span className="font-mono text-xs sm:text-sm font-bold text-[#FFCA66] truncate select-all">
                  {settings.serverIp}
                </span>
              </div>
              <motion.button
                type="button"
                whileTap={prefersReduced ? undefined : { scale: 0.95 }}
                onClick={handleCopyIp}
                aria-label="Copy EmberCube Server IP"
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all duration-200 shrink-0 cursor-pointer ${
                  ipCopied
                    ? 'bg-[#45C878]/20 border border-[#45C878]/50 text-[#45C878] shadow-[0_0_16px_rgba(69,200,120,0.3)]'
                    : 'bg-gradient-to-r from-[#F0A52B] to-[#FFCA66] hover:from-[#FFCA66] hover:to-[#F0A52B] text-[#0B0D0F] shadow-[0_4px_14px_rgba(240,165,43,0.35)]'
                }`}
              >
                {ipCopied ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>IP Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-[#0B0D0F]" />
                    <span>Copy IP</span>
                  </>
                )}
              </motion.button>
            </div>

            {/* Category Switch (Strictly Ranks & Crate Keys) */}
            <div
              role="tablist"
              aria-label="Store categories"
              className="inline-flex p-1.5 rounded-2xl bg-[#111519]/90 border border-white/15 self-start shadow-md"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeCategory === 'Ranks'}
                onClick={() => navigate('/store/ranks')}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  activeCategory === 'Ranks'
                    ? 'bg-gradient-to-r from-[#F0A52B] to-[#FFCA66] text-[#0B0D0F] shadow-[0_4px_16px_rgba(240,165,43,0.4)]'
                    : 'text-[#A5ADB5] hover:text-white'
                }`}
              >
                <Crown className="w-4 h-4" />
                <span>Ranks</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeCategory === 'Crate Keys'}
                onClick={() => navigate('/store/crates')}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  activeCategory === 'Crate Keys'
                    ? 'bg-gradient-to-r from-[#F0A52B] to-[#FFCA66] text-[#0B0D0F] shadow-[0_4px_16px_rgba(240,165,43,0.4)]'
                    : 'text-[#A5ADB5] hover:text-white'
                }`}
              >
                <KeyRound className="w-4 h-4" />
                <span>Crate Keys</span>
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
