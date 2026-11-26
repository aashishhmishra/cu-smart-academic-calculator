import React from 'react';
import {
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  Printer,
  ShieldAlert,
} from 'lucide-react';
import { CU_GRADING_SCHEME } from '@/config/grading';
import { useCalculator } from '@/context/CalculatorContext';
import { GradeBadge, ResultStatusBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import {
  buildResultSummaryText,
  exportResultCSV,
  exportResultPDF,
} from '@/lib/export';

export const ResultSheetSection: React.FC = () => {
  const { state, results, summary, updateStudentInfo, notify } = useCalculator();
  const [copied, setCopied] = React.useState(false);

  const handleCopy = async () => {
    const text = buildResultSummaryText(state, results, summary);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      notify('Result summary copied to clipboard.', 'success');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      notify('Could not copy automatically — please use Print or Export CSV.', 'error');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const sgpaDisplay =
    summary.overallSGPA !== null
      ? `${summary.overallSGPA.toFixed(2)} / 10.00`
      : summary.partialSGPA !== null
        ? `${summary.partialSGPA.toFixed(2)} / 10.00 (Partial)`
        : 'Pending';

  const overallResultStatus =
    summary.subjectsPending > 0
      ? `Pending (${summary.subjectsPending} subject(s))`
      : summary.subjectsNonPassing + summary.subjectsIncompleteOrUnregistered > 0
        ? 'Attention Required (Non-passing / Incomplete)'
        : 'Estimated Pass';

  return (
    <div className="space-y-5">
      {/* Action Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-cyan-600 dark:text-cyan-400">
            Export &amp; Print · Unofficial Report
          </span>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Digital Semester Result Sheet
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Printable and downloadable unofficial academic calculation report across all 9
            subjects.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            onClick={() => {
              exportResultPDF(state, results, summary);
              notify('PDF result sheet downloaded.', 'success');
            }}
          >
            <Download className="h-3.5 w-3.5" />
            Download PDF
          </Button>
          <Button variant="outline" size="sm" onClick={handlePrint}>
            <Printer className="h-3.5 w-3.5" />
            Print Result
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              exportResultCSV(state, results, summary);
              notify('CSV exported successfully.', 'success');
            }}
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Export CSV
          </Button>
          <Button variant="secondary" size="sm" onClick={handleCopy}>
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy Summary'}
          </Button>
        </div>
      </div>

      {/* Optional Editable Student Info */}
      <Card className="no-print">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Optional Student Information</CardTitle>
          <CardDescription>
            Included on your printable sheet, PDF report, and CSV export. Stored locally only.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { key: 'name' as const, label: 'Student Name', placeholder: 'e.g. Aarav Sharma' },
            { key: 'uid' as const, label: 'UID', placeholder: 'e.g. 26BCL10042' },
            {
              key: 'programme' as const,
              label: 'Programme',
              placeholder: 'e.g. B.B.A. LL.B. (Hons.)',
            },
            { key: 'semester' as const, label: 'Semester', placeholder: 'e.g. Semester I' },
            { key: 'section' as const, label: 'Section', placeholder: 'e.g. Group A' },
            {
              key: 'academicSession' as const,
              label: 'Academic Session',
              placeholder: 'e.g. 2026-27',
            },
          ].map((field) => (
            <div key={field.key} className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                {field.label}
              </label>
              <input
                type="text"
                value={state.studentInfo[field.key]}
                placeholder={field.placeholder}
                onChange={(e) => updateStudentInfo({ [field.key]: e.target.value })}
                className="h-9.5 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 dark:border-white/12 dark:bg-black dark:text-zinc-100"
              />
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Printable Result Sheet Card */}
      <Card className="print-container overflow-hidden border-slate-200 dark:border-white/10">
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 px-6 py-5 text-white">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-200 ring-1 ring-amber-400/40">
                <ShieldAlert className="h-3 w-3" />
                Unofficial Academic Calculator Report
              </div>
              <h3 className="font-display mt-2 text-xl font-extrabold tracking-tight">
                CU Smart Academic Calculator — Semester Result Sheet
              </h3>
              <p className="mt-0.5 text-xs text-slate-300">
                Not an authenticated university marksheet · Estimated results are subject to
                university regulations
              </p>
            </div>
            <div className="text-right text-xs text-slate-300">
              <div className="font-semibold text-white">Generated Report</div>
              <div>{new Date().toLocaleDateString()}</div>
            </div>
          </div>
        </div>

        <CardContent className="space-y-6 p-6">
          <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs sm:grid-cols-3 dark:border-white/[0.08] dark:bg-[#111115]">
            <div>
              <span className="text-slate-500 dark:text-slate-400">Student Name:</span>{' '}
              <strong className="text-slate-900 dark:text-white">
                {state.studentInfo.name || 'Not Specified'}
              </strong>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400">UID:</span>{' '}
              <strong className="text-slate-900 dark:text-white">
                {state.studentInfo.uid || 'Not Specified'}
              </strong>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400">Programme:</span>{' '}
              <strong className="text-slate-900 dark:text-white">
                {state.studentInfo.programme || 'Not Specified'}
              </strong>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400">Semester:</span>{' '}
              <strong className="text-slate-900 dark:text-white">
                {state.studentInfo.semester || 'Not Specified'}
              </strong>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400">Section:</span>{' '}
              <strong className="text-slate-900 dark:text-white">
                {state.studentInfo.section || 'Not Specified'}
              </strong>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400">Academic Session:</span>{' '}
              <strong className="text-slate-900 dark:text-white">
                {state.studentInfo.academicSession || 'Not Specified'}
              </strong>
            </div>
          </div>

          {/* Complete 9-Column Result Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-white/10">
            <table className="w-full min-w-[820px] text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-100/80 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:border-white/[0.08] dark:bg-[#0e0e11] dark:text-zinc-300">
                  <th className="px-4 py-3">Subject</th>
                  <th className="px-2.5 py-3 text-right">Internal /50</th>
                  <th className="px-2.5 py-3 text-right">EST Raw /60</th>
                  <th className="px-2.5 py-3 text-right">EST Weighted /50</th>
                  <th className="px-2.5 py-3 text-right">Final /100</th>
                  <th className="px-2.5 py-3 text-center">Grade</th>
                  <th className="px-2.5 py-3 text-right">Grade Points</th>
                  <th className="px-2.5 py-3 text-center">Credits</th>
                  <th className="px-4 py-3 text-right">Credit Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {results.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-2.5 font-medium text-slate-900 dark:text-white">
                      {r.serialNo}. {r.name}
                    </td>
                    <td className="tabular-nums font-mono px-2.5 py-2.5 text-right text-slate-700 dark:text-slate-300">
                      {!r.isTheory
                        ? 'N/A'
                        : r.internalObtained !== null
                          ? r.internalObtained.toFixed(2)
                          : r.internalStatus === 'partial'
                            ? `${r.internalEnteredSoFar.toFixed(2)}*`
                            : 'Pending'}
                    </td>
                    <td className="tabular-nums font-mono px-2.5 py-2.5 text-right text-slate-700 dark:text-slate-300">
                      {!r.isTheory
                        ? 'N/A'
                        : r.externalRawObtained !== null
                          ? r.externalRawObtained.toFixed(2)
                          : 'Pending'}
                    </td>
                    <td className="tabular-nums font-mono px-2.5 py-2.5 text-right text-slate-700 dark:text-slate-300">
                      {!r.isTheory
                        ? 'N/A'
                        : r.externalWeightedObtained !== null
                          ? r.externalWeightedObtained.toFixed(2)
                          : 'Pending'}
                    </td>
                    <td className="tabular-nums font-mono px-2.5 py-2.5 text-right font-semibold text-slate-900 dark:text-white">
                      {!r.isTheory
                        ? state.subjects[r.id]?.gradeBased?.mode === 'marks-based' &&
                          r.finalMarks !== null
                          ? `${r.finalMarks.toFixed(2)}/${r.finalMax}`
                          : 'N/A'
                        : r.finalMarks !== null
                          ? r.finalMarks.toFixed(2)
                          : 'Pending'}
                    </td>
                    <td className="px-2.5 py-2.5 text-center">
                      <GradeBadge grade={r.activeGrade} source={r.gradeSource} size="sm" />
                    </td>
                    <td className="tabular-nums font-mono px-2.5 py-2.5 text-right font-semibold">
                      {r.gradePoint !== null ? r.gradePoint.toFixed(2) : '—'}
                    </td>
                    <td className="tabular-nums font-mono px-2.5 py-2.5 text-center">
                      {r.credits !== null ? r.credits : 'Pending'}
                    </td>
                    <td className="tabular-nums font-mono px-4 py-2.5 text-right font-bold text-cyan-700 dark:text-cyan-300">
                      {r.creditPoints !== null ? r.creditPoints.toFixed(2) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Complete 350 / 350 / 700 Summary Footer Grid */}
          <div className="grid gap-3 rounded-xl border border-cyan-500/25 bg-cyan-50/40 p-4 sm:grid-cols-2 lg:grid-cols-4 dark:bg-cyan-500/10">
            <div>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Total Internal Marks (out of 350)
              </span>
              <div className="tabular-nums font-mono font-display text-lg font-bold text-slate-900 dark:text-white">
                {summary.internalObtainedTotal.toFixed(2)} / {summary.internalMaxTotal}
              </div>
            </div>
            <div>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Total External Weighted (out of 350)
              </span>
              <div className="tabular-nums font-mono font-display text-lg font-bold text-slate-900 dark:text-white">
                {summary.externalObtainedTotal.toFixed(2)} / {summary.externalMaxTotal}
              </div>
            </div>
            <div>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Total Theory Marks (out of 700)
              </span>
              <div className="tabular-nums font-mono font-display text-lg font-bold text-slate-900 dark:text-white">
                {summary.theoryObtainedTotal.toFixed(2)} / {summary.theoryMaxTotal}
              </div>
            </div>
            <div>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Overall Percentage
              </span>
              <div className="tabular-nums font-mono font-display text-lg font-bold text-slate-900 dark:text-white">
                {summary.theoryPercentageOutOfFullMax !== null
                  ? `${summary.theoryPercentageOutOfFullMax.toFixed(2)}%`
                  : summary.theoryPercentageCompleteOnly !== null
                    ? `${summary.theoryPercentageCompleteOnly.toFixed(2)}% (Partial)`
                    : 'Pending'}
              </div>
            </div>
            <div>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Total Credits
              </span>
              <div className="tabular-nums font-mono font-display text-lg font-bold text-slate-900 dark:text-white">
                {summary.eligibleSGPAIncludedCredits} Credits
              </div>
            </div>
            <div>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Total Credit Points
              </span>
              <div className="tabular-nums font-mono font-display text-lg font-bold text-slate-900 dark:text-white">
                {summary.totalCreditPoints.toFixed(2)}
              </div>
            </div>
            <div className="sm:col-span-2">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Overall SGPA out of 10
              </span>
              <div className="tabular-nums font-mono font-display text-xl font-extrabold text-cyan-700 dark:text-cyan-300">
                {sgpaDisplay}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 px-4 py-3 text-xs dark:border-white/10">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                Estimated Result Status:
              </span>
              <ResultStatusBadge
                status={
                  summary.subjectsPending > 0
                    ? 'Pending'
                    : summary.subjectsNonPassing > 0
                      ? 'Non-passing'
                      : 'Pass'
                }
              />
              <span className="text-slate-500 dark:text-slate-400">
                ({overallResultStatus})
              </span>
            </div>
            <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
              SGPA = Σ(Ci × Gi) / ΣCi
            </div>
          </div>

          <div>
            <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              <FileText className="h-3.5 w-3.5" />
              Chandigarh University Grading Scheme Reference
            </h4>
            <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-4 text-xs">
              {CU_GRADING_SCHEME.map((g) => (
                <div
                  key={g.grade}
                  className="flex items-center justify-between rounded-lg border border-slate-200/80 px-2.5 py-1.5 dark:border-white/10"
                >
                  <span className="font-bold text-slate-900 dark:text-white">
                    {g.grade}{' '}
                    <span className="font-normal text-slate-500">({g.performance})</span>
                  </span>
                  <span className="tabular-nums font-mono font-semibold text-slate-700 dark:text-slate-300">
                    {g.gradePoint.toFixed(2)} · {g.resultStatus}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <p className="border-t border-slate-200 pt-3 text-center text-[11px] text-slate-500 dark:border-white/10 dark:text-slate-400">
            <strong>Disclaimer:</strong> Unofficial Academic Calculator Report — not an
            authenticated university marksheet. Estimated results are subject to Chandigarh
            University regulations.
          </p>
        </CardContent>
      </Card>
    </div>
  );
};
