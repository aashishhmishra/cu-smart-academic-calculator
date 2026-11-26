import React from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Calculator,
  CheckCircle2,
  Clock,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useCalculator } from '@/context/CalculatorContext';
import { AssessmentTypeBadge, GradeBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { CircularSGPA } from '@/components/ui/CircularSGPA';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { cn } from '@/lib/utils';

export const OverviewDashboard: React.FC = () => {
  const {
    state,
    results,
    summary,
    setActiveSection,
    openSubjectInCalculator,
    loadExampleCredits,
    loadDemoDataset,
  } = useCalculator();

  const sgpaSublabel = summary.isAllSGPAReady
    ? `${summary.totalSemesterCredits} Credits`
    : summary.partialSGPA !== null
      ? `${summary.partialSGPASubjectsCount}/9 Ready`
      : 'Pending Data';

  const projectedSGPAValue =
    summary.overallSGPA ?? summary.partialSGPA ?? summary.estimatedPartialSGPA;

  const hasAnyData = results.some(
    (r) =>
      r.internalStatus !== 'empty' ||
      r.externalStatus === 'complete' ||
      r.activeGrade !== null
  );

  return (
    <div className="space-y-6">
      {/* Unified Executive Hero Card */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-200/85 bg-gradient-to-br from-white via-cyan-50/30 to-indigo-50/45 p-5 sm:p-7 shadow-[0_20px_60px_-28px_rgba(6,182,212,0.2)] dark:border-white/10 dark:bg-[#09090b] dark:from-[#0f0f13] dark:via-[#09090b] dark:to-[#050507] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_24px_64px_-24px_rgba(0,0,0,0.95)]">
        <div className="pointer-events-none absolute -top-24 -left-16 h-60 w-60 rounded-full bg-cyan-400/15 blur-3xl dark:bg-white/[0.04]" />
        <div className="pointer-events-none absolute -bottom-24 right-6 h-64 w-64 rounded-full bg-violet-500/15 blur-3xl dark:bg-cyan-500/[0.06]" />

        <div className="relative grid gap-7 lg:grid-cols-[auto_1fr] lg:items-center">
          {/* Left: Focal SGPA Ring */}
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200/75 bg-white/80 px-6 py-5 dark:border-white/[0.08] dark:bg-black/80">
            <CircularSGPA
              value={summary.overallSGPA}
              partialValue={summary.partialSGPA}
              size={186}
              strokeWidth={12}
              label="Overall SGPA"
              sublabel={sgpaSublabel}
            />
            {!summary.isAllSGPAReady && summary.partialSGPA !== null ? (
              <span className="mt-2 rounded-full border border-amber-400/30 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:bg-amber-400/10 dark:text-amber-300">
                Partial ({summary.partialSGPASubjectsCount}/9 subjects)
              </span>
            ) : null}
            <div className="mt-3 flex items-center gap-4 font-mono text-[11px] text-slate-500 dark:text-slate-400">
              <span>
                Proj:{' '}
                <strong className="text-slate-900 dark:text-white">
                  {projectedSGPAValue !== null ? projectedSGPAValue.toFixed(2) : '—'}
                </strong>
              </span>
              <span>•</span>
              <span>
                Target:{' '}
                <strong className="text-cyan-700 dark:text-cyan-300">
                  {state.targetSGPA.toFixed(2)}
                </strong>
              </span>
              <span>•</span>
              <span>
                Max:{' '}
                <strong className="text-violet-700 dark:text-violet-300">
                  {summary.maximumAchievableSGPA.toFixed(2)}
                </strong>
              </span>
            </div>
          </div>

          {/* Right: Headline + Clean 4-Metric Strip + Actions */}
          <div className="space-y-5 min-w-0">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-cyan-700 dark:text-cyan-300">
                  Chandigarh University · 7 Theory + GP &amp; UC
                </span>
                {summary.missingCreditsSubjects.length > 0 ? (
                  <button
                    type="button"
                    onClick={loadExampleCredits}
                    className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 hover:bg-amber-100 cursor-pointer dark:bg-amber-400/10 dark:text-amber-300"
                  >
                    Credits pending ({summary.missingCreditsSubjects.length}) · Apply sample (28)
                  </button>
                ) : null}
              </div>

              <h2 className="font-display mt-2.5 text-2xl sm:text-3xl font-extrabold tracking-[-0.03em] text-slate-900 dark:text-white">
                Calculate Your Marks. Predict Your Grades.{' '}
                <span className="text-gradient-brand">Achieve Your Goals.</span>
              </h2>
            </div>

            {/* Clean 4-Tile Core Totals */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-slate-200/80 bg-white/85 p-3.5 dark:border-white/[0.08] dark:bg-[#111115]">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <span>Internal</span>
                  <BookOpen className="h-3.5 w-3.5 text-violet-500" />
                </div>
                <div className="tabular-nums font-mono mt-1 text-lg font-bold text-slate-900 dark:text-white">
                  {summary.internalObtainedTotal.toFixed(1)}
                  <span className="text-xs font-medium text-slate-400">
                    /{summary.internalMaxTotal}
                  </span>
                </div>
                <ProgressBar
                  className="mt-2"
                  value={summary.internalObtainedTotal}
                  max={summary.internalMaxTotal}
                  colorClass="from-violet-500 to-fuchsia-500"
                />
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white/85 p-3.5 dark:border-white/[0.08] dark:bg-[#111115]">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <span>External EST</span>
                  <Award className="h-3.5 w-3.5 text-cyan-500" />
                </div>
                <div className="tabular-nums font-mono mt-1 text-lg font-bold text-slate-900 dark:text-white">
                  {summary.externalObtainedTotal.toFixed(1)}
                  <span className="text-xs font-medium text-slate-400">
                    /{summary.externalMaxTotal}
                  </span>
                </div>
                <ProgressBar
                  className="mt-2"
                  value={summary.externalObtainedTotal}
                  max={summary.externalMaxTotal}
                  colorClass="from-cyan-500 to-blue-500"
                />
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white/85 p-3.5 dark:border-white/[0.08] dark:bg-[#111115]">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <span>Theory Total</span>
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                </div>
                <div className="tabular-nums font-mono mt-1 text-lg font-bold text-slate-900 dark:text-white">
                  {summary.theoryObtainedTotal.toFixed(1)}
                  <span className="text-xs font-medium text-slate-400">
                    /{summary.theoryMaxTotal}
                  </span>
                </div>
                <div className="mt-1.5 font-mono text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  {summary.theoryPercentageOutOfFullMax !== null
                    ? `${summary.theoryPercentageOutOfFullMax.toFixed(2)}%`
                    : summary.theoryPercentageCompleteOnly !== null
                      ? `${summary.theoryPercentageCompleteOnly.toFixed(2)}% (${summary.theoryCompletedSubjects}/7)`
                      : 'Pending'}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white/85 p-3.5 dark:border-white/[0.08] dark:bg-[#111115]">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <span>Credits · Pts</span>
                  <Clock className="h-3.5 w-3.5 text-amber-500" />
                </div>
                <div className="tabular-nums font-mono mt-1 text-lg font-bold text-cyan-700 dark:text-cyan-300">
                  {summary.totalSemesterCredits} Cr
                </div>
                <div className="mt-1.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  {summary.totalCreditPoints.toFixed(2)} Credit Pts
                </div>
              </div>
            </div>

            {/* Compact Status + Actions Row */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" onClick={() => setActiveSection('all-subjects')}>
                  <Calculator className="h-3.5 w-3.5" />
                  Enter Marks
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setActiveSection('est-predictor')}
                >
                  <Target className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
                  EST Predictor
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setActiveSection('target-planner')}
                >
                  Plan SGPA
                </Button>
                {!hasAnyData ? (
                  <Button variant="secondary" size="sm" onClick={loadDemoDataset}>
                    <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
                    Try Sample Data
                  </Button>
                ) : null}
              </div>

              {/* Compact Outcomes & Extremes Strip */}
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                <span>
                  Passed: <strong className="font-mono text-emerald-600 dark:text-emerald-400">{summary.subjectsPassed}</strong>
                </span>
                <span>
                  Non-pass: <strong className="font-mono text-rose-600 dark:text-rose-400">{summary.subjectsNonPassing + summary.subjectsIncompleteOrUnregistered}</strong>
                </span>
                <span>
                  Pending: <strong className="font-mono text-amber-600 dark:text-amber-400">{summary.subjectsPending}</strong>
                </span>
                {summary.highestScoringSubject ? (
                  <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-emerald-700 dark:text-emerald-300">
                    <TrendingUp className="h-3 w-3" />
                    {summary.highestScoringSubject.shortName} ({summary.highestScoringSubject.finalMarks?.toFixed(1)}%)
                  </span>
                ) : null}
                {summary.lowestScoringSubject &&
                summary.lowestScoringSubject.id !== summary.highestScoringSubject?.id ? (
                  <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-rose-600 dark:text-rose-400">
                    <TrendingDown className="h-3 w-3" />
                    {summary.lowestScoringSubject.shortName} ({summary.lowestScoringSubject.finalMarks?.toFixed(1)}%)
                  </span>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Compact Grade Distribution Bar (only expanded cleanly when grades exist) */}
      {summary.gradeDistribution.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/85 bg-white/90 px-4 py-3 dark:border-white/[0.09] dark:bg-[#09090b]">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Estimated Grade Distribution
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {summary.gradeDistribution.map((item) => (
              <span
                key={item.grade}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-slate-50 px-2.5 py-0.5 text-xs font-semibold dark:border-white/10 dark:bg-white/5"
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: item.hex }}
                />
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  {item.grade}
                </span>
                <span className="text-slate-500 dark:text-slate-400">×{item.count}</span>
              </span>
            ))}
          </div>
        </div>
      ) : null}

      {/* Separately labelled combined marks summary if GP/UC marks mode is active */}
      {summary.hasConfiguredGradeBasedMarks &&
      state.gradingSettings.includeConfiguredGradeBasedMarksInCombinedSummary ? (
        <Card className="border-sky-300/70 bg-sky-50/50 dark:border-cyan-500/30 dark:bg-cyan-500/10">
          <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div>
              <h4 className="font-display text-sm font-bold text-sky-950 dark:text-cyan-200">
                Separately Labelled Combined Marks (Theory + GP/UC Marks)
              </h4>
              <p className="text-xs text-sky-800/80 dark:text-cyan-200/75">
                Kept distinct from the 700-mark theory percentage.
              </p>
            </div>
            <div className="text-right font-mono">
              <div className="text-lg font-bold text-sky-950 dark:text-white">
                {summary.combinedMarksObtained.toFixed(2)} / {summary.combinedMarksMax}
              </div>
              <div className="text-xs font-semibold text-sky-700 dark:text-cyan-300">
                {summary.combinedPercentage !== null
                  ? `${summary.combinedPercentage.toFixed(2)}%`
                  : 'Pending'}
              </div>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Clean 9-Subject Performance Grid */}
      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Subjects Overview
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Click any subject to open it in the calculator studio.
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setActiveSection('all-subjects')}
          >
            All Subjects
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((sub) => (
            <Card
              key={sub.id}
              onClick={() =>
                openSubjectInCalculator(sub.id, sub.isTheory ? 'all-subjects' : 'gp-uc')
              }
              className={cn(
                'group cursor-pointer p-4 transition-all duration-150 hover:-translate-y-0.5 hover:border-cyan-500/45 hover:shadow-[0_14px_34px_-20px_rgba(6,182,212,0.3)] dark:hover:border-cyan-400/45'
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-slate-200/80 bg-slate-100 font-mono text-[10px] font-bold text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
                    {String(sub.serialNo).padStart(2, '0')}
                  </span>
                  <AssessmentTypeBadge assessmentType={sub.assessmentType} />
                </div>
                <GradeBadge grade={sub.activeGrade} source={sub.gradeSource} size="sm" />
              </div>

              <h4 className="font-display mt-2.5 line-clamp-1 text-sm font-bold text-slate-900 group-hover:text-cyan-600 dark:text-white dark:group-hover:text-cyan-300">
                {sub.name}
              </h4>

              <div className="mt-3">
                {sub.isTheory ? (
                  <>
                    <ProgressBar
                      value={
                        sub.finalMarks !== null
                          ? sub.finalMarks
                          : sub.internalEnteredSoFar
                      }
                      max={sub.finalMax ?? 100}
                      colorClass={
                        sub.finalMarks !== null
                          ? 'from-cyan-500 via-indigo-500 to-violet-500'
                          : 'from-amber-400 to-orange-400'
                      }
                    />
                    <div className="mt-2 flex items-center justify-between font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      <span>
                        Int {sub.internalEnteredSoFar.toFixed(1)}/{sub.internalMax} · EST{' '}
                        {sub.externalWeightedObtained !== null
                          ? `${sub.externalWeightedObtained.toFixed(1)}/${sub.externalWeightedMax}`
                          : '—'}
                      </span>
                      <strong className="text-slate-900 dark:text-white">
                        {sub.finalMarks !== null
                          ? `${sub.finalMarks.toFixed(1)}/${sub.finalMax}`
                          : 'Pending'}
                      </strong>
                    </div>
                  </>
                ) : (
                  <div className="flex items-center justify-between rounded-xl border border-slate-200/70 bg-slate-50/70 px-3 py-2 text-xs dark:border-white/[0.06] dark:bg-[#111115]">
                    <span className="text-slate-500 dark:text-slate-400">
                      {sub.gradeDefinition?.performance ?? 'Grade Pending'}
                    </span>
                    <strong className="font-mono text-slate-900 dark:text-white">
                      {sub.creditPoints !== null ? `${sub.creditPoints.toFixed(2)} Cr.Pts` : '1 Cr'}
                    </strong>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
};
