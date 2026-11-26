import React from 'react';
import { AlertTriangle, CheckCircle2, Sigma, Sparkles } from 'lucide-react';
import { CU_GRADING_SCHEME } from '@/config/grading';
import { useCalculator } from '@/context/CalculatorContext';
import { GradeBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { CircularSGPA } from '@/components/ui/CircularSGPA';
import { NumericInput } from '@/components/ui/NumericInput';
import type { GradeLetter } from '@/types/academic';

export const SgpaCalculatorSection: React.FC = () => {
  const {
    state,
    results,
    summary,
    updateSubjectCredits,
    updateManualGrade,
    updateGradeBased,
    loadExampleCredits,
    setTargetSGPA,
  } = useCalculator();

  const theoryCreditsSum = results
    .filter((r) => r.isTheory)
    .reduce((sum, r) => sum + (r.credits ?? 0), 0);
  const theoryCreditPointsSum = results
    .filter((r) => r.isTheory)
    .reduce((sum, r) => sum + (r.creditPoints ?? 0), 0);
  const gpResult = results.find((r) => r.id === 'general-proficiency');
  const ucResult = results.find((r) => r.id === 'uc');

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Overall SGPA Calculator
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Credit-weighted Semester Grade Point Average across all 9 eligible subjects (7 theory
            + GP + UC). Formula: SGPA = Σ(Ci × Gi) / ΣCi.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={loadExampleCredits}>
          <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
          Apply Sample Testing Credits (28)
        </Button>
      </div>

      {/* Top SGPA Metrics */}
      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-4 flex items-center justify-center p-5">
          <CircularSGPA
            value={summary.overallSGPA}
            partialValue={summary.partialSGPA}
            label="Overall SGPA"
            sublabel={
              summary.isAllSGPAReady
                ? `${summary.eligibleSGPAIncludedCredits} Credits`
                : 'Incomplete Data'
            }
          />
        </Card>

        <div className="lg:col-span-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Card>
            <CardContent className="p-4">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Total Semester Credits (ΣCi)
              </span>
              <div className="tabular-nums font-display mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                {summary.totalSemesterCredits}
              </div>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                {summary.configuredCreditsCount}/9 subjects configured
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Total Credit Points (ΣCi×Gi)
              </span>
              <div className="tabular-nums font-display mt-1 text-2xl font-bold text-indigo-600 dark:text-indigo-400">
                {summary.totalCreditPoints.toFixed(2)}
              </div>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                Sum of Credits × Grade Points
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Overall Estimated SGPA
              </span>
              <div className="tabular-nums font-display mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                {summary.estimatedSGPA !== null
                  ? summary.estimatedSGPA.toFixed(2)
                  : summary.estimatedPartialSGPA !== null
                    ? `${summary.estimatedPartialSGPA.toFixed(2)}*`
                    : 'Pending'}
              </div>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                {summary.estimatedSGPA === null ? '*Partial or pending' : 'Out of 10.00'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Official-Grade-Based SGPA
              </span>
              <div className="tabular-nums font-display mt-1 text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                {summary.officialGradeSGPA !== null
                  ? summary.officialGradeSGPA.toFixed(2)
                  : 'Pending'}
              </div>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                {summary.officialSGPASubjectsCount}/9 manual grades entered
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Maximum Achievable SGPA
              </span>
              <div className="tabular-nums font-display mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                {summary.maximumAchievableSGPA.toFixed(2)}
              </div>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                Best possible with remaining marks
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Target SGPA (Out of 10.00)
              </span>
              <div className="mt-1">
                <NumericInput
                  value={state.targetSGPA}
                  min={0}
                  max={10}
                  step={0.1}
                  ariaLabel="Target SGPA"
                  inputClassName="h-9 font-bold"
                  onChange={(v) => setTargetSGPA(v ?? 8.5)}
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Pending / Partial SGPA Warning */}
      {!summary.isAllSGPAReady ? (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-950 dark:border-amber-400/30 dark:bg-amber-500/10 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <strong>Pending Data Indicator:</strong> Complete SGPA requires valid credits and
            grades for all 9 subjects (subject to your Incomplete/Unregistered rule).
            {summary.missingCreditsSubjects.length > 0 ? (
              <span>
                {' '}
                Missing credits: <strong>{summary.missingCreditsSubjects.join(', ')}</strong>.
              </span>
            ) : null}{' '}
            {summary.partialSGPA !== null ? (
              <span>
                Separately calculated <strong>Partial SGPA</strong> across{' '}
                {summary.partialSGPASubjectsCount} ready subject(s) ({summary.partialSGPACredits}{' '}
                credits) = <strong>{summary.partialSGPA.toFixed(2)} / 10.00</strong>.
              </span>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs font-medium text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          All 9 subjects ready! Overall SGPA = {summary.totalCreditPoints.toFixed(2)} /{' '}
          {summary.eligibleSGPAIncludedCredits} ={' '}
          <strong className="tabular-nums">{summary.overallSGPA?.toFixed(2)} / 10.00</strong>.
        </div>
      )}

      {/* Expanded Formula Card */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm">
            <Sigma className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            Expanded SGPA Formula Breakdown
          </CardTitle>
        </CardHeader>
        <CardContent className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          <p className="rounded-xl bg-slate-50 p-3 font-mono text-[11px] sm:text-xs dark:bg-[#111115]">
            Overall SGPA = (Theory Credit Points + GP Grade Points × 1 + UC Grade Points × 1) /
            (Theory Credits + 2)
            <br />
            Live Values = ({theoryCreditPointsSum.toFixed(2)} +{' '}
            {(gpResult?.creditPoints ?? 0).toFixed(2)} +{' '}
            {(ucResult?.creditPoints ?? 0).toFixed(2)}) / ({theoryCreditsSum} +{' '}
            {(gpResult?.credits ?? 1) + (ucResult?.credits ?? 1)}) ={' '}
            <strong>
              {summary.totalCreditPoints.toFixed(2)} / {summary.eligibleSGPAIncludedCredits} ={' '}
              {summary.partialSGPA !== null ? summary.partialSGPA.toFixed(2) : 'Pending'}
            </strong>
          </p>
        </CardContent>
      </Card>

      {/* SGPA Calculation Table */}
      <Card>
        <CardHeader>
          <CardTitle>SGPA Calculation Table (All 9 Eligible Subjects)</CardTitle>
          <CardDescription>
            Edit subject credits directly or adjust GP/UC and manual grades to see instant SGPA
            updates. Theory subject credits must be verified against your official CU curriculum.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-y border-slate-100 bg-slate-50/90 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-white/10 dark:bg-[#0e0e11] dark:text-zinc-400">
                <th className="px-5 py-3">Subject</th>
                <th className="px-3 py-3 w-36">Credits (Ci)</th>
                <th className="px-3 py-3 text-right">Final Marks</th>
                <th className="px-3 py-3 w-44">Grade</th>
                <th className="px-3 py-3 text-right">Grade Point (Gi)</th>
                <th className="px-5 py-3 text-right">Credit Points (Ci×Gi)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {results.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                  <td className="px-5 py-2.5 font-medium text-slate-900 dark:text-white">
                    {r.serialNo}. {r.name}
                  </td>
                  <td className="px-3 py-2">
                    <NumericInput
                      value={state.subjects[r.id]?.credits ?? null}
                      min={0.5}
                      max={20}
                      step={0.5}
                      allowZero={false}
                      placeholder="Credits"
                      inputClassName="h-8.5 text-xs"
                      onChange={(val) => updateSubjectCredits(r.id, val)}
                    />
                  </td>
                  <td className="tabular-nums px-3 py-2.5 text-right text-slate-600 dark:text-slate-300">
                    {!r.isTheory
                      ? state.subjects[r.id]?.gradeBased?.mode === 'marks-based' &&
                        r.finalMarks !== null
                        ? `${r.finalMarks.toFixed(2)}/${r.finalMax} (Opt.)`
                        : 'Optional / N/A'
                      : r.finalMarks !== null
                        ? `${r.finalMarks.toFixed(2)} / ${r.finalMax}`
                        : 'Pending'}
                  </td>
                  <td className="px-3 py-2">
                    {!r.isTheory && state.subjects[r.id]?.gradeBased?.mode !== 'marks-based' ? (
                      <select
                        value={state.subjects[r.id]?.gradeBased?.directGrade ?? ''}
                        onChange={(e) =>
                          updateGradeBased(r.id, {
                            directGrade: e.target.value
                              ? (e.target.value as GradeLetter)
                              : null,
                          })
                        }
                        className="h-8.5 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-medium dark:border-white/12 dark:bg-black dark:text-zinc-100"
                      >
                        <option value="">Select Grade</option>
                        {CU_GRADING_SCHEME.map((g) => (
                          <option key={g.grade} value={g.grade}>
                            {g.grade} ({g.gradePoint.toFixed(2)})
                          </option>
                        ))}
                      </select>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <GradeBadge grade={r.activeGrade} source={r.gradeSource} size="sm" />
                        <select
                          aria-label={`Override ${r.name} grade`}
                          value={state.subjects[r.id]?.manualGrade ?? ''}
                          onChange={(e) =>
                            updateManualGrade(
                              r.id,
                              e.target.value ? (e.target.value as GradeLetter) : null
                            )
                          }
                          className="h-7 rounded-lg border border-slate-200 bg-white px-1.5 text-[11px] dark:border-white/12 dark:bg-black"
                        >
                          <option value="">Auto</option>
                          {CU_GRADING_SCHEME.map((g) => (
                            <option key={g.grade} value={g.grade}>
                              {g.grade}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </td>
                  <td className="tabular-nums px-3 py-2.5 text-right font-semibold text-slate-900 dark:text-white">
                    {r.gradePoint !== null ? r.gradePoint.toFixed(2) : '—'}
                  </td>
                  <td className="tabular-nums px-5 py-2.5 text-right font-bold text-indigo-700 dark:text-indigo-300">
                    {r.creditPoints !== null ? r.creditPoints.toFixed(2) : '—'}
                  </td>
                </tr>
              ))}
              <tr className="bg-indigo-50/60 font-bold dark:bg-white/[0.04]">
                <td className="px-5 py-3 text-slate-900 dark:text-white">
                  Total ({results.length} Subjects)
                </td>
                <td className="tabular-nums px-3 py-3 text-slate-900 dark:text-white">
                  {summary.eligibleSGPAIncludedCredits} Credits
                </td>
                <td className="tabular-nums px-3 py-3 text-right text-slate-700 dark:text-slate-200">
                  {summary.theoryObtainedTotal.toFixed(2)} / {summary.theoryMaxTotal}
                </td>
                <td className="px-3 py-3 text-xs font-medium text-slate-500">
                  {summary.isAllSGPAReady ? 'All Ready' : 'Partial / Pending'}
                </td>
                <td className="px-3 py-3 text-right text-slate-500">—</td>
                <td className="tabular-nums px-5 py-3 text-right text-indigo-700 dark:text-indigo-300">
                  {summary.totalCreditPoints.toFixed(2)}
                </td>
              </tr>
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
};
