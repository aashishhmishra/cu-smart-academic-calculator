import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Compass, Sparkles } from 'lucide-react';
import { PASSING_GRADES } from '@/config/grading';
import { useCalculator } from '@/context/CalculatorContext';
import { planTargetSGPA } from '@/engine/predictor';
import { GradeBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { NumericInput } from '@/components/ui/NumericInput';
import { cn } from '@/lib/utils';
import type { AutoAssignableGrade, PlannerStrategy } from '@/types/academic';

const TARGET_SGPA_PRESETS = [6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 9.0, 9.5, 10.0];

export const TargetPlannerSection: React.FC = () => {
  const { state, results, setTargetSGPA, loadExampleCredits, setActiveSection } =
    useCalculator();

  const [strategy, setStrategy] = useState<PlannerStrategy>('balanced');
  const [expectedGPGrade, setExpectedGPGrade] = useState<AutoAssignableGrade | 'auto'>(
    'auto'
  );
  const [expectedUCGrade, setExpectedUCGrade] = useState<AutoAssignableGrade | 'auto'>(
    'auto'
  );

  const plan = useMemo(
    () =>
      planTargetSGPA({
        state,
        results,
        targetSGPA: state.targetSGPA,
        strategy,
        expectedGPGrade,
        expectedUCGrade,
      }),
    [state, results, strategy, expectedGPGrade, expectedUCGrade]
  );

  return (
    <div className="space-y-5">
      <div>
        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-cyan-600 dark:text-cyan-400">
          Multi-Subject Optimizer · Estimated Only
        </span>
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          Target SGPA Planner
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Computes mathematically verified subject grade and EST combinations using current
          internal marks, subject credits, and configured boundaries. All SGPA predictions are
          estimates.
        </p>
      </div>

      {/* Controls Card */}
      <Card>
        <CardContent className="space-y-5 p-5">
          <div>
            <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Select Target SGPA
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {TARGET_SGPA_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setTargetSGPA(preset)}
                  className={cn(
                    'rounded-xl border px-3 py-1.5 font-mono text-xs font-bold transition-colors cursor-pointer',
                    Math.abs(state.targetSGPA - preset) < 1e-6
                      ? 'border-cyan-600 bg-gradient-to-r from-cyan-600 to-indigo-600 text-white shadow-xs'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/12 dark:bg-[#0c0c0f] dark:text-zinc-200 dark:hover:bg-[#16161b]'
                  )}
                >
                  {preset.toFixed(1)}
                </button>
              ))}
              <div className="w-36">
                <NumericInput
                  value={state.targetSGPA}
                  min={0}
                  max={10}
                  step={0.05}
                  ariaLabel="Custom Target SGPA"
                  placeholder="Custom"
                  inputClassName="h-8.5 text-xs font-bold"
                  onChange={(v) => setTargetSGPA(v ?? 8.5)}
                />
              </div>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <span className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Planning Strategy
              </span>
              <div className="grid grid-cols-1 gap-1.5">
                {(
                  [
                    {
                      id: 'balanced',
                      label: 'Balanced preparation across all subjects',
                      sub: 'Evens out EST % across courses',
                    },
                    {
                      id: 'min-est',
                      label: 'Minimum combined required EST marks',
                      sub: 'Lowest sum of raw EST marks',
                    },
                    {
                      id: 'high-credit',
                      label: 'Prioritize high-credit subjects',
                      sub: 'Leans on higher-credit subjects',
                    },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setStrategy(s.id)}
                    className={cn(
                      'rounded-xl border px-3 py-2 text-left transition-colors cursor-pointer',
                      strategy === s.id
                        ? 'border-cyan-500/50 bg-cyan-500/10 text-cyan-950 dark:border-cyan-400/50 dark:text-cyan-200'
                        : 'border-slate-200 hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/5'
                    )}
                  >
                    <div className="text-xs font-semibold">{s.label}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {s.sub}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Expected GP Grade (1 Credit)
              </label>
              <select
                value={expectedGPGrade}
                onChange={(e) =>
                  setExpectedGPGrade(
                    e.target.value === 'auto'
                      ? 'auto'
                      : (e.target.value as AutoAssignableGrade)
                  )
                }
                className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium dark:border-white/12 dark:bg-black dark:text-zinc-100"
              >
                <option value="auto">Auto-Optimize by Planner</option>
                {PASSING_GRADES.map((g) => (
                  <option key={g} value={g}>
                    Lock GP = {g}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                Locking GP fixes its 1-credit contribution while theory subjects adjust.
              </p>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Expected UC Grade (1 Credit)
              </label>
              <select
                value={expectedUCGrade}
                onChange={(e) =>
                  setExpectedUCGrade(
                    e.target.value === 'auto'
                      ? 'auto'
                      : (e.target.value as AutoAssignableGrade)
                  )
                }
                className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium dark:border-white/12 dark:bg-black dark:text-zinc-100"
              >
                <option value="auto">Auto-Optimize by Planner</option>
                {PASSING_GRADES.map((g) => (
                  <option key={g} value={g}>
                    Lock UC = {g}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                Locking UC fixes its 1-credit contribution while theory subjects adjust.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {plan.hasMissingPrerequisites ? (
        <Card className="border-amber-200 bg-amber-50/70 dark:border-amber-400/25 dark:bg-amber-500/10">
          <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="text-xs text-amber-950 dark:text-amber-200">
              <strong>Prerequisites Missing — Cannot Generate Recommendations:</strong>{' '}
              {plan.reasonIfInfeasible}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setActiveSection('sgpa-calculator')}>
                Enter Credits
              </Button>
              <Button variant="outline" size="sm" onClick={() => setActiveSection('settings')}>
                Check Settings
              </Button>
              <Button size="sm" onClick={loadExampleCredits}>
                <Sparkles className="h-3.5 w-3.5" />
                Load Testing Credits (28)
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <Card>
              <CardContent className="p-4">
                <span className="text-xs text-slate-500">Target SGPA</span>
                <div className="tabular-nums font-mono font-display mt-1 text-2xl font-bold">
                  {plan.targetSGPA.toFixed(2)}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <span className="text-xs text-slate-500">Predicted SGPA (Est.)</span>
                <div className="tabular-nums font-mono font-display mt-1 text-2xl font-bold text-cyan-600 dark:text-cyan-400">
                  {plan.verifiedSGPA.toFixed(2)}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <span className="text-xs text-slate-500">Max Possible SGPA</span>
                <div className="tabular-nums font-mono font-display mt-1 text-2xl font-bold">
                  {plan.maxPossibleSGPA.toFixed(2)}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <span className="text-xs text-slate-500">Min Total EST Marks</span>
                <div className="tabular-nums font-mono font-display mt-1 text-2xl font-bold">
                  {plan.totalMinimumESTMarks} / {plan.totalMaxESTMarks}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <span className="text-xs text-slate-500">Target Feasibility</span>
                <div className="mt-1.5 flex items-center gap-1.5 text-sm font-bold">
                  {plan.feasible ? (
                    <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-4 w-4" /> Feasible
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-rose-600 dark:text-rose-400">
                      <AlertCircle className="h-4 w-4" /> Unreachable
                    </span>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {!plan.feasible && plan.reasonIfInfeasible ? (
            <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <strong>Impossible Target Warning:</strong> {plan.reasonIfInfeasible} Showing
                maximum achievable combination below ({plan.maxPossibleSGPA.toFixed(2)} SGPA est.).
              </div>
            </div>
          ) : null}

          {plan.subjectsRequiringMaxImprovement.length > 0 ? (
            <div className="flex items-center gap-2.5 rounded-2xl border border-cyan-500/30 bg-cyan-50/60 p-3.5 text-xs text-cyan-950 dark:bg-cyan-500/10 dark:text-cyan-200">
              <Compass className="h-4 w-4 shrink-0 text-cyan-600 dark:text-cyan-400" />
              <span>
                <strong>Subjects Requiring More Preparation:</strong>{' '}
                {plan.subjectsRequiringMaxImprovement.join(', ')}.
              </span>
            </div>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle>Recommended Subject-Wise Plan (Estimated)</CardTitle>
              <CardDescription>
                Verified Credit-Weighted Recalculation: {plan.totalCreditPoints.toFixed(2)} /{' '}
                {plan.totalCredits} = {plan.verifiedSGPA.toFixed(2)} SGPA (Estimate).
              </CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto p-0">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead>
                  <tr className="border-y border-slate-100 bg-slate-50/90 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-white/[0.08] dark:bg-[#0e0e11] dark:text-zinc-400">
                    <th className="px-5 py-3">Subject</th>
                    <th className="px-3 py-3 text-right">Internal Marks</th>
                    <th className="px-3 py-3 text-right">Required EST</th>
                    <th className="px-3 py-3 text-right">Expected Final</th>
                    <th className="px-3 py-3 text-center">Target Grade</th>
                    <th className="px-3 py-3 text-right">Grade Points</th>
                    <th className="px-5 py-3 text-center">Credits</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                  {plan.rows.map((row) => (
                    <tr
                      key={row.subjectId}
                      className="hover:bg-slate-50/50 dark:hover:bg-white/5"
                    >
                      <td className="px-5 py-3 font-medium text-slate-900 dark:text-white">
                        {row.subjectName}
                      </td>
                      <td className="tabular-nums font-mono px-3 py-3 text-right text-slate-600 dark:text-slate-300">
                        {row.isTheory
                          ? `${row.currentInternal?.toFixed(2)} / ${row.internalMax}`
                          : 'N/A'}
                      </td>
                      <td className="tabular-nums font-mono px-3 py-3 text-right font-semibold text-cyan-700 dark:text-cyan-300">
                        {row.isTheory
                          ? `${row.targetESTRaw} / ${row.externalRawMax}`
                          : 'Grade-based'}
                      </td>
                      <td className="tabular-nums font-mono px-3 py-3 text-right text-slate-700 dark:text-slate-200">
                        {row.expectedFinal !== null
                          ? `${row.expectedFinal.toFixed(2)} / 100`
                          : 'N/A'}
                      </td>
                      <td className="px-3 py-3 text-center">
                        <GradeBadge grade={row.requiredGrade} size="sm" />
                      </td>
                      <td className="tabular-nums font-mono px-3 py-3 text-right font-bold text-slate-900 dark:text-white">
                        {row.gradePoint.toFixed(2)}
                      </td>
                      <td className="tabular-nums font-mono px-5 py-3 text-center text-slate-600 dark:text-slate-300">
                        {row.credits}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};
