'use client';

import { useRef, useState } from 'react';
import { portalFieldSurface } from '@/shared/layout/portal/portal-styles';
import { ArrowDownIcon, ArrowUpIcon, PlusIcon, TrashIcon } from '@/shared/ui/icons';
import { IMAGE_ACCEPT_ATTR, fileToOptimizedDataUrl } from '@/shared/utils/image-upload';
import { moveArrayItem } from '../lib/manager-website-rules';
import type {
  ManagerWebsiteConfig,
  WebsitePhotoItem,
  WebsiteServiceItem,
  WebsiteValidationErrors,
} from '../types/manager-website.types';

const LABEL_CLASS =
  'mb-1 block text-[11px] font-semibold tracking-[0.08em] text-white/60 uppercase';

export function WebsiteServicesPhotosSection({
  config,
  errors,
  onChange,
}: {
  config: ManagerWebsiteConfig;
  errors: WebsiteValidationErrors;
  onChange: (patch: Partial<ManagerWebsiteConfig>) => void;
}) {
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [confirmRemoveServiceId, setConfirmRemoveServiceId] = useState<string | null>(null);
  const [confirmRemovePhotoId, setConfirmRemovePhotoId] = useState<string | null>(null);

  const addService = () => {
    const item: WebsiteServiceItem = {
      id: `svc-${Date.now()}-${config.services.length + 1}`,
      name: '',
      description: '',
    };
    onChange({ services: [...config.services, item] });
  };

  const updateService = (id: string, patch: Partial<WebsiteServiceItem>) => {
    onChange({
      services: config.services.map((service) =>
        service.id === id ? { ...service, ...patch } : service
      ),
    });
  };

  const handlePhotoFiles = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (files.length === 0) return;

    setUploadError(null);
    setUploading(true);
    try {
      const added: WebsitePhotoItem[] = [];
      for (const file of files) {
        const url = await fileToOptimizedDataUrl(file, { maxDimension: 1200, quality: 0.85 });
        const cleanName = file.name
          .replace(/\.[^.]+$/, '')
          .replace(/[-_]+/g, ' ')
          .trim();
        added.push({
          id: `photo-${Date.now()}-${added.length}-${Math.random().toString(36).slice(2, 6)}`,
          url,
          alt: cleanName || `${config.name.trim() || 'Gym'} photo`,
        });
      }
      onChange({ photos: [...config.photos, ...added] });
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Unable to upload selected photos.');
    } finally {
      setUploading(false);
    }
  };

  const updatePhoto = (id: string, patch: Partial<WebsitePhotoItem>) => {
    onChange({
      photos: config.photos.map((photo) => (photo.id === id ? { ...photo, ...patch } : photo)),
    });
  };

  return (
    <div className="space-y-4">
      {/* Services */}
      <section aria-label="Services" className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-white">Services</h3>
          <button
            type="button"
            onClick={addService}
            className="bg-brand-400 hover:bg-brand-300 focus-visible:outline-brand-400 inline-flex h-9 items-center gap-1.5 px-3 text-xs font-semibold text-black focus-visible:outline-2"
          >
            <PlusIcon className="size-3.5" />
            Add Service
          </button>
        </div>

        {errors.services && (
          <p role="alert" className="text-xs text-red-300">
            {errors.services}
          </p>
        )}

        {config.services.length === 0 ? (
          <p className="py-4 text-xs text-white/55">No services added yet.</p>
        ) : (
          <ul className="max-h-48 divide-y divide-white/10 overflow-y-auto border-y border-white/10 pr-1">
            {config.services.map((service, index) => {
              const confirming = confirmRemoveServiceId === service.id;
              return (
                <li
                  key={service.id}
                  className="grid gap-3 py-4 sm:grid-cols-[1fr_1.4fr_auto] sm:items-end"
                >
                  <div>
                    <label htmlFor={`svc-name-${service.id}`} className={LABEL_CLASS}>
                      Service *
                    </label>
                    <input
                      id={`svc-name-${service.id}`}
                      type="text"
                      value={service.name}
                      onChange={(event) => updateService(service.id, { name: event.target.value })}
                      placeholder="e.g. Personal training"
                      className={`${portalFieldSurface} h-9 w-full px-3 text-sm`}
                    />
                  </div>
                  <div>
                    <label htmlFor={`svc-desc-${service.id}`} className={LABEL_CLASS}>
                      Description
                    </label>
                    <input
                      id={`svc-desc-${service.id}`}
                      type="text"
                      value={service.description}
                      onChange={(event) =>
                        updateService(service.id, { description: event.target.value })
                      }
                      placeholder="Optional details"
                      className={`${portalFieldSurface} h-9 w-full px-3 text-sm`}
                    />
                  </div>

                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() =>
                        onChange({ services: moveArrayItem(config.services, index, index - 1) })
                      }
                      aria-label={`Move ${service.name || 'service'} up`}
                      className="grid size-9 place-items-center border border-white/15 text-white/70 hover:border-white/35 hover:text-white disabled:opacity-30"
                    >
                      <ArrowUpIcon className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={index === config.services.length - 1}
                      onClick={() =>
                        onChange({ services: moveArrayItem(config.services, index, index + 1) })
                      }
                      aria-label={`Move ${service.name || 'service'} down`}
                      className="grid size-9 place-items-center border border-white/15 text-white/70 hover:border-white/35 hover:text-white disabled:opacity-30"
                    >
                      <ArrowDownIcon className="size-3.5" />
                    </button>

                    {confirming ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setConfirmRemoveServiceId(null)}
                          className="h-9 border border-white/20 px-2.5 text-xs text-white/80 hover:bg-white/10"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onChange({
                              services: config.services.filter((item) => item.id !== service.id),
                            });
                            setConfirmRemoveServiceId(null);
                          }}
                          className="h-9 bg-red-600 px-2.5 text-xs font-semibold text-white hover:bg-red-500"
                        >
                          Remove
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmRemoveServiceId(service.id)}
                        aria-label={`Remove ${service.name || 'service'}`}
                        className="grid size-9 place-items-center border border-red-400/30 text-red-200 hover:bg-red-500/15"
                      >
                        <TrashIcon className="size-3.5" />
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Gallery Photos */}
      <section aria-label="Gallery photos" className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-white">Photos</h3>
          <div>
            <input
              ref={photoInputRef}
              type="file"
              accept={IMAGE_ACCEPT_ATTR}
              multiple
              onChange={handlePhotoFiles}
              className="sr-only"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => photoInputRef.current?.click()}
              className="bg-brand-400 hover:bg-brand-300 focus-visible:outline-brand-400 inline-flex h-9 items-center gap-1.5 px-3 text-xs font-semibold text-black focus-visible:outline-2 disabled:opacity-50"
            >
              <PlusIcon className="size-3.5" />
              {uploading ? 'Uploading…' : 'Browse Photos'}
            </button>
          </div>
        </div>

        {uploadError && (
          <p role="alert" className="text-xs text-red-300">
            {uploadError}
          </p>
        )}
        {errors.photos && (
          <p role="alert" className="text-xs text-red-300">
            {errors.photos}
          </p>
        )}

        {config.photos.length === 0 ? (
          <p className="py-4 text-xs text-white/55">No photos added yet.</p>
        ) : (
          <ul className="grid max-h-56 gap-3 overflow-y-auto pr-1 sm:grid-cols-3">
            {config.photos.map((photo, index) => {
              const confirming = confirmRemovePhotoId === photo.id;
              return (
                <li key={photo.id} className="space-y-2.5">
                  <div className="relative aspect-[16/10] overflow-hidden bg-zinc-900">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photo.url} alt={photo.alt} className="size-full object-cover" />
                  </div>
                  <input
                    id={`photo-alt-${photo.id}`}
                    aria-label={`Photo ${index + 1} caption`}
                    type="text"
                    value={photo.alt}
                    onChange={(event) => updatePhoto(photo.id, { alt: event.target.value })}
                    placeholder="Caption / alt text"
                    className={`${portalFieldSurface} h-9 w-full px-2.5 text-xs`}
                  />
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() =>
                          onChange({ photos: moveArrayItem(config.photos, index, index - 1) })
                        }
                        aria-label={`Move photo ${index + 1} earlier`}
                        className="grid size-8 place-items-center border border-white/15 text-white/70 hover:border-white/35 hover:text-white disabled:opacity-30"
                      >
                        <ArrowUpIcon className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={index === config.photos.length - 1}
                        onClick={() =>
                          onChange({ photos: moveArrayItem(config.photos, index, index + 1) })
                        }
                        aria-label={`Move photo ${index + 1} later`}
                        className="grid size-8 place-items-center border border-white/15 text-white/70 hover:border-white/35 hover:text-white disabled:opacity-30"
                      >
                        <ArrowDownIcon className="size-3.5" />
                      </button>
                    </div>

                    {confirming ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setConfirmRemovePhotoId(null)}
                          className="h-8 border border-white/20 px-2 text-xs text-white/80 hover:bg-white/10"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onChange({
                              photos: config.photos.filter((item) => item.id !== photo.id),
                            });
                            setConfirmRemovePhotoId(null);
                          }}
                          className="h-8 bg-red-600 px-2 text-xs font-semibold text-white hover:bg-red-500"
                        >
                          Delete
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmRemovePhotoId(photo.id)}
                        aria-label={`Remove photo ${index + 1}`}
                        className="inline-flex h-8 items-center gap-1 px-2 text-xs font-medium text-red-200 hover:bg-red-500/15"
                      >
                        <TrashIcon className="size-3.5" />
                        Remove
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
