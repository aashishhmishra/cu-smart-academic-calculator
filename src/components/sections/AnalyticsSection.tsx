import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Lightbulb, Sparkles } from 'lucide-react';
import { CU_GRADING_SCHEME, GRADE_MAP } from '@/config/grading';
import { useCalculator } from '@/context/CalculatorContext';
import { calculateCGPASummary } from '@/engine/predictor';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';

export const AnalyticsSection: React.FC = () => {
  const { state, results, summary, setActiveSection, loadDemoDataset } = useCalculator();

  const theoryResults = results.filter((r) => r.isTheory);
  const hasAnyEnteredMarksOrGrades = results.some(
    (r) =>
      r.internalStatus !== 'empty' ||
      r.externalStatus === 'complete' ||
      r.activeGrade !== null
  );

  // 1, 2, 9: Subject-wise Final Marks, Internal vs External, Target vs Achieved (7 Theory Subjects ONLY)
  const theoryChartData = useMemo(
    () =>
      theoryResults.map((r) => ({
        subject: r.shortName,
        internal: Number(r.internalEnteredSoFar.toFixed(2)),
        external:
          r.externalWeightedObtained !== null
            ? Number(r.externalWeightedObtained.toFixed(2))
            : 0,
        finalMarks:
          r.finalMarks !== null
            ? Number(r.finalMarks.toFixed(2))
            : Number(r.internalEnteredSoFar.toFixed(2)),
        targetMarks: state.subjects[r.id]?.targetFinalMarks ?? 75,
        fill: r.activeGrade ? GRADE_MAP[r.activeGrade].hex : '#64748b',
      })),
    [theoryResults, state.subjects]
  );

  // 3: Assessment Component Breakdown across the 7 Theory Subjects
  const componentBreakdownData = useMemo(() => {
    const keys = [
      { key: 'surpriseTest', name: 'Surprise Test' },
      { key: 'attendance', name: 'Attendance' },
      { key: 'mst1', name: 'MST 1' },
      { key: 'mst2', name: 'MST 2' },
      { key: 'project', name: 'Project / PBL' },
      { key: 'assignment', name: 'Assignment' },
    ];
    return keys.map(({ key, name }) => {
      let obtainedSum = 0;
      let maxSum = 0;
      for (const sub of theoryResults) {
        const comp = sub.components.find((c) => c.key === key);
        if (comp) {
          obtainedSum += comp.weightedObtained ?? 0;
          maxSum += comp.weightedMax;
        }
      }
      return {
        component: name,
        obtained: Number(obtainedSum.toFixed(2)),
        maxPossible: Number(maxSum.toFixed(2)),
        percentage: maxSum > 0 ? Number(((obtainedSum / maxSum) * 100).toFixed(1)) : 0,
      };
    });
  }, [theoryResults]);

  // 4: Grade Distribution Doughnut
  const gradeDistributionData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of results) {
      if (r.activeGrade) {
        counts.set(r.activeGrade, (counts.get(r.activeGrade) ?? 0) + 1);
      }
    }
    return CU_GRADING_SCHEME.filter((g) => counts.has(g.grade)).map((g) => ({
      name: `${g.grade} (${g.performance})`,
      grade: g.grade,
      value: counts.get(g.grade) ?? 0,
      color: g.hex,
    }));
  }, [results]);

  // 5, 6, 7: Grade Points, SGPA Contribution & Credit-Weighted Performance
  const allSubjectsChartData = useMemo(
    () =>
      results.map((r) => {
        const sgpaContribution =
          r.creditPoints !== null && summary.eligibleSGPAIncludedCredits > 0
            ? Number((r.creditPoints / summary.eligibleSGPAIncludedCredits).toFixed(3))
            : 0;
        const maxPossibleContribution =
          r.credits !== null && summary.totalSemesterCredits > 0
            ? Number(((r.credits * 10) / summary.totalSemesterCredits).toFixed(3))
            : 0;

        return {
          subject: r.shortName,
          gradePoint: r.gradePoint ?? 0,
          creditPoints: r.creditPoints ?? 0,
          credits: r.credits ?? 0,
          sgpaContribution,
          maxPossibleContribution,
          color: r.activeGrade ? GRADE_MAP[r.activeGrade].hex : '#94a3b8',
        };
      }),
    [results, summary.eligibleSGPAIncludedCredits, summary.totalSemesterCredits]
  );

  // 8: GP & UC vs Theory Credit-Point Contribution (does NOT compare marks!)
  const gpUcContributionData = useMemo(() => {
    const theoryCP = results
      .filter((r) => r.isTheory)
      .reduce((sum, r) => sum + (r.creditPoints ?? 0), 0);
    const gpCP =
      results.find((r) => r.id === 'general-proficiency')?.creditPoints ?? 0;
    const ucCP = results.find((r) => r.id === 'uc')?.creditPoints ?? 0;
    return [
      { name: '7 Theory Subjects', creditPoints: Number(theoryCP.toFixed(2)), fill: '#6366f1' },
      { name: 'General Proficiency (GP)', creditPoints: Number(gpCP.toFixed(2)), fill: '#10b981' },
      { name: 'UC (1 Credit)', creditPoints: Number(ucCP.toFixed(2)), fill: '#0ea5e9' },
    ].filter((d) => d.creditPoints > 0);
  }, [results]);

  // 9: Radar Chart across 7 Theory Subjects only
  const radarData = useMemo(
    () =>
      theoryResults.map((r) => ({
        subject: r.shortName,
        internalPct:
          r.internalMax > 0
            ? Number(((r.internalEnteredSoFar / r.internalMax) * 100).toFixed(1))
            : 0,
        finalPct: r.percentage !== null ? Number(r.percentage.toFixed(1)) : 0,
      })),
    [theoryResults]
  );

  // 11: SGPA Progress Comparison
  const sgpaProgressData = useMemo(
    () => [
      {
        metric: 'Current / Partial',
        sgpa: Number((summary.overallSGPA ?? summary.partialSGPA ?? 0).toFixed(2)),
      },
      {
        metric: 'Estimated',
        sgpa: Number(
          (summary.estimatedSGPA ?? summary.estimatedPartialSGPA ?? 0).toFixed(2)
        ),
      },
      {
        metric: 'Target SGPA',
        sgpa: Number(state.targetSGPA.toFixed(2)),
      },
      {
        metric: 'Max Achievable',
        sgpa: Number(summary.maximumAchievableSGPA.toFixed(2)),
      },
    ],
    [summary, state.targetSGPA]
  );

  // 12: CGPA Trend
  const cgpaTrend = useMemo(
    () =>
      calculateCGPASummary({
        previousSemesters: state.previousSemesters,
        currentSGPA: summary.overallSGPA ?? summary.partialSGPA,
        currentCredits:
          summary.overallSGPA !== null
            ? summary.eligibleSGPAIncludedCredits
            : summary.partialSGPACredits,
        targetCGPA: state.targetCGPA,
        futurePlannedCredits: state.futurePlannedCredits,
      }).semestersChartData,
    [state, summary]
  );

  const insights = useMemo(() => {
    const items: { title: string; detail: string; tone: 'good' | 'warn' | 'info' }[] = [];

    const scoredTheory = theoryResults.filter((r) => r.finalMarks !== null);
    if (scoredTheory.length > 0) {
      const sorted = [...scoredTheory].sort(
        (a, b) => (b.finalMarks ?? 0) - (a.finalMarks ?? 0)
      );
      const top = sorted[0];
      const low = sorted[sorted.length - 1];
      items.push({
        title: `Strongest Theory Subject: ${top.shortName}`,
        detail: `${top.finalMarks?.toFixed(2)}/${top.finalMax} (${top.activeGrade ?? 'Pending'})`,
        tone: 'good',
      });
      if (sorted.length > 1 && (low.finalMarks ?? 100) < 75) {
        items.push({
          title: `Needs Additional Preparation: ${low.shortName}`,
          detail: `Currently at ${low.finalMarks?.toFixed(2)}/${low.finalMax}. Prioritizing this subject can lift your SGPA significantly.`,
          tone: 'warn',
        });
      }
    }

    const partialInternals = theoryResults.filter(
      (r) => r.internalStatus !== 'empty' && r.internalMax > 0
    );
    if (partialInternals.length > 0) {
      const weakestInternal = [...partialInternals].sort(
        (a, b) =>
          a.internalEnteredSoFar / a.internalMax -
          b.internalEnteredSoFar / b.internalMax
      )[0];
      const weakPct =
        (weakestInternal.internalEnteredSoFar / weakestInternal.internalMax) * 100;
      if (weakPct < 70) {
        items.push({
          title: `Lowest Internal Ratio: ${weakestInternal.shortName}`,
          detail: `${weakestInternal.internalEnteredSoFar.toFixed(2)}/${weakestInternal.internalMax} (${weakPct.toFixed(1)}%). Aim for strong EST marks here.`,
          tone: 'warn',
        });
      }
    }

    const nonPassing = results.filter(
      (r) =>
        r.activeGrade === 'E' ||
        r.activeGrade === 'F' ||
        r.activeGrade === 'I' ||
        r.activeGrade === 'X'
    );
    if (nonPassing.length > 0) {
      items.push({
        title: `${nonPassing.length} Subject(s) Non-Passing / Incomplete`,
        detail: `${nonPassing.map((n) => n.shortName).join(', ')} currently carry 0.00 grade points.`,
        tone: 'warn',
      });
    }

    if (summary.missingCreditsSubjects.length > 0) {
      items.push({
        title: 'Pending Subject Credits',
        detail: `${summary.missingCreditsSubjects.length} theory subject(s) still lack credit assignments for full credit-weighted SGPA analytics.`,
        tone: 'info',
      });
    }

    if (items.length === 0) {
      items.push({
        title: 'Balanced Academic Trajectory',
        detail:
          'All entered subjects are performing steadily. Use the Target SGPA Planner to fine-tune EST preparation.',
        tone: 'good',
      });
    }

    return items;
  }, [results, theoryResults, summary.missingCreditsSubjects]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-cyan-600 dark:text-cyan-400">
            Visual Insights · Entered Data Only
          </span>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Performance Analytics
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Interactive charts comparing theory assessments fairly while isolating GP &amp; UC
            grade-based SGPA contributions.
          </p>
        </div>

        {!hasAnyEnteredMarksOrGrades ? (
          <Button size="sm" onClick={loadDemoDataset}>
            <Sparkles className="h-3.5 w-3.5" />
            Load Demo Data to Preview Charts
          </Button>
        ) : null}
      </div>

      {/* Automated Insights */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm">
            <Lightbulb className="h-4 w-4 text-amber-500" />
            Automated Academic Insights
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2">
          {insights.map((ins, i) => (
            <div
              key={i}
              className={`rounded-xl border p-3 text-xs ${
                ins.tone === 'good'
                  ? 'border-emerald-200 bg-emerald-50/60 text-emerald-950 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-200'
                  : ins.tone === 'warn'
                    ? 'border-amber-200 bg-amber-50/60 text-amber-950 dark:border-amber-400/25 dark:bg-amber-500/10 dark:text-amber-200'
                    : 'border-indigo-200 bg-indigo-50/60 text-indigo-950 dark:border-indigo-500/25 dark:bg-indigo-500/10 dark:text-indigo-200'
              }`}
            >
              <div className="font-semibold">{ins.title}</div>
              <div className="mt-0.5 opacity-90">{ins.detail}</div>
            </div>
          ))}
        </CardContent>
      </Card>

      {!hasAnyEnteredMarksOrGrades ? (
        <Card className="p-10 text-center">
          <BarChart3 className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-700" />
          <h3 className="font-display mt-3 text-base font-bold text-slate-900 dark:text-white">
            No Marks or Grades Entered Yet
          </h3>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
            Enter marks in All Subjects Calculator or load the sample demo dataset to populate
            all interactive charts cleanly without fabricated numbers.
          </p>
          <div className="mt-4 flex justify-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setActiveSection('all-subjects')}>
              Enter Subject Marks
            </Button>
            <Button size="sm" onClick={loadDemoDataset}>
              Load Sample Dataset
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {/* 1. Subject-wise Final Marks Bar Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Subject-Wise Final Marks (7 Theory Subjects)</CardTitle>
              <CardDescription>
                Colour-coded by CU grade (final score or entered internal marks if pending).
              </CardDescription>
            </CardHeader>
            <CardContent className="h-76">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={theoryChartData} margin={{ top: 8, right: 12, left: 6, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.25} />
                  <XAxis dataKey="subject" interval={0} angle={-20} textAnchor="end" height={52} tick={{ fontSize: 10 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="finalMarks" name="Score" radius={[6, 6, 0, 0]}>
                    {theoryChartData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* 2. Internal vs External Marks Comparison */}
          <Card>
            <CardHeader>
              <CardTitle>Internal (/50) vs External (/50) Comparison</CardTitle>
              <CardDescription>
                Side-by-side comparison across the 7 theory subjects.
              </CardDescription>
            </CardHeader>
            <CardContent className="h-76">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={theoryChartData} margin={{ top: 8, right: 12, left: 6, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.25} />
                  <XAxis dataKey="subject" interval={0} angle={-20} textAnchor="end" height={52} tick={{ fontSize: 10 }} />
                  <YAxis domain={[0, 55]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="internal" name="Internal (/50)" fill="#6366f1" radius={[5, 5, 0, 0]} />
                  <Bar dataKey="external" name="External (/50)" fill="#0ea5e9" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* 3. Assessment Component Breakdown */}
          <Card>
            <CardHeader>
              <CardTitle>Assessment Component Breakdown (%)</CardTitle>
              <CardDescription>
                Aggregate attainment across all 6 internal assessment categories (7 theory
                subjects).
              </CardDescription>
            </CardHeader>
            <CardContent className="h-76">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={componentBreakdownData}
                  margin={{ top: 8, right: 12, left: 6, bottom: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.25} />
                  <XAxis dataKey="component" interval={0} angle={-18} textAnchor="end" height={48} tick={{ fontSize: 10 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="percentage" name="Attainment %" fill="#22d3ee" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* 4. Grade Distribution Doughnut Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Grade Distribution</CardTitle>
              <CardDescription>
                CU official grade colour scheme across active subject grades.
              </CardDescription>
            </CardHeader>
            <CardContent className="h-76">
              {gradeDistributionData.length === 0 ? (
                <div className="flex h-full items-center justify-center text-xs text-slate-400">
                  Complete at least one subject or select a grade to view distribution.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={gradeDistributionData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={88}
                      paddingAngle={3}
                    >
                      {gradeDistributionData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* 5. Subject-Wise Grade Points Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Subject-Wise Grade Points (0–10 Scale)</CardTitle>
              <CardDescription>
                Grade equivalent points assigned to each of the 9 subjects.
              </CardDescription>
            </CardHeader>
            <CardContent className="h-76">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={allSubjectsChartData}
                  margin={{ top: 8, right: 12, left: 6, bottom: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.25} />
                  <XAxis dataKey="subject" interval={0} angle={-22} textAnchor="end" height={54} tick={{ fontSize: 10 }} />
                  <YAxis domain={[0, 10]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="gradePoint" name="Grade Point" radius={[6, 6, 0, 0]}>
                    {allSubjectsChartData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* 6. Credit-Weighted SGPA Contribution */}
          <Card>
            <CardHeader>
              <CardTitle>Credit-Weighted SGPA Contribution</CardTitle>
              <CardDescription>
                Earned SGPA share vs maximum possible SGPA share (Ci × 10 / ΣCi).
              </CardDescription>
            </CardHeader>
            <CardContent className="h-76">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={allSubjectsChartData}
                  margin={{ top: 8, right: 12, left: 6, bottom: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.25} />
                  <XAxis dataKey="subject" interval={0} angle={-22} textAnchor="end" height={54} tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar
                    dataKey="sgpaContribution"
                    name="Earned SGPA Share"
                    fill="#4f46e5"
                    radius={[5, 5, 0, 0]}
                  />
                  <Bar
                    dataKey="maxPossibleContribution"
                    name="Max Possible Share"
                    fill="#cbd5e1"
                    radius={[5, 5, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* 7. GP & UC Contribution Chart */}
          <Card>
            <CardHeader>
              <CardTitle>GP &amp; UC Credit-Point Contribution</CardTitle>
              <CardDescription>
                Shows how 1-credit GP and UC contribute alongside the 7 theory courses.
              </CardDescription>
            </CardHeader>
            <CardContent className="h-72">
              {gpUcContributionData.length === 0 ? (
                <div className="flex h-full items-center justify-center text-xs text-slate-400">
                  Assign credits and grades to view credit-point composition.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={gpUcContributionData}
                      dataKey="creditPoints"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={86}
                      paddingAngle={3}
                    >
                      {gpUcContributionData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* 8. Subject Performance Radar Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Subject Performance Radar (%)</CardTitle>
              <CardDescription>
                Compares internal attainment % and final score % across all 7 theory subjects.
              </CardDescription>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10 }} />
                  <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                  <Radar
                    name="Internal %"
                    dataKey="internalPct"
                    stroke="#8b5cf6"
                    fill="#8b5cf6"
                    fillOpacity={0.25}
                  />
                  <Radar
                    name="Final %"
                    dataKey="finalPct"
                    stroke="#2563eb"
                    fill="#2563eb"
                    fillOpacity={0.25}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Tooltip />
                </RadarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* 9. Target vs Achieved Marks */}
          <Card>
            <CardHeader>
              <CardTitle>Target vs Achieved Marks (Theory)</CardTitle>
              <CardDescription>
                EST Target Predictor goals compared against current entered/final marks.
              </CardDescription>
            </CardHeader>
            <CardContent className="h-76">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={theoryChartData} margin={{ top: 8, right: 12, left: 6, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.25} />
                  <XAxis dataKey="subject" interval={0} angle={-20} textAnchor="end" height={52} tick={{ fontSize: 10 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="finalMarks" name="Achieved / Entered" fill="#10b981" radius={[5, 5, 0, 0]} />
                  <Bar dataKey="targetMarks" name="Target Marks" fill="#f59e0b" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* 10. SGPA Progress Chart */}
          <Card>
            <CardHeader>
              <CardTitle>SGPA Benchmark Progress</CardTitle>
              <CardDescription>
                Current/Partial SGPA vs Estimated, Target, and Maximum Achievable SGPA.
              </CardDescription>
            </CardHeader>
            <CardContent className="h-76">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={sgpaProgressData} margin={{ top: 10, right: 16, left: 4, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.25} />
                  <XAxis dataKey="metric" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 10]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="sgpa"
                    name="SGPA (out of 10)"
                    stroke="#4f46e5"
                    fill="#6366f1"
                    fillOpacity={0.25}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* 11. Semester-Wise CGPA Trend */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Semester-Wise CGPA Trend</CardTitle>
              <CardDescription>
                Cumulative trajectory combining any previous semesters entered in CGPA
                Calculator with the current semester.
              </CardDescription>
            </CardHeader>
            <CardContent className="h-64">
              {cgpaTrend.length === 0 ? (
                <div className="flex h-full items-center justify-center text-xs text-slate-400">
                  Add previous semesters in CGPA Calculator or complete current semester credits
                  and grades to display CGPA trend.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={cgpaTrend} margin={{ top: 10, right: 18, left: 4, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.25} />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 10]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Line
                      type="monotone"
                      dataKey="sgpa"
                      name="Semester SGPA"
                      stroke="#6366f1"
                      strokeWidth={2.5}
                    />
                    <Line
                      type="monotone"
                      dataKey="cumulativeCGPA"
                      name="Cumulative CGPA"
                      stroke="#10b981"
                      strokeWidth={2.5}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};
