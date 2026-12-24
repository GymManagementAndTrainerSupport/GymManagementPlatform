'use client';

import Image from 'next/image';
import { CloseIcon } from '@/shared/ui/icons';

/**
 * Full-screen dark photo viewer opened when clicking the trainer's profile image inside the modal.
 * Uses CSS-styled backdrop inside the parent `<dialog>` top layer so Escape & click-outside work cleanly.
 */
export function ImageLightbox({
  src,
  alt,
  onClose,
}: {
  src: string;
  alt: string;
  onClose: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${alt} profile photo`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-30 grid place-items-center bg-black/90 p-4 backdrop-blur-sm sm:p-8"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close photo preview"
        className="focus-visible:outline-brand-400 fixed top-4 right-4 grid size-10 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 focus-visible:outline-2"
      >
        <CloseIcon className="size-5" />
      </button>

      <div className="relative max-h-[82dvh] w-full max-w-[34rem] overflow-hidden bg-zinc-950 shadow-2xl">
        <Image
          src={src}
          alt={alt}
          width={960}
          height={960}
          unoptimized
          className="max-h-[82dvh] w-full object-contain"
        />
      </div>
    </div>
  );
}
