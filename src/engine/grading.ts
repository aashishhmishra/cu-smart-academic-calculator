import {
  DEFAULT_PROVISIONAL_BOUNDARIES,
  GRADE_MAP,
  PASSING_GRADES,
} from '@/config/grading';
import { validateBoundaries } from '@/engine/validation';
import type {
  AutoAssignableGrade,
  GradeBoundary,
  GradeDefinition,
  GradeLetter,
  GradingSettings,
} from '@/types/academic';

export function getSortedBoundaries(boundaries: GradeBoundary[]): GradeBoundary[] {
  return [...boundaries].sort((a, b) => b.minPercentage - a.minPercentage);
}

/**
 * Predicts an estimated grade purely from a numerical percentage [0, 100].
 * Never auto-assigns E, I, or X from numerical marks alone.
 */
export function estimateGradeFromPercentage(
  percentage: number | null | undefined,
  settings?: GradingSettings
): GradeLetter | null {
  if (percentage === null || percentage === undefined || !Number.isFinite(percentage)) {
    return null;
  }
  if (settings && !settings.useProvisionalBoundaries) {
    return null;
  }

  const rawBoundaries = settings?.boundaries ?? DEFAULT_PROVISIONAL_BOUNDARIES;
  const validation = validateBoundaries(rawBoundaries);
  const boundaries = validation.valid
    ? getSortedBoundaries(rawBoundaries)
    : getSortedBoundaries(DEFAULT_PROVISIONAL_BOUNDARIES);

  const clamped = Math.max(0, Math.min(100, percentage));

  for (const boundary of boundaries) {
    if (clamped + 1e-9 >= boundary.minPercentage) {
      return boundary.grade;
    }
  }

  return 'F';
}

export function getGradeDefinition(grade: GradeLetter | null | undefined): GradeDefinition | null {
  if (!grade) return null;
  return GRADE_MAP[grade] ?? null;
}

export function getGradePoint(grade: GradeLetter | null | undefined): number | null {
  const def = getGradeDefinition(grade);
  return def ? def.gradePoint : null;
}

export function isPassingGrade(grade: GradeLetter | null | undefined): boolean {
  if (!grade) return false;
  return (PASSING_GRADES as readonly string[]).includes(grade);
}

export function getMinPercentageForGrade(
  grade: AutoAssignableGrade,
  boundaries: GradeBoundary[] = DEFAULT_PROVISIONAL_BOUNDARIES
): number {
  const found = boundaries.find((b) => b.grade === grade);
  if (found) return found.minPercentage;
  const fallback = DEFAULT_PROVISIONAL_BOUNDARIES.find((b) => b.grade === grade);
  return fallback ? fallback.minPercentage : 0;
}

export function getGradeForTargetGradePoint(
  targetGradePoint: number,
  boundaries: GradeBoundary[] = DEFAULT_PROVISIONAL_BOUNDARIES
): { grade: AutoAssignableGrade; minPercentage: number } | null {
  const ordered: AutoAssignableGrade[] = ['D', 'C', 'C+', 'B', 'B+', 'A', 'A+'];
  for (const grade of ordered) {
    if (GRADE_MAP[grade].gradePoint >= targetGradePoint - 1e-9) {
      return {
        grade,
        minPercentage: getMinPercentageForGrade(grade, boundaries),
      };
    }
  }
  return null;
}
