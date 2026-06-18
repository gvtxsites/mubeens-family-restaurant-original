import React from 'react';
import logoAsset from '@/src/assets/mubeens-logo.png.asset.json';

interface LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  animated?: boolean;
}

const sizeMap = {
  sm: 56,
  md: 110,
  lg: 200,
  xl: 320,
};

/**
 * Unified Mubeen's Family Restaurant logo — single source of truth across the app.
 * Uses the official uploaded PNG (text already embedded), so `showText` toggles
 * only an optional caption underneath.
 */
export default function MubeensLogo({
  className = '',
  size = 'md',
  showText = true,
  animated = false,
}: LogoProps) {
  const px = sizeMap[size];
  return (
    <div className={`flex flex-col items-center select-none ${className}`}>
      <img
        src={logoAsset.url}
        alt="Mubeen's Family Restaurant"
        width={px}
        height={px}
        draggable={false}
        className={`object-contain drop-shadow-[0_4px_18px_rgba(230,159,64,0.25)] ${
          animated ? 'animate-[logoFloat_7s_ease-in-out_infinite]' : ''
        }`}
        style={{ width: px, height: px }}
      />
      {/* The uploaded artwork already contains "MUBEEN'S — Family restaurant".
          showText is preserved for API compatibility but rendered as visually-hidden. */}
      {showText && <span className="sr-only">Mubeen&apos;s Family Restaurant</span>}
    </div>
  );
}
