import React, { useState } from 'react';
import type { StoreCategoryName } from '../types/store';

interface ProductArtworkProps {
  artworkUrl?: string;
  artworkTheme: string;
  category: StoreCategoryName;
  name: string;
  className?: string;
}

export interface TierPalette {
  primary: string;
  secondary: string;
  glow: string;
  metal: string;
  border: string;
  hoverBorder: string;
  shadow: string;
  rarityLabel?: string;
}

export const THEME_PALETTES: Record<string, TierPalette> = {
  starter: {
    primary: '#94A3B8',
    secondary: '#E2E8F0',
    glow: '#475569',
    metal: '#1E252E',
    border: 'border-slate-400/25',
    hoverBorder: 'hover:border-slate-300/60',
    shadow: 'hover:shadow-[0_18px_42px_rgba(148,163,184,0.12)]',
  },
  bolt: {
    primary: '#38BDF8',
    secondary: '#BAE6FD',
    glow: '#0369A1',
    metal: '#14222F',
    border: 'border-sky-400/30',
    hoverBorder: 'hover:border-sky-400/65',
    shadow: 'hover:shadow-[0_18px_42px_rgba(56,189,248,0.15)]',
  },
  knight: {
    primary: '#45C878',
    secondary: '#86EFAC',
    glow: '#15803D',
    metal: '#16241B',
    border: 'border-emerald-400/25',
    hoverBorder: 'hover:border-emerald-400/60',
    shadow: 'hover:shadow-[0_18px_42px_rgba(69,200,120,0.14)]',
  },
  elite: {
    primary: '#38BDF8',
    secondary: '#BAE6FD',
    glow: '#0369A1',
    metal: '#14222F',
    border: 'border-sky-400/30',
    hoverBorder: 'hover:border-sky-400/65',
    shadow: 'hover:shadow-[0_18px_42px_rgba(56,189,248,0.15)]',
  },
  emperor: {
    primary: '#F0A52B',
    secondary: '#FFCA66',
    glow: '#B45309',
    metal: '#261D11',
    border: 'border-[#F0A52B]/35',
    hoverBorder: 'hover:border-[#FFCA66]/75',
    shadow: 'hover:shadow-[0_18px_42px_rgba(240,165,43,0.16)]',
  },
  legend: {
    primary: '#FFCA66',
    secondary: '#FEF08A',
    glow: '#EA580C',
    metal: '#2D1A10',
    border: 'border-orange-400/40',
    hoverBorder: 'hover:border-[#FFCA66]/85',
    shadow: 'hover:shadow-[0_18px_44px_rgba(234,88,12,0.18)]',
  },
  common: {
    primary: '#A5ADB5',
    secondary: '#E2E8F0',
    glow: '#475569',
    metal: '#1C2229',
    border: 'border-slate-300/20',
    hoverBorder: 'hover:border-slate-300/55',
    shadow: 'hover:shadow-[0_18px_42px_rgba(148,163,184,0.12)]',
    rarityLabel: 'Common Rarity',
  },
  rare: {
    primary: '#38BDF8',
    secondary: '#7DD3FC',
    glow: '#0284C7',
    metal: '#122233',
    border: 'border-sky-400/30',
    hoverBorder: 'hover:border-sky-300/70',
    shadow: 'hover:shadow-[0_18px_42px_rgba(56,189,248,0.16)]',
    rarityLabel: 'Rare Rarity',
  },
  epic: {
    primary: '#F59E0B',
    secondary: '#FDE68A',
    glow: '#B45309',
    metal: '#261D11',
    border: 'border-amber-400/35',
    hoverBorder: 'hover:border-amber-300/75',
    shadow: 'hover:shadow-[0_18px_42px_rgba(245,158,11,0.16)]',
    rarityLabel: 'Epic Rarity',
  },
  legendary: {
    primary: '#F0A52B',
    secondary: '#FFCA66',
    glow: '#D97706',
    metal: '#2A1B0E',
    border: 'border-[#F0A52B]/40',
    hoverBorder: 'hover:border-[#FFCA66]/85',
    shadow: 'hover:shadow-[0_18px_44px_rgba(240,165,43,0.18)]',
    rarityLabel: 'Legendary Rarity',
  },
  mythic: {
    primary: '#FFCA66',
    secondary: '#FFF3C4',
    glow: '#C2410C',
    metal: '#2D160F',
    border: 'border-orange-400/45',
    hoverBorder: 'hover:border-[#FFCA66]/90',
    shadow: 'hover:shadow-[0_18px_46px_rgba(240,165,43,0.22)]',
    rarityLabel: 'Mythic Rarity',
  },
};

// Seed data stores source-tree paths; resolve them through Vite's asset graph for production.
const bundledArtwork = import.meta.glob('../assets/images/*', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

export function ProductArtwork({
  artworkUrl,
  artworkTheme,
  category,
  name,
  className = 'w-full aspect-[4/3]',
}: ProductArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const palette = THEME_PALETTES[artworkTheme] || THEME_PALETTES.emperor;

  // Resolve artwork paths saved by the admin/seed catalog through Vite's
  // production asset manifest. Keep remote and public URLs unchanged.
  const sourceAssetPath = artworkUrl?.replace(/^\/?src\/assets\/images\//, '../assets/images/');
  const resolvedArtworkUrl = artworkUrl
    ? bundledArtwork[sourceAssetPath || ''] || artworkUrl
    : undefined;

  if (artworkUrl && !imgFailed) {
    return (
      <div
        className={`relative overflow-hidden bg-[#0E1216] flex items-center justify-center ${className}`}
      >
        <img
          src={resolvedArtworkUrl}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
        {/* Subtle tier-tinted inner rim & dark card seam blend */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            boxShadow: `inset 0 0 0 1px ${palette.primary}33`,
            background:
              'linear-gradient(to top, #151A1F 0%, rgba(21,26,31,0.2) 28%, transparent 55%)',
          }}
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-[#0E1216] flex items-center justify-center ${className}`}
      style={{
        backgroundImage: `radial-gradient(circle at 50% 42%, ${palette.glow}38 0%, #0E1216 74%)`,
      }}
    >
      {/* Subtle voxel grid backdrop */}
      <div
        className="absolute inset-0 opacity-[0.07] pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      />

      {category === 'Ranks' ? (
        <svg
          viewBox="0 0 200 150"
          className="w-44 h-36 drop-shadow-[0_14px_22px_rgba(0,0,0,0.7)]"
          aria-hidden="true"
        >
          {/* Stone Voxel Pedestal */}
          <polygon points="56,118 100,136 144,118 100,100" fill="#202730" stroke={palette.primary} strokeOpacity="0.35" strokeWidth="1.2" />
          <polygon points="56,118 100,136 100,144 56,126" fill="#13181E" />
          <polygon points="144,118 100,136 100,144 144,126" fill="#0B0E12" />

          {/* Distinct Crest Silhouette by Theme */}
          {artworkTheme === 'starter' ? (
            <g>
              {/* Forged Iron Ingot Shield */}
              <polygon points="100,22 138,38 134,86 100,112 66,86 62,38" fill={palette.metal} stroke={palette.primary} strokeWidth="2.5" />
              <polygon points="100,36 122,46 120,80 100,98 80,80 78,46" fill="#101419" />
              <polygon points="100,48 114,62 100,82 86,62" fill={palette.primary} />
            </g>
          ) : artworkTheme === 'knight' ? (
            <g>
              {/* Crossed Emerald Sword Crest */}
              <polygon points="100,20 138,42 132,90 100,114 68,90 62,42" fill={palette.metal} stroke={palette.primary} strokeWidth="2.5" />
              <rect x="96" y="34" width="8" height="54" fill={palette.secondary} />
              <rect x="82" y="72" width="36" height="7" fill={palette.primary} />
              <rect x="95" y="80" width="10" height="12" fill="#0B0D0F" />
            </g>
          ) : (
            <g>
              {/* Sapphire / Obsidian Diamond Prism */}
              <polygon points="100,16 140,48 128,96 100,116 72,96 60,48" fill={palette.metal} stroke={palette.primary} strokeWidth="2.5" />
              <polygon points="100,32 122,56 100,96 78,56" fill={palette.primary} />
              <polygon points="100,32 122,56 100,64" fill={palette.secondary} />
            </g>
          )}
        </svg>
      ) : artworkTheme === 'common' ? (
        /* Bespoke 3D Iron-Riveted Oak Crate + Steel Key */
        <svg
          viewBox="0 0 200 150"
          className="w-60 h-44 drop-shadow-[0_18px_28px_rgba(0,0,0,0.8)]"
          aria-hidden="true"
        >
          {/* Torchlit Pedestal Base */}
          <ellipse cx="100" cy="126" rx="60" ry="14" fill="#94A3B8" opacity="0.14" />
          <polygon points="36,112 100,140 164,112 100,84" fill="#212832" stroke="#64748B" strokeOpacity="0.4" strokeWidth="1.2" />
          {/* Isometric Oak Chest */}
          <polygon points="56,42 100,22 144,42 100,62" fill="#785230" stroke="#CBD5E1" strokeWidth="2.2" strokeLinejoin="round" />
          <polygon points="56,42 100,62 100,114 56,94" fill="#5A3D22" stroke="#94A3B8" strokeWidth="2.2" strokeLinejoin="round" />
          <polygon points="144,42 100,62 100,114 144,94" fill="#422B16" stroke="#64748B" strokeWidth="2.2" strokeLinejoin="round" />
          {/* Iron Bands & Lock Clasp */}
          <polygon points="56,62 100,82 144,62 144,69 100,89 56,69" fill="#CBD5E1" opacity="0.92" />
          <rect x="94" y="74" width="12" height="16" rx="2" fill="#F1F5F9" stroke="#0B0D0F" strokeWidth="1.8" />
          {/* Diagonal Forged Steel Key */}
          <g transform="translate(140 96) rotate(-28)">
            <rect x="-28" y="-9" width="18" height="18" rx="2.5" fill="#1E2329" stroke="#F1F5F9" strokeWidth="2.5" />
            <rect x="-10" y="-3.5" width="28" height="7" fill="#CBD5E1" />
            <rect x="9" y="3.5" width="4.5" height="8" fill="#E2E8F0" />
            <rect x="15" y="3.5" width="4.5" height="10" fill="#94A3B8" />
          </g>
        </svg>
      ) : artworkTheme === 'rare' ? (
        /* Bespoke 3D Lapis-Sapphire Crystal Crate + Enchanted Key */
        <svg
          viewBox="0 0 200 150"
          className="w-60 h-44 drop-shadow-[0_18px_28px_rgba(2,132,199,0.42)]"
          aria-hidden="true"
        >
          {/* Floating Crystal Glow Base */}
          <ellipse cx="100" cy="126" rx="58" ry="14" fill="#0284C7" opacity="0.32" />
          <polygon points="40,114 100,138 160,114 100,90" fill="#112030" stroke="#38BDF8" strokeOpacity="0.4" strokeWidth="1.2" />
          {/* Isometric Deep-Slate & Sapphire Crate */}
          <polygon points="54,40 100,18 146,40 100,62" fill="#1A324B" stroke="#7DD3FC" strokeWidth="2.2" strokeLinejoin="round" />
          <polygon points="54,40 100,62 100,116 54,94" fill="#122336" stroke="#38BDF8" strokeWidth="2.2" strokeLinejoin="round" />
          <polygon points="146,40 100,62 100,116 146,94" fill="#0B1624" stroke="#0284C7" strokeWidth="2.2" strokeLinejoin="round" />
          {/* Glowing Crystal Core Trim */}
          <polygon points="100,32 122,42 100,52 78,42" fill="#BAE6FD" opacity="0.95" />
          <rect x="93" y="72" width="14" height="18" rx="2" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="1.8" />
          {/* Floating Sapphire Shards */}
          <polygon points="34,54 41,40 48,54 41,66" fill="#7DD3FC" opacity="0.9" />
          <polygon points="154,46 161,32 168,46 161,58" fill="#38BDF8" opacity="0.85" />
          {/* Arcane Sapphire Key */}
          <g transform="translate(142 98) rotate(-32)">
            <polygon points="-30,0 -19,-11 -8,0 -19,11" fill="#122233" stroke="#BAE6FD" strokeWidth="2.5" />
            <rect x="-8" y="-3.5" width="30" height="7" fill="#38BDF8" />
            <rect x="11" y="3.5" width="4.5" height="8" fill="#BAE6FD" />
            <rect x="17" y="3.5" width="4.5" height="11" fill="#7DD3FC" />
          </g>
        </svg>
      ) : (
        /* Generic Collectible Crate Fallback */
        <svg
          viewBox="0 0 200 150"
          className="w-48 h-36 drop-shadow-[0_14px_24px_rgba(0,0,0,0.75)]"
          aria-hidden="true"
        >
          <polygon points="60,44 100,24 140,44 100,64" fill={palette.metal} stroke={palette.primary} strokeWidth="2.2" />
          <polygon points="60,44 100,64 100,112 60,92" fill="#12161C" stroke={palette.primary} strokeWidth="2.2" />
          <polygon points="140,44 100,64 100,112 140,92" fill="#0B0E12" stroke={palette.primary} strokeWidth="2.2" />
          <rect x="94" y="72" width="12" height="16" rx="2" fill={palette.secondary} />
        </svg>
      )}
    </div>
  );
}
