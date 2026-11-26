import React from 'react';
import { Info, ShieldAlert } from 'lucide-react';
import { CU_GRADING_SCHEME } from '@/config/grading';
import { useCalculator } from '@/context/CalculatorContext';
import { AssessmentTypeBadge, GradeBadge, ResultStatusBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import type { GradeLetter } from '@/types/academic';

export const GradeCalculatorSection: React.FC = () => {
  const {
    state,
    results,
    summary,
    updateManualGrade,
    updateGradingSettings,
    setActiveSection,
  } = useCalculator();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Grade Calculator
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Compare provisional automatic marks-based grade predictions with manual
            university-awarded grades without overwriting entered marks.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-white/10 dark:bg-[#0c0c0f]">
          <input
            id="provisional-scale-toggle"
            type="checkbox"
            checked={state.gradingSettings.useProvisionalBoundaries}
            onChange={(e) =>
              updateGradingSettings({ useProvisionalBoundaries: e.target.checked })
            }
            className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          <label
            htmlFor="provisional-scale-toggle"
            className="text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            Enable Provisional Auto-Grade Scale
          </label>
        </div>
      </div>

      {/* Distinction Alert */}
      <div className="flex items-start gap-3 rounded-2xl border border-indigo-200/80 bg-indigo-50/70 p-4 text-xs text-indigo-950 dark:border-white/10 dark:bg-[#0e0e12] dark:text-zinc-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
        <div className="space-y-1">
          <p>
            <strong>Estimated vs. University-Awarded Grades:</strong> Numerical marks-to-grade
            boundaries (e.g., 90–100% = A+) are <strong>provisional estimates</strong> because
            Chandigarh University&apos;s uploaded grading sheet specifies grade points without
            numerical percentage cutoffs. Manual University-Awarded Grades always take priority
            while keeping your entered marks intact. Grades <strong>E, I, and X</strong> are never
            auto-assigned from numerical marks alone.
          </p>
        </div>
      </div>

      {/* Mode Comparison Banner */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Mode 1: Auto Estimated SGPA
            </span>
            <div className="tabular-nums font-display mt-1 text-2xl font-bold text-slate-900 dark:text-white">
              {summary.estimatedSGPA !== null
                ? summary.estimatedSGPA.toFixed(2)
                : summary.estimatedPartialSGPA !== null
                  ? `${summary.estimatedPartialSGPA.toFixed(2)} (Partial)`
                  : 'Pending'}
            </div>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Calculated purely from marks &amp; GP/UC selections
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Mode 2: Official Manual Grades SGPA
            </span>
            <div className="tabular-nums font-display mt-1 text-2xl font-bold text-emerald-700 dark:text-emerald-400">
              {summary.officialGradeSGPA !== null
                ? summary.officialGradeSGPA.toFixed(2)
                : summary.officialSGPASubjectsCount > 0
                  ? `${summary.officialSGPASubjectsCount}/9 Entered`
                  : 'None Selected'}
            </div>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Uses only subjects with a manual official grade
            </p>
          </CardContent>
        </Card>

        <Card className="border-indigo-200/80 dark:border-white/12">
          <CardContent className="p-4">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Active Combined SGPA
            </span>
            <div className="tabular-nums font-display mt-1 text-2xl font-bold text-indigo-600 dark:text-indigo-400">
              {summary.overallSGPA !== null
                ? summary.overallSGPA.toFixed(2)
                : summary.partialSGPA !== null
                  ? `${summary.partialSGPA.toFixed(2)} (Partial)`
                  : 'Pending'}
            </div>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Manual override where present, else estimated grade
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Grade Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <div>
            <CardTitle>Subject-Wise Grade &amp; Grade Point Mapping</CardTitle>
            <CardDescription>
              Override any subject&apos;s grade with your CUIMS university-awarded grade below.
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={() => setActiveSection('settings')}>
            Edit Boundaries
          </Button>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead>
              <tr className="border-y border-slate-100 bg-slate-50/90 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-white/10 dark:bg-[#0e0e11] dark:text-zinc-400">
                <th className="px-5 py-3">Subject</th>
                <th className="px-3 py-3 text-right">Final %</th>
                <th className="px-3 py-3 text-center">Estimated Grade (Provisional)</th>
                <th className="px-3 py-3 w-56">Manual Official Grade</th>
                <th className="px-3 py-3 text-center">Active Grade</th>
                <th className="px-3 py-3 text-right">GP</th>
                <th className="px-5 py-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {results.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-slate-900 dark:text-white">
                        {r.name}
                      </span>
                      <AssessmentTypeBadge assessmentType={r.assessmentType} />
                    </div>
                  </td>
                  <td className="tabular-nums px-3 py-3 text-right font-medium text-slate-700 dark:text-slate-200">
                    {r.percentage !== null ? `${r.percentage.toFixed(2)}%` : '—'}
                  </td>
                  <td className="px-3 py-3 text-center">
                    {r.estimatedGrade ? (
                      <GradeBadge
                        grade={r.estimatedGrade}
                        source={r.isTheory ? 'estimated' : 'direct'}
                        size="sm"
                      />
                    ) : (
                      <span className="text-xs text-slate-400">Pending</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5">
                    <select
                      value={state.subjects[r.id]?.manualGrade ?? ''}
                      onChange={(e) =>
                        updateManualGrade(
                          r.id,
                          e.target.value ? (e.target.value as GradeLetter) : null
                        )
                      }
                      className="h-9 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-white/12 dark:bg-black dark:text-zinc-100"
                    >
                      <option value="">Use Auto / Direct</option>
                      {CU_GRADING_SCHEME.map((g) => (
                        <option key={g.grade} value={g.grade}>
                          {g.grade} — {g.performance} ({g.gradePoint.toFixed(2)})
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-3 text-center">
                    <GradeBadge grade={r.activeGrade} source={r.gradeSource} size="sm" />
                  </td>
                  <td className="tabular-nums px-3 py-3 text-right font-bold text-slate-900 dark:text-white">
                    {r.gradePoint !== null ? r.gradePoint.toFixed(2) : '—'}
                  </td>
                  <td className="px-5 py-3 text-center">
                    <ResultStatusBadge status={r.resultStatus} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Active Boundaries Preview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <ShieldAlert className="h-4 w-4 text-amber-500" />
            Provisional Marks-to-Grade Boundaries Currently Active
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-4 lg:grid-cols-8">
          {state.gradingSettings.boundaries.map((b, idx) => {
            const upper =
              idx === 0
                ? '100%'
                : `Below ${state.gradingSettings.boundaries[idx - 1].minPercentage}%`;
            const rangeText =
              b.minPercentage === 0 ? upper : `${b.minPercentage}–${upper}`;
            return (
              <div
                key={b.grade}
                className="flex flex-col items-center rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5 text-center dark:border-white/[0.08] dark:bg-[#111115]"
              >
                <GradeBadge grade={b.grade} size="sm" />
                <span className="mt-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  {rangeText}
                </span>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
};
