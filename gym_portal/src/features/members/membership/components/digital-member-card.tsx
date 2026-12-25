'use client';

import Image from 'next/image';
import { useEffect, useId, useRef, useState } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { PortalAvatar } from '@/shared/layout/portal/portal-avatar';
import { MEMBERSHIP_STATUS_META } from '@/shared/layout/portal/portal-status-pill';
import { portalGlassPanel } from '@/shared/layout/portal/portal-styles';
import { QrCodeSvg } from '@/shared/ui/qr-code-svg';
import { CloseIcon, Maximize2Icon, RefreshCwIcon } from '@/shared/ui/icons';
import { formatLongDate } from '@/shared/utils/format-date';
import type { MemberMembershipDetails, MemberQrCredential } from '../types/membership.types';

function secondsUntil(expiresAtIso: string, nowMs: number): number {
  const diff = Math.ceil((Date.parse(expiresAtIso) - nowMs) / 1000);
  return Number.isFinite(diff) ? Math.max(0, diff) : 0;
}

function GymBrandEmblem({ gymLogoUrl }: { gymLogoUrl: string | null }) {
  if (gymLogoUrl) {
    return (
      <span className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded bg-white p-0.5 sm:size-11">
        <Image src={gymLogoUrl} alt="" width={44} height={44} className="size-full object-contain" />
      </span>
    );
  }
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 64 64"
      className="text-brand-400 size-10 shrink-0 sm:size-11"
      fill="none"
    >
      {/* Back dumbbell plate */}
      <circle cx="21" cy="25" r="11" fill="currentColor" opacity="0.55" />
      {/* Front dumbbell plate with dark inner rim and hub */}
      <circle cx="27" cy="28" r="11.5" fill="#151c31" />
      <circle cx="27" cy="28" r="10.2" fill="currentColor" />
      <circle cx="27" cy="28" r="6" fill="#151c31" />
      <circle cx="27" cy="28" r="2.1" stroke="currentColor" strokeWidth="1.4" />
      {/* Flexed bicep & curling forearm */}
      <path
        d="M25 38.5c3.5 3.6 8.5 7.5 14 7.8 5.2.3 9.7-2.6 12.2-6.8 1.5-2.6 1.6-6.2.1-8.8 1.8 1 3.7 2.5 4.8 4.4-1.5-5.6-4.5-9.2-8.4-11.2 1.8-2.9 4.5-5 7.8-6-4.6-.4-8.8 1.4-11.3 5.2-1.8 2.6-2 6-.3 8.8-2.8-1.4-6.3-.8-8.2 1.8-1.3 1.7-1.6 3.7-.7 5.6 1.7-1.7 4.4-2.1 6.7-.9 2 1.1 2.9 3.3 2.1 5.1-3.8-.5-7.4-2.6-10.3-5.2-2.7-.2-5.7-.3-8.5.2Z"
        fill="currentColor"
      />
      <path
        d="M39.5 29.8c2.6.2 4.8 2 5.3 4.6"
        stroke="#151c31"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function MemberPassCardBody({
  locale,
  membership,
  qrCredential,
  secondsLeft,
  isRefreshingQr,
  onRefreshQr,
  onOpenFullscreen,
  variant,
}: {
  locale: Locale;
  membership: MemberMembershipDetails;
  qrCredential: MemberQrCredential | null;
  secondsLeft: number;
  isRefreshingQr: boolean;
  onRefreshQr: () => void;
  onOpenFullscreen?: () => void;
  variant: 'inline' | 'fullscreen';
}) {
  const statusMeta = MEMBERSHIP_STATUS_META[membership.status];
  const isFullscreen = variant === 'fullscreen';

  return (
    <div
      className={`overflow-hidden rounded-xl border border-white/15 bg-[#151c31] text-white shadow-[0_18px_48px_rgba(0,0,0,0.5)] ring-1 ring-white/10 ring-inset ${
        isFullscreen ? 'mx-auto w-full max-w-md p-5 sm:p-6' : 'p-5 sm:p-6'
      }`}
    >
      <div
        className={
          isFullscreen
            ? 'flex flex-col gap-4'
            : 'flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-10'
        }
      >
        {/* Left / Top Pass Details */}
        <div className="min-w-0">
          {/* Header Row: Gym Brand + Status + Expand Action */}
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-center gap-2.5">
              <GymBrandEmblem gymLogoUrl={membership.gymLogoUrl} />
              <span className="truncate text-lg font-medium tracking-tight text-white">
                {membership.gymName}
              </span>
            </div>

            <div className="flex shrink-0 items-start gap-3">
              <div className="text-right">
                <p className="text-[10px] font-medium tracking-[0.1em] text-white/55 uppercase">
                  Status
                </p>
                <p className="mt-0.5 flex items-center justify-end gap-1.5 text-sm font-semibold text-white">
                  <span
                    aria-hidden="true"
                    className={`size-1.5 shrink-0 rounded-full ${statusMeta.dotClass}`}
                  />
                  <span>{statusMeta.label}</span>
                </p>
              </div>

              {onOpenFullscreen && (
                <button
                  type="button"
                  onClick={onOpenFullscreen}
                  aria-label="Show membership card in fullscreen"
                  title="Expand card"
                  className="focus-visible:outline-brand-400 grid size-8 shrink-0 place-items-center rounded-md border border-white/15 bg-white/[0.06] text-white/80 motion-safe:transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-2"
                >
                  <Maximize2Icon className="size-4" />
                </button>
              )}
            </div>
          </div>

          {/* Member Name + Circular Photo */}
          <div className="mt-5 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[10px] font-medium tracking-[0.1em] text-white/55 uppercase">
                Name
              </p>
              <p className="mt-0.5 truncate text-lg font-semibold text-white sm:text-xl">
                {membership.memberName}
              </p>
            </div>

            <PortalAvatar
              name={membership.memberName}
              avatarUrl={membership.memberAvatarUrl}
              sizeClass={isFullscreen ? 'size-16' : 'size-14 sm:size-16'}
              ring
              ringSpacerClass="bg-[#151c31]"
              className="bg-white/10 text-base text-white"
            />
          </div>

          {/* Plan + Membership ID + Divider + Expiration */}
          <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-b border-white/15 pb-3.5">
            <div>
              <p className="text-[10px] font-medium tracking-[0.1em] text-white/55 uppercase">
                Membership Type
              </p>
              <p className="mt-0.5 text-sm font-semibold text-white">{membership.planName}</p>
            </div>

            <div className="text-right">
              <p className="text-[10px] font-medium tracking-[0.1em] text-white/55 uppercase">
                Membership ID
              </p>
              <p className="mt-0.5 font-mono text-sm font-semibold tracking-[0.06em] text-white">
                {membership.memberCode}
              </p>
            </div>
          </div>

          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-medium tracking-[0.1em] text-white/55 uppercase">
                Expiration
              </p>
              <p className="mt-0.5 text-sm font-semibold text-white tabular-nums">
                {formatLongDate(membership.expiresAt, locale)}
              </p>
            </div>
            <p className="text-xs text-white/60">{membership.branchCoverageLabel}</p>
          </div>
        </div>

        {/* Right / Bottom QR Code Panel */}
        <div
          className={`flex flex-col items-center ${
            isFullscreen ? 'mt-2' : 'lg:border-l lg:border-white/15 lg:pl-8'
          }`}
        >
          {qrCredential ? (
            <>
              <div className="rounded-xl bg-white p-2.5 shadow-md">
                <QrCodeSvg
                  value={qrCredential.qrString}
                  label={`Digital membership QR code for ${membership.memberCode}`}
                  size={isFullscreen ? 180 : 152}
                />
              </div>

              <div className="mt-3 flex items-center gap-3 text-[11px] text-white/70">
                <span className="tabular-nums">
                  {secondsLeft > 0 ? `Refreshes in ${secondsLeft}s` : 'QR window elapsed'}
                </span>
                <button
                  type="button"
                  disabled={isRefreshingQr}
                  onClick={onRefreshQr}
                  className="text-brand-400 hover:text-brand-300 focus-visible:outline-brand-400 inline-flex items-center gap-1 rounded px-1 py-0.5 font-semibold focus-visible:outline-2 disabled:opacity-50"
                >
                  <RefreshCwIcon
                    className={`size-3 ${isRefreshingQr ? 'motion-safe:animate-spin' : ''}`}
                  />
                  <span>Rotate</span>
                </button>
              </div>
            </>
          ) : (
            <p className="py-6 text-xs text-white/65">QR unavailable</p>
          )}
        </div>
      </div>

      <p role="note" className="mt-4 border-t border-white/10 pt-2.5 text-[11px] text-white/50">
        Development demo pass · Mock QR credential only; does not authorize real gate entry without
        backend verification.
      </p>
    </div>
  );
}

export function DigitalMemberCard({
  locale,
  membership,
  qrCredential,
  isRefreshingQr,
  onRefreshQr,
}: {
  locale: Locale;
  membership: MemberMembershipDetails | null;
  qrCredential: MemberQrCredential | null;
  isRefreshingQr: boolean;
  onRefreshQr: () => void;
}) {
  const [secondsLeft, setSecondsLeft] = useState<number>(() =>
    qrCredential ? qrCredential.ttlSeconds : 0
  );
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const fullscreenDialogRef = useRef<HTMLDialogElement>(null);
  const fullscreenTitleId = useId();

  useEffect(() => {
    if (!qrCredential) return;
    const expiresAt = qrCredential.payload.expiresAt;
    const update = () => setSecondsLeft(secondsUntil(expiresAt, Date.now()));
    const initTimer = setTimeout(update, 0);
    const interval = setInterval(update, 1000);
    return () => {
      clearTimeout(initTimer);
      clearInterval(interval);
    };
  }, [qrCredential]);

  useEffect(() => {
    const dialog = fullscreenDialogRef.current;
    if (!dialog) return;
    if (fullscreenOpen && !dialog.open) dialog.showModal();
    if (!fullscreenOpen && dialog.open) dialog.close();
  }, [fullscreenOpen]);

  if (!membership) {
    return (
      <section
        aria-labelledby="digital-card-heading"
        className={`${portalGlassPanel} rounded-xl p-6 text-center`}
      >
        <p className="text-xs font-medium tracking-[0.04em] text-white/75 uppercase">
          Digital Membership Card
        </p>
        <h3 id="digital-card-heading" className="mt-2 text-base font-semibold text-white">
          No card available yet
        </h3>
        <p className="mt-1 text-xs text-white/65">
          Your member ID and QR pass will appear once a membership is registered for your account.
        </p>
      </section>
    );
  }

  return (
    <>
      <article aria-label={`Digital membership card for ${membership.memberName}`}>
        <MemberPassCardBody
          locale={locale}
          membership={membership}
          qrCredential={qrCredential}
          secondsLeft={secondsLeft}
          isRefreshingQr={isRefreshingQr}
          onRefreshQr={onRefreshQr}
          onOpenFullscreen={() => setFullscreenOpen(true)}
          variant="inline"
        />
      </article>

      {/* Fullscreen pass view for front-desk / kiosk scanning */}
      <dialog
        ref={fullscreenDialogRef}
        aria-labelledby={fullscreenTitleId}
        onCancel={(event) => {
          event.preventDefault();
          setFullscreenOpen(false);
        }}
        onClick={(event) => {
          if (event.target === fullscreenDialogRef.current) setFullscreenOpen(false);
        }}
        className="fixed inset-0 m-0 h-dvh max-h-none w-dvw max-w-none border-0 bg-zinc-950/95 p-4 text-white backdrop-blur-md open:flex open:flex-col sm:p-6"
      >
        <div className="mx-auto flex w-full max-w-md shrink-0 items-center justify-between pb-3">
          <button
            type="button"
            onClick={() => setFullscreenOpen(false)}
            className="focus-visible:outline-brand-400 rounded px-2 py-1 text-sm font-semibold text-white hover:bg-white/10 focus-visible:outline-2"
          >
            Done
          </button>
          <span id={fullscreenTitleId} className="text-xs font-medium text-white/60 uppercase">
            Digital Member Pass
          </span>
          <button
            type="button"
            onClick={() => setFullscreenOpen(false)}
            aria-label="Close fullscreen card"
            className="focus-visible:outline-brand-400 grid size-8 place-items-center rounded text-white/70 hover:bg-white/10 hover:text-white focus-visible:outline-2"
          >
            <CloseIcon className="size-4" />
          </button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto py-2">
          <div className="my-auto w-full">
            <MemberPassCardBody
              locale={locale}
              membership={membership}
              qrCredential={qrCredential}
              secondsLeft={secondsLeft}
              isRefreshingQr={isRefreshingQr}
              onRefreshQr={onRefreshQr}
              variant="fullscreen"
            />
          </div>
        </div>
      </dialog>
    </>
  );
}
