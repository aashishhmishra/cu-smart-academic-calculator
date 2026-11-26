import React, { useState } from 'react';
import { CheckCircle2, Clock } from 'lucide-react';
import { SubjectCard } from '@/components/subjects/SubjectCard';
import { Card, CardContent } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { useCalculator } from '@/context/CalculatorContext';

export const InternalMarksSection: React.FC = () => {
  const { results, summary } = useCalculator();
  const theoryResults = results.filter((r) => r.isTheory);

  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({
    'business-economics': true,
    'business-org-mgmt': true,
  });

  const pendingInternalComponents = theoryResults.reduce(
    (sum, r) => sum + r.components.filter((c) => c.isPending).length,
    0
  );

  return (
    <div className="space-y-5">
      <div>
        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-cyan-600 dark:text-cyan-400">
          Unified 50-Mark Scheme · 7 Theory Subjects
        </span>
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          Internal Marks Calculator
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Focused continuous internal assessment workspace for all 7 theory subjects (7 × 50 =
          350 total internal marks).
        </p>
      </div>

      {/* Internal Breakdown Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Subjects Completed
            </span>
            <div className="tabular-nums font-mono mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">
              {summary.internalCompletedSubjects}{' '}
              <span className="text-sm font-medium text-slate-400">/ 7</span>
            </div>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              {pendingInternalComponents} internal component(s) still pending
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Internal Percentage
            </span>
            <div className="tabular-nums font-mono mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">
              {summary.internalPercentage !== null
                ? `${summary.internalPercentage.toFixed(2)}%`
                : 'Pending'}
            </div>
            <ProgressBar
              className="mt-2.5"
              value={summary.internalObtainedTotal}
              max={summary.internalMaxTotal}
              colorClass="from-cyan-500 to-indigo-500"
            />
          </CardContent>
        </Card>

        <Card className="border-cyan-500/30 bg-gradient-to-br from-white via-cyan-50/40 to-indigo-50/40 dark:border-white/15 dark:bg-[#09090b] dark:from-[#0f0f13] dark:via-[#09090b] dark:to-[#050507]">
          <CardContent className="p-4">
            <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
              Total Theory Internal Marks
            </span>
            <div className="tabular-nums font-mono mt-1.5 text-2xl font-extrabold text-slate-900 dark:text-white">
              {summary.internalObtainedTotal.toFixed(2)}{' '}
              <span className="text-sm font-medium text-slate-400">
                / {summary.internalMaxTotal}
              </span>
            </div>
            <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
              {summary.internalCompletedSubjects === 7 ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              ) : (
                <Clock className="h-3.5 w-3.5 text-amber-500" />
              )}
              <span>50 Internal per subject across 7 subjects</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        {theoryResults.map((res) => (
          <SubjectCard
            key={res.id}
            result={res}
            expanded={!!expandedIds[res.id]}
            onToggleExpand={() =>
              setExpandedIds((prev) => ({ ...prev, [res.id]: !prev[res.id] }))
            }
            internalOnly
          />
        ))}
      </div>
    </div>
  );
};
