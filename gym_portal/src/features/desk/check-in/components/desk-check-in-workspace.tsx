'use client';

import { useCallback, useEffect, useId, useState, useTransition } from 'react';
import type { Locale } from '@/shared/i18n/config';
import { portalField, portalQuietButton } from '@/shared/layout/portal/portal-styles';
import { CameraIcon, QrCodeIcon } from '@/shared/ui/icons';
import {
  confirmMemberCodeCheckInAction,
  createDemoMemberQrAction,
  lookupMemberCodeCheckInAction,
  rotateBranchQrAction,
  scanMemberQrCheckInAction,
  simulateBranchQrSelfCheckInAction,
} from '../actions';
import type {
  BranchQrCredential,
  DeskCheckInEvaluation,
  DeskCheckInFeedItem,
  DeskCheckInPageData,
} from '../types/desk-check-in.types';
import { BranchQrCard } from './branch-qr-card';
import { CheckInResultBanner } from './check-in-result-banner';
import { LiveCheckInFeed } from './live-check-in-feed';
import { MemberCodeCheckInCard } from './member-code-checkin-card';
import { MemberQrScannerCard } from './member-qr-scanner-card';

function computeSecondsLeft(expiresAtIso: string, nowMs: number): number {
  const remaining = Math.ceil((Date.parse(expiresAtIso) - nowMs) / 1000);
  return Number.isFinite(remaining) ? Math.max(0, remaining) : 0;
}

export function DeskCheckInWorkspace({
  locale,
  initialData,
  initialTab,
  initialCode = '',
}: {
  locale: Locale;
  initialData: DeskCheckInPageData;
  initialTab?: string;
  initialCode?: string;
}) {
  const branchSelectId = useId();
  const [branchId, setBranchId] = useState(initialData.defaultBranchId);
  const [branchQr, setBranchQr] = useState<BranchQrCredential>(initialData.initialBranchQr);
  const [secondsLeft, setSecondsLeft] = useState<number>(
    () => initialData.initialBranchQr.ttlSeconds
  );
  const [feed, setFeed] = useState<DeskCheckInFeedItem[]>(initialData.feed);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [evaluation, setEvaluation] = useState<DeskCheckInEvaluation | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [isRotating, startRotate] = useTransition();
  const [isBusy, startAction] = useTransition();

  const activeBranch =
    initialData.branches.find((item) => item.id === branchId) ?? initialData.branches[0];

  const handleRotateQr = useCallback(() => {
    startRotate(async () => {
      try {
        const freshQr = await rotateBranchQrAction({ locale, branchId });
        setBranchQr(freshQr);
        setSecondsLeft(freshQr.ttlSeconds);
      } catch {
        setActionError('Unable to refresh branch QR right now.');
      }
    });
  }, [locale, branchId]);

  useEffect(() => {
    let rotationTriggered = false;

    const tick = () => {
      const remaining = computeSecondsLeft(branchQr.expiresAt, Date.now());
      setSecondsLeft(remaining);
      if (remaining === 0 && !rotationTriggered) {
        rotationTriggered = true;
        handleRotateQr();
      }
    };

    const initTimer = window.setTimeout(tick, 0);
    const interval = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(interval);
    };
  }, [branchQr.expiresAt, handleRotateQr]);

  const handleBranchChange = (nextBranchId: string) => {
    setBranchId(nextBranchId);
    setEvaluation(null);
    setActionError(null);
    startRotate(async () => {
      try {
        const freshQr = await rotateBranchQrAction({ locale, branchId: nextBranchId });
        setBranchQr(freshQr);
        setSecondsLeft(freshQr.ttlSeconds);
      } catch {
        setActionError('Unable to refresh branch QR right now.');
      }
    });
  };

  const handleSimulateSelfService = (memberCode: string) => {
    setActionError(null);
    setScannerOpen(false);
    startAction(async () => {
      try {
        const res = await simulateBranchQrSelfCheckInAction({
          locale,
          branchId,
          branchQrString: branchQr.qrString,
          memberCode,
        });
        setEvaluation(res.evaluation);
        setFeed(res.feed);
      } catch {
        setActionError('Could not process self-service QR check-in.');
      }
    });
  };

  const handleLookupMemberCode = (code: string) => {
    setActionError(null);
    setScannerOpen(false);
    startAction(async () => {
      try {
        const result = await lookupMemberCodeCheckInAction({
          locale,
          branchId,
          memberCode: code,
        });
        setEvaluation(result);
      } catch {
        setActionError('Could not verify member code right now.');
      }
    });
  };

  const handleConfirmMemberCode = (memberCode: string) => {
    setActionError(null);
    startAction(async () => {
      try {
        const res = await confirmMemberCodeCheckInAction({
          locale,
          branchId,
          memberCode,
        });
        setEvaluation(res.evaluation);
        setFeed(res.feed);
      } catch {
        setActionError('Could not record member check-in right now.');
      }
    });
  };

  const handleScanQrString = useCallback(
    (rawQrString: string) => {
      setActionError(null);
      startAction(async () => {
        try {
          const res = await scanMemberQrCheckInAction({
            locale,
            branchId,
            rawQrString,
          });
          setScannerOpen(false);
          setEvaluation(res.evaluation);
          setFeed(res.feed);
        } catch {
          setActionError('Could not validate the scanned member QR.');
        }
      });
    },
    [locale, branchId]
  );

  const handleSimulateMemberQr = (options: { memberCode: string; expiredToken?: boolean }) => {
    setActionError(null);
    startAction(async () => {
      try {
        const demoQr = await createDemoMemberQrAction({
          locale,
          memberCode: options.memberCode,
          expiredToken: options.expiredToken,
        });
        if (!demoQr) {
          setActionError('Could not generate demo member QR pass.');
          return;
        }
        const res = await scanMemberQrCheckInAction({
          locale,
          branchId,
          rawQrString: demoQr,
        });
        setScannerOpen(false);
        setEvaluation(res.evaluation);
        setFeed(res.feed);
      } catch {
        setActionError('Could not validate the member QR pass.');
      }
    });
  };

  const openScanner = () => {
    setEvaluation(null);
    setActionError(null);
    setScannerOpen(true);
  };

  const showBranchQr = () => {
    setEvaluation(null);
    setScannerOpen(false);
    setActionError(null);
  };

  return (
    <div className="space-y-4 py-1 sm:py-2">
      {actionError && (
        <div
          role="alert"
          className="mx-auto max-w-lg border-l-2 border-red-500 bg-red-500/10 px-4 py-2 text-xs text-red-200"
        >
          {actionError}
        </div>
      )}

      {/* Top Focal Area: Centered Large Gym QR / Scanner / Result with Branch Selector to its right */}
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-center md:gap-4 xl:grid xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)_minmax(0,1fr)]">
        {/* Active Branch Switcher */}
        <div className="mx-auto flex w-full max-w-lg items-center justify-end gap-2 md:order-2 md:mx-0 md:w-auto md:shrink-0 md:flex-col md:items-start md:gap-1 xl:col-start-3 xl:row-start-1 xl:justify-self-start">
          <label
            htmlFor={branchSelectId}
            className="text-[11px] font-semibold tracking-[0.08em] text-white/60 uppercase"
          >
            Branch
          </label>
          <select
            id={branchSelectId}
            value={branchId}
            onChange={(event) => handleBranchChange(event.target.value)}
            className={`${portalField} !h-9 px-3`}
          >
            {initialData.branches.map((branch) => (
              <option key={branch.id} value={branch.id} className="bg-zinc-900">
                {branch.name}
              </option>
            ))}
          </select>
        </div>

        {/* Center Focal Stage */}
        <div className="w-full md:order-1 md:max-w-lg md:flex-1 xl:col-start-2 xl:row-start-1 xl:max-w-none">
          {evaluation ? (
            <CheckInResultBanner
              locale={locale}
              evaluation={evaluation}
              isConfirming={isBusy}
              onConfirm={handleConfirmMemberCode}
              onScanAgain={openScanner}
              onClear={showBranchQr}
            />
          ) : scannerOpen ? (
            <MemberQrScannerCard
              branchName={activeBranch.name}
              isValidating={isBusy}
              demoSamples={initialData.demoSamples}
              onScanQrString={handleScanQrString}
              onSimulateMemberQr={handleSimulateMemberQr}
              onClose={() => setScannerOpen(false)}
            />
          ) : (
            <BranchQrCard
              branchQr={branchQr}
              secondsLeft={secondsLeft}
              isRotating={isRotating}
              isSimulating={isBusy}
              demoSamples={initialData.demoSamples}
              onRotateQr={handleRotateQr}
              onSimulateScan={handleSimulateSelfService}
            />
          )}
        </div>
      </div>

      {/* Compact Manual Member Code + Scan Member QR Bar Directly Below Center QR */}
      <div className="mx-auto flex w-full max-w-lg flex-col gap-2 sm:flex-row sm:items-start">
        <MemberCodeCheckInCard
          initialCode={initialCode}
          autoFocus={initialTab === 'manual'}
          isBusy={isBusy}
          onLookupCode={handleLookupMemberCode}
        />

        <button
          type="button"
          onClick={scannerOpen ? showBranchQr : openScanner}
          className={`${portalQuietButton} shrink-0`}
        >
          {scannerOpen ? (
            <>
              <QrCodeIcon className="size-4" />
              Show Gym QR
            </>
          ) : (
            <>
              <CameraIcon className="size-4" />
              Scan Member QR
            </>
          )}
        </button>
      </div>

      {/* Compact Live Check-in Feed */}
      <LiveCheckInFeed locale={locale} feed={feed} highlighted={initialTab === 'feed'} />
    </div>
  );
}
