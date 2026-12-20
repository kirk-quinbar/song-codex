import { useId } from 'react';

interface SongCodexIconProps {
  className?: string;
  sparkleColor?: string;
}

export function SongCodexIcon({
  className = 'h-5 w-5',
  sparkleColor = '#FCD34D',
}: SongCodexIconProps) {
  const maskId = useId();

  return (
    <svg
      viewBox="4 6 58 50"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">
          <rect x="0" y="0" width="64" height="64" fill="white" />
          {/* Lyric lines knocked out of left page */}
          <path
            d="M17 29.8Q21.5 28.8 25.8 30.3M16.4 35.1Q21 34.1 25.3 35.6M15.8 40.4Q20.4 39.4 24.8 40.9"
            stroke="black"
            strokeWidth="2.8"
            strokeLinecap="round"
            fill="none"
          />
          {/* Cutout halo around musical note where it overlaps the pages */}
          <g
            fill="black"
            stroke="black"
            strokeWidth="4.6"
            strokeLinejoin="round"
            strokeLinecap="round"
          >
            <ellipse cx="31.5" cy="35.2" rx="4.6" ry="3.5" transform="rotate(-18 31.5 35.2)" />
            <ellipse cx="43.3" cy="31.8" rx="4.6" ry="3.5" transform="rotate(-18 43.3 31.8)" />
            <path d="M34.6 34.4V18.0M46.4 31.0V14.6" fill="none" strokeWidth="7.6" />
            <path d="M33.0 16.6Q33.0 15.6 34.0 15.3L46.8 11.6Q48.0 11.3 48.0 12.5V16.4Q48.0 17.4 47.0 17.7L34.2 21.4Q33.0 21.7 33.0 20.5Z" />
          </g>
        </mask>
      </defs>

      {/* Open codex outer cover & curved spine */}
      <path
        d="M10.5 27.5L8.2 49.2H27.2C28.8 52.2 35.2 52.2 36.8 49.2H55.8L53.5 27.5"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Left and right open pages with lyric lines & note cutout */}
      <g mask={`url(#${maskId})`} fill="currentColor">
        <path d="M13.5 24.8C19.5 22.2 26 23.2 30.4 26.8V46.2C25.2 43.2 18.2 42.6 12 45.2L13.5 24.8Z" />
        <path d="M50.5 24.8C44.5 22.2 38 23.2 33.6 26.8V46.2C38.8 43.2 45.8 42.6 52 45.2L50.5 24.8Z" />
      </g>

      {/* Rising beamed double eighth note */}
      <g fill="currentColor">
        <ellipse cx="31.5" cy="35.2" rx="4.6" ry="3.5" transform="rotate(-18 31.5 35.2)" />
        <ellipse cx="43.3" cy="31.8" rx="4.6" ry="3.5" transform="rotate(-18 43.3 31.8)" />
        <path
          d="M34.6 34.4V18.0M46.4 31.0V14.6"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path d="M33.0 16.6Q33.0 15.6 34.0 15.3L46.8 11.6Q48.0 11.3 48.0 12.5V16.4Q48.0 17.4 47.0 17.7L34.2 21.4Q33.0 21.7 33.0 20.5Z" />
      </g>

      {/* Warm gold inspiration sparkle */}
      <path
        d="M54.8 11.2Q55.2 15.4 59.4 15.8Q55.2 16.2 54.8 20.4Q54.4 16.2 50.2 15.8Q54.4 15.4 54.8 11.2Z"
        fill={sparkleColor}
      />
    </svg>
  );
}
