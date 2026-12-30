'use client';

import { useMemo, useRef, useState } from 'react';
import { readableOn } from '@/features/gym-site/lib/theme';
import { portalFieldSurface } from '@/shared/layout/portal/portal-styles';
import { AlertCircleIcon, TrashIcon } from '@/shared/ui/icons';
import { IMAGE_ACCEPT_ATTR, fileToOptimizedDataUrl } from '@/shared/utils/image-upload';
import {
  evaluateBrandingContrast,
  isValidHexColor,
  normalizeHexInput,
} from '../lib/manager-website-rules';
import type { ManagerWebsiteConfig, WebsiteValidationErrors } from '../types/manager-website.types';

const LABEL_CLASS =
  'mb-1.5 block text-[11px] font-semibold tracking-[0.08em] text-white/65 uppercase';

function ContrastPill({ ratio, label }: { ratio: number; label: string }) {
  const tone = ratio >= 4.5 ? 'text-brand-300' : ratio >= 3 ? 'text-amber-300' : 'text-red-300';

  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-white/70">
      <span>{label}:</span>
      <span className={`font-mono font-semibold tabular-nums ${tone}`}>{ratio.toFixed(2)}:1</span>
    </span>
  );
}

export function WebsiteBrandingSection({
  config,
  errors,
  onChange,
}: {
  config: ManagerWebsiteConfig;
  errors: WebsiteValidationErrors;
  onChange: (patch: Partial<ManagerWebsiteConfig>) => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const contrast = useMemo(
    () => evaluateBrandingContrast(config.primaryColor, config.secondaryColor),
    [config.primaryColor, config.secondaryColor]
  );

  const handleLogoFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploadError(null);
    setUploading(true);
    try {
      const dataUrl = await fileToOptimizedDataUrl(file, { maxDimension: 512, quality: 0.9 });
      onChange({
        logo: {
          url: dataUrl,
          alt: `${config.name.trim() || 'Gym'} logo`,
        },
      });
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Unable to process logo image.');
    } finally {
      setUploading(false);
    }
  };

  const safePrimary = isValidHexColor(config.primaryColor) ? config.primaryColor : '#334155';
  const safeSecondary = isValidHexColor(config.secondaryColor) ? config.secondaryColor : '#111827';
  const isDarkTemplate = config.template === 'modern';
  const previewBg =
    config.template === 'modern'
      ? '#0b0b0b'
      : config.template === 'boutique'
        ? '#f6f2ec'
        : '#ffffff';
  const previewText = isDarkTemplate ? '#ffffff' : '#18181b';

  return (
    <div className="space-y-4">
      {/* Logo row */}
      <div className="flex flex-wrap items-center gap-3.5">
        <div className="grid size-14 shrink-0 place-items-center overflow-hidden border border-white/20 bg-black/40">
          {config.logo ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={config.logo.url}
              alt={config.logo.alt}
              className="size-full object-contain p-1.5"
            />
          ) : (
            <span className="text-[11px] text-white/40">No logo</span>
          )}
        </div>

        <div className="space-y-1.5">
          <p className={LABEL_CLASS}>Gym Logo</p>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept={IMAGE_ACCEPT_ATTR}
              onChange={handleLogoFile}
              className="sr-only"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="focus-visible:outline-brand-400 inline-flex h-9 items-center border border-white/20 bg-black/30 px-3 text-xs font-semibold text-white hover:border-white/40 hover:bg-white/10 focus-visible:outline-2 disabled:opacity-50"
            >
              {uploading ? 'Processing…' : config.logo ? 'Replace Logo' : 'Upload Logo'}
            </button>
            {config.logo && (
              <button
                type="button"
                onClick={() => onChange({ logo: null })}
                className="inline-flex h-9 items-center gap-1 border border-red-400/35 px-3 text-xs font-semibold text-red-200 hover:bg-red-500/15"
              >
                <TrashIcon className="size-3.5" />
                Remove
              </button>
            )}
          </div>
          {uploadError && (
            <p role="alert" className="text-xs text-red-300">
              {uploadError}
            </p>
          )}
        </div>
      </div>

      {/* Colors */}
      <div className="grid gap-3 border-t border-white/10 pt-3.5 sm:grid-cols-2">
        <div>
          <label htmlFor="brand-primary-hex" className={LABEL_CLASS}>
            Primary Color
          </label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              aria-label="Pick primary color"
              value={safePrimary}
              onChange={(event) => onChange({ primaryColor: event.target.value })}
              className="h-9 w-11 shrink-0 cursor-pointer border border-white/20 bg-transparent p-0.5"
            />
            <input
              id="brand-primary-hex"
              type="text"
              maxLength={7}
              value={config.primaryColor}
              onChange={(event) =>
                onChange({ primaryColor: normalizeHexInput(event.target.value) })
              }
              placeholder="#f97316"
              className={`${portalFieldSurface} h-9 w-full px-3 font-mono text-sm`}
            />
          </div>
          {errors.primaryColor && (
            <p role="alert" className="mt-1 text-xs text-red-300">
              {errors.primaryColor}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="brand-secondary-hex" className={LABEL_CLASS}>
            Secondary Color
          </label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              aria-label="Pick secondary color"
              value={safeSecondary}
              onChange={(event) => onChange({ secondaryColor: event.target.value })}
              className="h-9 w-11 shrink-0 cursor-pointer border border-white/20 bg-transparent p-0.5"
            />
            <input
              id="brand-secondary-hex"
              type="text"
              maxLength={7}
              value={config.secondaryColor}
              onChange={(event) =>
                onChange({ secondaryColor: normalizeHexInput(event.target.value) })
              }
              placeholder="#111827"
              className={`${portalFieldSurface} h-9 w-full px-3 font-mono text-sm`}
            />
          </div>
          {errors.secondaryColor && (
            <p role="alert" className="mt-1 text-xs text-red-300">
              {errors.secondaryColor}
            </p>
          )}
        </div>
      </div>

      {/* Inline contrast readout */}
      <div className="space-y-2 border-t border-white/10 pt-4">
        <div className="flex flex-wrap gap-x-5 gap-y-1.5">
          <ContrastPill ratio={contrast.primaryOnLight.ratio} label="On light" />
          <ContrastPill ratio={contrast.primaryOnDark.ratio} label="On dark" />
          <ContrastPill ratio={contrast.primaryVsSecondary.ratio} label="Primary vs secondary" />
        </div>
        {contrast.hasWarning && (
          <p role="alert" className="flex items-start gap-2 text-xs text-amber-200">
            <AlertCircleIcon className="mt-0.5 size-3.5 shrink-0 text-amber-300" />
            <span>
              Low contrast detected. Try a stronger shade like{' '}
              <span className="font-mono text-white">
                {isDarkTemplate
                  ? contrast.primaryOnDark.adjustedForDark
                  : contrast.primaryOnLight.adjustedForLight}
              </span>
              .
            </span>
          </p>
        )}
      </div>

      {/* Compact live swatch strip */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 border border-white/20 px-4 py-3"
        style={{ backgroundColor: previewBg, color: previewText }}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          {config.logo ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={config.logo.url}
              alt={config.logo.alt}
              className="size-7 shrink-0 object-contain"
            />
          ) : (
            <span
              className="grid size-7 shrink-0 place-items-center text-xs font-bold"
              style={{
                backgroundColor: safePrimary,
                color: readableOn(safePrimary),
              }}
            >
              {(config.name || 'G').slice(0, 1).toUpperCase()}
            </span>
          )}
          <span className="truncate text-sm font-bold">{config.name || 'Your Gym Name'}</span>
        </div>

        <div className="flex items-center gap-2">
          <span
            className="px-2.5 py-1 text-[10px] font-semibold uppercase"
            style={{ backgroundColor: safeSecondary, color: readableOn(safeSecondary) }}
          >
            Secondary
          </span>
          <span
            className="px-3 py-1 text-xs font-semibold uppercase"
            style={{ backgroundColor: safePrimary, color: readableOn(safePrimary) }}
          >
            Join Now
          </span>
        </div>
      </div>
    </div>
  );
}
