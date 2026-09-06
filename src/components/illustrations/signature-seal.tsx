import React from "react";

interface SignatureSealProps {
  className?: string;
  size?: number;
  signerName?: string;
  rank?: string;
  hash?: string;
}

export function SignatureSeal({
  className = "",
  size = 120,
  signerName = "EXECUTIVE DIRECTOR",
  rank = "RANK 2 AUTHORIZED",
  hash = "SHA-256: 7f8a...3319",
}: SignatureSealProps) {
  return (
    <div className={`relative inline-flex flex-col items-center select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 140 140"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="text-primary animate-in zoom-in-90 duration-200"
      >
        <defs>
          <linearGradient id="seal-ring-grad" x1="20" y1="20" x2="120" y2="120" gradientUnits="userSpaceOnUse">
            <stop stopColor="currentColor" />
            <stop offset="1" stopColor="#4F46E5" />
          </linearGradient>

          {/* Circular Text Path */}
          <path id="seal-text-path" d="M70, 70 m -50, 0 a 50,50 0 1,1 100,0 a 50,50 0 1,1 -100,0" />
        </defs>

        {/* Outer Serrated / Notched Border */}
        <circle cx="70" cy="70" r="64" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" opacity="0.4" />

        {/* Outer Solid Double Ring */}
        <circle cx="70" cy="70" r="58" stroke="currentColor" strokeWidth="2.5" />
        <circle cx="70" cy="70" r="53" stroke="currentColor" strokeWidth="1" opacity="0.6" />

        {/* Circular Embossed Text */}
        <text fontSize="7" fontWeight="bold" letterSpacing="0.18em" fill="currentColor" opacity="0.85">
          <textPath href="#seal-text-path" startOffset="50%" textAnchor="middle">
            OFFICIAL DIGITAL WORKFLOW SIGNATURE &bull; VERIFIED &bull;
          </textPath>
        </text>

        {/* Inner Solid Ring */}
        <circle cx="70" cy="70" r="41" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="70" cy="70" r="38" stroke="currentColor" strokeWidth="0.8" strokeDasharray="2 2" opacity="0.6" />

        {/* Inner Security Emblem: Certified Checkmark Badge with Ribbons */}
        <g transform="translate(46, 44)">
          {/* Central Shield */}
          <path
            d="M24 6L10 12V24C10 33 16 41 24 44C32 41 38 33 38 24V12L24 6Z"
            fill="currentColor"
            fillOpacity="0.1"
            stroke="currentColor"
            strokeWidth="1.5"
          />

          {/* Verification Checkmark */}
          <path
            d="M17 24L22 29L31 19"
            stroke="#10B981"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>

        {/* Decorative Stars */}
        <path d="M22 70L24 68L26 70L24 72Z" fill="currentColor" opacity="0.7" />
        <path d="M118 70L116 68L114 70L116 72Z" fill="currentColor" opacity="0.7" />
      </svg>

      {/* Under-Seal Security Metadata */}
      <div className="mt-1 text-center font-mono">
        <div className="text-[10px] font-bold tracking-wider text-foreground uppercase">{signerName}</div>
        <div className="text-[9px] font-medium text-emerald-600 dark:text-emerald-400">{rank}</div>
        <div className="text-[8px] text-muted-foreground">{hash}</div>
      </div>
    </div>
  );
}
