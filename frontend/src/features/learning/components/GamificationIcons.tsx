import { useId } from 'react';

export function XpBoltIcon({ className = 'size-5' }: { className?: string }) {
  const gradientId = useId();
  return (
    <svg aria-hidden="true" viewBox="0 0 24 32" className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0.85" y2="1">
          <stop stopColor="#71e5d6" />
          <stop offset=".45" stopColor="#0eb9b5" />
          <stop offset="1" stopColor="#00847f" />
        </linearGradient>
      </defs>
      <path
        d="M15.7 1.2a1.2 1.2 0 0 1 2 1.15L14.5 13H22a1.25 1.25 0 0 1 .95 2.06L8.4 30.8a1.2 1.2 0 0 1-2-1.15L9.6 19H2a1.25 1.25 0 0 1-.95-2.06Z"
        fill={`url(#${gradientId})`}
      />
    </svg>
  );
}

export function EnergyIcon({
  level = 1,
  className = 'h-4 w-6',
}: {
  level?: number;
  className?: string;
}) {
  const id = useId();
  const charge = Math.max(0, Math.min(1, level));
  return (
    <svg aria-hidden="true" viewBox="0 0 32 24" className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="0.9" y2="1">
          <stop stopColor="#b4f4eb" />
          <stop offset=".45" stopColor="#30c7c1" />
          <stop offset="1" stopColor="#009b96" />
        </linearGradient>
        <clipPath id={`${id}-body`}>
          <rect x="1" y="3" width="26" height="18" rx="5" />
        </clipPath>
      </defs>
      <rect x="1" y="3" width="26" height="18" rx="5" fill="#d8e3e5" />
      <rect
        x="28.5"
        y="8"
        width="3"
        height="8"
        rx="1.5"
        fill={charge > 0 ? '#20b7b1' : '#b7c5cb'}
      />
      <rect
        x="1"
        y="3"
        width={26 * charge}
        height="18"
        fill={`url(#${id}-fill)`}
        clipPath={`url(#${id}-body)`}
      />
      <rect
        x="1.5"
        y="3.5"
        width="25"
        height="17"
        rx="4.5"
        fill="none"
        stroke="#168c89"
        strokeOpacity={charge > 0 ? '.3' : '.12'}
      />
      <path
        d="m15.8 5.8-6.4 7.1h4l-1.2 5.3 6.4-7.4h-4Z"
        fill="white"
        stroke="#168c89"
        strokeWidth=".5"
        strokeOpacity=".35"
        strokeLinejoin="round"
      />
    </svg>
  );
}
