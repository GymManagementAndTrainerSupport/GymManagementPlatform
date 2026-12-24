'use client';

import { Children, useCallback, useEffect, useRef, useState } from 'react';
import { ChevronRightIcon, PauseIcon, PlayIcon } from './icons';
import { useMediaQuery } from './use-media-query';

export type StackedDeckLabels = {
  /** Accessible name of the deck region. */
  label: string;
  /** "Gym {n} of {total}" */
  slide: string;
  previous: string;
  next: string;
  pause: string;
  play: string;
};

const fill = (template: string, n: number, total: number) =>
  template.replace('{n}', String(n)).replace('{total}', String(total));
const pad = (n: number) => String(n).padStart(2, '0');

const SWIPE_THRESHOLD = 60; // px of horizontal drag that counts as a swipe
// Resting pose of the cards behind the front one: fanned out a little so their photo corners
// show around it (a straight stack would vanish: the tiles fade to black at the bottom).
const FAN = [
  '',
  'translate(14px, 6px) rotate(5deg) scale(0.95)',
  'translate(-14px, 12px) rotate(-5deg) scale(0.9)',
];
const LEAVE_MS = 450;
// Time per card. Must match the 5s of `--animate-deck-progress` in globals.css (the progress line).
const INTERVAL_MS = 5000;

// Below `lg`: the cards sit in one stack. The front card flies off to the left and drops to
// the back; the cards behind peek out underneath. Swipe the front card (touch), use the
// arrows, or let it advance on its own (a progress line shows the time to the next card).
// From `lg` up: a plain three-column grid. Autoplay rules match SwipeCarousel: pauses on
// hover and keyboard focus, stops after manual use, never runs with reduced motion.
export function StackedDeck({
  children,
  labels,
}: {
  children: React.ReactNode;
  labels: StackedDeckLabels;
}) {
  const slides = Children.toArray(children);
  const total = slides.length;
  const activeRef = useRef(0);
  const dragStart = useRef<number | null>(null);
  const [active, setActive] = useState(0);
  const [leaving, setLeaving] = useState<number | null>(null);
  const [dragX, setDragX] = useState(0);
  const [stopped, setStopped] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  const desktop = useMediaQuery('(min-width: 64rem)');
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const canAutoplay = !desktop && !reducedMotion && total > 1;
  const running = canAutoplay && !stopped && !hovered && !focused && dragX === 0;

  const go = useCallback(
    (direction: 1 | -1) => {
      const current = activeRef.current;
      const next = (current + direction + total) % total;
      activeRef.current = next;
      setActive(next);
      // Only a forward move throws the front card away; going back just restacks.
      setLeaving(direction === 1 && !reducedMotion ? current : null);
    },
    [total, reducedMotion]
  );

  const goManually = (direction: 1 | -1) => {
    setStopped(true);
    go(direction);
  };

  // Let the thrown card finish its exit before it settles at the back of the stack.
  useEffect(() => {
    if (leaving === null) return;
    const id = window.setTimeout(() => setLeaving(null), LEAVE_MS);
    return () => window.clearTimeout(id);
  }, [leaving]);

  // One timer per card, so the progress line and the advance always restart together.
  useEffect(() => {
    if (!running) return;
    const id = window.setTimeout(() => go(1), INTERVAL_MS);
    return () => window.clearTimeout(id);
  }, [running, active, go]);

  const endDrag = () => {
    if (dragStart.current === null) return;
    dragStart.current = null;
    const distance = dragX;
    setDragX(0);
    if (Math.abs(distance) > SWIPE_THRESHOLD) goManually(distance < 0 ? 1 : -1);
  };

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={labels.label}
      onPointerEnter={(event) => event.pointerType === 'mouse' && setHovered(true)}
      onPointerLeave={(event) => event.pointerType === 'mouse' && setHovered(false)}
      // Only keyboard focus pauses: a tapped button keeps focus and would block "play" forever.
      onFocus={(event) => event.target.matches(':focus-visible') && setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
      }}
    >
      <ul
        aria-live={desktop || running ? 'off' : 'polite'}
        onPointerDown={(event) => {
          if (desktop || event.pointerType === 'mouse') return;
          dragStart.current = event.clientX;
        }}
        onPointerMove={(event) => {
          if (dragStart.current !== null) setDragX(event.clientX - dragStart.current);
        }}
        onPointerUp={endDrag}
        // Fires when the browser takes over for a vertical scroll: just drop the drag.
        onPointerCancel={() => {
          dragStart.current = null;
          setDragX(0);
        }}
        className="grid grid-cols-1 max-lg:mx-auto max-lg:max-w-md max-lg:touch-pan-y max-lg:px-3 max-lg:pt-2 max-lg:pb-5 lg:grid-cols-3 lg:gap-7"
      >
        {slides.map((slide, index) => {
          const depth = (index - active + total) % total;
          const isLeaving = leaving === index;
          const isDragged = depth === 0 && dragX !== 0;
          // Thrown cards speed up as they leave (ease-in); everything else eases out into place.

          const transform = isLeaving
            ? 'translateX(-125%) rotate(-10deg)'
            : depth === 0
              ? `translateX(${dragX}px) rotate(${dragX / 25}deg)`
              : (FAN[depth] ?? FAN[2]);

          return (
            <li
              key={index}
              aria-roledescription="slide"
              aria-label={fill(labels.slide, index + 1, total)}
              inert={!desktop && depth !== 0}
              style={
                {
                  '--deck-transform': transform,
                  '--deck-opacity': depth > 2 && !isLeaving ? 0 : 1,
                  '--deck-brightness': 1 - Math.min(depth, 2) * 0.2,
                  '--deck-z': isLeaving ? total + 1 : total - depth,
                } as React.CSSProperties
              }
              className={`max-lg:[z-index:var(--deck-z)] max-lg:[transform:var(--deck-transform)] max-lg:[opacity:var(--deck-opacity)] max-lg:ring-1 max-lg:ring-white/15 max-lg:[filter:brightness(var(--deck-brightness))] max-lg:[grid-area:1/1] ${isDragged ? '' : isLeaving ? 'motion-safe:transition-transform motion-safe:duration-[450ms] motion-safe:ease-in' : 'motion-safe:transition-[transform,opacity,filter] motion-safe:duration-500 motion-safe:ease-[cubic-bezier(0.2,0.8,0.2,1)]'}`}
            >
              {slide}
            </li>
          );
        })}
      </ul>

      {total > 1 && (
        <div className="mx-auto mt-7 flex max-w-md items-center gap-4 lg:hidden">
          <p className="font-heading text-lg tracking-[0.04em] text-white tabular-nums">
            {pad(active + 1)}
            <span className="text-white/35"> / {pad(total)}</span>
          </p>

          <div aria-hidden="true" className="relative h-0.5 flex-1 overflow-hidden bg-white/15">
            {running ? (
              <span
                key={active}
                className="bg-brand-400 animate-deck-progress absolute inset-0 origin-left"
              />
            ) : (
              <span
                style={{ width: `${((active + 1) / total) * 100}%` }}
                className="bg-brand-400 absolute inset-y-0 left-0 motion-safe:transition-[width] motion-safe:duration-500"
              />
            )}
          </div>

          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => goManually(-1)}
              aria-label={labels.previous}
              className="hover:bg-brand-400 focus-visible:outline-brand-400 grid size-10 place-items-center bg-white/10 text-white hover:text-black focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-colors"
            >
              <ChevronRightIcon className="size-5 rotate-180" strokeWidth={2.25} />
            </button>
            <button
              type="button"
              onClick={() => goManually(1)}
              aria-label={labels.next}
              className="hover:bg-brand-400 focus-visible:outline-brand-400 grid size-10 place-items-center bg-white/10 text-white hover:text-black focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-colors"
            >
              <ChevronRightIcon className="size-5" strokeWidth={2.25} />
            </button>
            {canAutoplay && (
              <button
                type="button"
                onClick={() => setStopped((value) => !value)}
                aria-label={stopped ? labels.play : labels.pause}
                className="focus-visible:outline-brand-400 grid size-10 place-items-center border border-white/20 text-white/70 hover:border-white/40 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                {stopped ? <PlayIcon className="size-3.5" /> : <PauseIcon className="size-3.5" />}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
