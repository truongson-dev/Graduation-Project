import React from 'react';

// 8-point diagonal sparkle decorative mark. fill=currentColor so colour follows text-*.
export function SparkleLarge({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 110 110" className={className} fill="currentColor" aria-hidden>
      <path d="M38.5546 48.1864L2.00206 11.6338L11.6385 1.9973L48.1864 38.5452L48.1874 0.000305373L61.8154 -2.84423e-05L61.8144 38.5496L98.3667 1.9973L108.003 11.6338L71.4514 48.1855L110 48.1846L110 61.8126L71.4548 61.8136L108.003 98.362L98.3667 107.998L61.8136 71.4453L61.8127 110L48.1846 110L48.1856 71.4514L11.6385 107.998L2.00206 98.362L38.5497 61.8144L1.27815e-05 61.8153L0.000354705 48.1873L38.5546 48.1864Z" />
    </svg>
  );
}

// Axis-aligned 4-point cross sparkle — Home's small photo mark AND the whole Courses sparkle family
export function SparkleCross({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 54 54" className={className} fill="currentColor" aria-hidden>
      <path d="M20.483 29.7H0V24.3H20.4804L9.68093 13.5L13.4992 9.68154L24.3 20.4829V0H29.7V20.4826L40.5005 9.68153L44.3188 13.5L33.5193 24.3H54V29.7H33.5167L44.3188 40.5026L40.5005 44.3211L29.7 33.5201V54H24.3V33.5198L13.4992 44.3211L9.68093 40.5026L20.483 29.7Z" />
    </svg>
  );
}

// Bare diagonal arrow (↗) — exact vector from Figma card (node 424:4654).
export function ArrowMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 52 52"
      fill="none"
      stroke="currentColor"
      strokeWidth={3.5357}
      strokeLinecap="square"
      className={className}
      aria-hidden
    >
      <path d="M2.5001 49.4998L50.232 1.76789M50.232 49.4998L50.232 1.76789L2.50011 1.76788" />
    </svg>
  );
}

// Stacked triple-chevron "scroll down" mark. Colour follows text-*.
export function ArrowsDown({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 30 34"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      aria-hidden
    >
      <path d="M2 4L15 14L28 4" />
      <path d="M2 11L15 21L28 11" />
      <path d="M2 18L15 28L28 18" />
    </svg>
  );
}

// Thin 8-ray asterisk (flat-ended strokes). fill/stroke follow text-* via currentColor.
export function SparkleThin({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={3.2}
      aria-hidden
    >
      <path d="M24 0V48M0 24H48M7 7L41 41M41 7L7 41" />
    </svg>
  );
}

