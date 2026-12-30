'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { ArrowRightIcon, CloseIcon } from '@/shared/ui/icons';
import type { SiteImage } from '../types';

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match
  );

/**
 * Photo grid with a full-screen viewer (native dialog: focus is trapped and returned, Escape
 * closes). Arrow keys move between photos. Each template supplies the grid layout through
 * `gridClassName` and `itemClassNames` (repeated in order, e.g. to make every fifth photo large); thumbnails load lazily.
 */
export function GalleryLightbox({
  images,
  t,
  gridClassName,
  itemClassNames,
  sizes,
}: {
  images: SiteImage[];
  t: { open: string; close: string; previous: string; next: string; counter: string };
  gridClassName: string;
  itemClassNames: string[];
  sizes: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState<number | null>(null);
  const total = images.length;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (index !== null && !dialog.open) dialog.showModal();
    if (index === null && dialog.open) dialog.close();
  }, [index]);

  const step = (delta: number) =>
    setIndex((current) => (current === null ? null : (current + delta + total) % total));
  const image = index === null ? null : images[index];

  return (
    <>
      <ul className={gridClassName}>
        {images.map((photo, i) => (
          <li key={`${photo.url}-${i}`} className={itemClassNames[i % itemClassNames.length]}>
            <button
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`${fill(t.open, { n: i + 1, total })}: ${photo.alt}`}
              className="group relative block size-full overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
            >
              <Image
                src={photo.url}
                alt=""
                fill
                sizes={sizes}
                loading="lazy"
                unoptimized={photo.url.startsWith('data:')}
                className="object-cover group-hover:scale-[1.03] motion-safe:transition-transform motion-safe:duration-500"
              />
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        aria-label={image?.alt}
        onClose={() => setIndex(null)}
        onClick={(event) => event.target === dialogRef.current && setIndex(null)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') step(1);
          if (event.key === 'ArrowLeft') step(-1);
        }}
        className="m-0 h-dvh max-h-none w-full max-w-none bg-black/95 p-0 text-white backdrop:bg-black/80 open:flex open:flex-col"
      >
        {image && index !== null && (
          <>
            <div className="flex items-center justify-between px-4 py-3 text-sm text-white/70">
              <span aria-live="polite">{fill(t.counter, { n: index + 1, total })}</span>
              <button
                type="button"
                onClick={() => setIndex(null)}
                aria-label={t.close}
                className="grid size-11 place-items-center hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"
              >
                <CloseIcon className="size-6" />
              </button>
            </div>
            <figure className="relative min-h-0 flex-1">
              <Image
                src={image.url}
                alt={image.alt}
                fill
                sizes="100vw"
                unoptimized={image.url.startsWith('data:')}
                className="object-contain"
              />
            </figure>
            <p className="px-4 pt-3 text-center text-sm text-white/70">{image.alt}</p>
            {total > 1 && (
              <div className="flex justify-center gap-3 p-4">
                <button
                  type="button"
                  onClick={() => step(-1)}
                  aria-label={t.previous}
                  className="grid size-12 place-items-center border border-white/25 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"
                >
                  <ArrowRightIcon className="size-5 rotate-180" />
                </button>
                <button
                  type="button"
                  onClick={() => step(1)}
                  aria-label={t.next}
                  className="grid size-12 place-items-center border border-white/25 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"
                >
                  <ArrowRightIcon className="size-5" />
                </button>
              </div>
            )}
          </>
        )}
      </dialog>
    </>
  );
}
