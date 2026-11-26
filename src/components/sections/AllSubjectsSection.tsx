import React, { useState } from 'react';
import { Focus, Layers } from 'lucide-react';
import { SubjectCard } from '@/components/subjects/SubjectCard';
import { useCalculator } from '@/context/CalculatorContext';
import { cn } from '@/lib/utils';

export const AllSubjectsSection: React.FC = () => {
  const { results, summary, focusedSubjectId, setFocusedSubjectId } = useCalculator();
  const [viewMode, setViewMode] = useState<'studio' | 'cards'>('studio');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() => ({
    [focusedSubjectId]: true,
  }));

  const toggleOne = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleQuickJump = (id: string) => {
    setFocusedSubjectId(id);
    setExpandedIds((prev) => ({ ...prev, [id]: true }));
  };

  const focusedResult =
    results.find((r) => r.id === focusedSubjectId) ?? results[0];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            All Subjects Calculator
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Select any subject below for distraction-free marks entry and live grade
            calculation.
          </p>
        </div>

        <div className="flex rounded-xl border border-slate-200 bg-white p-0.5 text-xs font-semibold self-start dark:border-white/12 dark:bg-[#0c0c0f]">
          <button
            type="button"
            onClick={() => setViewMode('studio')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-colors cursor-pointer',
              viewMode === 'studio'
                ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-300'
            )}
          >
            <Focus className="h-3.5 w-3.5" />
            Studio
          </button>
          <button
            type="button"
            onClick={() => setViewMode('cards')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-colors cursor-pointer',
              viewMode === 'cards'
                ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-300'
            )}
          >
            <Layers className="h-3.5 w-3.5" />
            All 9 Cards
          </button>
        </div>
      </div>

      {/* Fast Subject Switcher Chip Bar */}
      <div className="rounded-2xl border border-slate-200/85 bg-white/90 p-3 dark:border-white/[0.09] dark:bg-[#09090b]">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 px-1">
          <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
            Subjects (9)
          </span>
          <div className="flex flex-wrap items-center gap-4 font-mono text-xs">
            <span>
              Internal:{' '}
              <strong className="text-slate-900 dark:text-white">
                {summary.internalObtainedTotal.toFixed(1)}/{summary.internalMaxTotal}
              </strong>
            </span>
            <span>
              Theory:{' '}
              <strong className="text-slate-900 dark:text-white">
                {summary.theoryObtainedTotal.toFixed(1)}/{summary.theoryMaxTotal}
              </strong>
            </span>
            <span>
              SGPA:{' '}
              <strong className="text-cyan-600 dark:text-cyan-400">
                {summary.overallSGPA !== null
                  ? summary.overallSGPA.toFixed(2)
                  : summary.partialSGPA !== null
                    ? `${summary.partialSGPA.toFixed(2)}*`
                    : 'Pending'}
              </strong>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {results.map((r) => {
            const isSelected = focusedSubjectId === r.id;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => handleQuickJump(r.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer',
                  isSelected
                    ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-800 dark:border-cyan-400/50 dark:bg-cyan-500/15 dark:text-cyan-200'
                    : 'border-slate-200/80 bg-slate-50/70 text-slate-600 hover:bg-slate-100 dark:border-white/5 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10'
                )}
              >
                <span className="font-mono text-[10px] opacity-70">{r.serialNo}.</span>
                <span>{r.shortName}</span>
                {r.activeGrade ? (
                  <span className="rounded bg-white/80 px-1 font-mono text-[10px] font-bold text-slate-800 dark:bg-black dark:text-cyan-300">
                    {r.activeGrade}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {viewMode === 'studio' ? (
        <SubjectCard
          result={focusedResult}
          expanded={true}
          alwaysExpanded={true}
          onToggleExpand={() => {}}
        />
      ) : (
        <div className="space-y-4">
          {results.map((res) => (
            <SubjectCard
              key={res.id}
              result={res}
              expanded={!!expandedIds[res.id]}
              onToggleExpand={() => toggleOne(res.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
};
