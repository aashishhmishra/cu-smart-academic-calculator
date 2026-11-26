import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Info, Target } from 'lucide-react';
import { CU_GRADING_SCHEME, PASSING_GRADES } from '@/config/grading';
import { useCalculator } from '@/context/CalculatorContext';
import {
  predictESTForSubject,
  resolveTargetFinalMarks,
  type TargetCriteriaMode,
} from '@/engine/predictor';
import { AssessmentTypeBadge, GradeBadge } from '@/components/ui/Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { NumericInput } from '@/components/ui/NumericInput';
import { cn } from '@/lib/utils';
import type { AutoAssignableGrade, GradeLetter } from '@/types/academic';

const QUICK_MARK_PRESETS = [40, 50, 60, 65, 70, 75, 80, 85, 90, 95] as const;

export const EstPredictorSection: React.FC = () => {
  const { state, results, updateGradeBased, updateTargetFinalMarks } = useCalculator();
  const [selectedId, setSelectedId] = useState<string>('business-economics');
  const [criteriaMode, setCriteriaMode] = useState<TargetCriteriaMode>('final-marks');
  const [customPct, setCustomPct] = useState<number>(75);
  const [targetGrade, setTargetGrade] = useState<AutoAssignableGrade>('A');
  const [targetGP, setTargetGP] = useState<number>(8);
  const [targetSGPAInput, setTargetSGPAInput] = useState<number>(state.targetSGPA);
  const [useHypotheticalInternal, setUseHypotheticalInternal] = useState(false);
  const [internalOverride, setInternalOverride] = useState<number | null>(null);

  const subject = results.find((r) => r.id === selectedId) ?? results[0];
  const userSub = state.subjects[subject.id];
  const isGradeBased = !subject.isTheory;

  const actualInternal =
    subject.internalObtained ?? subject.internalEnteredSoFar;
  const effectiveInternal =
    useHypotheticalInternal && internalOverride !== null
      ? Math.min(subject.internalMax, Math.max(0, internalOverride))
      : actualInternal;

  const isInternalComplete =
    (useHypotheticalInternal && internalOverride !== null) ||
    subject.internalStatus === 'complete';

  const currentTargetFinal = userSub?.targetFinalMarks ?? 75;

  let resolvedTarget: { targetFinalMarks: number | null; note?: string } = {
    targetFinalMarks: currentTargetFinal,
  };
  if (subject.isTheory) {
    if (criteriaMode === 'final-marks') {
      resolvedTarget = resolveTargetFinalMarks({
        mode: 'final-marks',
        value: currentTargetFinal,
        finalMax: subject.finalMax ?? 100,
        boundaries: state.gradingSettings.boundaries,
      });
    } else if (criteriaMode === 'percentage') {
      resolvedTarget = resolveTargetFinalMarks({
        mode: 'percentage',
        value: customPct,
        finalMax: subject.finalMax ?? 100,
        boundaries: state.gradingSettings.boundaries,
      });
    } else if (criteriaMode === 'grade') {
      resolvedTarget = resolveTargetFinalMarks({
        mode: 'grade',
        value: targetGrade,
        finalMax: subject.finalMax ?? 100,
        boundaries: state.gradingSettings.boundaries,
      });
    } else if (criteriaMode === 'grade-point') {
      resolvedTarget = resolveTargetFinalMarks({
        mode: 'grade-point',
        value: targetGP,
        finalMax: subject.finalMax ?? 100,
        boundaries: state.gradingSettings.boundaries,
      });
    } else {
      resolvedTarget = resolveTargetFinalMarks({
        mode: 'sgpa',
        value: targetSGPAInput,
        finalMax: subject.finalMax ?? 100,
        boundaries: state.gradingSettings.boundaries,
        subjectResult: subject,
        allResults: results,
      });
    }
  }

  const prediction =
    subject.isTheory &&
    resolvedTarget.targetFinalMarks !== null &&
    subject.externalRawMax &&
    subject.externalWeightedMax
      ? predictESTForSubject({
          subjectId: subject.id,
          subjectName: subject.name,
          internalMarks: effectiveInternal,
          internalMax: subject.internalMax,
          externalRawMax: subject.externalRawMax,
          externalWeightedMax: subject.externalWeightedMax,
          targetFinalMarks: resolvedTarget.targetFinalMarks,
          gradingSettings: state.gradingSettings,
          isInternalComplete,
        })
      : null;

  const theorySubjects = results.filter((r) => r.isTheory);

  return (
    <div className="space-y-5">
      <div>
        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-cyan-600 dark:text-cyan-400">
          Unified 50/50 Formula · (Target − Internal) × 60 / 50
        </span>
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          EST Target Marks Predictor
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Calculate exact raw marks out of 60 needed in End-Semester Theory (EST) across all
          seven theory subjects, including Business Economics.
        </p>
      </div>

      {/* Subject Selector Pills */}
      <div className="flex flex-wrap gap-2">
        {results.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => {
              setSelectedId(r.id);
              setInternalOverride(null);
            }}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-all cursor-pointer',
              selectedId === r.id
                ? 'border-cyan-600 bg-gradient-to-r from-cyan-600 to-indigo-600 text-white shadow-sm'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/12 dark:bg-[#0c0c0f] dark:text-zinc-200 dark:hover:bg-[#16161b]'
            )}
          >
            <span className="font-mono opacity-75">{r.serialNo}.</span>
            <span>{r.shortName}</span>
          </button>
        ))}
      </div>

      {isGradeBased ? (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <CardTitle>{subject.name}</CardTitle>
              <AssessmentTypeBadge assessmentType={subject.assessmentType} />
            </div>
            <CardDescription>
              GP and UC use target grade selection instead of unsupported EST predictions.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-xl border border-sky-200 bg-sky-50/70 p-3.5 text-xs text-sky-950 dark:border-cyan-500/25 dark:bg-cyan-500/10 dark:text-cyan-200">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Select your target grade for <strong>{subject.name}</strong> (1 Credit) to update
                its grade points and SGPA credit point contribution.
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Target Grade for {subject.shortName}
                </label>
                <select
                  value={userSub?.gradeBased?.directGrade ?? ''}
                  onChange={(e) =>
                    updateGradeBased(subject.id, {
                      mode: 'direct-grade',
                      directGrade: e.target.value
                        ? (e.target.value as GradeLetter)
                        : null,
                    })
                  }
                  className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium dark:border-white/12 dark:bg-black dark:text-zinc-100"
                >
                  <option value="">Select Target Grade</option>
                  {CU_GRADING_SCHEME.map((g) => (
                    <option key={g.grade} value={g.grade}>
                      {g.grade} — {g.performance} ({g.gradePoint.toFixed(2)} GP)
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-xl border border-slate-200 p-3 dark:border-white/10">
                <span className="text-xs text-slate-500">Expected Grade Points</span>
                <div className="tabular-nums font-mono font-display mt-1 text-xl font-bold">
                  {subject.gradePoint !== null ? subject.gradePoint.toFixed(2) : '—'}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 p-3 dark:border-white/10">
                <span className="text-xs text-slate-500">SGPA Credit Points</span>
                <div className="tabular-nums font-mono font-display mt-1 text-xl font-bold text-cyan-600 dark:text-cyan-400">
                  {subject.creditPoints !== null ? subject.creditPoints.toFixed(2) : '—'}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Controls Panel */}
          <Card className="lg:col-span-6">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>{subject.name}</CardTitle>
                <AssessmentTypeBadge assessmentType={subject.assessmentType} />
              </div>
              <CardDescription>
                Required EST Raw Marks = (Target Final − Obtained Internal) × 60 / 50 (rounded
                upwards).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-3.5 dark:border-white/[0.08] dark:bg-[#111115]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-medium text-slate-500">
                      Current Internal Marks
                    </span>
                    <div className="tabular-nums font-mono font-display mt-0.5 text-lg font-bold text-slate-900 dark:text-white">
                      {effectiveInternal.toFixed(2)} / {subject.internalMax}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setUseHypotheticalInternal((v) => !v);
                      if (useHypotheticalInternal) setInternalOverride(null);
                    }}
                    className="text-xs font-semibold text-cyan-700 hover:underline cursor-pointer dark:text-cyan-400"
                  >
                    {useHypotheticalInternal ? 'Use saved internal' : 'Test custom internal'}
                  </button>
                </div>
                {useHypotheticalInternal ? (
                  <div className="mt-3">
                    <NumericInput
                      label={`Hypothetical Internal (0–${subject.internalMax})`}
                      value={internalOverride}
                      min={0}
                      max={subject.internalMax}
                      step={0.5}
                      placeholder={actualInternal.toFixed(2)}
                      suffix={`/ ${subject.internalMax}`}
                      onChange={setInternalOverride}
                    />
                  </div>
                ) : null}
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Choose Target Criteria
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'final-marks', label: 'Final Marks' },
                      { id: 'percentage', label: 'Percentage %' },
                      { id: 'grade', label: 'Desired Grade' },
                      { id: 'grade-point', label: 'Grade Point' },
                      { id: 'sgpa', label: 'Overall SGPA' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setCriteriaMode(m.id)}
                      className={cn(
                        'rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                        criteriaMode === m.id
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/12 dark:bg-[#0c0c0f] dark:text-zinc-200 dark:hover:bg-[#16161b]'
                      )}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {criteriaMode === 'final-marks' ? (
                <div className="space-y-2.5">
                  <span className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                    Quick Target Marks (out of {subject.finalMax})
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_MARK_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => updateTargetFinalMarks(subject.id, preset)}
                        className={cn(
                          'rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold transition-colors cursor-pointer',
                          currentTargetFinal === preset
                            ? 'border-cyan-600 bg-cyan-600 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/12 dark:bg-[#0c0c0f] dark:text-zinc-200 dark:hover:bg-[#16161b]'
                        )}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                  <NumericInput
                    label="Custom Target Final Marks"
                    value={currentTargetFinal}
                    min={0}
                    max={subject.finalMax ?? 100}
                    step={0.5}
                    suffix={`/ ${subject.finalMax}`}
                    onChange={(v) => updateTargetFinalMarks(subject.id, v)}
                  />
                </div>
              ) : null}

              {criteriaMode === 'percentage' ? (
                <NumericInput
                  label="Desired Final Percentage (%)"
                  value={customPct}
                  min={0}
                  max={100}
                  step={1}
                  suffix="%"
                  onChange={(v) => setCustomPct(v ?? 75)}
                />
              ) : null}

              {criteriaMode === 'grade' ? (
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Desired Grade (from Active Grading Boundaries)
                  </label>
                  <select
                    value={targetGrade}
                    onChange={(e) => setTargetGrade(e.target.value as AutoAssignableGrade)}
                    className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium dark:border-white/12 dark:bg-black dark:text-zinc-100"
                  >
                    {PASSING_GRADES.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              {criteriaMode === 'grade-point' ? (
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Desired Grade Point
                  </label>
                  <select
                    value={targetGP}
                    onChange={(e) => setTargetGP(Number(e.target.value))}
                    className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium dark:border-white/12 dark:bg-black dark:text-zinc-100"
                  >
                    {[10, 9, 8, 7, 6, 5, 4].map((gp) => (
                      <option key={gp} value={gp}>
                        {gp.toFixed(2)} Grade Points
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              {criteriaMode === 'sgpa' ? (
                <NumericInput
                  label="Desired Overall SGPA (keeping other 8 subjects fixed)"
                  value={targetSGPAInput}
                  min={0}
                  max={10}
                  step={0.1}
                  onChange={(v) => setTargetSGPAInput(v ?? 8.5)}
                />
              ) : null}

              {resolvedTarget.note ? (
                <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-[#111115] dark:text-zinc-300">
                  {resolvedTarget.note}
                </p>
              ) : null}
            </CardContent>
          </Card>

          {/* Prediction Result Card */}
          <Card className="lg:col-span-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
                EST Requirement Breakdown
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {prediction ? (
                <>
                  {prediction.isProvisionalDueToPendingInternal ? (
                    <div className="flex items-start gap-2 rounded-xl border border-amber-300/70 bg-amber-50 p-3 text-xs font-medium text-amber-900 dark:border-amber-400/30 dark:bg-amber-500/10 dark:text-amber-200">
                      <Info className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>
                        <strong>Provisional Prediction:</strong> Some internal assessments for this
                        subject are still pending, so the calculation uses entered marks so far.
                      </span>
                    </div>
                  ) : null}

                  {!prediction.feasible ? (
                    <div className="flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 p-3.5 text-xs font-semibold text-rose-700 dark:border-rose-500/35 dark:bg-rose-500/10 dark:text-rose-300">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{prediction.warningMessage}</span>
                    </div>
                  ) : prediction.successMessage ? (
                    <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-medium text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{prediction.successMessage}</span>
                    </div>
                  ) : null}

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-2xl border border-cyan-500/30 bg-cyan-50/50 p-4 dark:bg-cyan-500/10">
                      <span className="text-xs font-medium text-cyan-900 dark:text-cyan-200">
                        Required EST Marks out of 60
                      </span>
                      <div className="tabular-nums font-mono font-display mt-1 text-3xl font-extrabold text-cyan-700 dark:text-cyan-300">
                        {prediction.feasible
                          ? `${prediction.requiredESTRawCeil} / ${prediction.externalRawMax}`
                          : 'Not Achievable'}
                      </div>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        Exact:{' '}
                        {Math.max(0, prediction.exactRequiredESTRaw).toFixed(2)} /{' '}
                        {prediction.externalRawMax}
                      </span>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-white/[0.08] dark:bg-[#111115]">
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        Required EST Percentage
                      </span>
                      <div className="tabular-nums font-mono font-display mt-1 text-3xl font-extrabold text-slate-900 dark:text-white">
                        {prediction.requiredESTPercentage.toFixed(2)}%
                      </div>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        Target Feasibility:{' '}
                        <strong
                          className={
                            prediction.feasible
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }
                        >
                          {prediction.feasible ? 'Feasible' : 'Exceeds 60'}
                        </strong>
                      </span>
                    </div>

                    <div className="rounded-xl border border-slate-200 p-3 dark:border-white/10">
                      <span className="text-xs text-slate-500">Expected Final Marks</span>
                      <div className="tabular-nums font-mono font-display mt-0.5 text-xl font-bold">
                        {prediction.expectedFinalMarks !== null
                          ? `${prediction.expectedFinalMarks.toFixed(2)} / ${prediction.finalMax}`
                          : 'N/A'}
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 p-3 dark:border-white/10">
                      <span className="text-xs text-slate-500">Expected Grade &amp; GP</span>
                      <div className="mt-1 flex items-center gap-2">
                        <GradeBadge grade={prediction.expectedGrade} />
                        <span className="tabular-nums font-mono text-sm font-bold">
                          {prediction.expectedGradePoint !== null
                            ? `${prediction.expectedGradePoint.toFixed(2)} GP`
                            : '—'}
                        </span>
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 p-3 sm:col-span-2 dark:border-white/10">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500">
                          Maximum Achievable Final Marks (with {effectiveInternal.toFixed(2)}/
                          {subject.internalMax} internal)
                        </span>
                        <strong className="tabular-nums font-mono text-sm text-slate-900 dark:text-white">
                          {prediction.maxAchievableFinal.toFixed(2)} / {prediction.finalMax}
                        </strong>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-xs text-slate-500">
                  Adjust target criteria on the left to compute required EST marks.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Quick Matrix Across All 7 Theory Subjects */}
      <Card>
        <CardHeader>
          <CardTitle>All 7 Theory Subjects — EST Requirement Matrix</CardTitle>
          <CardDescription>
            Minimum required EST raw marks (out of 60) based on current internal marks across
            standard target scores.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead>
              <tr className="border-y border-slate-100 bg-slate-50/90 font-semibold uppercase tracking-wider text-slate-500 dark:border-white/[0.08] dark:bg-[#0e0e11] dark:text-zinc-400">
                <th className="px-5 py-3">Subject</th>
                <th className="px-3 py-3 text-right">Current Internal</th>
                <th className="px-3 py-3 text-right">Max Possible</th>
                {[50, 60, 70, 75, 80, 90].map((t) => (
                  <th key={t} className="px-3 py-3 text-center">
                    Target {t}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {theorySubjects.map((s) => {
                const curInt = s.internalObtained ?? s.internalEnteredSoFar;
                const maxPos = curInt + (s.externalWeightedMax ?? 50);
                return (
                  <tr key={s.id} className="hover:bg-slate-50/50 dark:hover:bg-white/5">
                    <td className="px-5 py-2.5 font-medium text-slate-900 dark:text-white">
                      {s.shortName}
                    </td>
                    <td className="tabular-nums font-mono px-3 py-2.5 text-right text-slate-600 dark:text-slate-300">
                      {curInt.toFixed(2)}/{s.internalMax}
                    </td>
                    <td className="tabular-nums font-mono px-3 py-2.5 text-right font-semibold text-slate-800 dark:text-slate-200">
                      {maxPos.toFixed(2)}
                    </td>
                    {[50, 60, 70, 75, 80, 90].map((target) => {
                      const p = predictESTForSubject({
                        subjectId: s.id,
                        subjectName: s.name,
                        internalMarks: curInt,
                        internalMax: s.internalMax,
                        externalRawMax: s.externalRawMax ?? 60,
                        externalWeightedMax: s.externalWeightedMax ?? 50,
                        targetFinalMarks: target,
                        gradingSettings: state.gradingSettings,
                      });
                      return (
                        <td key={target} className="tabular-nums font-mono px-3 py-2.5 text-center">
                          {p.feasible ? (
                            <span
                              className={cn(
                                'inline-block rounded-md px-2 py-0.5 font-semibold',
                                p.alreadyAchieved
                                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                                  : 'bg-slate-100 text-slate-800 dark:bg-white/10 dark:text-slate-200'
                              )}
                            >
                              {p.requiredESTRawCeil}/{p.externalRawMax}
                            </span>
                          ) : (
                            <span className="text-[11px] font-medium text-rose-500">N/A</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
};
