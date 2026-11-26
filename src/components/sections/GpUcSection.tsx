import React from 'react';
import { Award, Info } from 'lucide-react';
import { SubjectCard } from '@/components/subjects/SubjectCard';
import { Card, CardContent } from '@/components/ui/Card';
import { useCalculator } from '@/context/CalculatorContext';

export const GpUcSection: React.FC = () => {
  const { results, summary } = useCalculator();
  const gpUcResults = results.filter((r) => !r.isTheory);

  const gpUcCreditPoints = gpUcResults.reduce(
    (sum, r) => sum + (r.creditPoints ?? 0),
    0
  );
  const gpUcCredits = gpUcResults.reduce((sum, r) => sum + (r.credits ?? 1), 0);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          GP &amp; UC Calculator
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          General Proficiency (GP) and UC each carry 1 credit and contribute directly to overall
          SGPA.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Combined Credits
            </span>
            <div className="tabular-nums font-mono font-display mt-1 text-2xl font-bold text-slate-900 dark:text-white">
              {gpUcCredits} Credits
            </div>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              1 Credit GP + 1 Credit UC
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Combined Credit Points
            </span>
            <div className="tabular-nums font-mono font-display mt-1 text-2xl font-bold text-cyan-600 dark:text-cyan-400">
              {gpUcCreditPoints.toFixed(2)} / {(gpUcCredits * 10).toFixed(2)}
            </div>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Added into Σ(Ci × Gi) for SGPA
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              SGPA Share
            </span>
            <div className="tabular-nums font-mono font-display mt-1 text-2xl font-bold text-slate-900 dark:text-white">
              {summary.totalSemesterCredits > 0
                ? `+${(gpUcCreditPoints / summary.totalSemesterCredits).toFixed(2)}`
                : '—'}
            </div>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              SGPA points contributed
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="flex items-center gap-2.5 rounded-2xl border border-sky-200/80 bg-sky-50/60 px-4 py-3 text-xs text-sky-950 dark:border-cyan-500/25 dark:bg-cyan-500/10 dark:text-cyan-200">
        <Info className="h-4 w-4 shrink-0 text-sky-600 dark:text-cyan-400" />
        <span>
          Grade-only entries are excluded from the 700-mark theory total by default while
          contributing 1 credit each to SGPA.
        </span>
      </div>

      <div className="space-y-4">
        {gpUcResults.map((res) => (
          <SubjectCard
            key={res.id}
            result={res}
            expanded={true}
            alwaysExpanded={true}
            onToggleExpand={() => {}}
          />
        ))}
      </div>

      <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200/80 bg-white/80 px-4 py-3 text-xs text-slate-600 dark:border-white/[0.09] dark:bg-[#09090b] dark:text-zinc-300">
        <Award className="h-4 w-4 shrink-0 text-cyan-500" />
        <span>
          Example: GP Grade <strong>A+</strong> (10.00) + UC Grade <strong>A</strong> (9.00) ={' '}
          <strong>19.00 Credit Points</strong> across 2 credits.
        </span>
      </div>
    </div>
  );
};
