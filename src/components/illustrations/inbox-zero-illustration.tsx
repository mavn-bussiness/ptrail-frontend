import React from "react";

interface IllustrationProps {
  className?: string;
  size?: number;
}

export function InboxZeroIllustration({ className = "", size = 160 }: IllustrationProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`inline-block ${className}`}
      aria-hidden="true"
    >
      <defs>
        {/* Gradients */}
        <linearGradient id="iz-tray-grad" x1="40" y1="90" x2="160" y2="160" gradientUnits="userSpaceOnUse">
          <stop stopColor="currentColor" stopOpacity="0.12" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0.04" />
        </linearGradient>

        <linearGradient id="iz-doc-grad" x1="60" y1="50" x2="140" y2="120" gradientUnits="userSpaceOnUse">
          <stop stopColor="#7B68EE" stopOpacity="0.85" />
          <stop offset="1" stopColor="#4F46E5" stopOpacity="0.95" />
        </linearGradient>

        <linearGradient id="iz-check-grad" x1="90" y1="70" x2="110" y2="90" gradientUnits="userSpaceOnUse">
          <stop stopColor="#10B981" />
          <stop offset="1" stopColor="#059669" />
        </linearGradient>

        <linearGradient id="iz-glow" x1="100" y1="40" x2="100" y2="160" gradientUnits="userSpaceOnUse">
          <stop stopColor="#7B68EE" stopOpacity="0.25" />
          <stop offset="1" stopColor="#7B68EE" stopOpacity="0" />
        </linearGradient>

        {/* Shadow filter */}
        <filter id="iz-drop" x="40" y="50" width="120" height="110" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feDropShadow dx="0" dy="6" stdDeviation="8" floodColor="#7B68EE" floodOpacity="0.2" />
        </filter>
      </defs>

      {/* Ambient background glow ring */}
      <circle cx="100" cy="105" r="70" fill="url(#iz-glow)" />

      {/* Isometric Archival Document Tray (Base) */}
      <path
        d="M36 126L96 156C98.5 157.2 101.5 157.2 104 156L164 126C167.5 124.2 168.8 120 167 116.5C166 114.5 164 113.2 161.8 113.2H150L100 138L50 113.2H38.2C34.4 113.2 31.5 116.5 32 120.3C32.4 122.8 33.9 125 36 126Z"
        fill="url(#iz-tray-grad)"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeOpacity="0.25"
      />

      {/* Tray Front Lip Cutout */}
      <path
        d="M74 125L97 136.5C98.8 137.4 101.2 137.4 103 136.5L126 125"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeOpacity="0.4"
      />

      {/* Floating Cleared Document Dossier (Tilted, with Drop Shadow) */}
      <g filter="url(#iz-drop)">
        {/* Backing Sheet */}
        <path
          d="M72 58C72 55.8 73.8 54 76 54H116L134 72V122C134 124.2 132.2 126 130 126H76C73.8 126 72 124.2 72 122V58Z"
          fill="currentColor"
          fillOpacity="0.08"
          stroke="currentColor"
          strokeWidth="1"
          strokeOpacity="0.2"
        />

        {/* Primary Stamped Document */}
        <path
          d="M62 48C62 45.8 63.8 44 66 44H108L128 64V114C128 116.2 126.2 118 124 118H66C63.8 118 62 116.2 62 114V48Z"
          fill="url(#iz-doc-grad)"
        />

        {/* Folded Corner */}
        <path
          d="M108 44V60C108 62.2 109.8 64 112 64H128L108 44Z"
          fill="#FFFFFF"
          fillOpacity="0.3"
        />

        {/* High-density mock document text lines */}
        <line x1="72" y1="62" x2="98" y2="62" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.9" />
        <line x1="72" y1="72" x2="116" y2="72" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.6" />
        <line x1="72" y1="80" x2="110" y2="80" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.6" />
        <line x1="72" y1="88" x2="102" y2="88" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.6" />
        <line x1="72" y1="96" x2="88" y2="96" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.5" />
      </g>

      {/* Floating Checkmark Badge (Success Seal) */}
      <g>
        <circle cx="126" cy="104" r="16" fill="#FFFFFF" />
        <circle cx="126" cy="104" r="14" fill="url(#iz-check-grad)" />
        <path
          d="M120.5 104L124.5 108L132 100"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      {/* Floating Sparkles / Celebration Accents */}
      {/* Top Right Sparkle */}
      <path
        d="M148 42L150.5 48L156.5 50.5L150.5 53L148 59L145.5 53L139.5 50.5L145.5 48L148 42Z"
        fill="#FBBF24"
      />
      {/* Top Left Mini Star */}
      <path
        d="M48 64L49.5 68L53.5 69.5L49.5 71L48 75L46.5 71L42.5 69.5L46.5 68L48 64Z"
        fill="#7B68EE"
        fillOpacity="0.8"
      />
      {/* Bottom Floating Pill Dot */}
      <circle cx="158" cy="88" r="2.5" fill="#34D399" />
      <circle cx="44" cy="98" r="2" fill="#F472B6" />
      <circle cx="112" cy="30" r="1.5" fill="#60A5FA" />
    </svg>
  );
}
