'use client';

import { useId, useState } from 'react';
import {
  portalField,
  portalGlassPanel,
  portalQuietButton,
} from '@/shared/layout/portal/portal-styles';
import { RefreshCwIcon } from '@/shared/ui/icons';
import { QrCodeSvg } from '@/shared/ui/qr-code-svg';
import type { BranchQrCredential, DeskCheckInDemoSample } from '../types/desk-check-in.types';

/**
 * Method 1: Featured centered Gym Branch QR code for member phone self-service check-in (SRS FR-ATT-01).
 */
export function BranchQrCard({
  branchQr,
  secondsLeft,
  isRotating,
  isSimulating,
  demoSamples,
  onRotateQr,
  onSimulateScan,
}: {
  branchQr: BranchQrCredential;
  secondsLeft: number;
  isRotating: boolean;
  isSimulating: boolean;
  demoSamples: DeskCheckInDemoSample[];
  onRotateQr: () => void;
  onSimulateScan: (memberCode: string) => void;
}) {
  const demoSelectId = useId();
  const [selectedSampleCode, setSelectedSampleCode] = useState(demoSamples[0]?.memberCode ?? '');

  const progressPct = Math.max(
    0,
    Math.min(100, Math.round((secondsLeft / branchQr.ttlSeconds) * 100))
  );

  return (
    <section
      aria-labelledby="branch-qr-heading"
      className={`${portalGlassPanel} mx-auto flex w-full max-w-lg flex-col items-center p-5 text-center sm:p-6`}
    >
      <div className="flex w-full items-center justify-between gap-2 text-xs text-white/65">
        <span
          id="branch-qr-heading"
          className="font-semibold tracking-[0.08em] text-white/85 uppercase"
        >
          {branchQr.branchName} · Self-Service QR
        </span>
        <span className="tabular-nums">
          {secondsLeft > 0 ? `Refreshes in ${secondsLeft}s` : 'Refreshing…'}
        </span>
      </div>

      <div className="mt-4 rounded bg-white p-3 shadow-md">
        <QrCodeSvg
          value={branchQr.qrString}
          label={`Self-service check-in QR code for ${branchQr.branchName}`}
          size={208}
        />
      </div>

      <div className="mt-3 w-full max-w-[14rem]">
        <div aria-hidden="true" className="h-1 w-full overflow-hidden bg-white/15">
          <div
            className="bg-brand-400 h-full motion-safe:transition-all motion-safe:duration-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <div className="mt-2 flex items-center justify-between text-[11px] text-white/60">
          <span>Scan with member phone</span>
          <button
            type="button"
            disabled={isRotating}
            onClick={onRotateQr}
            className="text-brand-400 hover:text-brand-300 focus-visible:outline-brand-400 inline-flex items-center gap-1 font-semibold focus-visible:outline-2 disabled:opacity-50"
          >
            <RefreshCwIcon className={`size-3 ${isRotating ? 'motion-safe:animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {demoSamples.length > 0 && (
        <div className="mt-4 flex w-full max-w-sm items-center gap-1.5 border-t border-white/10 pt-3">
          <label htmlFor={demoSelectId} className="sr-only">
            Demo simulate phone scan member
          </label>
          <select
            id={demoSelectId}
            value={selectedSampleCode}
            onChange={(event) => setSelectedSampleCode(event.target.value)}
            className={`${portalField} !h-8 min-w-0 flex-1 px-2 text-xs`}
          >
            {demoSamples.map((sample) => (
              <option key={sample.id} value={sample.memberCode} className="bg-zinc-900">
                Demo: {sample.label} ({sample.memberCode})
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={isSimulating || !selectedSampleCode}
            onClick={() => onSimulateScan(selectedSampleCode)}
            className={`${portalQuietButton} !h-8 shrink-0 px-2.5 text-xs disabled:opacity-45`}
          >
            Simulate
          </button>
        </div>
      )}
    </section>
  );
}
