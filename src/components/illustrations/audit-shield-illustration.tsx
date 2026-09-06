import React from "react";

interface IllustrationProps {
  className?: string;
  size?: number;
}

export function AuditShieldIllustration({ className = "", size = 150 }: IllustrationProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 180 180"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`inline-block ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="as-shield-grad" x1="45" y1="25" x2="135" y2="145" gradientUnits="userSpaceOnUse">
          <stop stopColor="#7B68EE" stopOpacity="0.8" />
          <stop offset="1" stopColor="#4F46E5" stopOpacity="0.95" />
        </linearGradient>

        <linearGradient id="as-glow" x1="90" y1="30" x2="90" y2="150" gradientUnits="userSpaceOnUse">
          <stop stopColor="#7B68EE" stopOpacity="0.2" />
          <stop offset="1" stopColor="#7B68EE" stopOpacity="0" />
        </linearGradient>

        <linearGradient id="as-check" x1="80" y1="70" x2="105" y2="95" gradientUnits="userSpaceOnUse">
          <stop stopColor="#10B981" />
          <stop offset="1" stopColor="#059669" />
        </linearGradient>
      </defs>

      {/* Ambient Radial Glow */}
      <circle cx="90" cy="90" r="65" fill="url(#as-glow)" />

      {/* Security Concentric Rings */}
      <circle cx="90" cy="90" r="70" stroke="currentColor" strokeWidth="1" strokeDasharray="4 4" strokeOpacity="0.15" />
      <circle cx="90" cy="90" r="54" stroke="currentColor" strokeWidth="1" strokeDasharray="2 3" strokeOpacity="0.2" />

      {/* Shield Base Geometry */}
      <path
        d="M90 28L48 46V86C48 116 66 142 90 152C114 142 132 116 132 86V46L90 28Z"
        fill="url(#as-shield-grad)"
        stroke="#FFFFFF"
        strokeWidth="1.5"
        strokeOpacity="0.4"
      />

      {/* Inner Shield Bevel Highlight */}
      <path
        d="M90 34L54 50V86C54 112 69 135 90 144V34Z"
        fill="#FFFFFF"
        fillOpacity="0.1"
      />

      {/* Central Immutable Lock / Ledger Emblem */}
      <rect x="74" y="80" width="32" height="24" rx="4" fill="#FFFFFF" />
      <path
        d="M80 80V72C80 66.5 84.5 62 90 62C95.5 62 100 66.5 100 72V80"
        stroke="#FFFFFF"
        strokeWidth="3.5"
        strokeLinecap="round"
      />

      {/* Keyhole / Checkmark Inside Lock */}
      <circle cx="90" cy="90" r="2.5" fill="#4F46E5" />
      <path d="M89 91.5L88 97H92L91 91.5" fill="#4F46E5" />

      {/* Verified Floating Ribbon Badge */}
      <g>
        <circle cx="124" cy="62" r="14" fill="#FFFFFF" />
        <circle cx="124" cy="62" r="12" fill="url(#as-check)" />
        <path
          d="M119 62L122.5 65.5L129 59"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      {/* Cryptographic Hash Ledger Nodes */}
      <g opacity="0.8">
        <circle cx="42" cy="74" r="3" fill="#10B981" />
        <line x1="42" y1="74" x2="48" y2="78" stroke="currentColor" strokeWidth="1" strokeOpacity="0.3" />
        <circle cx="42" cy="104" r="3" fill="#60A5FA" />
        <line x1="42" y1="104" x2="48" y2="98" stroke="currentColor" strokeWidth="1" strokeOpacity="0.3" />
      </g>
    </svg>
  );
}
