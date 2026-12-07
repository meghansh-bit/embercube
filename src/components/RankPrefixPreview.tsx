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

export function RankPrefixPreview({
  rankName,
  prefixTextureUrl,
  prefixTagText,
  prefixColors,
  size = 'md',
  samplePlayer = 'Player',
}: RankPrefixPreviewProps) {
  const tagLabel = (prefixTagText || rankName).toUpperCase();
  const colors = prefixColors || {
    bg: '#1D232A',
    border: '#F0A52B',
    text: '#FFFFFF',
    accent: '#F0A52B',
  };

  const getIconForTag = (label: string) => {
    switch (label) {
      case 'PRIMAL': return '⚔ ';
      case 'TITAN': return '🐎 ';
      case 'CHAMPION': return '⚔ ';
      case 'ELITE': return '✦ ';
      default: return '◆ ';
    }
  };

  const paddingClass =
    size === 'lg' ? 'px-3.5 py-2.5' : size === 'sm' ? 'px-2.5 py-1.5' : 'px-3 py-2';

  return (
    <div
      className={`rounded-lg bg-[#0B0D0F] border border-white/10 ${paddingClass} flex items-center justify-between gap-3`}
    >
      <div className="flex items-center gap-2 min-w-0 overflow-hidden">
        <div
          className="inline-flex items-center font-mono font-bold tracking-wider select-none shrink-0"
          style={{
            backgroundColor: colors.bg,
            border: `2px solid ${colors.border}`,
            boxShadow: `inset 0 1px 0 rgba(255,255,255,0.2), 0 3px 6px rgba(0,0,0,0.5)`,
            color: colors.accent,
            fontSize: size === 'lg' ? '13px' : size === 'sm' ? '10px' : '11px',
            padding: size === 'lg' ? '3px 10px' : '2px 8px',
            borderRadius: '4px',
          }}
        >
          <span className="opacity-90">{getIconForTag(tagLabel)}</span>
          <span>{tagLabel}</span>
        </div>
        <span
          className={`font-mono truncate ${
            size === 'lg' ? 'text-sm' : size === 'sm' ? 'text-xs' : 'text-[13px]'
          } text-white font-medium`}
        >
          {samplePlayer}
          <span className="text-[#A5ADB5]">: gg!</span>
        </span>
      </div>

      <span className="text-[11px] text-[#A5ADB5] shrink-0 font-medium">
        Tag Preview
      </span>
    </div>
  );
}
