import type {
  AutoAssignableGrade,
  GradeBoundary,
  GradeDefinition,
  GradeLetter,
} from '@/types/academic';

export const CU_GRADING_SCHEME: readonly GradeDefinition[] = [
  {
    grade: 'A+',
    performance: 'Outstanding',
    gradePoint: 10.0,
    resultStatus: 'Pass',
    colourName: 'Emerald Green',
    badgeClass:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
    dotClass: 'bg-emerald-500',
    hex: '#10b981',
  },
  {
    grade: 'A',
    performance: 'Excellent',
    gradePoint: 9.0,
    resultStatus: 'Pass',
    colourName: 'Green',
    badgeClass:
      'bg-green-50 text-green-700 border-green-200 dark:bg-green-500/15 dark:text-green-300 dark:border-green-500/30',
    dotClass: 'bg-green-500',
    hex: '#22c55e',
  },
  {
    grade: 'B+',
    performance: 'Very Good',
    gradePoint: 8.0,
    resultStatus: 'Pass',
    colourName: 'Teal',
    badgeClass:
      'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-500/30',
    dotClass: 'bg-teal-500',
    hex: '#14b8a6',
  },
  {
    grade: 'B',
    performance: 'Good',
    gradePoint: 7.0,
    resultStatus: 'Pass',
    colourName: 'Blue',
    badgeClass:
      'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30',
    dotClass: 'bg-blue-500',
    hex: '#3b82f6',
  },
  {
    grade: 'C+',
    performance: 'Average',
    gradePoint: 6.0,
    resultStatus: 'Pass',
    colourName: 'Indigo',
    badgeClass:
      'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30',
    dotClass: 'bg-indigo-500',
    hex: '#6366f1',
  },
  {
    grade: 'C',
    performance: 'Below Average',
    gradePoint: 5.0,
    resultStatus: 'Pass',
    colourName: 'Amber',
    badgeClass:
      'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
    dotClass: 'bg-amber-500',
    hex: '#f59e0b',
  },
  {
    grade: 'D',
    performance: 'Marginal',
    gradePoint: 4.0,
    resultStatus: 'Pass',
    colourName: 'Orange',
    badgeClass:
      'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-500/30',
    dotClass: 'bg-orange-500',
    hex: '#f97316',
  },
  {
    grade: 'E',
    performance: 'Exposed',
    gradePoint: 0.0,
    resultStatus: 'Non-passing',
    colourName: 'Red',
    badgeClass:
      'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30',
    dotClass: 'bg-red-500',
    hex: '#ef4444',
  },
  {
    grade: 'F',
    performance: 'Poor',
    gradePoint: 0.0,
    resultStatus: 'Non-passing',
    colourName: 'Red',
    badgeClass:
      'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30',
    dotClass: 'bg-red-600',
    hex: '#dc2626',
  },
  {
    grade: 'I',
    performance: 'Incomplete',
    gradePoint: 0.0,
    resultStatus: 'Incomplete',
    colourName: 'Grey',
    badgeClass:
      'bg-zinc-100 text-zinc-700 border-zinc-300 dark:bg-white/[0.08] dark:text-zinc-300 dark:border-white/15',
    dotClass: 'bg-zinc-500',
    hex: '#71717a',
  },
  {
    grade: 'X',
    performance: 'Not Registered',
    gradePoint: 0.0,
    resultStatus: 'Not Registered',
    colourName: 'Slate Grey',
    badgeClass:
      'bg-slate-100 text-slate-700 border-slate-300 dark:bg-white/[0.08] dark:text-zinc-300 dark:border-white/15',
    dotClass: 'bg-slate-500',
    hex: '#64748b',
  },
] as const;

export const GRADE_MAP: Record<GradeLetter, GradeDefinition> = Object.fromEntries(
  CU_GRADING_SCHEME.map((def) => [def.grade, def])
) as Record<GradeLetter, GradeDefinition>;

export const PASSING_GRADES: readonly AutoAssignableGrade[] = [
  'A+',
  'A',
  'B+',
  'B',
  'C+',
  'C',
  'D',
];

export const DEFAULT_PROVISIONAL_BOUNDARIES: GradeBoundary[] = [
  { grade: 'A+', minPercentage: 90, label: '90–100%' },
  { grade: 'A', minPercentage: 80, label: '80–Below 90%' },
  { grade: 'B+', minPercentage: 70, label: '70–Below 80%' },
  { grade: 'B', minPercentage: 60, label: '60–Below 70%' },
  { grade: 'C+', minPercentage: 50, label: '50–Below 60%' },
  { grade: 'C', minPercentage: 45, label: '45–Below 50%' },
  { grade: 'D', minPercentage: 40, label: '40–Below 45%' },
  { grade: 'F', minPercentage: 0, label: 'Below 40%' },
];

export function formatBoundaryLabel(
  boundaries: GradeBoundary[],
  index: number
): string {
  const sorted = [...boundaries].sort((a, b) => b.minPercentage - a.minPercentage);
  const current = sorted[index];
  if (!current) return '';
  if (index === 0) {
    return `${current.minPercentage}–100%`;
  }
  const upper = sorted[index - 1].minPercentage;
  if (current.minPercentage === 0) {
    return `Below ${upper}%`;
  }
  return `${current.minPercentage}–Below ${upper}%`;
}
