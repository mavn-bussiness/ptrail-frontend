import React from "react";

interface Props {
  size?: number;
  className?: string;
}

/** Invoice / Finance document icon */
export function InvoiceIcon({ size = 16, className = "" }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <rect x="3" y="2" width="14" height="16" rx="2.5" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth="1.4" />
      <rect x="6" y="6" width="8" height="1.5" rx="0.75" fill="currentColor" fillOpacity="0.5" />
      <rect x="6" y="9" width="6" height="1.5" rx="0.75" fill="currentColor" fillOpacity="0.35" />
      <circle cx="10" cy="13.5" r="2" fill="currentColor" fillOpacity="0.7" />
      <path d="M10 12.3v.8M10 14v.2" stroke="white" strokeWidth="0.9" strokeLinecap="round" />
    </svg>
  );
}

/** Contract / Legal document icon */
export function ContractIcon({ size = 16, className = "" }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <rect x="3" y="2" width="14" height="16" rx="2.5" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth="1.4" />
      <rect x="6" y="6" width="8" height="1.5" rx="0.75" fill="currentColor" fillOpacity="0.5" />
      <rect x="6" y="9" width="5" height="1.5" rx="0.75" fill="currentColor" fillOpacity="0.35" />
      {/* Signature pen */}
      <path d="M7 14.5c0 0 2-1.5 3-1 1 .5 1.5 1 2.5 0.5" stroke="currentColor" strokeOpacity="0.8" strokeWidth="1.2" strokeLinecap="round" fill="none" />
      <path d="M13 12.5l1-1.5-0.8-0.5-1 1.5 0.8 0.5z" fill="currentColor" fillOpacity="0.6" />
    </svg>
  );
}

/** Compliance / Audit / Shield icon */
export function ComplianceIcon({ size = 16, className = "" }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <path d="M10 2.5L3.5 5v5c0 3.5 2.8 6.5 6.5 7.5 3.7-1 6.5-4 6.5-7.5V5L10 2.5z" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M7 10l2 2 4-4" stroke="currentColor" strokeOpacity="0.9" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Scanned / Physical document icon */
export function ScannedDocIcon({ size = 16, className = "" }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      {/* Scanner bed */}
      <rect x="2" y="7" width="16" height="9" rx="2" fill="currentColor" fillOpacity="0.08" stroke="currentColor" strokeWidth="1.3" />
      {/* Scan laser */}
      <line x1="2" y1="11" x2="18" y2="11" stroke="currentColor" strokeOpacity="0.6" strokeWidth="1.2" strokeLinecap="round" />
      {/* Document */}
      <rect x="6" y="3" width="8" height="10" rx="1.5" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.1" />
      <rect x="7.5" y="5" width="5" height="1" rx="0.5" fill="currentColor" fillOpacity="0.4" />
      <rect x="7.5" y="7" width="4" height="1" rx="0.5" fill="currentColor" fillOpacity="0.25" />
    </svg>
  );
}

/** Purchase Order icon */
export function PurchaseOrderIcon({ size = 16, className = "" }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <rect x="3" y="2" width="14" height="16" rx="2.5" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth="1.4" />
      {/* Table rows */}
      <rect x="6" y="6" width="8" height="1.2" rx="0.6" fill="currentColor" fillOpacity="0.45" />
      <rect x="6" y="8.5" width="8" height="1.2" rx="0.6" fill="currentColor" fillOpacity="0.3" />
      <rect x="6" y="11" width="8" height="1.2" rx="0.6" fill="currentColor" fillOpacity="0.3" />
      {/* Total line */}
      <rect x="6" y="14" width="8" height="1.5" rx="0.75" fill="currentColor" fillOpacity="0.55" />
    </svg>
  );
}

/** Offer Letter / HR document icon */
export function OfferLetterIcon({ size = 16, className = "" }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      {/* Envelope body */}
      <rect x="2.5" y="5" width="15" height="10.5" rx="2" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth="1.4" />
      {/* Envelope flap */}
      <path d="M2.5 7l7.5 5.5L17.5 7" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

/** Generic / Default document icon */
export function GenericDocIcon({ size = 16, className = "" }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <path d="M5 3h7l5 5v9a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2z" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth="1.4" />
      <path d="M12 3v5h5" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="6.5" y="10" width="7" height="1.2" rx="0.6" fill="currentColor" fillOpacity="0.4" />
      <rect x="6.5" y="13" width="5" height="1.2" rx="0.6" fill="currentColor" fillOpacity="0.28" />
    </svg>
  );
}
