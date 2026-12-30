'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  portalField,
  portalGlassPanel,
  portalQuietButton,
} from '@/shared/layout/portal/portal-styles';
import { CloseIcon, RefreshCwIcon } from '@/shared/ui/icons';
import type { DeskCheckInDemoSample } from '../types/desk-check-in.types';

type DetectedBarcode = { rawValue?: string };
type BarcodeDetectorInstance = {
  detect: (source: HTMLVideoElement) => Promise<DetectedBarcode[]>;
};
type BarcodeDetectorCtor = new (options?: { formats?: string[] }) => BarcodeDetectorInstance;

type ScannerState =
  | { status: 'requesting' }
  | { status: 'scanning'; supportsLiveDecode: boolean }
  | { status: 'error'; message: string };

/**
 * Method 3: Camera QR scanner displayed inside the center focal area when opened (SRS FR-ATT-05).
 */
export function MemberQrScannerCard({
  branchName,
  isValidating,
  demoSamples,
  onScanQrString,
  onSimulateMemberQr,
  onClose,
}: {
  branchName: string;
  isValidating: boolean;
  demoSamples: DeskCheckInDemoSample[];
  onScanQrString: (rawQrString: string) => void;
  onSimulateMemberQr: (options: { memberCode: string; expiredToken?: boolean }) => void;
  onClose: () => void;
}) {
  const demoSelectId = useId();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const lastDecodedRef = useRef<{ value: string; at: number } | null>(null);

  const [scannerState, setScannerState] = useState<ScannerState>({ status: 'requesting' });
  const [selectedSample, setSelectedSample] = useState<string>(demoSamples[0]?.memberCode ?? '');

  const stopCamera = useCallback(() => {
    const stream = streamRef.current;
    if (stream) {
      for (const track of stream.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startScanner = useCallback(async () => {
    stopCamera();

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setScannerState({
        status: 'error',
        message:
          'Camera access is unavailable in this browser. Use Demo QR scan below or Chrome/HTTPS.',
      });
      return;
    }

    setScannerState({ status: 'requesting' });

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }

      const Detector = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor })
        .BarcodeDetector;
      setScannerState({ status: 'scanning', supportsLiveDecode: Boolean(Detector) });
    } catch (error) {
      const name = error instanceof Error ? error.name : '';
      const message =
        name === 'NotAllowedError' || name === 'PermissionDeniedError'
          ? 'Camera permission denied. Allow camera access and retry.'
          : name === 'NotFoundError' || name === 'DevicesNotFoundError'
            ? 'No camera device found on this device.'
            : 'Unable to open camera scanner. Check device permissions and retry.';
      setScannerState({ status: 'error', message });
    }
  }, [stopCamera]);

  useEffect(() => {
    const initTimer = window.setTimeout(() => {
      void startScanner();
    }, 0);
    return () => {
      window.clearTimeout(initTimer);
      stopCamera();
    };
  }, [startScanner, stopCamera]);

  useEffect(() => {
    if (scannerState.status !== 'scanning' || !scannerState.supportsLiveDecode) return;

    const Detector = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor })
      .BarcodeDetector;
    if (!Detector) return;

    const detector = new Detector({ formats: ['qr_code'] });
    let cancelled = false;

    const timer = window.setInterval(async () => {
      if (cancelled || isValidating) return;
      const video = videoRef.current;
      if (!video || video.readyState < 2) return;

      try {
        const codes = await detector.detect(video);
        const value = codes.find((item) => Boolean(item.rawValue))?.rawValue?.trim();
        if (!value) return;

        const now = Date.now();
        if (
          lastDecodedRef.current &&
          lastDecodedRef.current.value === value &&
          now - lastDecodedRef.current.at < 3000
        ) {
          return;
        }
        lastDecodedRef.current = { value, at: now };
        onScanQrString(value);
      } catch {
        // Ignore single-frame decode errors.
      }
    }, 280);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [scannerState, isValidating, onScanQrString]);

  return (
    <section
      aria-labelledby="scan-member-qr-heading"
      className={`${portalGlassPanel} mx-auto w-full max-w-lg p-5 sm:p-6`}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          id="scan-member-qr-heading"
          className="text-xs font-semibold tracking-[0.08em] text-white/85 uppercase"
        >
          Scan Member QR · {branchName}
        </span>
        <button
          type="button"
          onClick={() => {
            stopCamera();
            onClose();
          }}
          aria-label="Close scanner and show Gym QR"
          className="focus-visible:outline-brand-400 inline-flex h-8 items-center gap-1 border border-white/15 px-2.5 text-xs text-white/80 hover:bg-white/10 hover:text-white focus-visible:outline-2"
        >
          <CloseIcon className="size-3.5" />
          Close
        </button>
      </div>

      <div className="relative mt-3 flex aspect-[16/9] max-h-64 w-full items-center justify-center overflow-hidden border border-white/20 bg-black/65">
        <video
          ref={videoRef}
          muted
          playsInline
          className={`size-full object-cover ${
            scannerState.status === 'scanning' ? 'block' : 'hidden'
          }`}
        />

        {scannerState.status === 'requesting' && (
          <p className="px-4 text-center text-xs text-white/75">Requesting camera permission…</p>
        )}

        {scannerState.status === 'scanning' && (
          <>
            <div
              aria-hidden="true"
              className="border-brand-400/80 pointer-events-none absolute inset-5 border border-dashed"
            />
            {!scannerState.supportsLiveDecode && (
              <div className="absolute inset-x-3 bottom-2 bg-black/80 px-2.5 py-1 text-center text-[11px] text-amber-200">
                Auto-decode requires BarcodeDetector. Use Demo QR scan below.
              </div>
            )}
          </>
        )}

        {scannerState.status === 'error' && (
          <div className="flex flex-col items-center px-4 text-center">
            <p className="text-xs text-red-300">{scannerState.message}</p>
            <button
              type="button"
              onClick={() => void startScanner()}
              className={`${portalQuietButton} mt-3 !h-8 px-3 text-xs`}
            >
              <RefreshCwIcon className="size-3.5" />
              Retry Camera
            </button>
          </div>
        )}
      </div>

      {demoSamples.length > 0 && (
        <div className="mt-3 flex items-center gap-1.5 border-t border-white/10 pt-3">
          <label htmlFor={demoSelectId} className="sr-only">
            Demo test member pass QR
          </label>
          <select
            id={demoSelectId}
            value={selectedSample}
            onChange={(event) => setSelectedSample(event.target.value)}
            className={`${portalField} !h-8 min-w-0 flex-1 px-2 text-xs`}
          >
            {demoSamples.map((sample) => (
              <option key={sample.id} value={sample.memberCode} className="bg-zinc-900">
                Demo pass: {sample.label} · {sample.note}
              </option>
            ))}
            <option value="__EXPIRED_TOKEN__" className="bg-zinc-900">
              Demo pass: Expired 60s QR token
            </option>
          </select>
          <button
            type="button"
            disabled={isValidating || !selectedSample}
            onClick={() => {
              if (selectedSample === '__EXPIRED_TOKEN__') {
                onSimulateMemberQr({
                  memberCode: demoSamples[0]?.memberCode ?? 'SGA-1937',
                  expiredToken: true,
                });
              } else {
                onSimulateMemberQr({ memberCode: selectedSample });
              }
            }}
            className={`${portalQuietButton} !h-8 shrink-0 px-2.5 text-xs disabled:opacity-45`}
          >
            Test Scan
          </button>
        </div>
      )}
    </section>
  );
}
