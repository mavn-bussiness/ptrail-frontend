import React from "react";

interface Props {
  size?: number;
  className?: string;
}

/**
 * WorkflowHeroIllustration — isometric document approval pipeline.
 * Used on the Login page left-panel as a hero graphic.
 * Pure inline SVG, zero external dependencies.
 */
export function WorkflowHeroIllustration({ size = 340, className = "" }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 340 340"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* ── Background gradient blob ── */}
      <ellipse cx="170" cy="210" rx="130" ry="90" fill="#7B68EE" fillOpacity="0.08" />

      {/* ── Document stack (back) ── */}
      <rect x="82" y="90" width="110" height="145" rx="8" fill="#22242e" stroke="#383b4a" strokeWidth="1.5" />
      <rect x="78" y="86" width="110" height="145" rx="8" fill="#2a2d3a" stroke="#383b4a" strokeWidth="1.5" />
      <rect x="74" y="82" width="110" height="145" rx="8" fill="#30334a" stroke="#4f4f6a" strokeWidth="1.5" />

      {/* ── Main document (front) ── */}
      <rect x="68" y="78" width="118" height="150" rx="9" fill="#1e2030" stroke="#7B68EE" strokeWidth="1.5" />

      {/* Document header stripe */}
      <rect x="68" y="78" width="118" height="28" rx="9" fill="#7B68EE" fillOpacity="0.18" />
      <rect x="68" y="96" width="118" height="10" fill="#7B68EE" fillOpacity="0.08" />

      {/* PTrail logo mark */}
      <circle cx="82" cy="92" r="7" fill="#7B68EE" fillOpacity="0.7" />
      <text x="82" y="96.5" textAnchor="middle" fill="white" fontSize="7" fontWeight="bold">PT</text>

      {/* Document title line */}
      <rect x="96" y="87" width="60" height="4" rx="2" fill="#9ca3af" fillOpacity="0.6" />
      <rect x="96" y="94" width="40" height="3" rx="1.5" fill="#6b7280" fillOpacity="0.4" />

      {/* Content lines */}
      <rect x="80" y="116" width="90" height="3.5" rx="1.5" fill="#4B5563" />
      <rect x="80" y="123" width="75" height="3.5" rx="1.5" fill="#4B5563" />
      <rect x="80" y="130" width="84" height="3.5" rx="1.5" fill="#4B5563" />
      <rect x="80" y="140" width="60" height="3.5" rx="1.5" fill="#374151" />
      <rect x="80" y="147" width="82" height="3.5" rx="1.5" fill="#374151" />
      <rect x="80" y="154" width="52" height="3.5" rx="1.5" fill="#374151" />

      {/* Signature block */}
      <rect x="80" y="168" width="64" height="16" rx="4" fill="#7B68EE" fillOpacity="0.12" stroke="#7B68EE" strokeWidth="0.75" strokeDasharray="3 2" />
      <rect x="83" y="174" width="30" height="2" rx="1" fill="#7B68EE" fillOpacity="0.5" />
      <rect x="83" y="178" width="18" height="2" rx="1" fill="#7B68EE" fillOpacity="0.3" />

      {/* ── Green approval stamp ── */}
      <circle cx="156" cy="190" r="24" fill="#10B981" fillOpacity="0.15" stroke="#10B981" strokeWidth="2" />
      <circle cx="156" cy="190" r="18" fill="#10B981" fillOpacity="0.1" stroke="#10B981" strokeWidth="1" strokeDasharray="4 2" />
      {/* Checkmark */}
      <path d="M147 190l5.5 6 11-12" stroke="#10B981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <text x="156" y="208" textAnchor="middle" fill="#10B981" fontSize="5.5" fontWeight="bold" letterSpacing="1">APPROVED</text>

      {/* ── Right panel: Workflow steps ── */}
      <rect x="208" y="72" width="76" height="160" rx="10" fill="#1c1f2d" stroke="#2d3048" strokeWidth="1.5" />

      {/* Step 1 – Draft */}
      <circle cx="222" cy="96" r="7" fill="#7B68EE" />
      <path d="M219 96l2 2 4-4" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="233" y="91" width="38" height="3" rx="1.5" fill="#7B68EE" fillOpacity="0.7" />
      <rect x="233" y="97" width="28" height="2.5" rx="1.2" fill="#6b7280" fillOpacity="0.5" />

      {/* Connector */}
      <line x1="222" y1="103" x2="222" y2="118" stroke="#374151" strokeWidth="1" strokeDasharray="3 2" />

      {/* Step 2 – In Review */}
      <circle cx="222" cy="125" r="7" fill="#F59E0B" />
      <circle cx="222" cy="125" r="3" fill="white" fillOpacity="0.8" />
      <rect x="233" y="120" width="38" height="3" rx="1.5" fill="#F59E0B" fillOpacity="0.7" />
      <rect x="233" y="126" width="30" height="2.5" rx="1.2" fill="#6b7280" fillOpacity="0.5" />

      {/* Connector */}
      <line x1="222" y1="132" x2="222" y2="147" stroke="#374151" strokeWidth="1" strokeDasharray="3 2" />

      {/* Step 3 – Approved */}
      <circle cx="222" cy="154" r="7" fill="#10B981" />
      <path d="M219 154l2 2 4-4" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="233" y="149" width="38" height="3" rx="1.5" fill="#10B981" fillOpacity="0.7" />
      <rect x="233" y="155" width="26" height="2.5" rx="1.2" fill="#6b7280" fillOpacity="0.5" />

      {/* Connector */}
      <line x1="222" y1="161" x2="222" y2="176" stroke="#374151" strokeWidth="1" strokeDasharray="3 2" />

      {/* Step 4 – Stamped */}
      <circle cx="222" cy="183" r="7" fill="#8B5CF6" />
      <text x="222" y="186.5" textAnchor="middle" fill="white" fontSize="7" fontWeight="bold">✦</text>
      <rect x="233" y="178" width="38" height="3" rx="1.5" fill="#8B5CF6" fillOpacity="0.7" />
      <rect x="233" y="184" width="22" height="2.5" rx="1.2" fill="#6b7280" fillOpacity="0.5" />

      {/* ── Floating mini badges ── */}
      {/* SLA badge */}
      <rect x="60" y="244" width="70" height="22" rx="11" fill="#EF4444" fillOpacity="0.12" stroke="#EF4444" strokeWidth="1" />
      <text x="95" y="258" textAnchor="middle" fill="#EF4444" fontSize="8.5" fontWeight="700">SLA 2h left</text>

      {/* AI badge */}
      <rect x="190" y="244" width="84" height="22" rx="11" fill="#7B68EE" fillOpacity="0.15" stroke="#7B68EE" strokeWidth="1" />
      <circle cx="205" cy="255" r="5" fill="#7B68EE" fillOpacity="0.5" />
      <text x="220" y="258" fill="#A78BFA" fontSize="8.5" fontWeight="700">AI Briefing</text>

      {/* ── Decorative particles ── */}
      <circle cx="62" cy="68" r="3" fill="#7B68EE" fillOpacity="0.4" />
      <circle cx="284" cy="78" r="4" fill="#10B981" fillOpacity="0.3" />
      <circle cx="54" cy="200" r="2.5" fill="#F59E0B" fillOpacity="0.5" />
      <circle cx="296" cy="230" r="3" fill="#7B68EE" fillOpacity="0.25" />
      <circle cx="168" cy="56" r="4" fill="#8B5CF6" fillOpacity="0.3" />
      <circle cx="250" cy="52" r="2" fill="#10B981" fillOpacity="0.4" />
    </svg>
  );
}
