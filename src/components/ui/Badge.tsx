import React from 'react';
import { GRADE_MAP } from '@/config/grading';
import { cn } from '@/lib/utils';
import type { AssessmentType, GradeLetter, ResultStatus } from '@/types/academic';

export const Badge: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className }) => (
  <span
    className={cn(
      'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
      className
    )}
  >
    {children}
  </span>
);

export const GradeBadge: React.FC<{
  grade: GradeLetter | null | undefined;
  source?: 'manual' | 'estimated' | 'direct' | 'pending';
  showPerformance?: boolean;
  size?: 'sm' | 'md' | 'lg';
}> = ({ grade, source, showPerformance = false, size = 'md' }) => {
  if (!grade) {
    return (
      <Badge className="border-slate-200 bg-slate-100 text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-400">
        Pending
      </Badge>
    );
  }
  const def = GRADE_MAP[grade];
  const sizeClass =
    size === 'lg'
      ? 'px-3.5 py-1 text-sm font-bold'
      : size === 'sm'
        ? 'px-2 py-0.5 text-[11px] font-semibold'
        : 'px-2.5 py-0.5 text-xs font-semibold';

  return (
    <Badge className={cn(def.badgeClass, sizeClass)}>
      <span className={cn('h-1.5 w-1.5 rounded-full', def.dotClass)} />
      <span>{def.grade}</span>
      {showPerformance ? (
        <span className="font-normal opacity-85">· {def.performance}</span>
      ) : null}
      {source === 'manual' ? (
        <span className="ml-0.5 rounded bg-black/10 px-1 py-0 text-[9px] uppercase tracking-wide dark:bg-white/10">
          Official
        </span>
      ) : source === 'estimated' ? (
        <span className="ml-0.5 rounded bg-black/5 px-1 py-0 text-[9px] uppercase tracking-wide dark:bg-white/10">
          Est.
        </span>
      ) : null}
    </Badge>
  );
};

export const ResultStatusBadge: React.FC<{
  status: ResultStatus | 'Pending';
}> = ({ status }) => {
  const styles: Record<ResultStatus | 'Pending', string> = {
    Pass: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300',
    'Non-passing':
      'border-red-200 bg-red-50 text-red-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300',
    Incomplete:
      'border-zinc-300 bg-zinc-100 text-zinc-700 dark:border-white/15 dark:bg-white/10 dark:text-zinc-300',
    'Not Registered':
      'border-slate-300 bg-slate-100 text-slate-700 dark:border-white/15 dark:bg-white/10 dark:text-slate-300',
    Pending:
      'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-400/25 dark:bg-amber-400/10 dark:text-amber-300',
  };

  return <Badge className={styles[status]}>{status}</Badge>;
};

export const AssessmentTypeBadge: React.FC<{ assessmentType: AssessmentType }> = ({
  assessmentType,
}) => {
  const styles: Record<AssessmentType, string> = {
    Theory:
      'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300',
    'Grade-based':
      'border-sky-200 bg-sky-50 text-sky-700 dark:border-cyan-500/30 dark:bg-cyan-500/15 dark:text-cyan-300',
  };
  return <Badge className={styles[assessmentType]}>{assessmentType}</Badge>;
};
