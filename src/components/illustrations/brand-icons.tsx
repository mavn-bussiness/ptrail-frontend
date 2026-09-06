import React from "react";

interface IconProps {
  className?: string;
  size?: number;
}

/**
 * Official Google 4-color "G" Logo
 */
export function GoogleIcon({ className = "h-5 w-5", size }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.3-4.74 3.3-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  );
}

/**
 * Official Google Drive Iconic Tricolor Triangle Logo
 */
export function GoogleDriveIcon({ className = "h-5 w-5", size }: IconProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Top-Right Yellow Segment */}
      <path
        d="M61 35.3L42.7 3.6H21.3l18.3 31.7H61z"
        fill="#FFBA00"
      />
      {/* Left Green Segment */}
      <path
        d="M18.3 8.8L0 40.5l10.7 18.5L29 27.3 18.3 8.8z"
        fill="#00AC47"
      />
      {/* Bottom Blue Segment */}
      <path
        d="M28.7 40.5L18 59h35.3L64 40.5H28.7z"
        fill="#0066DA"
      />
    </svg>
  );
}

/**
 * Official 4-color Gmail Multi-Fold Envelope Logo
 */
export function GmailIcon({ className = "h-5 w-5", size }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Left Blue Pillar */}
      <path
        d="M3 18.5V7.7l4 3v7.8H4.5A1.5 1.5 0 0 1 3 18.5z"
        fill="#4285F4"
      />
      {/* Right Green Pillar */}
      <path
        d="M21 18.5V7.7l-4 3v7.8h2.5a1.5 1.5 0 0 0 1.5-1.5z"
        fill="#34A853"
      />
      {/* Red Center Flap */}
      <path
        d="M7 10.7L12 14.5l5-3.8V5.5c0-.9-1-1.4-1.7-.9L12 7.2 8.7 4.6c-.7-.5-1.7 0-1.7.9v5.2z"
        fill="#EA4335"
      />
      {/* Top-Left Yellow Accent */}
      <path
        d="M3 7.7c0-.8.9-1.3 1.6-.8L7 8.7v2L3 7.7z"
        fill="#FBBC05"
      />
      {/* Top-Right Red Accent */}
      <path
        d="M21 7.7c0-.8-.9-1.3-1.6-.8L17 8.7v2l4-3z"
        fill="#C5221F"
      />
    </svg>
  );
}

/**
 * Official Microsoft Outlook Logo
 */
export function OutlookIcon({ className = "h-5 w-5", size }: IconProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      width={size}
      height={size}
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Envelope Back & Cover */}
      <path
        d="M28 6H14v20h14a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2z"
        fill="#0072C6"
      />
      <path
        d="M28 6L19 14l-5-4V6h14z"
        fill="#005A9E"
        opacity="0.45"
      />
      <path
        d="M14 26l7-6 7 6H14z"
        fill="#005A9E"
        opacity="0.45"
      />
      <path
        d="M28 26l-9-8 9-8v16z"
        fill="#106EBE"
        opacity="0.6"
      />
      {/* Front Blue Card with O */}
      <rect
        x="2"
        y="7"
        width="15"
        height="18"
        rx="2"
        fill="#0078D4"
      />
      <ellipse
        cx="9.5"
        cy="16"
        rx="4"
        ry="5"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.2"
      />
    </svg>
  );
}

/**
 * Official Microsoft OneDrive Cloud Logo
 */
export function OneDriveIcon({ className = "h-5 w-5", size }: IconProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      width={size}
      height={size}
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M19 10a7 7 0 0 0-6.6 4.6A5.5 5.5 0 0 0 8 19.5 5.5 5.5 0 0 0 13.5 25h11a5.5 5.5 0 0 0 5.5-5.5 5.5 5.5 0 0 0-4.7-5.4A7 7 0 0 0 19 10z"
        fill="#0078D4"
      />
      <path
        d="M13.5 25H7a5 5 0 0 1-5-5 5 5 0 0 1 4.5-5 6.5 6.5 0 0 1 6.2-4.5 6.4 6.4 0 0 1 4.2 1.6A7 7 0 0 0 19 10a7 7 0 0 0-6.6 4.6A5.5 5.5 0 0 0 8 19.5 5.5 5.5 0 0 0 13.5 25z"
        fill="#0364B8"
        opacity="0.3"
      />
      <path
        d="M24.5 14.1A5.5 5.5 0 0 0 19 10a7 7 0 0 0-6.6 4.6 5.5 5.5 0 0 0-4.4 4.9 5.5 5.5 0 0 1 4-4.5A7 7 0 0 1 19 11a5.5 5.5 0 0 1 5.5 3.1z"
        fill="#28A8EA"
        opacity="0.75"
      />
    </svg>
  );
}
