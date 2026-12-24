'use client';

import { useEffect, useId, useRef, useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { CameraIcon } from '@/shared/ui/icons';
import { field } from '../../../members/components/styles';
import { saveProfileImageAction } from '../../actions';
import { PROFILE_LIMITS, validateAvatarUrl } from '../../lib/profile-rules';
import type { TrainerProfileRecord } from '../../types/trainer-profile.types';
import { ImageLightbox } from '../image-lightbox';
import { ProfileAvatarRing } from '../profile-avatar-ring';

const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
const MAX_SOURCE_BYTES = 10 * 1024 * 1024;
const MAX_DIMENSION = 720;

async function fileToOptimizedDataUrl(file: File): Promise<string> {
  if (!ACCEPTED_TYPES.includes(file.type)) {
    throw new Error('Choose a PNG, JPG, WebP, or GIF image.');
  }
  if (file.size > MAX_SOURCE_BYTES) {
    throw new Error('Please choose an image smaller than 10 MB.');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(file);
  });

  if (!rawDataUrl) throw new Error('Could not read the selected image.');

  // Keep small non-GIF/GIF files as-is if already well under payload limit.
  if (file.type === 'image/gif' && rawDataUrl.length <= PROFILE_LIMITS.avatarDataUrlMax) {
    return rawDataUrl;
  }

  // Downscale oversized desktop/phone images onto canvas so preview + lightbox look crisp and save quickly.
  const resized = await new Promise<string>((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => {
      const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width, img.height));
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      const output = canvas.toDataURL('image/jpeg', 0.86);
      resolve(output);
    };
    img.onerror = () => reject(new Error('The selected file could not be decoded as an image.'));
    img.src = rawDataUrl;
  });

  return resized;
}

export function ProfileImageSection({
  locale,
  profile,
  onSaved,
  onDirtyChange,
}: {
  locale: Locale;
  profile: TrainerProfileRecord;
  onSaved: (updated: TrainerProfileRecord, notice: string) => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const id = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const initialUrl = profile.avatarUrl ?? '';
  const [draftUrl, setDraftUrl] = useState(initialUrl);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [readingFile, setReadingFile] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const dirty = draftUrl !== initialUrl;

  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);

  const previewUrl =
    Object.keys(validateAvatarUrl(draftUrl)).length === 0 ? draftUrl.trim() || null : null;

  const persistUrl = (nextUrl: string) => {
    const errors = validateAvatarUrl(nextUrl);
    if (errors.avatarUrl) {
      setError(errors.avatarUrl);
      return;
    }
    setError(null);

    startTransition(async () => {
      const result = await saveProfileImageAction({ locale, avatarUrl: nextUrl });
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setDraftUrl(result.profile.avatarUrl ?? '');
      setShowUrlInput(false);
      onDirtyChange(false);
      onSaved(
        result.profile,
        result.profile.avatarUrl ? 'Profile image updated.' : 'Profile image removed.'
      );
    });
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setError(null);
    setReadingFile(true);
    try {
      const optimized = await fileToOptimizedDataUrl(file);
      const check = validateAvatarUrl(optimized);
      if (check.avatarUrl) {
        setError(check.avatarUrl);
        return;
      }
      setDraftUrl(optimized);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load that image.');
    } finally {
      setReadingFile(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-center py-2 text-center">
        <ProfileAvatarRing
          name={profile.personal.fullName}
          avatarUrl={previewUrl}
          sizeClass="size-24"
          onOpen={() => setLightboxOpen(true)}
        />
        <p className="mt-3 text-sm font-semibold text-white">{profile.personal.fullName}</p>
        <p className="mt-0.5 text-xs text-white/50">
          {previewUrl ? 'Tap photo to view full size' : 'Initials avatar'}
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-md bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
          {error}
        </p>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        onChange={handleFileChange}
        className="sr-only"
      />

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={readingFile || pending}
          onClick={() => fileInputRef.current?.click()}
          className="bg-brand-400 hover:bg-brand-300 focus-visible:outline-brand-400 inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-md px-4 text-xs font-semibold text-black focus-visible:outline-2 disabled:opacity-50"
        >
          <CameraIcon className="size-4" />
          <span>{readingFile ? 'Loading photo…' : 'Browse from Computer'}</span>
        </button>
        {(previewUrl || profile.avatarUrl) && (
          <button
            type="button"
            disabled={pending || readingFile}
            onClick={() => {
              if (dirty) {
                setDraftUrl('');
              } else {
                persistUrl('');
              }
            }}
            className="inline-flex h-9 items-center rounded-md px-3 text-xs font-semibold text-rose-300 hover:bg-rose-500/10 hover:text-rose-200 disabled:opacity-50"
          >
            Remove
          </button>
        )}
      </div>

      <div className="text-center">
        <button
          type="button"
          onClick={() => setShowUrlInput((v) => !v)}
          className="text-xs text-white/55 hover:text-white/85 hover:underline"
        >
          {showUrlInput ? 'Hide URL option' : 'Or enter an image URL'}
        </button>
      </div>

      {showUrlInput && (
        <div>
          <label
            htmlFor={`${id}-url`}
            className="mb-1.5 block text-[11px] font-semibold tracking-[0.06em] text-white/55 uppercase"
          >
            Image URL
          </label>
          <input
            id={`${id}-url`}
            type="url"
            maxLength={PROFILE_LIMITS.avatarUrlMax}
            value={draftUrl.startsWith('data:') ? '' : draftUrl}
            onChange={(e) => setDraftUrl(e.target.value)}
            placeholder="https://example.com/coach-photo.jpg"
            className={`${field} w-full rounded-md px-3`}
          />
        </div>
      )}

      {dirty && (
        <div className="flex items-center justify-end gap-2 border-t border-white/10 pt-3">
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              setDraftUrl(initialUrl);
              setError(null);
            }}
            className="inline-flex h-9 items-center rounded-md px-3.5 text-xs font-semibold text-white/75 hover:bg-white/[0.06] hover:text-white"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={pending || readingFile}
            onClick={() => persistUrl(draftUrl)}
            className="bg-brand-400 hover:bg-brand-300 focus-visible:outline-brand-400 inline-flex h-9 items-center justify-center rounded-md px-4 text-xs font-semibold text-black focus-visible:outline-2 disabled:opacity-50"
          >
            {pending ? 'Saving…' : 'Save Photo'}
          </button>
        </div>
      )}

      {lightboxOpen && previewUrl && (
        <ImageLightbox
          src={previewUrl}
          alt={profile.personal.fullName}
          onClose={() => setLightboxOpen(false)}
        />
      )}
    </div>
  );
}
