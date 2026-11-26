import type { GradeBoundary, SubComponentEntry } from '@/types/academic';

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function validateMark(
  value: number | null | undefined,
  max: number,
  label = 'Marks'
): ValidationResult {
  if (value === null || value === undefined) {
    return { valid: true };
  }
  if (!Number.isFinite(value)) {
    return { valid: false, error: `${label} must be a valid number.` };
  }
  if (value < 0) {
    return { valid: false, error: `${label} cannot be negative.` };
  }
  if (value > max + 1e-9) {
    return {
      valid: false,
      error: `${label} cannot exceed maximum (${formatNumber(max)}).`,
    };
  }
  return { valid: true };
}

export function validateCredits(value: number | null | undefined): ValidationResult {
  if (value === null || value === undefined) {
    return { valid: true };
  }
  if (!Number.isFinite(value)) {
    return { valid: false, error: 'Credits must be a valid number.' };
  }
  if (value < 0) {
    return { valid: false, error: 'Credits cannot be negative.' };
  }
  if (value === 0) {
    return { valid: false, error: 'Credits for an eligible subject must be greater than 0.' };
  }
  if (value > 20) {
    return { valid: false, error: 'Subject credits seem unusually high (> 20).' };
  }
  return { valid: true };
}

export function validateSubComponentsTotal(
  items: SubComponentEntry[],
  expectedMax: number,
  label: string
): ValidationResult {
  if (items.length === 0) {
    return { valid: false, error: `${label} must have at least one component.` };
  }
  for (const item of items) {
    if (!Number.isFinite(item.rawMax) || item.rawMax <= 0) {
      return {
        valid: false,
        error: `${label} component "${item.name}" maximum marks must be positive.`,
      };
    }
  }
  const sum = items.reduce((acc, item) => acc + item.rawMax, 0);
  if (Math.abs(sum - expectedMax) > 1e-6) {
    return {
      valid: false,
      error: `${label} component maximums total ${formatNumber(sum)}, but must equal ${formatNumber(expectedMax)}.`,
    };
  }
  return { valid: true };
}

export function validateBoundaries(boundaries: GradeBoundary[]): ValidationResult {
  const requiredOrder = ['A+', 'A', 'B+', 'B', 'C+', 'C', 'D', 'F'] as const;
  if (boundaries.length !== requiredOrder.length) {
    return { valid: false, error: 'All eight numerical grade boundaries (A+ down to F) are required.' };
  }

  const byGrade = new Map(boundaries.map((b) => [b.grade, b.minPercentage]));
  for (const grade of requiredOrder) {
    const val = byGrade.get(grade);
    if (val === undefined || !Number.isFinite(val)) {
      return { valid: false, error: `Missing threshold for grade ${grade}.` };
    }
    if (val < 0 || val > 100) {
      return { valid: false, error: `Threshold for grade ${grade} must be between 0% and 100%.` };
    }
  }

  if (byGrade.get('F') !== 0) {
    return { valid: false, error: 'Lowest grade (F) minimum percentage must be 0%.' };
  }

  for (let i = 0; i < requiredOrder.length - 1; i += 1) {
    const higher = byGrade.get(requiredOrder[i])!;
    const lower = byGrade.get(requiredOrder[i + 1])!;
    if (higher <= lower) {
      return {
        valid: false,
        error: `Boundaries cannot overlap or invert: ${requiredOrder[i]} (${higher}%) must be strictly greater than ${requiredOrder[i + 1]} (${lower}%).`,
      };
    }
  }

  return { valid: true };
}

export function parseNumericInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === '') return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) return null;
  return parsed;
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function formatNumber(value: number | null | undefined, decimals = 2): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '—';
  }
  const fixed = value.toFixed(decimals);
  return fixed.replace(/\.00$/, '');
}

export function formatFixed(value: number | null | undefined, decimals = 2): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return 'Pending';
  }
  return value.toFixed(decimals);
}
