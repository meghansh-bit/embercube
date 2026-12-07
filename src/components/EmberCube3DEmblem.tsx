import React from 'react';
import { useReducedMotion } from 'motion/react';

interface EmberCube3DEmblemProps {
  className?: string;
}

/**
 * Large sculptural 3D isometric obsidian & molten-ember cube emblem
 * with restrained animated atmospheric lighting and metallic gold bevels.
 */
export function EmberCube3DEmblem({ className = '' }: EmberCube3DEmblemProps) {
  const prefersReduced = useReducedMotion();

  return (
    <div
      className={`relative flex items-center justify-center select-none ${className}`}
      aria-hidden="true"
    >
      {/* Ambient volcanic furnace halo */}
      <div
        className={`absolute w-56 h-56 sm:w-68 sm:h-68 rounded-full pointer-events-none blur-3xl ${
          prefersReduced ? 'opacity-60' : 'animate-ember-halo'
        }`}
        style={{
          background:
            'radial-gradient(circle, rgba(240, 165, 43, 0.34) 0%, rgba(229, 124, 36, 0.16) 45%, rgba(11, 13, 15, 0) 75%)',
        }}
      />

      {/* Subtle forge pedestal shadow */}
      <div
        className="absolute bottom-2 w-44 sm:w-52 h-8 rounded-full bg-black/75 blur-xl pointer-events-none"
      />

      {/* 3D Isometric Voxel Cube + Orbital Gold Frame */}
      <div className={prefersReduced ? '' : 'animate-ember-float'}>
        <svg
          viewBox="0 0 260 260"
          className="w-48 h-48 sm:w-64 sm:h-64 drop-shadow-[0_24px_38px_rgba(0,0,0,0.8)]"
          fill="none"
        >
          <defs>
            <linearGradient id="ec-top-face" x1="65" y1="30" x2="195" y2="110" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#262D35" />
              <stop offset="55%" stopColor="#171C22" />
              <stop offset="100%" stopColor="#111519" />
            </linearGradient>
            <linearGradient id="ec-left-face" x1="40" y1="78" x2="130" y2="218" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#1C2229" />
              <stop offset="100%" stopColor="#0C0F12" />
            </linearGradient>
            <linearGradient id="ec-right-face" x1="130" y1="126" x2="220" y2="196" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#14191F" />
              <stop offset="100%" stopColor="#080A0C" />
            </linearGradient>
            <linearGradient id="ec-gold-edge" x1="40" y1="28" x2="220" y2="226" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFCA66" />
              <stop offset="50%" stopColor="#F0A52B" />
              <stop offset="100%" stopColor="#C85D15" />
            </linearGradient>
            <radialGradient id="ec-lava-core" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFF0B3" />
              <stop offset="42%" stopColor="#FFCA66" />
              <stop offset="78%" stopColor="#F0A52B" />
              <stop offset="100%" stopColor="#C85D15" />
            </radialGradient>
          </defs>

          {/* Subtle octagonal metallic rune ring behind cube */}
          <polygon
            points="130,14 212,48 246,130 212,212 130,246 48,212 14,130 48,48"
            stroke="rgba(240,165,43,0.16)"
            strokeWidth="1.25"
            strokeDasharray="6 6"
          />

          {/* Isometric Obsidian Cube Base */}
          {/* Top Face */}
          <polygon
            points="130,30 214,76 130,122 46,76"
            fill="url(#ec-top-face)"
            stroke="url(#ec-gold-edge)"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />

          {/* Left Face */}
          <polygon
            points="46,76 130,122 130,222 46,176"
            fill="url(#ec-left-face)"
            stroke="url(#ec-gold-edge)"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />

          {/* Right Face */}
          <polygon
            points="214,76 130,122 130,222 214,176"
            fill="url(#ec-right-face)"
            stroke="url(#ec-gold-edge)"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />

          {/* Inner Recessed Metallic Armor Plates */}
          <polygon
            points="130,44 196,80 130,112 64,80"
            fill="#101419"
            stroke="rgba(255,202,102,0.35)"
            strokeWidth="1.2"
          />
          <polygon
            points="58,92 118,125 118,205 58,172"
            fill="#0D1014"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="1.2"
          />
          <polygon
            points="202,92 142,125 142,205 202,172"
            fill="#0A0D10"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth="1.2"
          />

          {/* Top Molten Ember Crown Core */}
          <polygon
            points="130,58 164,77 130,96 96,77"
            fill="url(#ec-lava-core)"
          />
          <polygon
            points="130,65 151,77 130,89 109,77"
            fill="#FFF7D6"
            opacity="0.82"
          />

          {/* Molten Lava Cracks & Core Veins (Left Face) */}
          <path
            d="M118 125 L98 142 L98 162 L76 174 M98 152 L72 138"
            stroke="#F0A52B"
            strokeWidth="3.5"
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
          <path
            d="M118 125 L98 142 L98 162 L76 174 M98 152 L72 138"
            stroke="#FFF0B3"
            strokeWidth="1.2"
            strokeLinecap="square"
          />

          {/* Molten Lava Cracks & Core Veins (Right Face) */}
          <path
            d="M142 125 L164 144 L164 168 L186 178 M164 148 L188 134"
            stroke="#E57C24"
            strokeWidth="3.5"
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
          <path
            d="M142 125 L164 144 L164 168 L186 178 M164 148 L188 134"
            stroke="#FFCA66"
            strokeWidth="1.2"
            strokeLinecap="square"
          />

          {/* Central Molten Seam Highlight */}
          <line
            x1="130"
            y1="122"
            x2="130"
            y2="220"
            stroke="#FFCA66"
            strokeWidth="2.8"
            opacity="0.92"
          />

          {/* Rising Voxel Flame Shards */}
          <rect x="125" y="12" width="10" height="10" fill="#FFCA66" opacity="0.9" />
          <rect x="96" y="24" width="6" height="6" fill="#F0A52B" opacity="0.8" />
          <rect x="160" y="22" width="7" height="7" fill="#FFCA66" opacity="0.75" />
          <rect x="34" y="114" width="6" height="6" fill="#E57C24" opacity="0.7" />
          <rect x="220" y="120" width="6" height="6" fill="#F0A52B" opacity="0.75" />
        </svg>
      </div>
    </div>
  );
}
