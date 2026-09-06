import React from "react";

interface Props {
  size?: number;
  className?: string;
}

/**
 * KanbanEmptyIllustration — shown when a kanban column has zero cards.
 * Small, minimal isometric illustration of an empty tray.
 */
export function KanbanEmptyIllustration({ size = 80, className = "" }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <ellipse cx="40" cy="56" rx="26" ry="8" fill="currentColor" fillOpacity="0.06" />
      {/* tray base */}
      <rect x="16" y="44" width="48" height="12" rx="4" fill="currentColor" fillOpacity="0.08" stroke="currentColor" strokeOpacity="0.15" strokeWidth="1" />
      {/* tray sides */}
      <path d="M16 50 Q16 44 22 44" stroke="currentColor" strokeOpacity="0.2" strokeWidth="1" fill="none" />
      <path d="M64 50 Q64 44 58 44" stroke="currentColor" strokeOpacity="0.2" strokeWidth="1" fill="none" />
      {/* floating doc outline */}
      <rect x="27" y="22" width="26" height="34" rx="4" fill="#7B68EE" fillOpacity="0.06" stroke="#7B68EE" strokeWidth="1" strokeDasharray="3 2" />
      {/* lines on doc */}
      <rect x="31" y="30" width="18" height="2.5" rx="1.2" fill="#7B68EE" fillOpacity="0.25" />
      <rect x="31" y="35" width="14" height="2.5" rx="1.2" fill="#7B68EE" fillOpacity="0.15" />
      <rect x="31" y="40" width="16" height="2.5" rx="1.2" fill="#7B68EE" fillOpacity="0.15" />
      {/* plus icon */}
      <circle cx="40" cy="24" r="7" fill="#7B68EE" fillOpacity="0.12" />
      <path d="M40 21v6M37 24h6" stroke="#7B68EE" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
