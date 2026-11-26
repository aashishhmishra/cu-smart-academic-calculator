import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { CU_GRADING_SCHEME } from '@/config/grading';
import type { SGPASummary } from '@/engine/sgpa';
import type { CalculatorState, SubjectCalculationResult } from '@/types/academic';

function triggerDownload(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportJSONBackup(state: CalculatorState): void {
  const payload = JSON.stringify(state, null, 2);
  triggerDownload(
    `cu-academic-backup-${new Date().toISOString().slice(0, 10)}.json`,
    new Blob([payload], { type: 'application/json;charset=utf-8' })
  );
}

export function exportLegacyBusinessEconomicsBackup(
  backup: Record<string, unknown>
): void {
  const payload = JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      note: 'Preserved legacy Business Economics (40 internal / 60 external) backup before migration to unified 50/50 scheme.',
      data: backup,
    },
    null,
    2
  );
  triggerDownload(
    `business-economics-legacy-backup-${new Date().toISOString().slice(0, 10)}.json`,
    new Blob([payload], { type: 'application/json;charset=utf-8' })
  );
}

function escapeCSV(val: string | number): string {
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildResultCSVContent(
  state: CalculatorState,
  results: SubjectCalculationResult[],
  summary: SGPASummary
): string {
  const lines: string[] = [];
  lines.push('CU Smart Academic Calculator — Unofficial Semester Result Sheet');
  lines.push(`Student Name,${escapeCSV(state.studentInfo.name || 'Not Specified')}`);
  lines.push(`UID,${escapeCSV(state.studentInfo.uid || 'Not Specified')}`);
  lines.push(`Programme,${escapeCSV(state.studentInfo.programme || 'Not Specified')}`);
  lines.push(`Semester,${escapeCSV(state.studentInfo.semester || 'Not Specified')}`);
  lines.push(`Section,${escapeCSV(state.studentInfo.section || 'Not Specified')}`);
  lines.push(`Session,${escapeCSV(state.studentInfo.academicSession || 'Not Specified')}`);
  lines.push('');
  lines.push(
    'S.No.,Subject,Type,Internal /50,EST Raw /60,EST Weighted /50,Final /100,Grade,Grade Source,Grade Points,Credits,Credit Points,Status'
  );

  for (const r of results) {
    const internalStr = !r.isTheory
      ? 'N/A'
      : r.internalObtained !== null
        ? r.internalObtained.toFixed(2)
        : r.internalStatus === 'partial'
          ? `Partial (${r.internalEnteredSoFar.toFixed(2)})`
          : 'Pending';
    const estRawStr = !r.isTheory
      ? 'N/A'
      : r.externalRawObtained !== null
        ? r.externalRawObtained.toFixed(2)
        : 'Pending';
    const estWeightedStr = !r.isTheory
      ? 'N/A'
      : r.externalWeightedObtained !== null
        ? r.externalWeightedObtained.toFixed(2)
        : 'Pending';
    const finalStr = !r.isTheory
      ? state.subjects[r.id]?.gradeBased?.mode === 'marks-based' && r.finalMarks !== null
        ? `${r.finalMarks.toFixed(2)}/${r.finalMax} (Opt.)`
        : 'N/A'
      : r.finalMarks !== null
        ? r.finalMarks.toFixed(2)
        : 'Pending';

    lines.push(
      [
        r.serialNo,
        escapeCSV(r.name),
        r.assessmentType,
        escapeCSV(internalStr),
        escapeCSV(estRawStr),
        escapeCSV(estWeightedStr),
        escapeCSV(finalStr),
        r.activeGrade ?? 'Pending',
        r.gradeSource,
        r.gradePoint !== null ? r.gradePoint.toFixed(2) : 'Pending',
        r.credits !== null ? r.credits : 'Pending',
        r.creditPoints !== null ? r.creditPoints.toFixed(2) : 'Pending',
        r.resultStatus,
      ].join(',')
    );
  }

  lines.push('');
  lines.push(
    `Total Internal Marks (out of ${summary.internalMaxTotal}),${summary.internalObtainedTotal.toFixed(2)} / ${summary.internalMaxTotal}`
  );
  lines.push(
    `Total External Weighted Marks (out of ${summary.externalMaxTotal}),${summary.externalObtainedTotal.toFixed(2)} / ${summary.externalMaxTotal}`
  );
  lines.push(
    `Total Theory Marks (out of ${summary.theoryMaxTotal}),${summary.theoryObtainedTotal.toFixed(2)} / ${summary.theoryMaxTotal}`
  );
  lines.push(
    `Overall Theory Percentage,${summary.theoryPercentageOutOfFullMax !== null ? `${summary.theoryPercentageOutOfFullMax.toFixed(2)}%` : summary.theoryPercentageCompleteOnly !== null ? `${summary.theoryPercentageCompleteOnly.toFixed(2)}% (Completed subjects only)` : 'Pending'}`
  );
  lines.push(`Total Semester Credits,${summary.totalSemesterCredits}`);
  lines.push(`Total Credit Points,${summary.totalCreditPoints.toFixed(2)}`);
  lines.push(
    `Overall SGPA,${summary.overallSGPA !== null ? summary.overallSGPA.toFixed(2) : summary.partialSGPA !== null ? `${summary.partialSGPA.toFixed(2)} (Partial)` : 'Pending'}`
  );
  lines.push(
    'Disclaimer,Unofficial Academic Calculator | Estimated results are subject to university regulations.'
  );

  return lines.join('\n');
}

export function exportResultCSV(
  state: CalculatorState,
  results: SubjectCalculationResult[],
  summary: SGPASummary
): void {
  const csv = buildResultCSVContent(state, results, summary);
  triggerDownload(
    `cu-semester-result-${new Date().toISOString().slice(0, 10)}.csv`,
    new Blob([csv], { type: 'text/csv;charset=utf-8' })
  );
}

export function buildResultSummaryText(
  state: CalculatorState,
  results: SubjectCalculationResult[],
  summary: SGPASummary
): string {
  const headerLines = [
    'CU Smart Academic Calculator — Unofficial Semester Summary',
    state.studentInfo.name
      ? `Student: ${state.studentInfo.name}${state.studentInfo.uid ? ` (${state.studentInfo.uid})` : ''}`
      : null,
    state.studentInfo.programme
      ? `Programme: ${state.studentInfo.programme} | ${state.studentInfo.semester}`
      : null,
    '------------------------------------------------------------',
  ].filter(Boolean);

  const subjectLines = results.map((r) => {
    const marksPart = !r.isTheory
      ? 'N/A (Grade-based)'
      : r.finalMarks !== null
        ? `Int ${r.internalObtained?.toFixed(2)}/50 + EST ${r.externalRawObtained}/60 (${r.externalWeightedObtained?.toFixed(2)}/50) = ${r.finalMarks.toFixed(2)}/100`
        : `Internal ${r.internalEnteredSoFar.toFixed(2)}/50, EST Pending`;
    const gradePart = r.activeGrade
      ? `${r.activeGrade} (${r.gradePoint?.toFixed(2)} GP)`
      : 'Pending';
    const credPart = r.credits !== null ? `${r.credits} Cr` : 'Credits Pending';
    return `${r.serialNo}. ${r.shortName} | ${credPart} | ${marksPart} | Grade: ${gradePart}`;
  });

  const sgpaText =
    summary.overallSGPA !== null
      ? `${summary.overallSGPA.toFixed(2)} / 10.00`
      : summary.partialSGPA !== null
        ? `${summary.partialSGPA.toFixed(2)} / 10.00 (Partial — ${summary.partialSGPASubjectsCount}/9 subjects)`
        : 'Pending';

  const pctText =
    summary.theoryPercentageOutOfFullMax !== null
      ? `${summary.theoryPercentageOutOfFullMax.toFixed(2)}%`
      : summary.theoryPercentageCompleteOnly !== null
        ? `${summary.theoryPercentageCompleteOnly.toFixed(2)}% (Completed subjects)`
        : 'Pending';

  const footerLines = [
    '------------------------------------------------------------',
    `Internal Marks: ${summary.internalObtainedTotal.toFixed(2)} / ${summary.internalMaxTotal}`,
    `External Weighted Marks: ${summary.externalObtainedTotal.toFixed(2)} / ${summary.externalMaxTotal}`,
    `Total Theory Marks: ${summary.theoryObtainedTotal.toFixed(2)} / ${summary.theoryMaxTotal} (${pctText})`,
    `Total Semester Credits: ${summary.totalSemesterCredits}`,
    `Total Credit Points: ${summary.totalCreditPoints.toFixed(2)}`,
    `Overall SGPA: ${sgpaText}`,
    'Unofficial Academic Calculator | Estimated results are subject to university regulations.',
  ];

  return [...headerLines, ...subjectLines, ...footerLines].join('\n');
}

export function buildResultPDFDocument(
  state: CalculatorState,
  results: SubjectCalculationResult[],
  summary: SGPASummary
): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('CU Smart Academic Calculator', 14, 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(
    'Unofficial Academic Calculator Report — Chandigarh University Grading Reference',
    14,
    18.5
  );
  doc.setFontSize(8);
  doc.setTextColor(203, 213, 225);
  doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 24);
  doc.text('NOT AN AUTHENTICATED UNIVERSITY MARKSHEET', 196, 24, { align: 'right' });

  // Student Details Box
  doc.setTextColor(15, 23, 42);
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, 33, 182, 22, 2, 2, 'FD');

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.text('Student Name:', 18, 40);
  doc.text('UID:', 112, 40);
  doc.text('Programme:', 18, 46);
  doc.text('Semester:', 112, 46);
  doc.text('Section:', 18, 52);
  doc.text('Session:', 112, 52);

  doc.setFont('helvetica', 'normal');
  doc.text(state.studentInfo.name || 'Not Provided', 44, 40);
  doc.text(state.studentInfo.uid || 'Not Provided', 132, 40);
  doc.text(state.studentInfo.programme || 'Not Provided', 44, 46);
  doc.text(state.studentInfo.semester || 'Not Provided', 132, 46);
  doc.text(state.studentInfo.section || 'Not Provided', 44, 52);
  doc.text(state.studentInfo.academicSession || 'Not Provided', 132, 52);

  // 9-Column Subject Results Table
  const tableRows = results.map((r) => [
    r.name,
    !r.isTheory
      ? 'N/A'
      : r.internalObtained !== null
        ? r.internalObtained.toFixed(2)
        : r.internalStatus === 'partial'
          ? `${r.internalEnteredSoFar.toFixed(2)}*`
          : 'Pending',
    !r.isTheory
      ? 'N/A'
      : r.externalRawObtained !== null
        ? r.externalRawObtained.toFixed(2)
        : 'Pending',
    !r.isTheory
      ? 'N/A'
      : r.externalWeightedObtained !== null
        ? r.externalWeightedObtained.toFixed(2)
        : 'Pending',
    !r.isTheory
      ? state.subjects[r.id]?.gradeBased?.mode === 'marks-based' && r.finalMarks !== null
        ? `${r.finalMarks.toFixed(2)}/${r.finalMax}`
        : 'N/A'
      : r.finalMarks !== null
        ? r.finalMarks.toFixed(2)
        : 'Pending',
    r.activeGrade
      ? `${r.activeGrade}${r.gradeSource === 'estimated' ? '*' : ''}`
      : 'Pending',
    r.gradePoint !== null ? r.gradePoint.toFixed(2) : '—',
    r.credits !== null ? String(r.credits) : 'Pending',
    r.creditPoints !== null ? r.creditPoints.toFixed(2) : '—',
  ]);

  autoTable(doc, {
    startY: 60,
    head: [
      [
        'Subject',
        'Int /50',
        'EST /60',
        'EST /50',
        'Final /100',
        'Grade',
        'GP',
        'Cr',
        'Cr.Pts',
      ],
    ],
    body: tableRows,
    theme: 'grid',
    headStyles: {
      fillColor: [49, 46, 129],
      textColor: 255,
      fontSize: 7.5,
      fontStyle: 'bold',
    },
    bodyStyles: {
      fontSize: 7.5,
      textColor: [15, 23, 42],
    },
    columnStyles: {
      0: { cellWidth: 50 },
      1: { halign: 'right' },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right', fontStyle: 'bold' },
      5: { halign: 'center', fontStyle: 'bold' },
      6: { halign: 'right' },
      7: { halign: 'center' },
      8: { halign: 'right' },
    },
  });

  const afterTableY =
    (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 145;

  const sgpaLabel =
    summary.overallSGPA !== null
      ? `${summary.overallSGPA.toFixed(2)} / 10.00`
      : summary.partialSGPA !== null
        ? `${summary.partialSGPA.toFixed(2)} / 10.00 (Partial)`
        : 'Pending';

  const statusText =
    summary.subjectsPending > 0
      ? `Pending (${summary.subjectsPending} subject(s) incomplete)`
      : summary.subjectsNonPassing > 0
        ? `Attention (${summary.subjectsNonPassing} non-passing)`
        : 'Estimated Pass';

  autoTable(doc, {
    startY: afterTableY + 6,
    head: [['Overall Academic Summary (Unofficial Estimate)', 'Value']],
    body: [
      [
        `Total Internal Marks (out of ${summary.internalMaxTotal})`,
        `${summary.internalObtainedTotal.toFixed(2)} / ${summary.internalMaxTotal}`,
      ],
      [
        `Total External Weighted Marks (out of ${summary.externalMaxTotal})`,
        `${summary.externalObtainedTotal.toFixed(2)} / ${summary.externalMaxTotal}`,
      ],
      [
        `Total Theory Marks (out of ${summary.theoryMaxTotal})`,
        `${summary.theoryObtainedTotal.toFixed(2)} / ${summary.theoryMaxTotal}`,
      ],
      [
        'Overall Percentage',
        summary.theoryPercentageOutOfFullMax !== null
          ? `${summary.theoryPercentageOutOfFullMax.toFixed(2)}%`
          : summary.theoryPercentageCompleteOnly !== null
            ? `${summary.theoryPercentageCompleteOnly.toFixed(2)}% (Completed subjects only)`
            : 'Pending',
      ],
      ['Total Credits', String(summary.totalSemesterCredits)],
      ['Total Credit Points (Sum of Ci x Gi)', summary.totalCreditPoints.toFixed(2)],
      ['Overall SGPA out of 10 (Sum(Ci x Gi) / Sum(Ci))', sgpaLabel],
      ['Estimated Result Status', statusText],
    ],
    theme: 'striped',
    headStyles: { fillColor: [30, 41, 59], fontSize: 8 },
    bodyStyles: { fontSize: 8 },
  });

  const afterSummaryY =
    (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 215;

  if (afterSummaryY < 248) {
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.text(
      'Chandigarh University Grade-Point Reference (* = Provisional Estimate)',
      14,
      afterSummaryY + 6
    );

    autoTable(doc, {
      startY: afterSummaryY + 9,
      head: [['Grade', 'Performance', 'GP', 'Status', 'Grade', 'Performance', 'GP', 'Status']],
      body: [
        [
          CU_GRADING_SCHEME[0].grade,
          CU_GRADING_SCHEME[0].performance,
          '10.00',
          'Pass',
          CU_GRADING_SCHEME[6].grade,
          CU_GRADING_SCHEME[6].performance,
          '4.00',
          'Pass',
        ],
        [
          CU_GRADING_SCHEME[1].grade,
          CU_GRADING_SCHEME[1].performance,
          '9.00',
          'Pass',
          CU_GRADING_SCHEME[7].grade,
          CU_GRADING_SCHEME[7].performance,
          '0.00',
          'Non-passing',
        ],
        [
          CU_GRADING_SCHEME[2].grade,
          CU_GRADING_SCHEME[2].performance,
          '8.00',
          'Pass',
          CU_GRADING_SCHEME[8].grade,
          CU_GRADING_SCHEME[8].performance,
          '0.00',
          'Non-passing',
        ],
        [
          CU_GRADING_SCHEME[3].grade,
          CU_GRADING_SCHEME[3].performance,
          '7.00',
          'Pass',
          CU_GRADING_SCHEME[9].grade,
          CU_GRADING_SCHEME[9].performance,
          '0.00',
          'Incomplete',
        ],
        [
          CU_GRADING_SCHEME[4].grade,
          CU_GRADING_SCHEME[4].performance,
          '6.00',
          'Pass',
          CU_GRADING_SCHEME[10].grade,
          CU_GRADING_SCHEME[10].performance,
          '0.00',
          'Not Registered',
        ],
        [
          CU_GRADING_SCHEME[5].grade,
          CU_GRADING_SCHEME[5].performance,
          '5.00',
          'Pass',
          '',
          '',
          '',
          '',
        ],
      ],
      theme: 'plain',
      styles: { fontSize: 6.8, cellPadding: 1.1 },
      headStyles: { fillColor: [241, 245, 249], textColor: [30, 41, 59], fontStyle: 'bold' },
    });
  }

  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Unofficial Academic Calculator | Estimated results are subject to university regulations.',
    105,
    291,
    { align: 'center' }
  );

  return doc;
}

export function exportResultPDF(
  state: CalculatorState,
  results: SubjectCalculationResult[],
  summary: SGPASummary
): void {
  const doc = buildResultPDFDocument(state, results, summary);
  doc.save(`CU-Result-Sheet-${state.studentInfo.uid || 'Unofficial'}.pdf`);
}
