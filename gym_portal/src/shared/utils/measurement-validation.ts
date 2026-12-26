/**
 * Shared validation and normalization for SRS Module 10 (FR-PRG-01, FR-PRG-02, FR-PRG-07)
 * body measurements used across Trainer and Member portals.
 */

export type BodyMeasurementInput = {
  recordedDate?: string;
  weightKg?: number | null;
  heightCm?: number | null;
  bodyFatPercent?: number | null;
  chestCm?: number | null;
  waistCm?: number | null;
  hipsCm?: number | null;
  armCm?: number | null;
  thighCm?: number | null;
  notes?: string | null;
};

export type NormalizedMeasurementFields = {
  weightKg: number | null;
  heightCm: number | null;
  bodyFatPercent: number | null;
  chestCm: number | null;
  waistCm: number | null;
  hipsCm: number | null;
  armCm: number | null;
  thighCm: number | null;
};

type FieldRule = { label: string; min: number; max: number };

const MEASUREMENT_RULES: Record<keyof NormalizedMeasurementFields, FieldRule> = {
  weightKg: { label: 'Weight (kg)', min: 25, max: 300 },
  heightCm: { label: 'Height (cm)', min: 100, max: 250 },
  bodyFatPercent: { label: 'Body fat (%)', min: 3, max: 65 },
  chestCm: { label: 'Chest (cm)', min: 40, max: 200 },
  waistCm: { label: 'Waist (cm)', min: 35, max: 200 },
  hipsCm: { label: 'Hips (cm)', min: 45, max: 200 },
  armCm: { label: 'Arm (cm)', min: 15, max: 80 },
  thighCm: { label: 'Thigh (cm)', min: 25, max: 120 },
};

function sanitizeNumber(value: number | null | undefined): number | null {
  if (value === null || value === undefined || Number.isNaN(value)) return null;
  return Number(value.toFixed(1));
}

export type MeasurementValidationResult =
  | {
      ok: true;
      recordedAtIso: string;
      fields: NormalizedMeasurementFields;
      notes: string | null;
    }
  | { ok: false; message: string };

export function validateBodyMeasurementInput(
  input: BodyMeasurementInput,
  referenceDate: Date = new Date()
): MeasurementValidationResult {
  const fields: NormalizedMeasurementFields = {
    weightKg: sanitizeNumber(input.weightKg),
    heightCm: sanitizeNumber(input.heightCm),
    bodyFatPercent: sanitizeNumber(input.bodyFatPercent),
    chestCm: sanitizeNumber(input.chestCm),
    waistCm: sanitizeNumber(input.waistCm),
    hipsCm: sanitizeNumber(input.hipsCm),
    armCm: sanitizeNumber(input.armCm),
    thighCm: sanitizeNumber(input.thighCm),
  };

  let hasAtLeastOne = false;
  for (const [key, val] of Object.entries(fields)) {
    if (val === null) continue;
    hasAtLeastOne = true;
    const rule = MEASUREMENT_RULES[key as keyof NormalizedMeasurementFields];
    if (val < rule.min || val > rule.max) {
      return {
        ok: false,
        message: `${rule.label} must be between ${rule.min} and ${rule.max}.`,
      };
    }
  }

  if (!hasAtLeastOne) {
    return {
      ok: false,
      message: 'Enter at least one body measurement value before saving.',
    };
  }

  let recordedAtIso = referenceDate.toISOString();
  if (input.recordedDate) {
    const trimmed = input.recordedDate.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      return { ok: false, message: 'Provide a valid measurement date.' };
    }
    const todayIso = referenceDate.toISOString().slice(0, 10);
    if (trimmed > todayIso) {
      return { ok: false, message: 'Measurement date cannot be in the future.' };
    }
    recordedAtIso = `${trimmed}T09:30:00.000Z`;
  }

  const notes = input.notes?.trim() ? input.notes.trim().slice(0, 240) : null;

  return { ok: true, recordedAtIso, fields, notes };
}
