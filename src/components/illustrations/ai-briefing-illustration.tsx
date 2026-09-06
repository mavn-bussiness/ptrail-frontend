import React from "react";

interface IllustrationProps {
  className?: string;
  size?: number;
}

export function AiBriefingIllustration({ className = "", size = 180 }: IllustrationProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 220 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`inline-block select-none ${className}`}
      aria-hidden="true"
    >
      <defs>
        {/* Glowing gradients */}
        <linearGradient id="ai-glow-pulse" x1="110" y1="30" x2="110" y2="190" gradientUnits="userSpaceOnUse">
          <stop stopColor="#7B68EE" stopOpacity="0.32" />
          <stop offset="0.7" stopColor="#8B5CF6" stopOpacity="0.12" />
          <stop offset="1" stopColor="#7B68EE" stopOpacity="0" />
        </linearGradient>

        <linearGradient id="ai-core-grad" x1="85" y1="85" x2="135" y2="135" gradientUnits="userSpaceOnUse">
          <stop stopColor="#9061F9" />
          <stop offset="0.5" stopColor="#7B68EE" />
          <stop offset="1" stopColor="#4F46E5" />
        </linearGradient>

        <linearGradient id="ai-sheet-grad-1" x1="40" y1="60" x2="180" y2="160" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFFFFF" stopOpacity="0.9" />
          <stop offset="1" stopColor="#F3F4F6" stopOpacity="0.65" />
        </linearGradient>

        <linearGradient id="ai-sheet-dark-grad" x1="40" y1="60" x2="180" y2="160" gradientUnits="userSpaceOnUse">
          <stop stopColor="#1F2430" stopOpacity="0.85" />
          <stop offset="1" stopColor="#141822" stopOpacity="0.95" />
        </linearGradient>

        <linearGradient id="ai-chip-grad" x1="80" y1="130" x2="140" y2="165" gradientUnits="userSpaceOnUse">
          <stop stopColor="#10B981" />
          <stop offset="1" stopColor="#059669" />
        </linearGradient>

        <linearGradient id="ai-accent-cyan" x1="60" y1="100" x2="120" y2="140" gradientUnits="userSpaceOnUse">
          <stop stopColor="#06B6D4" />
          <stop offset="1" stopColor="#3B82F6" />
        </linearGradient>

        {/* Soft Drop Shadows */}
        <filter id="ai-drop-core" x="70" y="70" width="80" height="80" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feDropShadow dx="0" dy="8" stdDeviation="12" floodColor="#7B68EE" floodOpacity="0.45" />
        </filter>

        <filter id="ai-drop-sheet" x="30" y="80" width="160" height="100" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feDropShadow dx="0" dy="10" stdDeviation="14" floodColor="#000000" floodOpacity="0.12" />
        </filter>
      </defs>

      {/* Ambient background pulse circle */}
      <circle cx="110" cy="110" r="85" fill="url(#ai-glow-pulse)" />

      {/* Hexagonal / Isometric Grid lines (ambient data grid) */}
      <g stroke="currentColor" strokeOpacity="0.08" strokeWidth="1" strokeDasharray="3 3">
        <line x1="30" y1="110" x2="190" y2="110" />
        <line x1="60" y1="60" x2="160" y2="160" />
        <line x1="60" y1="160" x2="160" y2="60" />
        <circle cx="110" cy="110" r="55" />
      </g>

      {/* Lower Isometric Foundation Layer (Document Registry Base) */}
      <g filter="url(#ai-drop-sheet)">
        <path
          d="M45 130L110 162C112 163 115 163 117 162L182 130C185 128.5 185 124.5 182 123L117 91C115 90 112 90 110 91L45 123C42 124.5 42 128.5 45 130Z"
          className="fill-card stroke-border"
          strokeWidth="1.5"
        />
        {/* Layer thickness edges */}
        <path
          d="M45 130L45 138C45 140 47 141.5 49 142.5L110 172C112 173 115 173 117 172L178 142.5C180 141.5 182 140 182 138L182 130L117 162C115 163 112 163 110 162L45 130Z"
          className="fill-muted/40 stroke-border/60"
          strokeWidth="1"
        />
      </g>

      {/* Secondary Holographic Float Sheet (Queue Metrics) */}
      <path
        d="M60 108L110 133C112 134 115 134 117 133L167 108C170 106.5 170 102.5 167 101L117 76C115 75 112 75 110 76L60 101C57 102.5 57 106.5 60 108Z"
        fill="url(#ai-sheet-grad-1)"
        stroke="#7B68EE"
        strokeOpacity="0.4"
        strokeWidth="1.5"
        className="dark:hidden"
      />
      <path
        d="M60 108L110 133C112 134 115 134 117 133L167 108C170 106.5 170 102.5 167 101L117 76C115 75 112 75 110 76L60 101C57 102.5 57 106.5 60 108Z"
        fill="url(#ai-sheet-dark-grad)"
        stroke="#7B68EE"
        strokeOpacity="0.4"
        strokeWidth="1.5"
        className="hidden dark:inline"
      />

      {/* Data Tracks on Sheet */}
      <path d="M85 96L105 106" stroke="#7B68EE" strokeWidth="2.5" strokeLinecap="round" strokeOpacity="0.7" />
      <path d="M115 111L140 98" stroke="#10B981" strokeWidth="2.5" strokeLinecap="round" strokeOpacity="0.8" />
      <path d="M92 108L110 117" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.25" />

      {/* Central Floating Neural AI Prism / Diamond */}
      <g filter="url(#ai-drop-core)">
        {/* Upper Diamond Pyramidal facet */}
        <polygon
          points="110,48 138,82 110,98 82,82"
          fill="url(#ai-core-grad)"
        />
        {/* Left facet */}
        <polygon
          points="82,82 110,98 110,126 82,102"
          fill="#4F46E5"
          fillOpacity="0.9"
        />
        {/* Right facet */}
        <polygon
          points="138,82 110,98 110,126 138,102"
          fill="#7B68EE"
        />
        {/* Front Highlight line */}
        <line x1="110" y1="48" x2="110" y2="126" stroke="#FFFFFF" strokeWidth="1.5" strokeOpacity="0.6" />
      </g>

      {/* Orbiting Satellite Data Nodes */}
      {/* Node 1: Top Right Sparkle */}
      <g className="animate-pulse">
        <circle cx="156" cy="62" r="5" fill="#10B981" />
        <circle cx="156" cy="62" r="8" stroke="#10B981" strokeWidth="1" strokeOpacity="0.4" />
      </g>

      {/* Node 2: Left Cyan Pulse */}
      <g>
        <circle cx="58" cy="86" r="4.5" fill="url(#ai-accent-cyan)" />
        <circle cx="58" cy="86" r="8" stroke="#06B6D4" strokeWidth="1" strokeOpacity="0.35" />
      </g>

      {/* Node 3: Bottom Emerald Status Pill */}
      <g>
        <rect x="86" y="148" width="48" height="16" rx="8" fill="url(#ai-chip-grad)" />
        <circle cx="94" cy="156" r="3" fill="#FFFFFF" />
        <line x1="102" y1="156" x2="124" y2="156" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
      </g>

      {/* ClickUp Signature 4-Point AI Sparkles */}
      {/* Sparkle A: Upper Left */}
      <path
        d="M74 44C74 48 71 51 67 51C71 51 74 54 74 58C74 54 77 51 81 51C77 51 74 48 74 44Z"
        fill="#F59E0B"
      />
      {/* Sparkle B: Lower Right */}
      <path
        d="M172 88C172 91 169 93 166 93C169 93 172 95 172 98C172 95 174 93 177 93C174 93 172 91 172 88Z"
        fill="#EC4899"
      />
      {/* Sparkle C: Far Right Top */}
      <path
        d="M142 34C142 37 140 39 137 39C140 39 142 41 142 44C142 41 144 39 147 39C144 39 142 37 142 34Z"
        fill="#7B68EE"
      />
    </svg>
  );
}
