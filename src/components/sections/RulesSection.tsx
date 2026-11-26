import React from 'react';
import { BookOpenCheck, Scale, ShieldCheck } from 'lucide-react';
import { CU_GRADING_SCHEME, DEFAULT_PROVISIONAL_BOUNDARIES } from '@/config/grading';
import { SUBJECT_DEFINITIONS } from '@/config/subjects';
import {
  AssessmentTypeBadge,
  GradeBadge,
  ResultStatusBadge,
} from '@/components/ui/Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';

export const RulesSection: React.FC = () => {
  return (
    <div className="space-y-5">
      <div>
        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-cyan-600 dark:text-cyan-400">
          Academic Reference · Official &amp; Provisional
        </span>
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          Assessment &amp; Grading Rules
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Updated Chandigarh University unified 50/50 theory marking scheme, grade-based GP &amp;
          UC rules, official grade-point mapping, and provisional numerical boundaries.
        </p>
      </div>

      {/* 9 Subjects & Credit Structure */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpenCheck className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
            Preconfigured Subjects (7 Theory + 2 Grade-Based)
          </CardTitle>
          <CardDescription>
            GP and UC carry 1 credit each by default. Credits of the seven theory subjects remain
            editable because their official distribution was not supplied.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <table className="w-full min-w-[600px] text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-y border-slate-100 bg-slate-50/90 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-white/[0.08] dark:bg-[#0e0e11] dark:text-zinc-400">
                <th className="px-5 py-2.5">S.No.</th>
                <th className="px-3 py-2.5">Subject</th>
                <th className="px-3 py-2.5">Credits</th>
                <th className="px-5 py-2.5">Assessment Type</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {SUBJECT_DEFINITIONS.map((def) => (
                <tr key={def.id}>
                  <td className="px-5 py-2.5 font-mono font-semibold">{def.serialNo}</td>
                  <td className="px-3 py-2.5 font-medium text-slate-900 dark:text-white">
                    {def.name}
                  </td>
                  <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300">
                    {def.defaultCredits !== null ? `${def.defaultCredits} Credit` : 'Editable'}
                  </td>
                  <td className="px-5 py-2.5">
                    <AssessmentTypeBadge assessmentType={def.assessmentType} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Unified Theory Model + GP & UC */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Unified Theory Assessment Scheme (All 7 Subjects)</CardTitle>
              <AssessmentTypeBadge assessmentType="Theory" />
            </div>
            <CardDescription>
              Applies identically to Business Economics, Business Org. &amp; Mgmt., Law of Torts,
              Legal English, Business Accounting, Law of Contract-I, and English-I. Quizzes are
              not included.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-xs">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-white/10">
                  <th className="py-2">Assessment Component</th>
                  <th className="py-2 text-right">Max Raw</th>
                  <th className="py-2 text-right">Max Weighted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                <tr>
                  <td className="py-1.5">Surprise Test</td>
                  <td className="py-1.5 text-right font-mono">10</td>
                  <td className="py-1.5 text-right font-mono">4</td>
                </tr>
                <tr>
                  <td className="py-1.5">Attendance Marks</td>
                  <td className="py-1.5 text-right font-mono">2</td>
                  <td className="py-1.5 text-right font-mono">2</td>
                </tr>
                <tr>
                  <td className="py-1.5">Mid-Semester Test 1 (MST 1)</td>
                  <td className="py-1.5 text-right font-mono">20</td>
                  <td className="py-1.5 text-right font-mono">10</td>
                </tr>
                <tr>
                  <td className="py-1.5">Mid-Semester Test 2 (MST 2)</td>
                  <td className="py-1.5 text-right font-mono">20</td>
                  <td className="py-1.5 text-right font-mono">10</td>
                </tr>
                <tr>
                  <td className="py-1.5">Course Project / PBL / Case Study</td>
                  <td className="py-1.5 text-right font-mono">30</td>
                  <td className="py-1.5 text-right font-mono">12</td>
                </tr>
                <tr>
                  <td className="py-1.5">Assignment</td>
                  <td className="py-1.5 text-right font-mono">30</td>
                  <td className="py-1.5 text-right font-mono">12</td>
                </tr>
                <tr className="font-bold text-cyan-700 dark:text-cyan-300">
                  <td className="py-2">Total Internal Assessment (×7 = 350)</td>
                  <td className="py-2 text-right font-mono">112</td>
                  <td className="py-2 text-right font-mono">50</td>
                </tr>
                <tr>
                  <td className="py-1.5">External Theory / EST (×7 = 350)</td>
                  <td className="py-1.5 text-right font-mono">60</td>
                  <td className="py-1.5 text-right font-mono">50</td>
                </tr>
                <tr className="font-bold">
                  <td className="py-2">Final Total (×7 = 700)</td>
                  <td className="py-2 text-right font-mono">172</td>
                  <td className="py-2 text-right font-mono">100</td>
                </tr>
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>General Proficiency (GP) &amp; UC Model</CardTitle>
              <AssessmentTypeBadge assessmentType="Grade-based" />
            </div>
            <CardDescription>
              1 Credit each. Contributes directly to SGPA; excluded from the 700-mark theory
              total by default.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs text-slate-600 dark:text-slate-300">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-white/[0.08] dark:bg-[#111115]">
              <div className="font-bold text-slate-900 dark:text-white">
                Mode 1 — Direct Grade Entry
              </div>
              <p className="mt-1">
                Select obtained or expected grade from the CU grading scheme. Automatically
                computes grade points, performance label, credit points (GP × 1), and status.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-white/[0.08] dark:bg-[#111115]">
              <div className="font-bold text-slate-900 dark:text-white">
                Mode 2 — Optional Marks-Based Entry
              </div>
              <p className="mt-1">
                Configure maximum marks and obtained marks to compute percentage and estimated
                grade without inventing unconfirmed MST/EST/project weights.
              </p>
            </div>
            <div className="space-y-1.5 rounded-xl bg-slate-100/70 p-3 font-mono text-[11px] dark:border dark:border-white/[0.07] dark:bg-[#111115]">
              <div>Weighted = (Obtained Raw / Max Raw) × Max Weighted</div>
              <div>SGPA = Σ(Ci × Gi) / ΣCi</div>
              <div>CGPA = Σ(Semester SGPA × Semester Credits) / ΣCredits</div>
              <div>Req. EST = (Target Final − Obtained Internal) × 60 / 50</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Chandigarh University Grading Scheme & Provisional Boundaries */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              Official Chandigarh University Grading Mapping
            </CardTitle>
            <CardDescription>
              Exact grade-point mapping (A+ to D passing; E, F, I, X carry 0.00 grade points).
            </CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto p-0">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-y border-slate-100 bg-slate-50 text-slate-500 dark:border-white/[0.08] dark:bg-[#0e0e11] dark:text-zinc-400">
                  <th className="px-4 py-2">Grade</th>
                  <th className="px-3 py-2">Performance</th>
                  <th className="px-3 py-2 text-right">Grade Point</th>
                  <th className="px-4 py-2 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {CU_GRADING_SCHEME.map((g) => (
                  <tr key={g.grade}>
                    <td className="px-4 py-2">
                      <GradeBadge grade={g.grade} size="sm" />
                    </td>
                    <td className="px-3 py-2 font-medium text-slate-800 dark:text-slate-200">
                      {g.performance}
                    </td>
                    <td className="tabular-nums font-mono px-3 py-2 text-right font-bold">
                      {g.gradePoint.toFixed(2)}
                    </td>
                    <td className="px-4 py-2 text-center">
                      <ResultStatusBadge status={g.resultStatus} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Scale className="h-4 w-4 text-amber-500" />
              Provisional Numerical Boundaries (Estimates)
            </CardTitle>
            <CardDescription>
              Numerical boundaries are provisional estimates and are not confirmed by the
              uploaded grading document. Editable in Settings.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-xs">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-white/10">
                  <th className="py-2">Final Percentage</th>
                  <th className="py-2 text-center">Estimated Grade</th>
                  <th className="py-2 text-right">Grade Point</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {DEFAULT_PROVISIONAL_BOUNDARIES.map((b) => (
                  <tr key={b.grade}>
                    <td className="py-1.5 font-medium">{b.label}</td>
                    <td className="py-1.5 text-center">
                      <GradeBadge grade={b.grade} size="sm" />
                    </td>
                    <td className="tabular-nums font-mono py-1.5 text-right font-bold">
                      {b.grade === 'A+'
                        ? 10
                        : b.grade === 'A'
                          ? 9
                          : b.grade === 'B+'
                            ? 8
                            : b.grade === 'B'
                              ? 7
                              : b.grade === 'C+'
                                ? 6
                                : b.grade === 'C'
                                  ? 5
                                  : b.grade === 'D'
                                    ? 4
                                    : 0}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
