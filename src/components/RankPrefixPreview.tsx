/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import type { PrefixColorPalette } from '../types/store';

interface RankPrefixPreviewProps {
  rankName: string;
  prefixTextureUrl?: string;
  prefixTagText?: string;
  prefixColors?: PrefixColorPalette;
  size?: 'sm' | 'md' | 'lg';
  samplePlayer?: string;
}

const OFFICIAL_PREFIX_TEXTURES: Record<string, string> = {
  TITAN: '/assets/rank-prefixes/titan.svg',
  PRIMAL: '/assets/rank-prefixes/primal.svg',
  CHAMPION: '/assets/rank-prefixes/champion.svg',
};

export function RankPrefixPreview({
  rankName,
  prefixTextureUrl,
  prefixTagText,
  size = 'md',
  samplePlayer = 'Player',
}: RankPrefixPreviewProps) {
  const tagLabel = (prefixTagText || rankName).trim().toUpperCase();
  const officialTexture =
    OFFICIAL_PREFIX_TEXTURES[tagLabel] ||
    OFFICIAL_PREFIX_TEXTURES[rankName.trim().toUpperCase()];
  // Elite is intentionally text-only until its real texture is supplied; don't reuse a fake badge.
  const textureUrl = officialTexture || (tagLabel === 'ELITE' ? undefined : prefixTextureUrl);
  const height = size === 'lg' ? 22 : size === 'sm' ? 16 : 20;

  return (
    <div className={`rounded-lg bg-[#0B0D0F] border border-white/10 ${size === 'lg' ? 'px-3.5 py-2.5' : size === 'sm' ? 'px-2.5 py-1.5' : 'px-3 py-2'} flex items-center justify-between gap-3 min-w-0`}>
      <div className="flex items-center gap-2 min-w-0 overflow-hidden">
        {textureUrl ? (
          <img
            src={textureUrl}
            alt={`${tagLabel} rank prefix`}
            title={`${tagLabel} rank prefix`}
            className="pixelated shrink-0 object-contain"
            style={{ height, maxWidth: size === 'lg' ? 180 : 150, width: 'auto' }}
            draggable={false}
          />
        ) : (
          <span className="shrink-0 font-mono font-bold tracking-wide text-white/90 text-xs">
            {tagLabel}
          </span>
        )}
        <span className={`font-mono truncate ${size === 'lg' ? 'text-sm' : size === 'sm' ? 'text-xs' : 'text-[13px]'} text-white font-medium`}>
          {samplePlayer}
          <span className="text-[#A5ADB5]">: gg!</span>
        </span>
      </div>
      <span className="text-[11px] text-[#A5ADB5] shrink-0 font-medium">Tag Preview</span>
    </div>
  );
}
