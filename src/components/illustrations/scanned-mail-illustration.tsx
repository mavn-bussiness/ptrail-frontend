import React from "react";

interface IllustrationProps {
  className?: string;
  size?: number;
}

export function ScannedMailIllustration({ className = "", size = 160 }: IllustrationProps) {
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
        <linearGradient id="sm-scanner-body" x1="40" y1="110" x2="160" y2="160" gradientUnits="userSpaceOnUse">
          <stop stopColor="currentColor" stopOpacity="0.1" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0.03" />
        </linearGradient>

        <linearGradient id="sm-laser-grad" x1="30" y1="100" x2="170" y2="100" gradientUnits="userSpaceOnUse">
          <stop stopColor="#10B981" stopOpacity="0" />
          <stop offset="0.5" stopColor="#10B981" stopOpacity="0.9" />
          <stop offset="1" stopColor="#10B981" stopOpacity="0" />
        </linearGradient>

        <linearGradient id="sm-paper-grad" x1="60" y1="30" x2="140" y2="110" gradientUnits="userSpaceOnUse">
          <stop stopColor="#7B68EE" stopOpacity="0.8" />
          <stop offset="1" stopColor="#4F46E5" stopOpacity="0.9" />
        </linearGradient>

        <linearGradient id="sm-ambient" x1="100" y1="40" x2="100" y2="160" gradientUnits="userSpaceOnUse">
          <stop stopColor="#10B981" stopOpacity="0.18" />
          <stop offset="1" stopColor="#10B981" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Ambient Laser Glow */}
      <ellipse cx="100" cy="102" rx="60" ry="24" fill="url(#sm-ambient)" />

      {/* Physical Paper Sheet Entering Scanner Feed Slot */}
      <g>
        {/* Paper Shadow */}
        <path
          d="M68 36C68 33.8 69.8 32 72 32H128C130.2 32 132 33.8 132 36V100H68V36Z"
          fill="currentColor"
          fillOpacity="0.08"
        />

        {/* Paper Body */}
        <path
          d="M64 40C64 37.8 65.8 36 68 36H120L136 52V102H64V40Z"
          fill="url(#sm-paper-grad)"
        />

        {/* Fold Corner */}
        <path d="M120 36V52H136L120 36Z" fill="#FFFFFF" fillOpacity="0.3" />

        {/* Simulated Text Lines being scanned */}
        <line x1="74" y1="58" x2="105" y2="58" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.85" />
        <line x1="74" y1="68" x2="126" y2="68" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.6" />
        <line x1="74" y1="78" x2="118" y2="78" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.6" />
        <line x1="74" y1="88" x2="124" y2="88" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.6" />
        <line x1="74" y1="96" x2="98" y2="96" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.6" />
      </g>

      {/* Optical Scanner Feed Station (Isometric Bed) */}
      <path
        d="M32 108L96 138C98.5 139.2 101.5 139.2 104 138L168 108C170.8 106.7 172 103.5 170.8 100.8C169.8 98.8 167.8 97.5 165.6 97.5H34.4C31.5 97.5 29.2 100 29.3 102.9C29.4 105.1 30.5 107.2 32 108Z"
        fill="url(#sm-scanner-body)"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeOpacity="0.3"
      />

      {/* Intake Feed Slot Inset */}
      <path
        d="M58 104H142"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeOpacity="0.6"
      />

      {/* High-Tech Optical Scanner Laser Beam */}
      <line x1="42" y1="102" x2="158" y2="102" stroke="url(#sm-laser-grad)" strokeWidth="3" strokeLinecap="round" />
      <line x1="60" y1="102" x2="140" y2="102" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.8" />

      {/* Scanner Chassis Lower Tier */}
      <path
        d="M32 114L96 144C98.5 145.2 101.5 145.2 104 144L168 114V124L104 154C101.5 155.2 98.5 155.2 96 154L32 124V114Z"
        fill="currentColor"
        fillOpacity="0.05"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeOpacity="0.2"
      />

      {/* OCR Matrix Processing Glyphs */}
      <g opacity="0.85">
        <rect x="144" y="60" width="28" height="16" rx="3" fill="#10B981" fillOpacity="0.15" stroke="#10B981" strokeWidth="1" />
        <text x="148" y="71" fontSize="7" fontWeight="bold" fill="#10B981" fontFamily="monospace">OCR</text>
      </g>

      <g opacity="0.85">
        <rect x="28" y="68" width="26" height="16" rx="3" fill="#7B68EE" fillOpacity="0.15" stroke="#7B68EE" strokeWidth="1" />
        <text x="32" y="79" fontSize="7" fontWeight="bold" fill="#7B68EE" fontFamily="monospace">PDF</text>
      </g>

      {/* Status LED Lights */}
      <circle cx="152" cy="116" r="2.5" fill="#10B981" />
      <circle cx="160" cy="113" r="2.5" fill="#3B82F6" />
    </svg>
  );
}
