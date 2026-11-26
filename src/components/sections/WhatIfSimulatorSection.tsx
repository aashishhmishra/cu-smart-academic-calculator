import React, { useMemo, useState } from 'react';
import { RefreshCw, Sliders, Sparkles, TrendingUp } from 'lucide-react';
import { CU_GRADING_SCHEME, GRADE_MAP, PASSING_GRADES } from '@/config/grading';
import { SUBJECT_DEFINITIONS } from '@/config/subjects';
import { useCalculator } from '@/context/CalculatorContext';
import { estimateGradeFromPercentage } from '@/engine/grading';
import { calculateSGPAFromPairs } from '@/engine/sgpa';
import { AssessmentTypeBadge, GradeBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { NumericInput } from '@/components/ui/NumericInput';
import { cn } from '@/lib/utils';
import type { GradeLetter } from '@/types/academic';

interface SimState {
  internals: Record<string, number>;
  ests: Record<string, number>;
  gpGrade: GradeLetter;
  ucGrade: GradeLetter;
}

const SCENARIO_PRESETS = {
  best: { internalPct: 100, estMarks: 60, gpGrade: 'A+' as GradeLetter, ucGrade: 'A+' as GradeLetter },
  expected: { internalPct: 80, estMarks: 45, gpGrade: 'A' as GradeLetter, ucGrade: 'B+' as GradeLetter },
  worst: { internalPct: 50, estMarks: 24, gpGrade: 'D' as GradeLetter, ucGrade: 'D' as GradeLetter },
};

export const WhatIfSimulatorSection: React.FC = () => {
  const { state, results, summary } = useCalculator();

  const buildInitialFromActual = (): SimState => {
    const internals: Record<string, number> = {};
    const ests: Record<string, number> = {};
    for (const r of results) {
      if (r.isTheory) {
        internals[r.id] = Number((r.internalObtained ?? r.internalEnteredSoFar).toFixed(2));
        ests[r.id] = r.externalRawObtained ?? Math.round((r.externalRawMax ?? 60) * 0.75);
      }
    }
    const gpActual = results.find((r) => r.id === 'general-proficiency')?.activeGrade ?? 'A';
    const ucActual = results.find((r) => r.id === 'uc')?.activeGrade ?? 'A';
    return { internals, ests, gpGrade: gpActual, ucGrade: ucActual };
  };

  const [sim, setSim] = useState<SimState>(() => buildInitialFromActual());

  const applyScenario = (mode: 'best' | 'expected' | 'worst' | 'reset') => {
    if (mode === 'reset') {
      setSim(buildInitialFromActual());
      return;
    }
    const cfg = SCENARIO_PRESETS[mode];
    const nextEsts: Record<string, number> = {};
    const nextInternals: Record<string, number> = { ...sim.internals };

    for (const r of results) {
      if (!r.isTheory) continue;
      nextEsts[r.id] = Math.min(r.externalRawMax ?? 60, Math.max(0, cfg.estMarks));
      nextInternals[r.id] =
        r.internalStatus === 'complete'
          ? Number((r.internalObtained ?? r.internalEnteredSoFar).toFixed(2))
          : Number(((r.internalMax * cfg.internalPct) / 100).toFixed(2));
    }

    setSim({
      internals: nextInternals,
      ests: nextEsts,
      gpGrade: cfg.gpGrade,
      ucGrade: cfg.ucGrade,
    });
  };

  const simulatedRows = useMemo(() => {
    return results.map((r) => {
      const credits = r.credits ?? (r.isTheory ? 4 : 1);
      if (!r.isTheory) {
        const grade = r.id === 'general-proficiency' ? sim.gpGrade : sim.ucGrade;
        const gp = GRADE_MAP[grade].gradePoint;
        return {
          id: r.id,
          name: r.name,
          shortName: r.shortName,
          isTheory: false,
          credits,
          internal: null as number | null,
          internalMax: null as number | null,
          estRaw: null as number | null,
          estMax: null as number | null,
          finalMarks: null as number | null,
          finalMax: null as number | null,
          grade,
          gradePoint: gp,
          creditPoints: credits * gp,
        };
      }

      const internal = Math.min(r.internalMax, Math.max(0, sim.internals[r.id] ?? 0));
      const estRawMax = r.externalRawMax ?? 60;
      const estWeightedMax = r.externalWeightedMax ?? 50;
      const estRaw = Math.min(estRawMax, Math.max(0, sim.ests[r.id] ?? 0));
      const estWeighted = estRawMax > 0 ? (estRaw / estRawMax) * estWeightedMax : 0;
      const finalMax = r.finalMax ?? 100;
      const finalMarks = internal + estWeighted;
      const pct = finalMax > 0 ? (finalMarks / finalMax) * 100 : 0;
      const grade =
        estimateGradeFromPercentage(pct, {
          ...state.gradingSettings,
          useProvisionalBoundaries: true,
        }) ?? 'F';
      const gp = GRADE_MAP[grade].gradePoint;

      return {
        id: r.id,
        name: r.name,
        shortName: r.shortName,
        isTheory: true,
        credits,
        internal,
        internalMax: r.internalMax,
        estRaw,
        estMax: estRawMax,
        finalMarks,
        finalMax,
        grade,
        gradePoint: gp,
        creditPoints: credits * gp,
      };
    });
  }, [results, sim, state.gradingSettings]);

  const simSGPACalc = useMemo(
    () =>
      calculateSGPAFromPairs(
        simulatedRows.map((row) => ({
          credits: row.credits,
          gradePoint: row.gradePoint,
        }))
      ),
    [simulatedRows]
  );

  const simTheoryTotal = simulatedRows
    .filter((r) => r.isTheory)
    .reduce((sum, r) => sum + (r.finalMarks ?? 0), 0);
  const simTheoryMax = simulatedRows
    .filter((r) => r.isTheory)
    .reduce((sum, r) => sum + (r.finalMax ?? 100), 0);
  const simTheoryPct = simTheoryMax > 0 ? (simTheoryTotal / simTheoryMax) * 100 : 0;

  const simMaxSGPA = useMemo(() => {
    const pairs = simulatedRows.map((row) => {
      if (!row.isTheory) return { credits: row.credits, gradePoint: 10 };
      const maxFinal =
        (row.internal ?? 0) +
        (results.find((x) => x.id === row.id)?.externalWeightedMax ?? 50);
      const pct = (maxFinal / (row.finalMax ?? 100)) * 100;
      const g =
        estimateGradeFromPercentage(pct, {
          ...state.gradingSettings,
          useProvisionalBoundaries: true,
        }) ?? 'F';
      return { credits: row.credits, gradePoint: GRADE_MAP[g].gradePoint };
    });
    return calculateSGPAFromPairs(pairs).sgpa ?? 10;
  }, [simulatedRows, results, state.gradingSettings]);

  const theorySimCP = simulatedRows
    .filter((r) => r.isTheory)
    .reduce((sum, r) => sum + r.creditPoints, 0);
  const totalSimCredits = simSGPACalc.totalCredits;
  const gpCredits = results.find((r) => r.id === 'general-proficiency')?.credits ?? 1;
  const ucCredits = results.find((r) => r.id === 'uc')?.credits ?? 1;

  const actualCompareSGPA = summary.overallSGPA ?? summary.partialSGPA;
  const sgpaDelta =
    actualCompareSGPA !== null && simSGPACalc.sgpa !== null
      ? simSGPACalc.sgpa - actualCompareSGPA
      : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            What-If SGPA Simulator
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Test EST sliders (0–60), projected internals, and GP/UC grades without changing your
            saved actual marks.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => applyScenario('best')}>
            <Sparkles className="h-3.5 w-3.5 text-emerald-500" />
            Best-Case
          </Button>
          <Button variant="outline" size="sm" onClick={() => applyScenario('expected')}>
            Expected-Case
          </Button>
          <Button variant="outline" size="sm" onClick={() => applyScenario('worst')}>
            Worst-Case
          </Button>
          <Button variant="secondary" size="sm" onClick={() => applyScenario('reset')}>
            <RefreshCw className="h-3.5 w-3.5" />
            Reset
          </Button>
        </div>
      </div>

      {/* Actual vs Projected */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardContent className="p-4">
            <span className="text-xs text-slate-500">Actual Saved SGPA</span>
            <div className="tabular-nums font-mono font-display mt-1 text-2xl font-bold">
              {actualCompareSGPA !== null ? actualCompareSGPA.toFixed(2) : 'Pending'}
            </div>
          </CardContent>
        </Card>

        <Card className="border-cyan-500/30 bg-cyan-50/50 dark:bg-cyan-500/10">
          <CardContent className="p-4">
            <span className="text-xs font-medium text-cyan-900 dark:text-cyan-200">
              Projected SGPA
            </span>
            <div className="tabular-nums font-mono font-display mt-1 text-2xl font-extrabold text-cyan-700 dark:text-cyan-300">
              {simSGPACalc.sgpa !== null ? simSGPACalc.sgpa.toFixed(2) : '—'}
            </div>
            {sgpaDelta !== null ? (
              <span
                className={cn(
                  'font-mono text-[11px] font-semibold',
                  sgpaDelta >= 0 ? 'text-emerald-600' : 'text-rose-600'
                )}
              >
                {sgpaDelta >= 0 ? `+${sgpaDelta.toFixed(2)}` : sgpaDelta.toFixed(2)} vs Actual
              </span>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <span className="text-xs text-slate-500">Projected Percentage</span>
            <div className="tabular-nums font-mono font-display mt-1 text-2xl font-bold">
              {simTheoryPct.toFixed(2)}%
            </div>
            <span className="font-mono text-[11px] text-slate-500">
              {simTheoryTotal.toFixed(1)} / {simTheoryMax}
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <span className="text-xs text-slate-500">Credit Points</span>
            <div className="tabular-nums font-mono font-display mt-1 text-2xl font-bold">
              {simSGPACalc.totalCreditPoints.toFixed(2)}
            </div>
            <span className="text-[11px] text-slate-500">{totalSimCredits} credits</span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <span className="text-xs text-slate-500">Max Achievable</span>
            <div className="tabular-nums font-mono font-display mt-1 text-2xl font-bold text-violet-600 dark:text-violet-400">
              {simMaxSGPA.toFixed(2)}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
            Theory EST Sliders (0–60) &amp; Projected Internals (/50)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3.5">
          {simulatedRows
            .filter((r) => r.isTheory)
            .map((row) => {
              const def = SUBJECT_DEFINITIONS.find((s) => s.id === row.id)!;
              return (
                <div
                  key={row.id}
                  className="grid gap-4 rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5 md:grid-cols-12 md:items-center dark:border-white/[0.08] dark:bg-[#111115]"
                >
                  <div className="md:col-span-3">
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                      {def.name}
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-500">
                      <span>{row.credits} Cr</span>
                      <AssessmentTypeBadge assessmentType={def.assessmentType} />
                    </div>
                  </div>

                  <div className="md:col-span-2">
                    <NumericInput
                      label={`Int (/${row.internalMax})`}
                      value={row.internal}
                      min={0}
                      max={row.internalMax ?? 50}
                      step={0.5}
                      hideSpinners
                      inputClassName="h-8.5 text-xs"
                      onChange={(val) =>
                        setSim((prev) => ({
                          ...prev,
                          internals: { ...prev.internals, [row.id]: val ?? 0 },
                        }))
                      }
                    />
                  </div>

                  <div className="md:col-span-4">
                    <div className="mb-1 flex justify-between text-xs font-medium">
                      <span className="text-slate-600 dark:text-slate-300">EST</span>
                      <span className="tabular-nums font-mono font-bold text-cyan-600 dark:text-cyan-400">
                        {row.estRaw} / {row.estMax}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={row.estMax ?? 60}
                      step={1}
                      value={row.estRaw ?? 0}
                      onChange={(e) =>
                        setSim((prev) => ({
                          ...prev,
                          ests: { ...prev.ests, [row.id]: Number(e.target.value) },
                        }))
                      }
                      className="h-2 w-full cursor-pointer accent-cyan-600"
                    />
                  </div>

                  <div className="md:col-span-3 flex items-center justify-between gap-2 md:justify-end">
                    <div className="text-right">
                      <div className="tabular-nums font-mono text-sm font-bold text-slate-900 dark:text-white">
                        {row.finalMarks?.toFixed(2)} / {row.finalMax}
                      </div>
                      <div className="tabular-nums font-mono text-[11px] text-slate-500">
                        {row.creditPoints.toFixed(2)} Cr.Pts
                      </div>
                    </div>
                    <GradeBadge grade={row.grade} />
                  </div>
                </div>
              );
            })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-sky-600 dark:text-cyan-400" />
            GP &amp; UC Impact Simulator (1 Credit Each)
          </CardTitle>
          <CardDescription>
            Click any cell in the matrix to preview how GP and UC grades shift your SGPA.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Expected General Proficiency (GP) Grade
              </label>
              <select
                value={sim.gpGrade}
                onChange={(e) =>
                  setSim((prev) => ({ ...prev, gpGrade: e.target.value as GradeLetter }))
                }
                className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium dark:border-white/12 dark:bg-black dark:text-zinc-100"
              >
                {CU_GRADING_SCHEME.map((g) => (
                  <option key={g.grade} value={g.grade}>
                    {g.grade} — {g.performance} ({g.gradePoint.toFixed(2)} GP)
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Expected UC Grade
              </label>
              <select
                value={sim.ucGrade}
                onChange={(e) =>
                  setSim((prev) => ({ ...prev, ucGrade: e.target.value as GradeLetter }))
                }
                className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium dark:border-white/12 dark:bg-black dark:text-zinc-100"
              >
                {CU_GRADING_SCHEME.map((g) => (
                  <option key={g.grade} value={g.grade}>
                    {g.grade} — {g.performance} ({g.gradePoint.toFixed(2)} GP)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-white/10">
            <table className="w-full min-w-[560px] text-center text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600 dark:border-white/[0.08] dark:bg-[#0e0e11] dark:text-zinc-300">
                  <th className="px-3 py-2 text-left">GP ↓ / UC →</th>
                  {PASSING_GRADES.map((ucG) => (
                    <th key={ucG} className="px-2 py-2">
                      UC: {ucG}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {PASSING_GRADES.map((gpG) => (
                  <tr key={gpG}>
                    <td className="bg-slate-50/70 px-3 py-2 text-left font-semibold text-slate-700 dark:bg-[#0e0e11] dark:text-zinc-200">
                      GP: {gpG}
                    </td>
                    {PASSING_GRADES.map((ucG) => {
                      const cellCP =
                        theorySimCP +
                        gpCredits * GRADE_MAP[gpG].gradePoint +
                        ucCredits * GRADE_MAP[ucG].gradePoint;
                      const cellSGPA =
                        totalSimCredits > 0 ? cellCP / totalSimCredits : 0;
                      const isCurrent = sim.gpGrade === gpG && sim.ucGrade === ucG;
                      return (
                        <td
                          key={ucG}
                          onClick={() =>
                            setSim((prev) => ({
                              ...prev,
                              gpGrade: gpG,
                              ucGrade: ucG,
                            }))
                          }
                          className={cn(
                            'tabular-nums font-mono px-2 py-2 cursor-pointer transition-colors',
                            isCurrent
                              ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 font-bold text-white'
                              : 'hover:bg-cyan-50 dark:hover:bg-cyan-950/40'
                          )}
                        >
                          {cellSGPA.toFixed(2)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
