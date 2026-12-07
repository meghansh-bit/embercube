/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

interface EmberCubeLogoProps {
  variant?: 'horizontal' | 'compact' | 'icon' | 'footer' | 'social';
  className?: string;
}

export function EmberCubeMark({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <img
      src="/assets/aistudio/file_000000000bc88207a29ae37ef2ff77de_7fa804df.png"
      alt="EmberCube Official Logo"
      referrerPolicy="no-referrer"
      className={`${className} object-contain rounded-2xl border border-[#F0A52B]/40 shadow-[0_6px_24px_rgba(240,165,43,0.35)] bg-[#0B0D0F]`}
    />
  );
}

export function EmberCubeLogo({ variant = 'horizontal', className = '' }: EmberCubeLogoProps) {
  if (variant === 'icon') {
    return (
      <div className={`inline-flex items-center justify-center ${className}`}>
        <EmberCubeMark className="w-10 h-10" />
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 group ${className}`}>
        <EmberCubeMark className="w-9 h-9 shrink-0 transition-transform duration-300 group-hover:scale-110" />
        <span className="font-display font-black tracking-wider text-lg leading-none">
          <span className="text-white drop-shadow-sm">EMBER</span>
          <span className="text-[#F0A52B] drop-shadow-[0_2px_8px_rgba(240,165,43,0.4)]">CUBE</span>
        </span>
      </span>
    );
  }

  if (variant === 'footer') {
    return (
      <div className={`inline-flex items-center gap-3 whitespace-nowrap ${className}`}>
        <EmberCubeMark className="w-11 h-11 shrink-0" />
        <div className="flex flex-col">
          <span className="font-display font-black tracking-wider text-xl leading-none">
            <span className="text-white">EMBER</span>
            <span className="text-[#F0A52B]">CUBE</span>
          </span>
          <span className="text-[11px] text-[#A5ADB5] tracking-widest uppercase mt-1 font-semibold">
            Official Network Store
          </span>
        </div>
      </div>
    );
  }

  if (variant === 'social') {
    return (
      <div
        className={`inline-flex flex-col items-center justify-center p-6 rounded-2xl bg-[#111519] border border-white/10 shadow-xl ${className}`}
      >
        <EmberCubeMark className="w-16 h-16 mb-3" />
        <span className="font-display font-black tracking-widest text-2xl">
          <span className="text-white">EMBER</span>
          <span className="text-[#F0A52B]">CUBE</span>
        </span>
      </div>
    );
  }

  // Main horizontal beveled 3D lockup
  return (
    <div className={`inline-flex items-center gap-3.5 whitespace-nowrap group ${className}`}>
      <EmberCubeMark className="w-12 h-12 sm:w-14 sm:h-14 shrink-0 transition-transform duration-300 group-hover:scale-105" />
      <div className="flex flex-col">
        <span className="font-display font-black tracking-widest text-2xl sm:text-3xl leading-none">
          <span className="text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">EMBER</span>
          <span className="text-[#F0A52B] drop-shadow-[0_2px_12px_rgba(240,165,43,0.5)]">CUBE</span>
        </span>
        <span className="text-[10px] sm:text-[11px] text-[#A5ADB5] tracking-[0.25em] uppercase font-bold mt-1">
          Minecraft Network
        </span>
      </div>
    </div>
  );
}
