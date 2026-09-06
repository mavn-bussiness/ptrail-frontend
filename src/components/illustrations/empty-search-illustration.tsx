import React from "react";

interface IllustrationProps {
  className?: string;
  size?: number;
}

export function EmptySearchIllustration({ className = "", size = 150 }: IllustrationProps) {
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
        <linearGradient id="es-folder-back" x1="30" y1="50" x2="140" y2="130" gradientUnits="userSpaceOnUse">
          <stop stopColor="currentColor" stopOpacity="0.12" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0.04" />
        </linearGradient>

        <linearGradient id="es-folder-front" x1="25" y1="80" x2="155" y2="145" gradientUnits="userSpaceOnUse">
          <stop stopColor="currentColor" stopOpacity="0.08" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0.02" />
        </linearGradient>

        <linearGradient id="es-lens-grad" x1="85" y1="75" x2="135" y2="125" gradientUnits="userSpaceOnUse">
          <stop stopColor="#7B68EE" stopOpacity="0.25" />
          <stop offset="1" stopColor="#4F46E5" stopOpacity="0.05" />
        </linearGradient>

        <linearGradient id="es-handle-grad" x1="125" y1="115" x2="155" y2="145" gradientUnits="userSpaceOnUse">
          <stop stopColor="#7B68EE" />
          <stop offset="1" stopColor="#5B21B6" />
        </linearGradient>
      </defs>

      {/* Subtle Background Target Ring */}
      <circle cx="90" cy="90" r="65" stroke="currentColor" strokeWidth="1" strokeDasharray="4 4" strokeOpacity="0.15" />
      <circle cx="90" cy="90" r="45" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" strokeOpacity="0.1" />

      {/* Isometric Open Dossier Folder (Back) */}
      <path
        d="M32 64C32 60.7 34.7 58 38 58H66L78 70H142C145.3 70 148 72.7 148 76V126C148 129.3 145.3 132 142 132H38C34.7 132 32 129.3 32 126V64Z"
        fill="url(#es-folder-back)"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeOpacity="0.3"
      />

      {/* Floating Document Sheet Inside Folder */}
      <rect
        x="50"
        y="42"
        width="60"
        height="70"
        rx="4"
        fill="currentColor"
        fillOpacity="0.06"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeOpacity="0.25"
      />
      <line x1="58" y1="52" x2="82" y2="52" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.4" />
      <line x1="58" y1="60" x2="100" y2="60" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.25" />
      <line x1="58" y1="68" x2="94" y2="68" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.25" />
      <line x1="58" y1="76" x2="78" y2="76" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.2" />

      {/* Folder Front Flap (Angled Open) */}
      <path
        d="M24 88C24 85.8 25.8 84 28 84H64L76 92H152C154.2 92 156 93.8 156 96L148 136C147.6 138.2 145.7 140 143.5 140H32C29.8 140 28 138.2 27.6 136L24 88Z"
        fill="url(#es-folder-front)"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeOpacity="0.3"
      />

      {/* High-Precision Modern Magnifying Glass (Search Discovery) */}
      <g>
        {/* Glass Rim Shadow */}
        <circle cx="106" cy="94" r="26" stroke="#7B68EE" strokeWidth="3.5" />
        <circle cx="106" cy="94" r="24.2" fill="url(#es-lens-grad)" />

        {/* Lens reflection glint */}
        <path
          d="M92 84C95.5 80 100.5 77.5 106 77.5"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinecap="round"
          strokeOpacity="0.8"
        />

        {/* Question Mark / Search Indicator in center of lens */}
        <path
          d="M103 88C103 86.3 104.3 85 106 85C107.7 85 109 86.3 109 88C109 89.5 108 90.5 106.8 91.2C106 91.7 105.5 92.5 105.5 93.5V94.5"
          stroke="#7B68EE"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="105.5" cy="98.5" r="1.2" fill="#7B68EE" />

        {/* Handle */}
        <rect
          x="124"
          y="112"
          width="9"
          height="28"
          rx="4.5"
          transform="rotate(-45 124 112)"
          fill="url(#es-handle-grad)"
          stroke="#4F46E5"
          strokeWidth="1"
        />
      </g>

      {/* Floating Accent Elements */}
      <circle cx="44" cy="48" r="3" fill="#F59E0B" fillOpacity="0.8" />
      <circle cx="152" cy="62" r="2" fill="#10B981" />
      <path d="M142 38L144 42L148 44L144 46L142 50L140 46L136 44L140 42L142 38Z" fill="#7B68EE" fillOpacity="0.7" />
    </svg>
  );
}
