/**
 * Signature gym platform emblem (flexed arm curling a dumbbell) using true even-odd
 * transparent cutouts so it sits cleanly on any dark or light surface.
 */
export function PlatformEmblem({ className = 'size-8' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="8 12 50 37"
      className={className}
      fill="none"
    >
      {/* Back dumbbell plate */}
      <circle cx="21" cy="25" r="11" fill="currentColor" opacity="0.5" />

      {/* Front dumbbell plate ring with transparent inner cutout (even-odd) */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M27 17.5a10.5 10.5 0 1 0 0 21 10.5 10.5 0 0 0 0-21Zm0 4.5a6 6 0 1 0 0 12 6 6 0 0 0 0-12Z"
        fill="currentColor"
      />
      {/* Center weight stud */}
      <circle cx="27" cy="28" r="2.2" stroke="currentColor" strokeWidth="1.5" />

      {/* Flexed bicep & curling forearm with cutout crease */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M25 38.5c3.5 3.6 8.5 7.5 14 7.8 5.2.3 9.7-2.6 12.2-6.8 1.5-2.6 1.6-6.2.1-8.8 1.8 1 3.7 2.5 4.8 4.4-1.5-5.6-4.5-9.2-8.4-11.2 1.8-2.9 4.5-5 7.8-6-4.6-.4-8.8 1.4-11.3 5.2-1.8 2.6-2 6-.3 8.8-2.8-1.4-6.3-.8-8.2 1.8-1.3 1.7-1.6 3.7-.7 5.6 1.7-1.7 4.4-2.1 6.7-.9 2 1.1 2.9 3.3 2.1 5.1-3.8-.5-7.4-2.6-10.3-5.2-2.7-.2-5.7-.3-8.5.2Zm14.2-7.8c2.6.2 4.8 2 5.3 4.6.1.6-.8.9-1.1.3-.7-1.7-2.2-3-4-3.5-.6-.2-.7-1.4-.2-1.4Z"
        fill="currentColor"
      />
    </svg>
  );
}
