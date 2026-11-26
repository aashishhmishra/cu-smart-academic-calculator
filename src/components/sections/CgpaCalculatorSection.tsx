import React, { useMemo } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, Plus, Trash2 } from 'lucide-react';
import { useCalculator } from '@/context/CalculatorContext';
import { calculateCGPASummary } from '@/engine/predictor';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { NumericInput } from '@/components/ui/NumericInput';

export const CgpaCalculatorSection: React.FC = () => {
  const {
    state,
    summary,
    addPreviousSemester,
    updatePreviousSemester,
    removePreviousSemester,
    setTargetCGPA,
    setFuturePlannedCredits,
  } = useCalculator();

  const currentSGPAForCGPA = summary.overallSGPA ?? summary.partialSGPA;
  const currentCreditsForCGPA =
    summary.overallSGPA !== null
      ? summary.eligibleSGPAIncludedCredits
      : summary.partialSGPACredits;

  const cgpa = useMemo(
    () =>
      calculateCGPASummary({
        previousSemesters: state.previousSemesters,
        currentSGPA: currentSGPAForCGPA,
        currentCredits: currentCreditsForCGPA,
        targetCGPA: state.targetCGPA,
        futurePlannedCredits: state.futurePlannedCredits,
      }),
    [
      state.previousSemesters,
      currentSGPAForCGPA,
      currentCreditsForCGPA,
      state.targetCGPA,
      state.futurePlannedCredits,
    ]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            CGPA Calculator
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Credit-weighted Cumulative Grade Point Average: CGPA = Σ(Semester SGPA × Semester
            Credits) / Σ(Semester Credits). Never uses a simple average unless credits match.
          </p>
        </div>
        <Button size="sm" onClick={addPreviousSemester}>
          <Plus className="h-3.5 w-3.5" />
          Add Previous Semester
        </Button>
      </div>

      {/* Top CGPA Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardContent className="p-4">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Current CGPA (Previous Sems)
            </span>
            <div className="tabular-nums font-display mt-1 text-2xl font-bold text-slate-900 dark:text-white">
              {cgpa.previousCGPA !== null ? cgpa.previousCGPA.toFixed(2) : '—'}
            </div>
            <span className="text-[11px] text-slate-500">
              {cgpa.previousCredits} previous credits
            </span>
          </CardContent>
        </Card>

        <Card className="border-indigo-200/80 bg-indigo-50/40 dark:border-indigo-500/25 dark:bg-indigo-500/10">
          <CardContent className="p-4">
            <span className="text-xs font-medium text-indigo-900 dark:text-indigo-200">
              Projected CGPA (Incl. Current)
            </span>
            <div className="tabular-nums font-display mt-1 text-2xl font-extrabold text-indigo-700 dark:text-indigo-300">
              {cgpa.projectedCGPA !== null ? cgpa.projectedCGPA.toFixed(2) : '—'}
            </div>
            <span className="text-[11px] text-slate-500">
              {cgpa.totalCreditsWithCurrent} cumulative credits
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Previous Semester SGPA
            </span>
            <div className="tabular-nums font-display mt-1 text-2xl font-bold">
              {cgpa.latestPreviousSGPA !== null ? cgpa.latestPreviousSGPA.toFixed(2) : '—'}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Current Semester SGPA
            </span>
            <div className="tabular-nums font-display mt-1 text-2xl font-bold">
              {cgpa.currentSemesterSGPA !== null
                ? cgpa.currentSemesterSGPA.toFixed(2)
                : 'Pending'}
            </div>
            <span className="text-[11px] text-slate-500">
              {cgpa.currentSemesterCredits} credits
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Required Future Sem SGPA
            </span>
            <div
              className={`tabular-nums font-display mt-1 text-2xl font-bold ${
                cgpa.isTargetCGPAFeasible === false
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {cgpa.requiredFutureSGPA !== null
                ? cgpa.requiredFutureSGPA <= 0
                  ? '0.00'
                  : cgpa.requiredFutureSGPA.toFixed(2)
                : '—'}
            </div>
            <span className="text-[11px] text-slate-500">
              For {state.targetCGPA.toFixed(2)} CGPA target
            </span>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Previous Semesters Table */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Previous Semesters</CardTitle>
            <CardDescription>
              Enter each completed semester&apos;s SGPA and total semester credits.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {state.previousSemesters.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500 dark:border-white/[0.08]">
                No previous semesters added yet (ideal if you are in Semester 1). Click{' '}
                <strong>Add Previous Semester</strong> above if you have prior semesters.
              </div>
            ) : (
              <div className="space-y-2.5">
                {state.previousSemesters.map((sem) => (
                  <div
                    key={sem.id}
                    className="grid grid-cols-12 items-end gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-white/[0.08] dark:bg-[#111115]"
                  >
                    <div className="col-span-3">
                      <NumericInput
                        label="Sem #"
                        value={sem.semesterNumber}
                        min={1}
                        max={12}
                        step={1}
                        allowZero={false}
                        onChange={(val) =>
                          updatePreviousSemester(sem.id, {
                            semesterNumber: val ?? 1,
                          })
                        }
                      />
                    </div>
                    <div className="col-span-4">
                      <NumericInput
                        label="SGPA (0–10)"
                        value={sem.sgpa}
                        min={0}
                        max={10}
                        step={0.01}
                        placeholder="e.g. 8.40"
                        onChange={(val) =>
                          updatePreviousSemester(sem.id, { sgpa: val })
                        }
                      />
                    </div>
                    <div className="col-span-4">
                      <NumericInput
                        label="Credits"
                        value={sem.credits}
                        min={1}
                        max={60}
                        step={0.5}
                        allowZero={false}
                        placeholder="e.g. 24"
                        onChange={(val) =>
                          updatePreviousSemester(sem.id, { credits: val })
                        }
                      />
                    </div>
                    <div className="col-span-1 flex justify-end pb-1">
                      <button
                        type="button"
                        aria-label="Remove semester"
                        onClick={() => removePreviousSemester(sem.id)}
                        className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer dark:hover:bg-red-950/40"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Target CGPA Planning Inputs */}
            <div className="grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 dark:border-white/[0.08]">
              <NumericInput
                label="Target CGPA (0–10)"
                value={state.targetCGPA}
                min={0}
                max={10}
                step={0.05}
                onChange={(v) => setTargetCGPA(v ?? 8.5)}
              />
              <NumericInput
                label="Planned Credits Next Semester"
                value={state.futurePlannedCredits}
                min={1}
                max={60}
                step={1}
                allowZero={false}
                onChange={(v) => setFuturePlannedCredits(v ?? 24)}
              />
            </div>

            {cgpa.isTargetCGPAFeasible === false ? (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Target CGPA of {state.targetCGPA.toFixed(2)} requires{' '}
                  {cgpa.requiredFutureSGPA?.toFixed(2)} SGPA in the next{' '}
                  {state.futurePlannedCredits} credits, which exceeds 10.00. Try planning over
                  more credits or adjusting your target.
                </span>
              </div>
            ) : null}
          </CardContent>
        </Card>

        {/* Semester-Wise Performance Graph */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Semester-Wise SGPA &amp; CGPA Trend</CardTitle>
            <CardDescription>
              Visual trajectory across completed semesters and your current semester.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            {cgpa.semestersChartData.length === 0 ? (
              <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500 dark:border-white/[0.08]">
                Enter previous semesters or current semester grades/credits to render your
                CGPA trend chart.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={cgpa.semestersChartData}
                  margin={{ top: 10, right: 14, left: -12, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.25} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 10]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line
                    type="monotone"
                    dataKey="sgpa"
                    name="Semester SGPA"
                    stroke="#6366f1"
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="cumulativeCGPA"
                    name="Cumulative CGPA"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
