'use client';

import { useEffect, useId, useRef } from 'react';
import { AlertCircleIcon, CloseIcon, SparklesIcon } from '@/shared/ui/icons';
import type { SimulationScenario } from '../types/manager-assistant.types';

/**
 * Native top-layer simulation dialog displaying read-only projected estimates against
 * current mock gym metrics. Never modifies any gym records.
 */
export function SimulationModal({
  scenario,
  onClose,
}: {
  scenario: SimulationScenario;
  onClose: () => void;
}) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
      className="font-display border-t-brand-400 sm:border-l-brand-400 m-auto mb-0 flex max-h-[92dvh] w-full max-w-none flex-col border border-t-2 border-white/15 bg-zinc-950 p-0 text-white shadow-[-16px_0_48px_rgba(0,0,0,0.65)] backdrop:bg-black/60 backdrop:backdrop-blur-xs sm:my-0 sm:mr-0 sm:ml-auto sm:h-dvh sm:max-h-dvh sm:max-w-md sm:border-t-0 sm:border-l-2"
    >
      {/* Header */}
      <div className="flex shrink-0 items-start justify-between gap-4 border-b border-white/10 p-5">
        <div className="min-w-0">
          <p className="text-brand-400 inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.1em] uppercase">
            <SparklesIcon className="size-3.5" />
            Read-only Simulation · {scenario.branchName}
          </p>
          <h2 id={titleId} className="mt-1.5 text-lg font-semibold text-white">
            {scenario.title}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close simulation"
          className="focus-visible:outline-brand-400 grid size-9 shrink-0 place-items-center border border-white/15 bg-white/5 text-white/75 hover:border-white/35 hover:text-white focus-visible:outline-2"
        >
          <CloseIcon className="size-4" />
        </button>
      </div>

      {/* Body */}
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
        <p className="text-sm leading-relaxed text-white/80">{scenario.summary}</p>

        {/* Side-by-side comparison */}
        <div className="grid gap-3 sm:grid-cols-2">
          <section className="border border-white/15 bg-black/40 p-4">
            <h3 className="text-[11px] font-semibold tracking-[0.08em] text-white/55 uppercase">
              Current Data (30d)
            </h3>
            <dl className="mt-3 space-y-2.5">
              {scenario.currentMetrics.map((metric) => (
                <div key={metric.label} className="flex items-baseline justify-between gap-2">
                  <dt className="text-xs text-white/65">{metric.label}</dt>
                  <dd className="text-sm font-semibold text-white tabular-nums">{metric.value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="border-brand-400/35 bg-brand-400/[0.07] border p-4">
            <h3 className="text-brand-300 text-[11px] font-semibold tracking-[0.08em] uppercase">
              Projected Estimate
            </h3>
            <dl className="mt-3 space-y-2.5">
              {scenario.projectedMetrics.map((metric) => (
                <div key={metric.label} className="flex items-baseline justify-between gap-2">
                  <dt className="text-xs text-white/75">{metric.label}</dt>
                  <dd className="text-right tabular-nums">
                    <span className="text-sm font-semibold text-white">{metric.value}</span>
                    {metric.delta && (
                      <span className="text-brand-300 ml-1.5 text-[11px] font-medium">
                        {metric.delta}
                      </span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        {scenario.assumptions.length > 0 && (
          <section className="space-y-1.5">
            <h3 className="text-[11px] font-semibold tracking-[0.08em] text-white/55 uppercase">
              Key Assumptions
            </h3>
            <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-white/70">
              {scenario.assumptions.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        )}

        {/* Prominent estimate disclaimer */}
        <div className="flex items-start gap-2.5 border border-amber-400/35 bg-amber-500/10 p-3.5 text-xs leading-relaxed text-amber-100">
          <AlertCircleIcon className="mt-0.5 size-4 shrink-0 text-amber-300" />
          <p>{scenario.disclaimer}</p>
        </div>
      </div>

      {/* Footer */}
      <div className="flex shrink-0 items-center justify-end gap-2 border-t border-white/10 bg-black/30 px-5 py-3.5">
        <button
          type="button"
          onClick={onClose}
          className="focus-visible:outline-brand-400 inline-flex h-9 items-center justify-center border border-white/20 bg-black/40 px-4 text-xs font-semibold text-white hover:border-white/40 hover:bg-white/10 focus-visible:outline-2"
        >
          Back to Insights
        </button>
      </div>
    </dialog>
  );
}
