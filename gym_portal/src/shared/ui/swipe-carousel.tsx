'use client';

import { Children, useCallback, useEffect, useRef, useState } from 'react';
import { PauseIcon, PlayIcon } from './icons';
import { useMediaQuery } from './use-media-query';

export type SwipeCarouselLabels = {
  /** Accessible name of the carousel region. */
  label: string;
  /** "Card {n} of {total}" */
  slide: string;
  /** "Show card {n} of {total}" */
  goTo: string;
  pause: string;
  play: string;
};

const fill = (template: string, n: number, total: number) =>
  template.replace('{n}', String(n)).replace('{total}', String(total));

// Below `lg`: a horizontal, swipeable, snap-scrolling carousel that auto-advances.
// From `lg` up: a plain three-column grid (no carousel behaviour).
// Autoplay pauses on hover and keyboard focus, stops once the user swipes or picks a slide,
// can be paused with the button, and never runs when the user prefers reduced motion.
// Must sit inside <Container>: it bleeds to the screen edges using the container's padding.
export function SwipeCarousel({
  children,
  labels,
  interval = 5000,
}: {
  children: React.ReactNode;
  labels: SwipeCarouselLabels;
  interval?: number;
}) {
  const slides = Children.toArray(children);
  const total = slides.length;
  const trackRef = useRef<HTMLUListElement>(null);
  const activeRef = useRef(0);
  const [active, setActive] = useState(0);
  const [stopped, setStopped] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  const desktop = useMediaQuery('(min-width: 64rem)');
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const canAutoplay = !desktop && !reducedMotion && total > 1;
  const running = canAutoplay && !stopped && !hovered && !focused;

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  const scrollToIndex = useCallback(
    (index: number) => {
      const track = trackRef.current;
      const item = track?.children[index] as HTMLElement | undefined;
      if (!track || !item) return;
      const padding = parseFloat(getComputedStyle(track).paddingLeft) || 0;
      track.scrollTo({
        left: item.offsetLeft - padding,
        behavior: reducedMotion ? 'auto' : 'smooth',
      });
    },
    [reducedMotion]
  );

  // Keep the indicator in sync with swiping and with programmatic scrolling.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const items = Array.from(track.children) as HTMLElement[];
        const maxScroll = track.scrollWidth - track.clientWidth;
        if (track.scrollLeft >= maxScroll - 2) {
          setActive(items.length - 1);
          return;
        }
        const padding = parseFloat(getComputedStyle(track).paddingLeft) || 0;
        let nearest = 0;
        let nearestDistance = Infinity;
        items.forEach((item, index) => {
          const distance = Math.abs(item.offsetLeft - padding - track.scrollLeft);
          if (distance < nearestDistance) {
            nearestDistance = distance;
            nearest = index;
          }
        });
        setActive(nearest);
      });
    };
    track.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      track.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  // Autoplay: advance one card per interval, wrapping back to the first.
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      scrollToIndex((activeRef.current + 1) % total);
    }, interval);
    return () => window.clearInterval(id);
  }, [running, interval, total, scrollToIndex]);

  const goTo = (index: number) => {
    setStopped(true);
    scrollToIndex(index);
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
        ref={trackRef}
        // A touch swipe means the user has taken control: stop autoplay for good.
        onPointerDown={(event) => event.pointerType !== 'mouse' && setStopped(true)}
        className="relative -mx-5 flex snap-x snap-mandatory scroll-px-5 [scrollbar-width:none] gap-5 overflow-x-auto overscroll-x-contain px-5 pb-1 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-3 lg:gap-7 lg:overflow-visible lg:px-0 lg:pb-0 [&::-webkit-scrollbar]:hidden"
      >
        {slides.map((slide, index) => (
          <li
            key={index}
            aria-roledescription="slide"
            aria-label={fill(labels.slide, index + 1, total)}
            className="w-[86%] shrink-0 snap-start sm:w-[64%] md:w-[56%] lg:w-auto"
          >
            {slide}
          </li>
        ))}
      </ul>

      <div className="mt-8 flex items-center justify-center gap-2 lg:hidden">
        {slides.map((_, index) => (
          <button
            key={index}
            type="button"
            onClick={() => goTo(index)}
            aria-label={fill(labels.goTo, index + 1, total)}
            aria-current={index === active ? 'true' : undefined}
            className="group/dot focus-visible:outline-brand-400 rounded px-1 py-3 focus-visible:outline-2"
          >
            <span
              className={`block h-[3px] motion-safe:transition-all motion-safe:duration-300 ${index === active ? 'bg-brand-400 w-10' : 'w-6 bg-white/25 group-hover/dot:bg-white/50'}`}
            />
          </button>
        ))}
        {canAutoplay && (
          <button
            type="button"
            onClick={() => setStopped((value) => !value)}
            aria-label={stopped ? labels.play : labels.pause}
            className="focus-visible:outline-brand-400 ml-3 grid size-9 place-items-center rounded border border-white/20 text-white/70 hover:border-white/40 hover:text-white focus-visible:outline-2"
          >
            {stopped ? <PlayIcon className="size-3.5" /> : <PauseIcon className="size-3.5" />}
          </button>
        )}
      </div>
    </div>
  );
}
