import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { CU_GRADING_SCHEME, GRADE_MAP } from '@/config/grading';
import { SUBJECT_DEFINITIONS } from '@/config/subjects';
import { useCalculator } from '@/context/CalculatorContext';
import { resolveTheoryConfig } from '@/engine/subjects';
import { formatNumber, validateSubComponentsTotal } from '@/engine/validation';
import {
  AssessmentTypeBadge,
  GradeBadge,
  ResultStatusBadge,
} from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { CircularSGPA } from '@/components/ui/CircularSGPA';
import { NumericInput } from '@/components/ui/NumericInput';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { cn } from '@/lib/utils';
import type { GradeLetter, SubjectCalculationResult } from '@/types/academic';

const COMPONENT_CODES: Record<string, string> = {
  surpriseTest: 'ST',
  attendance: 'ATT',
  mst1: 'MST-1',
  mst2: 'MST-2',
  project: 'PBL',
  assignment: 'ASSIGN',
};

interface SubjectCardProps {
  result: SubjectCalculationResult;
  expanded: boolean;
  onToggleExpand: () => void;
  internalOnly?: boolean;
  alwaysExpanded?: boolean;
}

export const SubjectCard: React.FC<SubjectCardProps> = ({
  result,
  expanded,
  onToggleExpand,
  internalOnly = false,
  alwaysExpanded = false,
}) => {
  const {
    state,
    updateSubjectCredits,
    updateManualGrade,
    updateTheory,
    updateGradeBased,
    resetSubject,
  } = useCalculator();

  const userSub = state.subjects[result.id];
  const def = SUBJECT_DEFINITIONS.find((s) => s.id === result.id)!;

  const theoryCfg = result.isTheory
    ? resolveTheoryConfig(state.theoryConfig, userSub?.theoryConfigOverride)
    : null;

  const handleTheorySubChange = (
    kind: 'project' | 'assignment',
    index: number,
    field: 'name' | 'rawMax' | 'obtained',
    value: string | number | null
  ) => {
    const theory = userSub?.theory;
    if (!theory) return;
    const listKey =
      kind === 'project' ? 'projectSubComponents' : 'assignmentSubComponents';
    const nextList = theory[listKey].map((item, idx) =>
      idx === index ? { ...item, [field]: value } : item
    );
    updateTheory(result.id, { [listKey]: nextList });
  };

  const handleAddTheorySub = (kind: 'project' | 'assignment') => {
    const theory = userSub?.theory;
    if (!theory) return;
    const listKey =
      kind === 'project' ? 'projectSubComponents' : 'assignmentSubComponents';
    const nextList = [
      ...theory[listKey],
      {
        id: `${kind}-${Date.now()}`,
        name: `${kind === 'project' ? 'Part' : 'Task'} ${theory[listKey].length + 1}`,
        rawMax: 5,
        obtained: null,
      },
    ];
    updateTheory(result.id, { [listKey]: nextList });
  };

  const handleRemoveTheorySub = (kind: 'project' | 'assignment', index: number) => {
    const theory = userSub?.theory;
    if (!theory) return;
    const listKey =
      kind === 'project' ? 'projectSubComponents' : 'assignmentSubComponents';
    if (theory[listKey].length <= 1) return;
    const nextList = theory[listKey].filter((_, idx) => idx !== index);
    updateTheory(result.id, { [listKey]: nextList });
  };

  const projectSplitValidation =
    result.isTheory && userSub?.theory?.projectMode === 'split' && theoryCfg
      ? validateSubComponentsTotal(
          userSub.theory.projectSubComponents,
          theoryCfg.projectRawMax,
          'Project'
        )
      : { valid: true };

  const assignmentSplitValidation =
    result.isTheory && userSub?.theory?.assignmentMode === 'split' && theoryCfg
      ? validateSubComponentsTotal(
          userSub.theory.assignmentSubComponents,
          theoryCfg.assignmentRawMax,
          'Assignment'
        )
      : { valid: true };

  const renderSplitEditor = (kind: 'project' | 'assignment') => {
    if (!userSub?.theory) return null;
    const isProject = kind === 'project';
    const subList = isProject
      ? userSub.theory.projectSubComponents
      : userSub.theory.assignmentSubComponents;
    const validation = isProject ? projectSplitValidation : assignmentSplitValidation;
    const expectedMax = isProject
      ? theoryCfg?.projectRawMax ?? 30
      : theoryCfg?.assignmentRawMax ?? 30;

    return (
      <div className="mt-3 space-y-2 border-t border-slate-200/70 pt-3 dark:border-white/10">
        <div className="grid grid-cols-12 gap-2 px-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          <span className="col-span-5">Part</span>
          <span className="col-span-3">Max</span>
          <span className="col-span-3">Score</span>
          <span className="col-span-1" />
        </div>
        {subList.map((sub, idx) => (
          <div key={sub.id} className="grid grid-cols-12 items-center gap-2">
            <input
              type="text"
              value={sub.name}
              onChange={(e) =>
                handleTheorySubChange(kind, idx, 'name', e.target.value)
              }
              className="col-span-5 h-8.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800 focus:border-cyan-500 focus:outline-none dark:border-white/12 dark:bg-black dark:text-zinc-100"
            />
            <div className="col-span-3">
              <NumericInput
                value={sub.rawMax}
                min={1}
                max={30}
                step={1}
                allowZero={false}
                hideSpinners
                ariaLabel="Max marks"
                inputClassName="h-8.5 px-2.5 text-xs"
                onChange={(val) =>
                  handleTheorySubChange(kind, idx, 'rawMax', val ?? 1)
                }
              />
            </div>
            <div className="col-span-3">
              <NumericInput
                value={sub.obtained}
                min={0}
                max={sub.rawMax}
                step={0.5}
                hideSpinners
                ariaLabel="Obtained marks"
                placeholder="Mark"
                inputClassName="h-8.5 px-2.5 text-xs"
                onChange={(val) =>
                  handleTheorySubChange(kind, idx, 'obtained', val)
                }
              />
            </div>
            <button
              type="button"
              aria-label="Remove sub-component"
              onClick={() => handleRemoveTheorySub(kind, idx)}
              className="col-span-1 flex h-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer dark:hover:bg-rose-950/40"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() => handleAddTheorySub(kind)}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-700 hover:text-cyan-600 cursor-pointer dark:text-cyan-400"
          >
            <Plus className="h-3 w-3" /> Add part
          </button>
          {!validation.valid ? (
            <span className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
              {validation.error}
            </span>
          ) : (
            <span className="font-mono text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              Sum: {expectedMax} ✓
            </span>
          )}
        </div>
      </div>
    );
  };

  const ringScore = internalOnly ? result.internalEnteredSoFar : result.finalMarks;
  const ringMax = internalOnly ? result.internalMax : result.finalMax ?? 100;

  return (
    <Card
      className={cn(
        'overflow-hidden transition-all duration-200',
        expanded
          ? 'border-cyan-500/35 ring-1 ring-cyan-500/20 dark:border-cyan-500/35 dark:ring-cyan-400/20'
          : 'hover:border-slate-300 dark:hover:border-white/20'
      )}
    >
      {/* Header Strip (shown in list/expandable mode) */}
      {!alwaysExpanded ? (
        <div
          role="button"
          tabIndex={0}
          onClick={onToggleExpand}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onToggleExpand();
            }
          }}
          className="flex flex-col gap-3 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between cursor-pointer select-none"
        >
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/15 via-indigo-500/15 to-violet-500/15 font-mono text-xs font-bold text-indigo-700 ring-1 ring-indigo-500/20 dark:text-cyan-300 dark:ring-cyan-400/25">
              {String(result.serialNo).padStart(2, '0')}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="font-display truncate text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  {result.name}
                </h4>
                <AssessmentTypeBadge assessmentType={result.assessmentType} />
                {result.credits !== null ? (
                  <span className="inline-flex items-center rounded-full border border-slate-200/80 bg-slate-100/90 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
                    {result.credits} Cr
                  </span>
                ) : (
                  <span className="inline-flex items-center rounded-full border border-amber-300/60 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:border-amber-400/25 dark:bg-amber-400/10 dark:text-amber-300">
                    Credits Pending
                  </span>
                )}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                {result.isTheory ? (
                  <>
                    <span>
                      Internal:{' '}
                      <strong className="tabular-nums font-mono text-slate-800 dark:text-slate-200">
                        {result.internalStatus === 'empty'
                          ? `Pending / ${result.internalMax}`
                          : `${result.internalEnteredSoFar.toFixed(2)} / ${result.internalMax}`}
                      </strong>
                    </span>
                    {!internalOnly ? (
                      <>
                        <span>
                          EST:{' '}
                          <strong className="tabular-nums font-mono text-slate-800 dark:text-slate-200">
                            {result.externalWeightedObtained !== null
                              ? `${result.externalWeightedObtained.toFixed(2)} / ${result.externalWeightedMax}`
                              : `Pending / ${result.externalWeightedMax}`}
                          </strong>
                        </span>
                        <span>
                          Final:{' '}
                          <strong className="tabular-nums font-mono text-slate-900 dark:text-white">
                            {result.finalMarks !== null
                              ? `${result.finalMarks.toFixed(2)} / ${result.finalMax}`
                              : 'Pending'}
                          </strong>
                        </span>
                      </>
                    ) : null}
                  </>
                ) : (
                  <span>
                    {result.gradeDefinition
                      ? `Performance: ${result.gradeDefinition.performance}`
                      : 'Select obtained or expected grade'}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 lg:justify-end">
            <div className="flex items-center gap-3">
              {!internalOnly ? (
                <>
                  <GradeBadge grade={result.activeGrade} source={result.gradeSource} />
                  <div className="text-right font-mono">
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                      {result.gradePoint !== null
                        ? `${result.gradePoint.toFixed(2)} GP`
                        : '— GP'}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {result.creditPoints !== null
                        ? `${result.creditPoints.toFixed(2)} Cr.Pts`
                        : '— Cr.Pts'}
                    </div>
                  </div>
                </>
              ) : (
                <div className="w-28">
                  <div className="mb-1 flex justify-between text-[11px] font-semibold">
                    <span className="text-slate-500 dark:text-slate-400">Internal</span>
                    <span className="tabular-nums font-mono text-slate-800 dark:text-slate-200">
                      {result.internalMax > 0
                        ? `${((result.internalEnteredSoFar / result.internalMax) * 100).toFixed(0)}%`
                        : '0%'}
                    </span>
                  </div>
                  <ProgressBar
                    value={result.internalEnteredSoFar}
                    max={result.internalMax}
                  />
                </div>
              )}
            </div>

            <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200/80 bg-slate-50 text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
              {expanded ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </div>
          </div>
        </div>
      ) : null}

      {/* Expanded Clean 2-Column Studio */}
      {expanded ? (
        <div
          className={cn(
            'p-4 sm:p-6 dark:bg-black/60',
            !alwaysExpanded
              ? 'border-t border-slate-200/80 bg-slate-50/70 dark:border-white/[0.08]'
              : 'bg-slate-50/40'
          )}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Focused Subject Metadata Bar (Credits + Official Grade + Reset only) */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/85 bg-white/95 px-4 py-3.5 dark:border-white/[0.09] dark:bg-[#09090b]">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/15 to-indigo-500/15 font-mono text-xs font-bold text-indigo-700 ring-1 ring-indigo-500/20 dark:text-cyan-300 dark:ring-cyan-400/25">
                {String(result.serialNo).padStart(2, '0')}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="font-display truncate text-base font-bold text-slate-900 dark:text-white">
                    {result.name}
                  </h4>
                  <AssessmentTypeBadge assessmentType={result.assessmentType} />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {result.isTheory
                    ? '50 Internal + 50 Weighted EST = 100 Final'
                    : '1 Credit · Contributes directly to SGPA'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <div className="w-28">
                <NumericInput
                  label={def.creditsLockedByDefault ? 'Credits' : 'Credits'}
                  value={userSub?.credits ?? null}
                  min={0.5}
                  max={20}
                  step={0.5}
                  allowZero={false}
                  hideSpinners
                  placeholder="Set Cr"
                  inputClassName="h-8.5 text-xs text-center"
                  onChange={(val) => updateSubjectCredits(result.id, val)}
                />
              </div>

              {!internalOnly ? (
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Official Grade
                  </label>
                  <select
                    value={userSub?.manualGrade ?? ''}
                    onChange={(e) =>
                      updateManualGrade(
                        result.id,
                        e.target.value ? (e.target.value as GradeLetter) : null
                      )
                    }
                    className="h-8.5 rounded-xl border border-slate-200/90 bg-white px-2.5 text-xs font-semibold text-slate-800 focus:border-cyan-500 focus:outline-none dark:border-white/12 dark:bg-black dark:text-zinc-100"
                  >
                    <option value="">Auto ({result.isTheory ? 'Est.' : 'Direct'})</option>
                    {CU_GRADING_SCHEME.map((g) => (
                      <option key={g.grade} value={g.grade}>
                        {g.grade} ({g.gradePoint.toFixed(0)} GP)
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              <button
                type="button"
                onClick={() => resetSubject(result.id)}
                title="Reset subject marks"
                className="inline-flex h-8.5 items-center gap-1.5 rounded-xl border border-rose-500/20 bg-rose-500/10 px-3 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-500/20 cursor-pointer dark:text-rose-300"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            </div>
          </div>

          {result.hasValidationErrors ? (
            <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-rose-500/30 bg-rose-50 p-3.5 text-xs text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="space-y-0.5">
                {result.validationErrors.map((err, i) => (
                  <div key={i}>{err}</div>
                ))}
              </div>
            </div>
          ) : null}

          {result.isTheory ? (
            <div className="grid gap-6 lg:grid-cols-[1.55fr_0.95fr] items-start">
              {/* LEFT COLUMN: Clean 2-Column Assessment Tiles + EST */}
              <div className="space-y-4">
                <div className="rounded-2xl border border-slate-200/85 bg-white/95 p-4 sm:p-5 dark:border-white/[0.09] dark:bg-[#09090b]">
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-cyan-600 dark:text-cyan-400">
                      Internal Assessment
                    </span>
                    <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-0.5 font-mono text-xs font-bold text-cyan-700 dark:text-cyan-300">
                      {result.internalEnteredSoFar.toFixed(2)} / {result.internalMax} wt
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {result.components.map((comp) => {
                      const isProjectTile = comp.key === 'project';
                      const isAssignmentTile = comp.key === 'assignment';
                      const isSplitMode =
                        (isProjectTile && userSub?.theory?.projectMode === 'split') ||
                        (isAssignmentTile && userSub?.theory?.assignmentMode === 'split');
                      const populated = !comp.isPending;

                      return (
                        <div
                          key={comp.key}
                          className={cn(
                            'rounded-xl border p-3.5 transition-all',
                            isSplitMode ? 'sm:col-span-2' : '',
                            populated
                              ? 'border-indigo-400/50 bg-indigo-50/30 dark:border-cyan-500/40 dark:bg-[#111116]'
                              : 'border-slate-200/80 bg-slate-50/60 hover:bg-slate-100/70 dark:border-white/[0.07] dark:bg-[#111114]/80 dark:hover:bg-[#16161b]'
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="truncate text-xs font-bold text-slate-800 dark:text-slate-100">
                              {comp.label}
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {(isProjectTile || isAssignmentTile) && userSub?.theory ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateTheory(
                                      result.id,
                                      isProjectTile
                                        ? { projectMode: isSplitMode ? 'single' : 'split' }
                                        : { assignmentMode: isSplitMode ? 'single' : 'split' }
                                    )
                                  }
                                  className="text-[10px] font-semibold text-cyan-700 hover:underline cursor-pointer dark:text-cyan-400"
                                >
                                  {isSplitMode ? 'Single /30' : '+ Split parts'}
                                </button>
                              ) : null}
                              <span className="rounded border border-slate-200/90 bg-white px-1.5 py-0.5 font-mono text-[9px] font-semibold text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-400">
                                {COMPONENT_CODES[comp.key] ?? 'COMP'}
                              </span>
                            </div>
                          </div>

                          {isSplitMode ? (
                            renderSplitEditor(isProjectTile ? 'project' : 'assignment')
                          ) : (
                            <div className="mt-3 flex items-center gap-2">
                              <div className="flex-1">
                                <NumericInput
                                  value={comp.rawObtained}
                                  min={0}
                                  max={comp.rawMax}
                                  step={0.5}
                                  hideSpinners
                                  ariaLabel={comp.label}
                                  placeholder="Pending"
                                  inputClassName="h-9 text-center text-xs"
                                  onChange={(val) =>
                                    updateTheory(result.id, { [comp.key]: val })
                                  }
                                />
                              </div>
                              <span className="shrink-0 font-mono text-xs font-semibold text-slate-400 dark:text-slate-500">
                                / {formatNumber(comp.rawMax)}
                              </span>
                            </div>
                          )}

                          <div className="mt-3 flex items-center justify-between border-t border-slate-200/70 pt-2 text-[11px] dark:border-white/5">
                            <span className="text-slate-500 dark:text-slate-400">
                              Weighted
                            </span>
                            {comp.weightedObtained !== null ? (
                              <span className="font-mono font-bold text-cyan-700 dark:text-cyan-300">
                                {comp.weightedObtained.toFixed(2)} / {comp.weightedMax.toFixed(1)} wt
                              </span>
                            ) : (
                              <span className="font-mono font-medium text-amber-600 dark:text-amber-400">
                                Pending / {comp.weightedMax.toFixed(1)} wt
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* External Theory / EST Card */}
                {!internalOnly ? (
                  <div className="rounded-2xl border border-slate-200/85 bg-white/95 p-4 sm:p-5 dark:border-white/[0.09] dark:bg-[#09090b]">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-violet-600 dark:text-violet-400">
                        External Theory / EST
                      </span>
                      <span className="rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-0.5 font-mono text-xs font-bold text-violet-700 dark:text-violet-300">
                        {result.externalWeightedObtained !== null
                          ? `${result.externalWeightedObtained.toFixed(2)} / ${result.externalWeightedMax} wt`
                          : `Pending / ${result.externalWeightedMax} wt`}
                      </span>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-2 sm:w-60">
                        <div className="flex-1">
                          <NumericInput
                            value={result.externalRawObtained}
                            min={0}
                            max={result.externalRawMax ?? 60}
                            step={0.5}
                            hideSpinners
                            ariaLabel="External Theory / EST"
                            placeholder="Pending"
                            inputClassName="h-9.5 text-center text-sm"
                            onChange={(val) => updateTheory(result.id, { est: val })}
                          />
                        </div>
                        <span className="font-mono text-xs font-semibold text-slate-400">
                          / {result.externalRawMax}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        Weighted = (EST / {result.externalRawMax}) × {result.externalWeightedMax}
                      </span>
                    </div>
                  </div>
                ) : null}
              </div>

              {/* RIGHT COLUMN ASIDE */}
              <aside className="space-y-4 lg:sticky lg:top-20">
                <div className="relative overflow-hidden rounded-3xl border border-cyan-500/30 bg-gradient-to-br from-white via-cyan-50/40 to-indigo-50/50 p-5 shadow-[0_20px_55px_-22px_rgba(6,182,212,0.22)] dark:border-white/15 dark:bg-[#09090b] dark:from-[#101014] dark:via-[#09090b] dark:to-[#050507] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_24px_60px_-20px_rgba(0,0,0,0.95)]">
                  <div className="pointer-events-none absolute -top-14 -right-14 h-36 w-36 rounded-full bg-cyan-400/15 blur-3xl" />
                  <div className="relative flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-600 dark:text-cyan-400">
                      {internalOnly ? 'Internal Result' : 'Live Result'}
                    </span>
                    {!internalOnly ? (
                      <ResultStatusBadge status={result.resultStatus} />
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                        {result.internalStatus === 'complete' ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : null}
                        {result.internalStatus === 'complete'
                          ? 'Complete'
                          : result.internalStatus === 'partial'
                            ? 'Partial'
                            : 'Pending'}
                      </span>
                    )}
                  </div>

                  <div className="relative my-4 flex flex-col items-center">
                    <CircularSGPA
                      value={ringScore}
                      maxValue={ringMax}
                      size={134}
                      strokeWidth={10}
                      label={internalOnly ? 'Internal' : 'Final Score'}
                      unitLabel={`/ ${ringMax}`}
                      decimals={2}
                    />
                    {!internalOnly ? (
                      <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                        <GradeBadge
                          grade={result.activeGrade}
                          source={result.gradeSource}
                          showPerformance
                        />
                        {result.gradePoint !== null ? (
                          <span className="rounded-full border border-blue-500/30 bg-blue-500/10 px-2.5 py-0.5 font-mono text-[11px] font-bold text-blue-700 dark:text-blue-300">
                            {result.gradePoint.toFixed(2)} GP
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                  </div>

                  <div className="relative grid grid-cols-2 gap-2.5">
                    <div className="rounded-xl border border-slate-200/80 bg-white/80 p-2.5 dark:border-white/[0.07] dark:bg-[#111115]">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Internal /50
                      </span>
                      <div className="tabular-nums font-mono mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                        {result.internalEnteredSoFar.toFixed(2)}/{result.internalMax}
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200/80 bg-white/80 p-2.5 dark:border-white/[0.07] dark:bg-[#111115]">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        {internalOnly ? 'Remaining' : 'EST Weighted'}
                      </span>
                      <div className="tabular-nums font-mono mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                        {internalOnly
                          ? `${Math.max(0, result.internalMax - result.internalEnteredMaxSoFar).toFixed(2)}`
                          : result.externalWeightedObtained !== null
                            ? `${result.externalWeightedObtained.toFixed(2)}/${result.externalWeightedMax}`
                            : 'Pending'}
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200/80 bg-white/80 p-2.5 dark:border-white/[0.07] dark:bg-[#111115]">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        {internalOnly ? 'Attainment %' : 'Percentage'}
                      </span>
                      <div className="tabular-nums font-mono mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                        {internalOnly
                          ? `${result.internalMax > 0 ? ((result.internalEnteredSoFar / result.internalMax) * 100).toFixed(2) : '0.00'}%`
                          : result.percentage !== null
                            ? `${result.percentage.toFixed(2)}%`
                            : 'Pending'}
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200/80 bg-white/80 p-2.5 dark:border-white/[0.07] dark:bg-[#111115]">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Credit Points
                      </span>
                      <div className="tabular-nums font-mono mt-0.5 text-sm font-bold text-cyan-700 dark:text-cyan-300">
                        {result.creditPoints !== null
                          ? result.creditPoints.toFixed(2)
                          : 'Pending'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Assessment Contribution Breakdown */}
                <div className="rounded-2xl border border-slate-200/85 bg-white/95 p-4 dark:border-white/[0.09] dark:bg-[#09090b]">
                  <div className="mb-3 flex items-center justify-between">
                    <h6 className="font-display text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      Weightage Breakdown
                    </h6>
                    <span className="font-mono text-[10px] text-slate-400">wt</span>
                  </div>
                  <div className="max-h-[240px] space-y-2 overflow-y-auto pr-1">
                    {result.components.map((comp) => (
                      <div
                        key={comp.key}
                        className="rounded-lg bg-slate-50/80 p-2 dark:bg-[#111115]"
                      >
                        <div className="mb-1 flex items-center justify-between text-[11px]">
                          <span className="truncate pr-2 font-medium text-slate-700 dark:text-slate-200">
                            {comp.label}
                          </span>
                          <span className="shrink-0 font-mono font-semibold text-slate-900 dark:text-white">
                            {comp.weightedObtained !== null
                              ? `${comp.weightedObtained.toFixed(2)}/${comp.weightedMax}`
                              : `—/${comp.weightedMax}`}
                          </span>
                        </div>
                        <ProgressBar
                          value={comp.weightedObtained ?? 0}
                          max={comp.weightedMax}
                        />
                      </div>
                    ))}
                    {!internalOnly && result.externalWeightedMax ? (
                      <div className="rounded-lg bg-slate-50/80 p-2 dark:bg-[#111115]">
                        <div className="mb-1 flex items-center justify-between text-[11px]">
                          <span className="font-medium text-slate-700 dark:text-slate-200">
                            External Theory / EST
                          </span>
                          <span className="font-mono font-semibold text-slate-900 dark:text-white">
                            {result.externalWeightedObtained !== null
                              ? `${result.externalWeightedObtained.toFixed(2)}/${result.externalWeightedMax}`
                              : `—/${result.externalWeightedMax}`}
                          </span>
                        </div>
                        <ProgressBar
                          value={result.externalWeightedObtained ?? 0}
                          max={result.externalWeightedMax}
                          colorClass="from-violet-500 to-fuchsia-500"
                        />
                      </div>
                    ) : null}
                  </div>
                </div>
              </aside>
            </div>
          ) : (
            /* Grade-Based Studio (GP & UC) with 1-Click Grade Tiles */
            <div className="grid gap-6 lg:grid-cols-[1.55fr_0.95fr] items-start">
              <div className="rounded-2xl border border-slate-200/85 bg-white/95 p-4 sm:p-5 dark:border-white/[0.09] dark:bg-[#09090b]">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-cyan-600 dark:text-cyan-400">
                      Grade-Based Subject · {result.credits ?? 1} Credit
                    </span>
                    <h5 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      {userSub?.gradeBased?.mode === 'marks-based'
                        ? 'Marks-Based Grade Estimation'
                        : 'Select Obtained or Expected Grade'}
                    </h5>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateGradeBased(result.id, {
                        mode:
                          userSub?.gradeBased?.mode === 'marks-based'
                            ? 'direct-grade'
                            : 'marks-based',
                      })
                    }
                    className="text-xs font-semibold text-cyan-700 hover:underline cursor-pointer dark:text-cyan-400"
                  >
                    {userSub?.gradeBased?.mode === 'marks-based'
                      ? '← Switch to Direct Grade'
                      : 'Use marks instead →'}
                  </button>
                </div>

                {userSub?.gradeBased?.mode !== 'marks-based' ? (
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {CU_GRADING_SCHEME.map((g) => {
                      const selected = userSub?.gradeBased?.directGrade === g.grade;
                      return (
                        <button
                          key={g.grade}
                          type="button"
                          onClick={() =>
                            updateGradeBased(result.id, {
                              directGrade: selected ? null : g.grade,
                            })
                          }
                          className={cn(
                            'flex flex-col items-start rounded-xl border p-2.5 text-left transition-all cursor-pointer',
                            selected
                              ? 'border-cyan-500 bg-cyan-500/15 ring-1 ring-cyan-500/40 dark:border-cyan-400'
                              : 'border-slate-200/80 bg-slate-50/70 hover:bg-slate-100 dark:border-white/[0.07] dark:bg-[#111115] dark:hover:bg-[#17171d]'
                          )}
                        >
                          <div className="flex w-full items-center justify-between">
                            <span className="font-mono text-sm font-extrabold text-slate-900 dark:text-white">
                              {g.grade}
                            </span>
                            <span className="font-mono text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                              {g.gradePoint.toFixed(0)} GP
                            </span>
                          </div>
                          <span className="mt-0.5 truncate w-full text-[10px] text-slate-500 dark:text-slate-400">
                            {g.performance}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <NumericInput
                      label="Maximum Marks"
                      value={userSub?.gradeBased?.maxMarks ?? 100}
                      min={1}
                      max={1000}
                      step={5}
                      allowZero={false}
                      onChange={(val) =>
                        updateGradeBased(result.id, { maxMarks: val ?? 100 })
                      }
                    />
                    <NumericInput
                      label="Obtained Marks"
                      value={userSub?.gradeBased?.obtainedMarks ?? null}
                      min={0}
                      max={userSub?.gradeBased?.maxMarks ?? 100}
                      step={0.5}
                      placeholder="Pending"
                      suffix={`/ ${userSub?.gradeBased?.maxMarks ?? 100}`}
                      onChange={(val) =>
                        updateGradeBased(result.id, { obtainedMarks: val })
                      }
                    />
                  </div>
                )}

                <p className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
                  Excluded from the 700-mark theory percentage by default; contributes directly to
                  overall SGPA with {result.credits ?? 1} credit.
                </p>
              </div>

              <aside className="rounded-3xl border border-cyan-500/30 bg-gradient-to-br from-white via-sky-50/40 to-indigo-50/40 p-5 shadow-[0_20px_55px_-22px_rgba(6,182,212,0.2)] dark:border-white/15 dark:bg-[#09090b] dark:from-[#101014] dark:via-[#09090b] dark:to-[#050507] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_24px_60px_-20px_rgba(0,0,0,0.95)]">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-600 dark:text-cyan-400">
                    SGPA Contribution
                  </span>
                  <ResultStatusBadge status={result.resultStatus} />
                </div>

                <div className="my-4 flex flex-col items-center">
                  <CircularSGPA
                    value={result.gradePoint}
                    maxValue={10}
                    size={128}
                    strokeWidth={10}
                    label="Grade Pts"
                    unitLabel="/ 10.00"
                  />
                  <div className="mt-3">
                    <GradeBadge
                      grade={result.activeGrade}
                      source={result.gradeSource}
                      showPerformance
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-slate-200/80 bg-white/80 p-2.5 dark:border-white/[0.07] dark:bg-[#111115]">
                    <span className="text-[10px] uppercase text-slate-400">Credits</span>
                    <div className="font-mono text-sm font-bold">{result.credits ?? 1}</div>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 bg-white/80 p-2.5 dark:border-white/[0.07] dark:bg-[#111115]">
                    <span className="text-[10px] uppercase text-slate-400">Credit Points</span>
                    <div className="font-mono text-sm font-bold text-cyan-700 dark:text-cyan-300">
                      {result.creditPoints !== null ? result.creditPoints.toFixed(2) : 'Pending'}
                    </div>
                  </div>
                </div>
                {result.activeGrade && GRADE_MAP[result.activeGrade] ? (
                  <p className="mt-3 text-center font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    {result.credits ?? 1} × {result.gradePoint?.toFixed(2)} ={' '}
                    {result.creditPoints?.toFixed(2)} Cr.Pts
                  </p>
                ) : null}
              </aside>
            </div>
          )}
        </div>
      ) : null}
    </Card>
  );
};
