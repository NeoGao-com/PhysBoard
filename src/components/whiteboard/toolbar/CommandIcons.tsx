"use client";

import React from "react";
import {
  IconBucket,
  IconChart,
  IconChemistry,
  IconCircle,
  IconCommand,
  IconCube3D,
  IconCursor,
  IconEraser,
  IconFormula,
  IconFountain,
  IconFullscreen,
  IconFunction,
  IconHandTouch,
  IconMarquee,
  IconMath,
  IconPdf,
  IconPen,
  IconPhysics,
  IconPoint,
  IconPolygon,
  IconRealWorld,
  IconSegment,
  IconSimLab,
  IconTriangle2D,
  type IconProps,
} from "./ToolbarIcons";

const svgBase = (
  size: number,
  color = "#312e81",
  className?: string
): React.SVGProps<SVGSVGElement> => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: color,
  strokeWidth: 1.75,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  className,
  style: { flexShrink: 0, display: "block" },
  "aria-hidden": true,
});

// --- Drawing Extensions ---
export const IconLine: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#1d4ed8", className)} {...props}>
    <line x1="3.5" y1="20.5" x2="20.5" y2="3.5" stroke="#2563eb" strokeWidth={2} />
    <path d="M16.5 3.5h4v4M7.5 20.5h-4v-4" stroke="#6366f1" strokeWidth={1.7} />
    <circle cx="9.2" cy="14.8" r="2" fill="#60a5fa" stroke="#1e40af" strokeWidth={1.2} />
    <circle cx="14.8" cy="9.2" r="2" fill="#f472b6" stroke="#9d174d" strokeWidth={1.2} />
  </svg>
);

export const IconRay: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#1d4ed8", className)} {...props}>
    <line x1="5.5" y1="18.5" x2="19.5" y2="4.5" stroke="#2563eb" strokeWidth={2.1} />
    <path d="M14.5 4.5h5v5" stroke="#2563eb" strokeWidth={2} />
    <circle cx="5.5" cy="18.5" r="2.8" fill="#60a5fa" stroke="#1e40af" strokeWidth={1.4} />
    <circle cx="4.8" cy="17.8" r="0.8" fill="#ffffff" stroke="none" />
  </svg>
);

export const IconVector: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#2563eb", className)} {...props}>
    <line x1="4" y1="16" x2="19.2" y2="8.2" stroke="#2563eb" strokeWidth={2.1} />
    <path d="M14.8 6.8l5 1.1-2.5 4.4z" fill="#60a5fa" stroke="#1e40af" strokeWidth={1.3} />
    <circle cx="4" cy="16" r="2" fill="#f472b6" stroke="#9d174d" strokeWidth={1.2} />
  </svg>
);

// --- Plane Geometry ---
export const IconTriangleRightIso: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#0f766e", className)} {...props}>
    <path d="M4.5 19.5h15l-15-15v15z" fill="#ccfbf1" stroke="#0f766e" strokeWidth={1.75} />
    <path d="M4.5 15.5h4v4" fill="#fde68a" stroke="#d97706" strokeWidth={1.4} />
    <line x1="3" y1="12" x2="6" y2="12" stroke="#e11d48" strokeWidth={1.6} />
    <line x1="12" y1="18" x2="12" y2="21" stroke="#e11d48" strokeWidth={1.6} />
  </svg>
);

export const IconTriangleIso: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#0f766e", className)} {...props}>
    <polygon points="12 3.5 19.5 20 4.5 20" fill="#ccfbf1" stroke="#0f766e" strokeWidth={1.75} />
    <line x1="6.4" y1="12.2" x2="9.4" y2="13.2" stroke="#e11d48" strokeWidth={1.6} />
    <line x1="14.6" y1="13.2" x2="17.6" y2="12.2" stroke="#e11d48" strokeWidth={1.6} />
    <circle cx="12" cy="3.5" r="1.4" fill="#f472b6" stroke="none" />
  </svg>
);

export const IconTriangleEqui: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#0f766e", className)} {...props}>
    <polygon points="12 4 20.2 19 3.8 19" fill="#99f6e4" stroke="#0f766e" strokeWidth={1.75} />
    <circle cx="12" cy="13.6" r="1.6" fill="#fbbf24" stroke="#b45309" strokeWidth={1} />
  </svg>
);

export const IconAltitude: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#0f766e", className)} {...props}>
    <polygon points="12 4 20 19.5 4 19.5" fill="#ecfdf5" stroke="#0f766e" strokeWidth={1.6} />
    <line x1="12" y1="4" x2="12" y2="19.5" stroke="#e11d48" strokeWidth={1.8} />
    <path d="M12 16h3.5v3.5" fill="#fde68a" stroke="#d97706" strokeWidth={1.3} />
  </svg>
);

export const IconMedian: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#0f766e", className)} {...props}>
    <polygon points="12 4 20 19.5 4 19.5" fill="#ecfdf5" stroke="#0f766e" strokeWidth={1.6} />
    <line x1="12" y1="4" x2="12" y2="19.5" stroke="#2563eb" strokeWidth={1.8} />
    <circle cx="12" cy="19.5" r="2.2" fill="#f472b6" stroke="#9d174d" strokeWidth={1.1} />
  </svg>
);

export const IconBisector: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#0f766e", className)} {...props}>
    <path d="M4.5 19.5L19 5M4.5 19.5H20" stroke="#0f766e" strokeWidth={1.8} />
    <line x1="4.5" y1="19.5" x2="19.5" y2="13" stroke="#e11d48" strokeWidth={1.8} />
    <path d="M10.5 13.5a7.5 7.5 0 0 1 1.8 6" stroke="#d97706" strokeWidth={1.4} fill="#fef3c7" fillOpacity={0.5} />
  </svg>
);

export const IconTriCenter: React.FC<IconProps & { letter: "G" | "H" }> = ({
  size = 16,
  letter,
  className,
  ...props
}) => (
  <svg {...svgBase(size, "#0f766e", className)} {...props}>
    <circle
      cx="12"
      cy="12"
      r="8.5"
      fill={letter === "G" ? "#fef3c7" : "#fce7f3"}
      stroke={letter === "G" ? "#d97706" : "#be185d"}
      strokeWidth={1.7}
    />
    <text
      x="12"
      y="16"
      textAnchor="middle"
      fontSize="12"
      fontWeight="800"
      fill={letter === "G" ? "#92400e" : "#9d174d"}
      stroke="none"
      fontFamily="system-ui, sans-serif"
    >
      {letter}
    </text>
  </svg>
);

export const IconCircumcircle: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#0284c7", className)} {...props}>
    <circle cx="12" cy="12" r="8.5" fill="#e0f2fe" stroke="#0284c7" strokeWidth={1.6} />
    <polygon points="12 4 19 16.8 5 16.8" fill="#ffffff" fillOpacity={0.7} stroke="#0f766e" strokeWidth={1.5} />
    <circle cx="12" cy="12" r="1.6" fill="#f472b6" stroke="none" />
  </svg>
);

export const IconIncircle: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#0f766e", className)} {...props}>
    <polygon points="12 3.5 20.5 19.5 3.5 19.5" fill="#ccfbf1" stroke="#0f766e" strokeWidth={1.6} />
    <circle cx="12" cy="14.2" r="4.8" fill="#bae6fd" stroke="#0284c7" strokeWidth={1.5} />
    <circle cx="12" cy="14.2" r="1.3" fill="#e11d48" stroke="none" />
  </svg>
);

export const IconMidpoint: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#0f766e", className)} {...props}>
    <line x1="4" y1="18" x2="20" y2="6" stroke="#0f766e" strokeWidth={1.9} />
    <circle cx="12" cy="12" r="3.4" fill="#f472b6" stroke="#9d174d" strokeWidth={1.4} />
    <circle cx="11.1" cy="11.1" r="0.9" fill="#ffffff" stroke="none" />
  </svg>
);

export const IconPerpBisector: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#0f766e", className)} {...props}>
    <line x1="3.5" y1="12" x2="20.5" y2="12" stroke="#0f766e" strokeWidth={1.8} />
    <line x1="12" y1="3.5" x2="12" y2="20.5" stroke="#2563eb" strokeDasharray="3 2" strokeWidth={1.8} />
    <path d="M12 8.5h3.5V12" fill="#fde68a" stroke="#d97706" strokeWidth={1.3} />
    <circle cx="12" cy="12" r="1.7" fill="#f472b6" stroke="none" />
  </svg>
);

export const IconPerpendicular: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#0f766e", className)} {...props}>
    <line x1="3.5" y1="18.5" x2="20.5" y2="18.5" stroke="#0f766e" strokeWidth={1.9} />
    <line x1="12" y1="4.5" x2="12" y2="18.5" stroke="#0284c7" strokeWidth={1.9} />
    <path d="M12 14h4.5v4.5" fill="#fde68a" stroke="#d97706" strokeWidth={1.4} />
  </svg>
);

export const IconParallel: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#0f766e", className)} {...props}>
    <line x1="4" y1="15.5" x2="17" y2="4.5" stroke="#0f766e" strokeWidth={2} />
    <line x1="7" y1="19.5" x2="20" y2="8.5" stroke="#0284c7" strokeWidth={2} />
    <path d="M9.5 11l2-1.7M12.5 15l2-1.7" stroke="#f472b6" strokeWidth={1.8} />
  </svg>
);

export const IconIntersect: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#0f766e", className)} {...props}>
    <line x1="4.5" y1="4.5" x2="19.5" y2="19.5" stroke="#0284c7" strokeWidth={1.9} />
    <line x1="19.5" y1="4.5" x2="4.5" y2="19.5" stroke="#0f766e" strokeWidth={1.9} />
    <circle cx="12" cy="12" r="3" fill="#f472b6" stroke="#9d174d" strokeWidth={1.3} />
    <circle cx="11.2" cy="11.2" r="0.8" fill="#ffffff" stroke="none" />
  </svg>
);

export const IconReflect: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#0f766e", className)} {...props}>
    <line x1="12" y1="3.5" x2="12" y2="20.5" stroke="#64748b" strokeDasharray="3 2" strokeWidth={1.6} />
    <circle cx="6.2" cy="12" r="2.7" fill="#bae6fd" stroke="#0284c7" strokeWidth={1.4} />
    <circle cx="17.8" cy="12" r="2.7" fill="#fbcfe8" stroke="#be185d" strokeWidth={1.4} />
    <path d="M9.2 12h5.6" stroke="#94a3b8" strokeDasharray="1.5 1.5" strokeWidth={1.3} />
  </svg>
);

export const IconTangent: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#0284c7", className)} {...props}>
    <circle cx="10.5" cy="13.5" r="6" fill="#e0f2fe" stroke="#0284c7" strokeWidth={1.7} />
    <line x1="8" y1="4.2" x2="20.2" y2="13.5" stroke="#e11d48" strokeWidth={1.9} />
    <circle cx="14.2" cy="8.9" r="2" fill="#fbbf24" stroke="#b45309" strokeWidth={1.1} />
  </svg>
);

export const IconRect2D: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#0f766e", className)} {...props}>
    <rect x="3.5" y="6.5" width="17" height="11" rx="1.8" fill="#ccfbf1" stroke="#0f766e" strokeWidth={1.75} />
    <path d="M3.5 14h3.5v3.5" fill="#fde68a" stroke="#d97706" strokeWidth={1.3} />
  </svg>
);

export const IconSquare2D: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#0f766e", className)} {...props}>
    <rect x="4.5" y="4.5" width="15" height="15" rx="1.8" fill="#99f6e4" stroke="#0f766e" strokeWidth={1.75} />
    <path d="M4.5 15.5h4v4" fill="#fde68a" stroke="#d97706" strokeWidth={1.3} />
  </svg>
);

export const IconPgram2D: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#0f766e", className)} {...props}>
    <polygon points="7.5 6 20.5 6 16.5 18 3.5 18" fill="#ccfbf1" stroke="#0f766e" strokeWidth={1.75} />
  </svg>
);

export const IconRhombus2D: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#0f766e", className)} {...props}>
    <polygon points="12 3.5 20 12 12 20.5 4 12" fill="#e0f2fe" stroke="#0284c7" strokeWidth={1.75} />
    <circle cx="12" cy="12" r="1.4" fill="#f472b6" stroke="none" />
  </svg>
);

export const IconConstructMarks: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#047857", className)} {...props}>
    <rect x="4" y="4" width="16" height="16" rx="4" fill="#d1fae5" stroke="#059669" strokeWidth={1.7} />
    <path d="M8.5 12.2l2.6 2.6 4.8-5.4" stroke="#047857" strokeWidth={2.2} />
  </svg>
);

// --- Space 3D ---
export const IconPyramid3D: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#6d28d9", className)} {...props}>
    <polygon points="12 3.5 4 16.5 13 20 20 15" fill="#ede9fe" stroke="#6d28d9" strokeWidth={1.65} />
    <line x1="12" y1="3.5" x2="13" y2="20" stroke="#6d28d9" strokeWidth={1.65} />
    <line x1="4" y1="16.5" x2="20" y2="15" stroke="#7c3aed" strokeDasharray="2.5 2" strokeWidth={1.4} />
  </svg>
);

export const IconPyramid4D: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#6d28d9", className)} {...props}>
    <polygon points="12 3.2 4 16.2 10.5 20.5 20 17.5" fill="#ddd6fe" stroke="#6d28d9" strokeWidth={1.65} />
    <line x1="12" y1="3.2" x2="10.5" y2="20.5" stroke="#6d28d9" strokeWidth={1.6} />
    <path d="M4 16.2l9-2.2 7 3.5" stroke="#7c3aed" strokeDasharray="2.4 2" strokeWidth={1.35} />
    <line x1="12" y1="3.2" x2="13" y2="14" stroke="#a855f7" strokeDasharray="2 2" strokeWidth={1.2} />
  </svg>
);

export const IconBox3D: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#0369a1", className)} {...props}>
    <polygon points="3 9.5 11.5 5 21 8.5 12.5 13" fill="#bae6fd" stroke="#0369a1" strokeWidth={1.6} />
    <polygon points="3 9.5 12.5 13 12.5 19.5 3 16" fill="#e0f2fe" stroke="#0369a1" strokeWidth={1.6} />
    <polygon points="12.5 13 21 8.5 21 15 12.5 19.5" fill="#7dd3fc" stroke="#0369a1" strokeWidth={1.6} />
  </svg>
);

export const IconPrism3D: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#6d28d9", className)} {...props}>
    <polygon points="12 3.5 19 8.2 5 8.2" fill="#ddd6fe" stroke="#6d28d9" strokeWidth={1.6} />
    <path d="M5 8.2v9.5l7 3 7-3V8.2" fill="#ede9fe" stroke="#6d28d9" strokeWidth={1.6} />
    <line x1="12" y1="3.5" x2="12" y2="20.7" stroke="#7c3aed" strokeDasharray="2.2 2" strokeWidth={1.3} />
  </svg>
);

export const IconCylinder3D: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#0284c7", className)} {...props}>
    <path d="M5.5 6.5v11c0 1.9 2.9 3.5 6.5 3.5s6.5-1.6 6.5-3.5v-11" fill="#e0f2fe" stroke="#0284c7" strokeWidth={1.65} />
    <ellipse cx="12" cy="6.5" rx="6.5" ry="3" fill="#bae6fd" stroke="#0284c7" strokeWidth={1.65} />
    <path d="M5.5 17.5c0-1.6 2.9-2.8 6.5-2.8s6.5 1.2 6.5 2.8" stroke="#38bdf8" strokeDasharray="2.4 2" strokeWidth={1.3} />
  </svg>
);

export const IconCone3D: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#6d28d9", className)} {...props}>
    <path d="M12 3.5L5.2 17.5c0 1.8 3 3.2 6.8 3.2s6.8-1.4 6.8-3.2L12 3.5z" fill="#ede9fe" stroke="#6d28d9" strokeWidth={1.65} />
    <path d="M5.2 17.5c0-1.6 3-2.8 6.8-2.8s6.8 1.2 6.8 2.8" stroke="#7c3aed" strokeDasharray="2.2 2" strokeWidth={1.35} />
  </svg>
);

export const IconSphere3D: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#0284c7", className)} {...props}>
    <circle cx="12" cy="12" r="8.2" fill="#e0f2fe" stroke="#0284c7" strokeWidth={1.7} />
    <ellipse cx="12" cy="12" rx="8.2" ry="3" stroke="#0369a1" strokeDasharray="2.4 2" strokeWidth={1.3} />
    <circle cx="9.2" cy="8.8" r="2.2" fill="#ffffff" stroke="none" opacity={0.85} />
  </svg>
);

export const IconAxes3D: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#4338ca", className)} {...props}>
    <path d="M12 13V3.5M12 13l8.2 4.6M12 13l-7.2 6.2" stroke="#4f46e5" strokeWidth={1.9} />
    <circle cx="12" cy="13" r="1.8" fill="#f472b6" stroke="none" />
  </svg>
);

export const IconSection3D: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#6d28d9", className)} {...props}>
    <polygon points="12 3.5 4.5 17 12.5 20.5 19.5 15.5" fill="#ede9fe" stroke="#6d28d9" strokeWidth={1.55} />
    <polygon points="8.3 10.5 16.5 9.8 18 14.2 6.8 15" fill="#fbcfe8" fillOpacity={0.8} stroke="#be185d" strokeWidth={1.4} />
  </svg>
);

export const IconCircumsphere3D: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#0284c7", className)} {...props}>
    <circle cx="12" cy="12" r="8.5" fill="#e0f2fe" fillOpacity={0.75} stroke="#0284c7" strokeWidth={1.6} />
    <polygon points="12 4.5 6.5 16.2 17.5 16.2" fill="#ede9fe" fillOpacity={0.7} stroke="#6d28d9" strokeWidth={1.35} />
    <circle cx="12" cy="12" r="1.5" fill="#f472b6" stroke="none" />
  </svg>
);

// --- Functions & Stats ---
export const IconAxes2D: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#c2410c", className)} {...props}>
    <path d="M3 13h18M11 21V3" stroke="#ea580c" strokeWidth={1.85} />
    <path d="M8.8 5.4L11 3l2.2 2.4M18.6 10.8L21 13l-2.4 2.2" stroke="#ea580c" strokeWidth={1.6} />
    <circle cx="11" cy="13" r="1.8" fill="#fbbf24" stroke="#b45309" strokeWidth={1} />
  </svg>
);

export const IconInequality: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#c2410c", className)} {...props}>
    <rect x="4" y="4" width="16" height="16" rx="3" fill="#ffedd5" stroke="#ea580c" strokeWidth={1.6} />
    <path d="M4 16L16 4h4v16H4z" fill="#fdba74" fillOpacity={0.55} stroke="none" />
    <line x1="4" y1="16" x2="16" y2="4" stroke="#c2410c" strokeWidth={1.8} />
  </svg>
);

export const IconParametric: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#ea580c", className)} {...props}>
    <path d="M4 15c2.5-8 8-8 9.5-3S10 19 8 16s5-8 12-7" stroke="#ea580c" strokeWidth={2} />
    <circle cx="20" cy="9" r="1.8" fill="#f472b6" stroke="none" />
  </svg>
);

export const IconSequence: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#c2410c", className)} {...props}>
    <path d="M4 18.5h16" stroke="#fed7aa" strokeWidth={1.6} />
    <circle cx="6.5" cy="15.5" r="2.2" fill="#fdba74" stroke="#c2410c" strokeWidth={1.3} />
    <circle cx="12" cy="11.5" r="2.2" fill="#f472b6" stroke="#9d174d" strokeWidth={1.3} />
    <circle cx="17.5" cy="6.8" r="2.2" fill="#38bdf8" stroke="#0369a1" strokeWidth={1.3} />
  </svg>
);

export const IconVarTable: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#c2410c", className)} {...props}>
    <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" fill="#fff7ed" stroke="#ea580c" strokeWidth={1.6} />
    <line x1="3.5" y1="9.5" x2="20.5" y2="9.5" stroke="#fdba74" strokeWidth={1.3} />
    <path d="M6.5 16.5l4-4 3 2.5 4-3.8" stroke="#ea580c" strokeWidth={1.85} />
    <path d="M15.2 11.2h2.5v2.5" stroke="#ea580c" strokeWidth={1.6} />
  </svg>
);

export const IconSignTable: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#c2410c", className)} {...props}>
    <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" fill="#fff7ed" stroke="#ea580c" strokeWidth={1.6} />
    <path d="M7.5 11.5h4M9.5 9.5v4" stroke="#059669" strokeWidth={1.9} />
    <path d="M14 14.5h4" stroke="#e11d48" strokeWidth={1.9} />
  </svg>
);

export const IconTrigCircle: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#c2410c", className)} {...props}>
    <circle cx="12" cy="12" r="8" fill="#fff7ed" stroke="#ea580c" strokeWidth={1.65} />
    <path d="M4 12h16M12 4v16" stroke="#fdba74" strokeWidth={1.3} />
    <path d="M12 12l5.5-5.5A8 8 0 0 1 20 12z" fill="#fb923c" fillOpacity={0.65} stroke="#c2410c" strokeWidth={1.3} />
  </svg>
);

// --- Actions & Pages ---
export const IconDuplicate: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#475569", className)} {...props}>
    <rect x="8" y="8" width="12" height="12" rx="2.5" fill="#e0e7ff" stroke="#4f46e5" strokeWidth={1.65} />
    <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" fill="#f1f5f9" stroke="#64748b" strokeWidth={1.65} />
  </svg>
);

export const IconZoomIn: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#334155", className)} {...props}>
    <circle cx="11" cy="11" r="6.8" fill="#e0f2fe" stroke="#0284c7" strokeWidth={1.7} />
    <path d="M11 8v6M8 11h6" stroke="#0369a1" strokeWidth={1.9} />
    <line x1="16" y1="16" x2="20.5" y2="20.5" stroke="#475569" strokeWidth={2.2} />
  </svg>
);

export const IconZoomOut: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#334155", className)} {...props}>
    <circle cx="11" cy="11" r="6.8" fill="#f1f5f9" stroke="#475569" strokeWidth={1.7} />
    <path d="M8 11h6" stroke="#334155" strokeWidth={1.9} />
    <line x1="16" y1="16" x2="20.5" y2="20.5" stroke="#475569" strokeWidth={2.2} />
  </svg>
);

export const IconZoomReset: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#4338ca", className)} {...props}>
    <rect x="3" y="4.5" width="18" height="15" rx="3.5" fill="#e0e7ff" stroke="#4f46e5" strokeWidth={1.65} />
    <text
      x="12"
      y="15.2"
      textAnchor="middle"
      fontSize="9.2"
      fontWeight="800"
      fill="#312e81"
      stroke="none"
      fontFamily="system-ui, sans-serif"
    >
      1:1
    </text>
  </svg>
);

export const IconFitView: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#475569", className)} {...props}>
    <rect x="3.5" y="4.5" width="17" height="15" rx="3" fill="#f1f5f9" stroke="#475569" strokeWidth={1.65} />
    <rect x="8.2" y="9" width="7.6" height="6" rx="1.4" fill="#bae6fd" stroke="#0284c7" strokeWidth={1.4} />
    <circle cx="12" cy="12" r="1.2" fill="#2563eb" stroke="none" />
  </svg>
);

export const IconGrid: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#475569", className)} {...props}>
    <rect x="3.5" y="3.5" width="17" height="17" rx="3" fill="#f8fafc" stroke="#64748b" strokeWidth={1.6} />
    <path d="M9.2 3.5v17M14.8 3.5v17M3.5 9.2h17M3.5 14.8h17" stroke="#94a3b8" strokeWidth={1.35} />
  </svg>
);

export const IconPrevPage: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#334155", className)} {...props}>
    <circle cx="12" cy="12" r="8.5" fill="#f1f5f9" stroke="#64748b" strokeWidth={1.6} />
    <path d="M13.8 8.2L9.5 12l4.3 3.8" stroke="#1e293b" strokeWidth={2.1} />
  </svg>
);

export const IconNextPage: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#334155", className)} {...props}>
    <circle cx="12" cy="12" r="8.5" fill="#f1f5f9" stroke="#64748b" strokeWidth={1.6} />
    <path d="M10.2 8.2L14.5 12l-4.3 3.8" stroke="#1e293b" strokeWidth={2.1} />
  </svg>
);

export const IconAddPage: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#2563eb", className)} {...props}>
    <path d="M14 2.8H6.5a2 2 0 0 0-2 2v14.4a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8.2L14 2.8z" fill="#dbeafe" stroke="#2563eb" strokeWidth={1.65} />
    <path d="M14 2.8V8.2h5.5" fill="#93c5fd" stroke="#2563eb" strokeWidth={1.5} />
    <path d="M12 11.2v5.6M9.2 14h5.6" stroke="#1d4ed8" strokeWidth={2} />
  </svg>
);

export const IconExportPng: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#0284c7", className)} {...props}>
    <rect x="3" y="4" width="18" height="16" rx="3.2" fill="#e0f2fe" stroke="#0284c7" strokeWidth={1.65} />
    <circle cx="8.2" cy="8.8" r="1.9" fill="#fbbf24" stroke="#d97706" strokeWidth={1} />
    <path d="M3.5 17l4.6-4.5 3.1 2.8 4-3.8 5.3 5.5" stroke="#0f766e" strokeWidth={1.6} fill="#a7f3d0" />
  </svg>
);

export const IconUnlock: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#b45309", className)} {...props}>
    <rect x="4.8" y="10.5" width="14.4" height="10" rx="2.6" fill="#fef3c7" stroke="#d97706" strokeWidth={1.7} />
    <path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 6.7-1.4" stroke="#b45309" strokeWidth={1.8} />
    <circle cx="12" cy="15.5" r="1.6" fill="#b45309" stroke="none" />
  </svg>
);

export const IconCrop: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#4338ca", className)} {...props}>
    <circle cx="6.2" cy="6.8" r="2.6" fill="#e0e7ff" stroke="#4338ca" strokeWidth={1.65} />
    <circle cx="6.2" cy="17.2" r="2.6" fill="#e0e7ff" stroke="#4338ca" strokeWidth={1.65} />
    <path d="M8.4 8.4L19.5 19.5M8.4 15.6L19.5 4.5" stroke="#4f46e5" strokeWidth={1.9} />
  </svg>
);

export const IconClassroomTimer: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#be185d", className)} {...props}>
    <circle cx="12" cy="13" r="7.5" fill="#fce7f3" stroke="#be185d" strokeWidth={1.65} />
    <path d="M9.5 2.8h5M12 2.8v2.7M12 9.5v3.8l2.6 1.6" stroke="#be185d" strokeWidth={1.8} />
  </svg>
);

export const IconBugReport: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#c2410c", className)} {...props}>
    <rect x="7.5" y="7.5" width="9" height="11.5" rx="4.5" fill="#ffedd5" stroke="#ea580c" strokeWidth={1.65} />
    <path d="M9.5 7.5V6a2.5 2.5 0 0 1 5 0v1.5M4.5 11.5h3M16.5 11.5h3M5 16l2.6-1M19 16l-2.6-1M12 7.5V19" stroke="#c2410c" strokeWidth={1.5} />
  </svg>
);

export const IconDonate: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#b45309", className)} {...props}>
    <path d="M4.5 9.5h11v5.8a4.2 4.2 0 0 1-4.2 4.2H8.7a4.2 4.2 0 0 1-4.2-4.2V9.5z" fill="#fef3c7" stroke="#b45309" strokeWidth={1.65} />
    <path d="M15.5 10.8h2a2.2 2.2 0 0 1 0 4.4h-2" stroke="#b45309" strokeWidth={1.65} />
    <path d="M8 6c0-1 .8-1.5.8-2.2M12 6c0-1 .8-1.5.8-2.2" stroke="#f59e0b" strokeWidth={1.5} />
  </svg>
);

export const IconGuide: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#15803d", className)} {...props}>
    <path d="M12 4.5L3 9l9 4.5 9-4.5-9-4.5z" fill="#dcfce7" stroke="#15803d" strokeWidth={1.65} />
    <path d="M6.5 11v4.2c0 1.4 2.5 2.8 5.5 2.8s5.5-1.4 5.5-2.8V11" fill="#bbf7d0" stroke="#15803d" strokeWidth={1.5} />
    <line x1="20" y1="9.5" x2="20" y2="15" stroke="#16a34a" strokeWidth={1.7} />
  </svg>
);

// --- Additional Plane & 3D Geometry Menu Icons ---
export const IconPointOnObject: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#0f766e", className)} {...props}>
    <path d="M4 18Q12 6 20 8" stroke="#0284c7" strokeWidth={1.9} />
    <circle cx="11.5" cy="11.1" r="3" fill="#f472b6" stroke="#9d174d" strokeWidth={1.4} />
    <circle cx="10.7" cy="10.3" r="0.8" fill="#ffffff" stroke="none" />
  </svg>
);

export const IconDiameter: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#0284c7", className)} {...props}>
    <circle cx="12" cy="12" r="8" fill="#e0f2fe" stroke="#0284c7" strokeWidth={1.7} />
    <line x1="5.2" y1="16.2" x2="18.8" y2="7.8" stroke="#e11d48" strokeWidth={2} />
    <circle cx="12" cy="12" r="1.8" fill="#fbbf24" stroke="#b45309" strokeWidth={1} />
  </svg>
);

export const IconAngleMeasure: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#0f766e", className)} {...props}>
    <path d="M4.5 19L19 5.5M4.5 19H20.5" stroke="#0f766e" strokeWidth={1.9} />
    <path d="M10.2 13.7A8 8 0 0 1 12.6 19" stroke="#d97706" strokeWidth={1.7} fill="#fef3c7" fillOpacity={0.6} />
    <circle cx="4.5" cy="19" r="1.6" fill="#f472b6" stroke="none" />
  </svg>
);

export const IconFrustum3D: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#6d28d9", className)} {...props}>
    <polygon points="8 6.5 16 6.5 19.5 18.5 4.5 18.5" fill="#ede9fe" stroke="#6d28d9" strokeWidth={1.65} />
    <polygon points="8 6.5 16 6.5 14 9 10 9" fill="#ddd6fe" stroke="#6d28d9" strokeWidth={1.3} />
    <line x1="4.5" y1="18.5" x2="12" y2="15" stroke="#7c3aed" strokeDasharray="2.2 2" strokeWidth={1.25} />
    <line x1="19.5" y1="18.5" x2="12" y2="15" stroke="#7c3aed" strokeDasharray="2.2 2" strokeWidth={1.25} />
  </svg>
);

export const IconLinePlaneIntersect: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#6d28d9", className)} {...props}>
    <polygon points="3.5 16.5 8 11 20.5 11 16 16.5" fill="#ede9fe" stroke="#6d28d9" strokeWidth={1.55} />
    <line x1="13" y1="3.5" x2="11.5" y2="13.8" stroke="#0284c7" strokeWidth={2} />
    <line x1="11.1" y1="16.5" x2="10.4" y2="20.5" stroke="#0284c7" strokeDasharray="2 1.8" strokeWidth={1.8} />
    <circle cx="11.5" cy="13.8" r="2.1" fill="#f472b6" stroke="#9d174d" strokeWidth={1.1} />
  </svg>
);

export const IconPlaneIntersectionLine: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#6d28d9", className)} {...props}>
    <polygon points="3.5 16.5 9.5 11.5 20.5 11.5 14.5 16.5" fill="#e0f2fe" stroke="#0284c7" strokeWidth={1.45} />
    <polygon points="7.5 4.5 16.5 4.5 13 18.5 4 18.5" fill="#ede9fe" fillOpacity={0.78} stroke="#6d28d9" strokeWidth={1.45} />
    <line x1="6.4" y1="14" x2="16.8" y2="14" stroke="#e11d48" strokeWidth={2.2} />
  </svg>
);

export const IconFlattenFace: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#6d28d9", className)} {...props}>
    <polygon points="4 17 8.5 6 12.5 14.5" fill="#ede9fe" stroke="#6d28d9" strokeWidth={1.55} />
    <polygon points="14.5 18 17.5 8 21 18" fill="#ccfbf1" stroke="#0f766e" strokeWidth={1.55} />
    <path d="M11 8.5h4.2M13.5 6.8L15.4 8.5l-1.9 1.7" stroke="#2563eb" strokeWidth={1.5} />
  </svg>
);

export const IconUnfoldNet: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#0284c7", className)} {...props}>
    <rect x="9.5" y="3.5" width="5" height="5" rx="0.8" fill="#bae6fd" stroke="#0284c7" strokeWidth={1.4} />
    <rect x="4.5" y="8.5" width="5" height="5" rx="0.8" fill="#e0f2fe" stroke="#0284c7" strokeWidth={1.4} />
    <rect x="9.5" y="8.5" width="5" height="5" rx="0.8" fill="#ede9fe" stroke="#6d28d9" strokeWidth={1.4} />
    <rect x="14.5" y="8.5" width="5" height="5" rx="0.8" fill="#e0f2fe" stroke="#0284c7" strokeWidth={1.4} />
    <rect x="9.5" y="13.5" width="5" height="5" rx="0.8" fill="#ccfbf1" stroke="#0f766e" strokeWidth={1.4} />
  </svg>
);

export const IconFootPlane: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#6d28d9", className)} {...props}>
    <polygon points="3.5 18.5 8 12.5 20.5 12.5 16 18.5" fill="#ede9fe" stroke="#6d28d9" strokeWidth={1.5} />
    <line x1="12" y1="4.5" x2="12" y2="15.5" stroke="#e11d48" strokeDasharray="2.2 1.8" strokeWidth={1.8} />
    <path d="M12 12.5h3v3" fill="#fde68a" stroke="#d97706" strokeWidth={1.25} />
    <circle cx="12" cy="4.5" r="2" fill="#f472b6" stroke="#9d174d" strokeWidth={1.1} />
  </svg>
);

export const IconDistPlane: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#0f766e", className)} {...props}>
    <polygon points="3.5 19 8 13.5 20.5 13.5 16 19" fill="#ede9fe" stroke="#6d28d9" strokeWidth={1.45} />
    <line x1="12" y1="5" x2="12" y2="16" stroke="#e11d48" strokeWidth={1.85} />
    <path d="M10 7.2L12 5l2 2.2M10 13.8L12 16l2-2.2" stroke="#e11d48" strokeWidth={1.4} />
    <circle cx="12" cy="4.5" r="1.4" fill="#2563eb" stroke="none" />
  </svg>
);

export const IconCommonPerp: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#0f766e", className)} {...props}>
    <line x1="4" y1="7" x2="18.5" y2="4.5" stroke="#0284c7" strokeWidth={1.9} />
    <line x1="5.5" y1="19.5" x2="20" y2="16.5" stroke="#0f766e" strokeWidth={1.9} />
    <line x1="12" y1="6" x2="12" y2="18" stroke="#e11d48" strokeWidth={2} />
    <path d="M12 14.5h3.2V18" fill="#fde68a" stroke="#d97706" strokeWidth={1.2} />
  </svg>
);

export const IconDihedralAngle: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#6d28d9", className)} {...props}>
    <polygon points="4 18 9.5 13 20 13 14.5 18" fill="#ede9fe" stroke="#6d28d9" strokeWidth={1.45} />
    <polygon points="9.5 13 7 4.5 17.5 4.5 20 13" fill="#e0f2fe" fillOpacity={0.85} stroke="#0284c7" strokeWidth={1.45} />
    <path d="M8.5 9.2A5.5 5.5 0 0 1 13.8 14.5" stroke="#d97706" strokeWidth={1.7} fill="none" />
  </svg>
);

export const IconPlane3D: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#6d28d9", className)} {...props}>
    <polygon points="3.5 16.5 8.5 7.5 20.5 7.5 15.5 16.5" fill="#ede9fe" stroke="#6d28d9" strokeWidth={1.7} />
    <path d="M7.5 12h9" stroke="#a78bfa" strokeDasharray="2 2" strokeWidth={1.3} />
  </svg>
);

// --- Segment, Functions, Stats & RealWorld Dropdown Icons ---
export const IconDashedSegment: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#1d4ed8", className)} {...props}>
    <line x1="6" y1="18" x2="18" y2="6" stroke="#2563eb" strokeDasharray="3 2.5" strokeWidth={2.1} />
    <circle cx="5.5" cy="18.5" r="2.8" fill="#60a5fa" stroke="#1e40af" strokeWidth={1.4} />
    <circle cx="18.5" cy="5.5" r="2.8" fill="#f472b6" stroke="#9d174d" strokeWidth={1.4} />
  </svg>
);

export const IconConic: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#ea580c", className)} {...props}>
    <ellipse cx="12" cy="12" rx="8.5" ry="5.2" transform="rotate(-18 12 12)" fill="#ffedd5" stroke="#ea580c" strokeWidth={1.7} />
    <circle cx="7.8" cy="13.4" r="1.4" fill="#2563eb" stroke="none" />
    <circle cx="16.2" cy="10.6" r="1.4" fill="#2563eb" stroke="none" />
  </svg>
);

export const IconCombinatorics: React.FC<IconProps & { letter: "P" | "A" | "C" }> = ({
  size = 16,
  letter,
  className,
  ...props
}) => (
  <svg {...svgBase(size, "#059669", className)} {...props}>
    <rect
      x="3.5"
      y="3.5"
      width="17"
      height="17"
      rx="4.5"
      fill={letter === "P" ? "#d1fae5" : letter === "A" ? "#dbeafe" : "#fce7f3"}
      stroke={letter === "P" ? "#059669" : letter === "A" ? "#2563eb" : "#be185d"}
      strokeWidth={1.65}
    />
    <text
      x="12"
      y="16.2"
      textAnchor="middle"
      fontSize="12"
      fontWeight="800"
      fill={letter === "P" ? "#047857" : letter === "A" ? "#1d4ed8" : "#9d174d"}
      stroke="none"
      fontFamily="system-ui, sans-serif"
    >
      {letter}
    </text>
  </svg>
);

export const IconTreeDiagram: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#059669", className)} {...props}>
    <path d="M6 12h4.5M10.5 12L17 6.5M10.5 12L17 17.5" stroke="#059669" strokeWidth={1.75} />
    <circle cx="5" cy="12" r="2.2" fill="#fde68a" stroke="#d97706" strokeWidth={1.3} />
    <circle cx="18.2" cy="6" r="2.3" fill="#a7f3d0" stroke="#059669" strokeWidth={1.3} />
    <circle cx="18.2" cy="18" r="2.3" fill="#bae6fd" stroke="#0284c7" strokeWidth={1.3} />
  </svg>
);

export const IconBayes: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#059669", className)} {...props}>
    <circle cx="12" cy="12" r="8.5" fill="#ecfdf5" stroke="#059669" strokeWidth={1.65} />
    <text
      x="12"
      y="15.8"
      textAnchor="middle"
      fontSize="11.5"
      fontWeight="800"
      fill="#047857"
      stroke="none"
      fontFamily="Georgia, serif"
      fontStyle="italic"
    >
      P
    </text>
    <circle cx="18" cy="6" r="2.2" fill="#fbbf24" stroke="#d97706" strokeWidth={1} />
  </svg>
);

export const IconVenn: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#0284c7", className)} {...props}>
    <circle cx="9.2" cy="12" r="6" fill="#bae6fd" fillOpacity={0.72} stroke="#0284c7" strokeWidth={1.6} />
    <circle cx="14.8" cy="12" r="6" fill="#fbcfe8" fillOpacity={0.72} stroke="#be185d" strokeWidth={1.6} />
  </svg>
);

export const IconNumberLine: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#059669", className)} {...props}>
    <line x1="2.5" y1="12" x2="21.5" y2="12" stroke="#475569" strokeWidth={1.7} />
    <path d="M18.5 9l3 3-3 3" stroke="#475569" strokeWidth={1.6} />
    <line x1="7.5" y1="12" x2="15.5" y2="12" stroke="#2563eb" strokeWidth={3.2} />
    <circle cx="7.5" cy="12" r="2.1" fill="#ffffff" stroke="#2563eb" strokeWidth={1.6} />
    <circle cx="15.5" cy="12" r="2.1" fill="#2563eb" stroke="#1e40af" strokeWidth={1.2} />
  </svg>
);

export const IconNetwork: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#059669", className)} {...props}>
    <path d="M6 7l12-1M6 7l1.5 11M18 6l-1 12M7.5 18L17 18M6 7l11 11" stroke="#0d9488" strokeWidth={1.5} />
    <circle cx="6" cy="7" r="2.4" fill="#a7f3d0" stroke="#059669" strokeWidth={1.3} />
    <circle cx="18" cy="6" r="2.4" fill="#bae6fd" stroke="#0284c7" strokeWidth={1.3} />
    <circle cx="7.5" cy="18" r="2.4" fill="#fde68a" stroke="#d97706" strokeWidth={1.3} />
    <circle cx="17" cy="18" r="2.4" fill="#fbcfe8" stroke="#be185d" strokeWidth={1.3} />
  </svg>
);

export const IconRealTree: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#15803d", className)} {...props}>
    <rect x="10.2" y="14" width="3.6" height="6.8" rx="1" fill="#d97706" stroke="#92400e" strokeWidth={1.4} />
    <circle cx="12" cy="9.5" r="6" fill="#86efac" stroke="#15803d" strokeWidth={1.65} />
    <circle cx="10" cy="7.5" r="1.1" fill="#ffffff" stroke="none" opacity={0.8} />
  </svg>
);

export const IconRealPerson: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#0369a1", className)} {...props}>
    <circle cx="12" cy="6.2" r="3" fill="#fde68a" stroke="#b45309" strokeWidth={1.5} />
    <path d="M6.5 20v-4a5.5 5.5 0 0 1 11 0v4" fill="#bae6fd" stroke="#0369a1" strokeWidth={1.65} />
  </svg>
);

export const IconRealBuilding: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#475569", className)} {...props}>
    <rect x="5" y="3.5" width="14" height="17" rx="1.8" fill="#e2e8f0" stroke="#475569" strokeWidth={1.65} />
    <rect x="8" y="6.8" width="2.8" height="2.6" rx="0.5" fill="#bae6fd" stroke="#0284c7" strokeWidth={0.9} />
    <rect x="13.2" y="6.8" width="2.8" height="2.6" rx="0.5" fill="#bae6fd" stroke="#0284c7" strokeWidth={0.9} />
    <rect x="8" y="11.4" width="2.8" height="2.6" rx="0.5" fill="#fde68a" stroke="#d97706" strokeWidth={0.9} />
    <rect x="13.2" y="11.4" width="2.8" height="2.6" rx="0.5" fill="#bae68a" stroke="#0284c7" strokeWidth={0.9} />
    <rect x="10.2" y="16" width="3.6" height="4.5" fill="#94a3b8" stroke="#475569" strokeWidth={1} />
  </svg>
);

export const IconRealPole: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#475569", className)} {...props}>
    <line x1="9" y1="3.5" x2="9" y2="20.5" stroke="#475569" strokeWidth={2.2} />
    <polygon points="9 4.5 18.5 7.2 9 10" fill="#fca5a5" stroke="#dc2626" strokeWidth={1.4} />
    <line x1="5.5" y1="20.5" x2="12.5" y2="20.5" stroke="#64748b" strokeWidth={2} />
  </svg>
);

export const IconRealLadder: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#b45309", className)} {...props}>
    <path d="M8 20L12.5 4M14 20l4.5-16" stroke="#b45309" strokeWidth={1.9} />
    <path d="M9 16.2h5.8M10.1 12.2h5.8M11.2 8.2h5.8" stroke="#d97706" strokeWidth={1.7} />
  </svg>
);

export const IconRealBoat: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#0284c7", className)} {...props}>
    <polygon points="12 3.8 12 13.8 18.5 13.8" fill="#fbcfe8" stroke="#be185d" strokeWidth={1.4} />
    <path d="M4 15.5h16l-2.4 4.2H6.4L4 15.5z" fill="#bae6fd" stroke="#0369a1" strokeWidth={1.6} />
  </svg>
);

export const IconRealPlane: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#2563eb", className)} {...props}>
    <path d="M3.5 12.8l17-5.8-5.8 13-2.8-5.2-8.4-2z" fill="#dbeafe" stroke="#2563eb" strokeWidth={1.65} />
    <path d="M11.9 14.8L19.5 7.5" stroke="#1d4ed8" strokeWidth={1.3} />
  </svg>
);

export const IconRealSun: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#d97706", className)} {...props}>
    <circle cx="12" cy="12" r="4.6" fill="#fde047" stroke="#d97706" strokeWidth={1.65} />
    <path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7" stroke="#f59e0b" strokeWidth={1.7} />
  </svg>
);

export const IconRealSearch: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#b45309", className)} {...props}>
    <circle cx="11" cy="11" r="6.5" fill="#fef3c7" stroke="#d97706" strokeWidth={1.7} />
    <line x1="16" y1="16" x2="20.5" y2="20.5" stroke="#b45309" strokeWidth={2.2} />
  </svg>
);

export const IconLineDecor: React.FC<IconProps> = ({ size = 16, className, ...props }) => (
  <svg {...svgBase(size, "#b45309", className)} {...props}>
    <rect x="3" y="8" width="18" height="8" rx="2" fill="#fef3c7" stroke="#d97706" strokeWidth={1.65} />
    <path d="M7.5 8v3.2M12 8v4.5M16.5 8v3.2" stroke="#b45309" strokeWidth={1.5} />
  </svg>
);

export const CommandIcon: React.FC<{ commandId: string; size?: number }> = ({
  commandId,
  size = 16,
}) => {
  switch (commandId) {
    // --- Công cụ vẽ ---
    case "tool:select":
      return <IconCursor size={size} />;
    case "tool:select:marquee":
      return <IconMarquee size={size} />;
    case "tool:ink":
      return <IconPen size={size} />;
    case "tool:ink:fountain":
      return <IconFountain size={size} />;
    case "tool:erase":
      return <IconEraser size={size} />;
    case "tool:point":
      return <IconPoint size={size} />;
    case "tool:c:segment":
      return <IconSegment size={size} />;
    case "tool:c:dseg":
      return <IconDashedSegment size={size} />;
    case "tool:c:line":
      return <IconLine size={size} />;
    case "tool:c:ray":
      return <IconRay size={size} />;
    case "tool:c:vector":
      return <IconVector size={size} />;
    case "tool:circle":
      return <IconCircle size={size} />;
    case "tool:polygon":
      return <IconPolygon size={size} />;
    case "tool:formula":
      return <IconFormula size={size} />;
    case "tool:floodFill":
      return <IconBucket size={size} />;
    case "tool:pan":
      return <IconHandTouch size={size} />;

    // --- Hình phẳng ---
    case "tool:c:triRight":
      return <IconTriangle2D size={size} />;
    case "tool:c:triRightIso":
      return <IconTriangleRightIso size={size} />;
    case "tool:c:triIso":
      return <IconTriangleIso size={size} />;
    case "tool:c:triEqui":
      return <IconTriangleEqui size={size} />;
    case "tool:c:altitude":
      return <IconAltitude size={size} />;
    case "tool:c:median":
      return <IconMedian size={size} />;
    case "tool:c:bisector":
      return <IconBisector size={size} />;
    case "tool:c:centroid":
      return <IconTriCenter letter="G" size={size} />;
    case "tool:c:ortho":
      return <IconTriCenter letter="H" size={size} />;
    case "tool:c:circum":
      return <IconCircumcircle size={size} />;
    case "tool:c:incircle":
      return <IconIncircle size={size} />;
    case "tool:c:midpoint":
      return <IconMidpoint size={size} />;
    case "tool:c:onedge":
      return <IconPointOnObject size={size} />;
    case "tool:c:diameter":
      return <IconDiameter size={size} />;
    case "tool:c:angleval":
    case "tool:c:measure":
    case "tool:c:anglelp":
      return <IconAngleMeasure size={size} />;
    case "tool:c:perpbis":
      return <IconPerpBisector size={size} />;
    case "tool:c:perp":
      return <IconPerpendicular size={size} />;
    case "tool:c:parallel":
      return <IconParallel size={size} />;
    case "tool:c:intersect":
      return <IconIntersect size={size} />;
    case "tool:c:reflect":
      return <IconReflect size={size} />;
    case "tool:c:tangent":
      return <IconTangent size={size} />;
    case "tool:c:rect":
      return <IconRect2D size={size} />;
    case "tool:c:square":
      return <IconSquare2D size={size} />;
    case "tool:c:pgram":
      return <IconPgram2D size={size} />;
    case "tool:c:rhombus":
      return <IconRhombus2D size={size} />;
    case "action:toggleConstructMarks":
      return <IconConstructMarks size={size} />;

    // --- Không gian 3D ---
    case "tool:p3:pyramid:3":
      return <IconPyramid3D size={size} />;
    case "tool:p3:pyramid:4":
      return <IconPyramid4D size={size} />;
    case "tool:p3:box":
      return <IconBox3D size={size} />;
    case "tool:p3:cube":
      return <IconCube3D size={size} />;
    case "tool:p3:prism:3":
    case "tool:p3:prism:5":
    case "tool:p3:prism:6":
      return <IconPrism3D size={size} />;
    case "tool:p3:pyramid:5":
    case "tool:p3:pyramid:6":
      return <IconPyramid4D size={size} />;
    case "tool:p3:frustum:3":
    case "tool:p3:frustum:4":
    case "tool:p3:frustum:6":
      return <IconFrustum3D size={size} />;
    case "tool:p3:cylinder":
      return <IconCylinder3D size={size} />;
    case "tool:p3:cone":
      return <IconCone3D size={size} />;
    case "tool:p3:sphere":
      return <IconSphere3D size={size} />;
    case "tool:p3:axes":
      return <IconAxes3D size={size} />;
    case "tool:c:section":
      return <IconSection3D size={size} />;
    case "tool:c:circumsphere":
      return <IconCircumsphere3D size={size} />;
    case "tool:c:lineplane":
      return <IconLinePlaneIntersect size={size} />;
    case "tool:c:giaotuyen":
      return <IconPlaneIntersectionLine size={size} />;
    case "tool:c:perp3d":
      return <IconPerpendicular size={size} />;
    case "tool:c:boxrule":
      return <IconVector size={size} />;
    case "tool:c:flatten":
      return <IconFlattenFace size={size} />;
    case "tool:c:unfold":
      return <IconUnfoldNet size={size} />;
    case "tool:c:footplane":
      return <IconFootPlane size={size} />;
    case "tool:c:distplane":
      return <IconDistPlane size={size} />;
    case "tool:c:commonperp":
      return <IconCommonPerp size={size} />;
    case "tool:c:angleplanes":
      return <IconDihedralAngle size={size} />;
    case "tool:plane":
      return <IconPlane3D size={size} />;

    // --- Hàm số & Thống kê ---
    case "tool:p3:oxy":
      return <IconAxes2D size={size} />;
    case "action:openPlotDialog":
      return <IconFunction size={size} />;
    case "action:axesPoint":
      return <IconPoint size={size} />;
    case "action:axesVector":
      return <IconVector size={size} />;
    case "action:axesEquation":
      return <IconLine size={size} />;
    case "action:axesInequality":
      return <IconInequality size={size} />;
    case "action:axesParametric":
      return <IconParametric size={size} />;
    case "action:axesSequence":
      return <IconSequence size={size} />;
    case "tool:bang-bien-thien":
      return <IconVarTable size={size} />;
    case "tool:bang-xet-dau":
      return <IconSignTable size={size} />;
    case "tool:bang-trong":
      return <IconGrid size={size} />;
    case "tool:trig-circle":
      return <IconTrigCircle size={size} />;
    case "menu:conic":
      return <IconConic size={size} />;
    case "menu:count-perm":
      return <IconCombinatorics letter="P" size={size} />;
    case "menu:count-arr":
      return <IconCombinatorics letter="A" size={size} />;
    case "menu:count-comb":
      return <IconCombinatorics letter="C" size={size} />;
    case "menu:tree":
      return <IconTreeDiagram size={size} />;
    case "menu:bayes":
      return <IconBayes size={size} />;
    case "menu:venn":
      return <IconVenn size={size} />;
    case "menu:numberline":
      return <IconNumberLine size={size} />;
    case "menu:network":
      return <IconNetwork size={size} />;
    case "rw:tree":
      return <IconRealTree size={size} />;
    case "rw:person":
      return <IconRealPerson size={size} />;
    case "rw:building":
      return <IconRealBuilding size={size} />;
    case "rw:pole":
      return <IconRealPole size={size} />;
    case "rw:ladder":
      return <IconRealLadder size={size} />;
    case "rw:boat":
      return <IconRealBoat size={size} />;
    case "rw:plane":
      return <IconRealPlane size={size} />;
    case "rw:sun":
      return <IconRealSun size={size} />;
    case "rw:drawer":
      return <IconRealSearch size={size} />;
    case "rw:line-decor":
      return <IconLineDecor size={size} />;
    case "action:openChartDialog":
      return <IconChart size={size} />;
    case "action:openRealWorldDrawer":
      return <IconRealWorld size={size} />;

    // --- Thao tác & Trang ---
    case "action:openCommands":
      return <IconCommand size={size} />;
    case "action:duplicate":
      return <IconDuplicate size={size} />;
    case "action:zoomIn":
      return <IconZoomIn size={size} />;
    case "action:zoomOut":
      return <IconZoomOut size={size} />;
    case "action:zoomReset":
      return <IconZoomReset size={size} />;
    case "action:fitView":
      return <IconFitView size={size} />;
    case "action:toggleGrid":
      return <IconGrid size={size} />;
    case "action:prevPage":
      return <IconPrevPage size={size} />;
    case "action:nextPage":
      return <IconNextPage size={size} />;
    case "action:addPage":
      return <IconAddPage size={size} />;
    case "action:fullscreen":
      return <IconFullscreen size={size} />;
    case "action:exportPng":
      return <IconExportPng size={size} />;
    case "action:exportPdf":
      return <IconPdf size={size} />;
    case "action:unlockAll":
      return <IconUnlock size={size} />;
    case "action:cropQuestion":
      return <IconCrop size={size} />;
    case "action:classroomTools":
      return <IconClassroomTimer size={size} />;
    case "action:reportBug":
      return <IconBugReport size={size} />;
    case "action:donate":
      return <IconDonate size={size} />;

    // --- Toán · Vật lý · Hoá học & Thí nghiệm ---
    case "math:drawer":
      return <IconMath size={size} />;
    case "phys:drawer":
      return <IconPhysics size={size} />;
    case "chem:drawer":
      return <IconChemistry size={size} />;
    case "sim:launcher":
      return <IconSimLab size={size} />;

    default:
      return <IconCommand size={size} />;
  }
};
