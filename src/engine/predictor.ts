import { DEFAULT_PROVISIONAL_BOUNDARIES, GRADE_MAP, PASSING_GRADES } from '@/config/grading';
import {
  estimateGradeFromPercentage,
  getGradeForTargetGradePoint,
  getMinPercentageForGrade,
} from '@/engine/grading';
import { calculateSGPAFromPairs } from '@/engine/sgpa';
import { getTheoryMaxTotals, resolveTheoryConfig } from '@/engine/subjects';
import { validateBoundaries } from '@/engine/validation';
import type {
  AutoAssignableGrade,
  CalculatorState,
  GradeBoundary,
  GradeLetter,
  GradingSettings,
  PlannerStrategy,
  PreviousSemesterEntry,
  SubjectCalculationResult,
} from '@/types/academic';

export interface ESTPredictionResult {
  subjectId: string;
  subjectName: string;
  internalMarks: number;
  internalMax: number;
  externalRawMax: number;
  externalWeightedMax: number;
  finalMax: number;
  targetFinalMarks: number;
  maxAchievableFinal: number;
  exactRequiredESTRaw: number;
  requiredESTRawCeil: number;
  requiredESTPercentage: number;
  alreadyAchieved: boolean;
  feasible: boolean;
  isProvisionalDueToPendingInternal: boolean;
  expectedFinalMarks: number | null;
  expectedPercentage: number | null;
  expectedGrade: GradeLetter | null;
  expectedGradePoint: number | null;
  warningMessage: string | null;
  successMessage: string | null;
}

export function predictESTForSubject(params: {
  subjectId: string;
  subjectName: string;
  internalMarks: number;
  internalMax: number;
  externalRawMax: number;
  externalWeightedMax: number;
  targetFinalMarks: number;
  gradingSettings: GradingSettings;
  isInternalComplete?: boolean;
}): ESTPredictionResult {
  const {
    subjectId,
    subjectName,
    internalMarks,
    internalMax,
    externalRawMax,
    externalWeightedMax,
    targetFinalMarks,
    gradingSettings,
    isInternalComplete = true,
  } = params;

  const finalMax = internalMax + externalWeightedMax;
  const maxAchievableFinal = internalMarks + externalWeightedMax;
  const exactRequiredESTRaw =
    externalWeightedMax > 0
      ? ((targetFinalMarks - internalMarks) * externalRawMax) / externalWeightedMax
      : Infinity;

  const requiredESTRawCeil =
    exactRequiredESTRaw <= 1e-9
      ? 0
      : Math.ceil(exactRequiredESTRaw - 1e-9);

  const requiredESTPercentage =
    externalRawMax > 0 ? (Math.max(0, exactRequiredESTRaw) / externalRawMax) * 100 : 0;

  const alreadyAchieved = exactRequiredESTRaw <= 1e-9;
  const feasible =
    targetFinalMarks <= maxAchievableFinal + 1e-9 &&
    exactRequiredESTRaw <= externalRawMax + 1e-9;

  let expectedFinalMarks: number | null = null;
  let expectedPercentage: number | null = null;
  let expectedGrade: GradeLetter | null = null;
  let expectedGradePoint: number | null = null;

  if (feasible) {
    const estUsed = Math.min(externalRawMax, Math.max(0, requiredESTRawCeil));
    const estWeighted =
      externalRawMax > 0 ? (estUsed / externalRawMax) * externalWeightedMax : 0;
    expectedFinalMarks = internalMarks + estWeighted;
    expectedPercentage = finalMax > 0 ? (expectedFinalMarks / finalMax) * 100 : 0;
    expectedGrade = estimateGradeFromPercentage(expectedPercentage, gradingSettings);
    expectedGradePoint = expectedGrade ? GRADE_MAP[expectedGrade].gradePoint : null;
  }

  let warningMessage: string | null = null;
  let successMessage: string | null = null;

  if (!feasible) {
    warningMessage = 'Target not achievable with current internal marks.';
  } else if (alreadyAchieved) {
    successMessage =
      'Aggregate marks target already reached (minimum additional EST marks = 0). Note: Do not assume a passing result based solely on aggregate marks if separate university EST passing requirements apply.';
  }

  return {
    subjectId,
    subjectName,
    internalMarks,
    internalMax,
    externalRawMax,
    externalWeightedMax,
    finalMax,
    targetFinalMarks,
    maxAchievableFinal,
    exactRequiredESTRaw,
    requiredESTRawCeil,
    requiredESTPercentage,
    alreadyAchieved,
    feasible,
    isProvisionalDueToPendingInternal: !isInternalComplete,
    expectedFinalMarks,
    expectedPercentage,
    expectedGrade,
    expectedGradePoint,
    warningMessage,
    successMessage,
  };
}

export type TargetCriteriaMode =
  | 'final-marks'
  | 'percentage'
  | 'grade'
  | 'grade-point'
  | 'sgpa';

export function resolveTargetFinalMarks(params: {
  mode: TargetCriteriaMode;
  value: number | AutoAssignableGrade;
  finalMax: number;
  boundaries: GradeBoundary[];
  subjectResult?: SubjectCalculationResult;
  allResults?: SubjectCalculationResult[];
}): { targetFinalMarks: number | null; note?: string } {
  const { mode, value, finalMax, boundaries, subjectResult, allResults } = params;

  if (mode === 'final-marks') {
    return { targetFinalMarks: Number(value) };
  }
  if (mode === 'percentage') {
    return { targetFinalMarks: (Number(value) / 100) * finalMax };
  }
  if (mode === 'grade') {
    const minPct = getMinPercentageForGrade(value as AutoAssignableGrade, boundaries);
    return { targetFinalMarks: (minPct / 100) * finalMax };
  }
  if (mode === 'grade-point') {
    const match = getGradeForTargetGradePoint(Number(value), boundaries);
    if (!match) {
      return { targetFinalMarks: null, note: 'No grade achieves that grade point.' };
    }
    return {
      targetFinalMarks: (match.minPercentage / 100) * finalMax,
      note: `Requires at least ${match.grade} (${GRADE_MAP[match.grade].gradePoint.toFixed(2)} GP, ≥${match.minPercentage}%)`,
    };
  }

  if (!subjectResult || !allResults) {
    return { targetFinalMarks: null, note: 'Subject data unavailable.' };
  }
  if (subjectResult.credits === null || subjectResult.credits <= 0) {
    return { targetFinalMarks: null, note: 'Assign credits to this subject to target an SGPA.' };
  }

  const targetSGPA = Number(value);
  let totalCredits = 0;
  let otherCreditPoints = 0;
  let missingOthers = 0;

  for (const r of allResults) {
    if (r.credits === null || r.credits <= 0) {
      return {
        targetFinalMarks: null,
        note: 'All subjects need assigned credits before targeting overall SGPA from a single subject.',
      };
    }
    totalCredits += r.credits;
    if (r.id !== subjectResult.id) {
      if (r.gradePoint !== null) {
        otherCreditPoints += r.credits * r.gradePoint;
      } else {
        missingOthers += 1;
      }
    }
  }

  if (missingOthers > 0) {
    return {
      targetFinalMarks: null,
      note: `${missingOthers} other subject(s) still have pending grades. Use the Target SGPA Planner for multi-subject optimization.`,
    };
  }

  const neededTotalCP = targetSGPA * totalCredits;
  const neededSubjectCP = neededTotalCP - otherCreditPoints;
  const neededGP = neededSubjectCP / subjectResult.credits;

  if (neededGP > 10 + 1e-9) {
    return {
      targetFinalMarks: finalMax + 1,
      note: `Requires ${neededGP.toFixed(2)} grade points in this subject alone (> 10.00 max).`,
    };
  }

  if (neededGP <= 0) {
    return {
      targetFinalMarks: 0,
      note: 'Target SGPA already met from other subjects; keep passing this subject.',
    };
  }

  const match = getGradeForTargetGradePoint(neededGP, boundaries);
  if (!match) {
    return { targetFinalMarks: null, note: 'Target grade point unreachable.' };
  }
  return {
    targetFinalMarks: (match.minPercentage / 100) * finalMax,
    note: `Requires ${match.grade} (${GRADE_MAP[match.grade].gradePoint.toFixed(2)} GP, ≥${match.minPercentage}%) in ${subjectResult.shortName}`,
  };
}

// ============================================================================
// Target SGPA Planner (Multiple-Choice Dynamic Programming Optimizer)
// ============================================================================

export interface PlannedSubjectRow {
  subjectId: string;
  subjectName: string;
  shortName: string;
  isTheory: boolean;
  credits: number;
  currentInternal: number | null;
  internalMax: number | null;
  externalRawMax: number | null;
  externalWeightedMax: number | null;
  targetESTRaw: number | null;
  targetESTPercentage: number | null;
  expectedFinal: number | null;
  requiredGrade: GradeLetter;
  gradePoint: number;
  creditPoints: number;
  improvementNeededLevel: 'none' | 'low' | 'medium' | 'high';
}

export interface TargetSGPAPlan {
  strategy: PlannerStrategy;
  feasible: boolean;
  hasMissingPrerequisites: boolean;
  targetSGPA: number;
  achievedSGPA: number;
  verifiedSGPA: number;
  maxPossibleSGPA: number;
  totalCredits: number;
  totalCreditPoints: number;
  totalMinimumESTMarks: number;
  totalMaxESTMarks: number;
  rows: PlannedSubjectRow[];
  subjectsRequiringMaxImprovement: string[];
  reasonIfInfeasible?: string;
  missingCreditsSubjects: string[];
}

interface CandidateOption {
  grade: AutoAssignableGrade;
  gradePoint: number;
  creditPoints: number;
  estRawRequired: number;
  estPctRequired: number;
  expectedFinal: number | null;
  cost: number;
}

export function planTargetSGPA(params: {
  state: CalculatorState;
  results: SubjectCalculationResult[];
  targetSGPA: number;
  strategy: PlannerStrategy;
  expectedGPGrade?: AutoAssignableGrade | 'auto';
  expectedUCGrade?: AutoAssignableGrade | 'auto';
  internalOverrides?: Record<string, number>;
}): TargetSGPAPlan {
  const {
    state,
    results,
    targetSGPA,
    strategy,
    expectedGPGrade = 'auto',
    expectedUCGrade = 'auto',
    internalOverrides = {},
  } = params;

  const missingCreditsSubjects = results
    .filter((r) => r.credits === null || r.credits <= 0)
    .map((r) => r.shortName);

  const boundaryValidation = validateBoundaries(state.gradingSettings.boundaries);
  const missingGradingConfig =
    !state.gradingSettings.useProvisionalBoundaries || !boundaryValidation.valid;

  if (missingCreditsSubjects.length > 0 || missingGradingConfig) {
    const reasons: string[] = [];
    if (missingCreditsSubjects.length > 0) {
      reasons.push(
        `Credits are missing for: ${missingCreditsSubjects.join(', ')}.`
      );
    }
    if (!state.gradingSettings.useProvisionalBoundaries) {
      reasons.push('Automatic grading boundaries are currently disabled in Settings.');
    } else if (!boundaryValidation.valid && boundaryValidation.error) {
      reasons.push(`Grading boundaries configuration error: ${boundaryValidation.error}`);
    }

    return {
      strategy,
      feasible: false,
      hasMissingPrerequisites: true,
      targetSGPA,
      achievedSGPA: 0,
      verifiedSGPA: 0,
      maxPossibleSGPA: 0,
      totalCredits: 0,
      totalCreditPoints: 0,
      totalMinimumESTMarks: 0,
      totalMaxESTMarks: 0,
      rows: [],
      subjectsRequiringMaxImprovement: [],
      missingCreditsSubjects,
      reasonIfInfeasible: reasons.join(' '),
    };
  }

  const boundaries = state.gradingSettings.boundaries.length
    ? state.gradingSettings.boundaries
    : DEFAULT_PROVISIONAL_BOUNDARIES;

  const totalCredits = results.reduce((sum, r) => sum + (r.credits ?? 0), 0);
  const candidateGradesAsc: AutoAssignableGrade[] = ['D', 'C', 'C+', 'B', 'B+', 'A', 'A+'];

  const subjectOptions: {
    res: SubjectCalculationResult;
    internalUsed: number | null;
    internalMax: number | null;
    extRawMax: number | null;
    extWeightedMax: number | null;
    options: CandidateOption[];
  }[] = [];

  for (const res of results) {
    const credits = res.credits!;
    if (!res.isTheory) {
      const locked =
        res.id === 'general-proficiency'
          ? expectedGPGrade !== 'auto'
            ? expectedGPGrade
            : null
          : expectedUCGrade !== 'auto'
            ? expectedUCGrade
            : null;

      const allowedGrades = locked ? [locked] : candidateGradesAsc;
      const options: CandidateOption[] = allowedGrades.map((grade, idx) => {
        const gp = GRADE_MAP[grade].gradePoint;
        const autoPenalty = locked ? 0 : idx * 0.5;
        return {
          grade,
          gradePoint: gp,
          creditPoints: credits * gp,
          estRawRequired: 0,
          estPctRequired: 0,
          expectedFinal: null,
          cost: autoPenalty,
        };
      });

      subjectOptions.push({
        res,
        internalUsed: null,
        internalMax: null,
        extRawMax: null,
        extWeightedMax: null,
        options,
      });
      continue;
    }

    const userSub = state.subjects[res.id];
    const totals = getTheoryMaxTotals(
      resolveTheoryConfig(state.theoryConfig, userSub?.theoryConfigOverride)
    );

    const internalUsed =
      internalOverrides[res.id] !== undefined
        ? Math.min(totals.internalMax, Math.max(0, internalOverrides[res.id]))
        : res.internalObtained ?? res.internalEnteredSoFar;

    const maxAchievableFinal = internalUsed + totals.externalWeightedMax;
    const options: CandidateOption[] = [];

    for (const grade of candidateGradesAsc) {
      const minPct = getMinPercentageForGrade(grade, boundaries);
      const minFinalRequired = (minPct / 100) * totals.finalMax;
      if (minFinalRequired > maxAchievableFinal + 1e-9) {
        continue;
      }
      const exactEST =
        totals.externalWeightedMax > 0
          ? ((minFinalRequired - internalUsed) * totals.externalRawMax) /
            totals.externalWeightedMax
          : 0;
      const estCeil =
        exactEST <= 1e-9 ? 0 : Math.min(totals.externalRawMax, Math.ceil(exactEST - 1e-9));
      const estPct =
        totals.externalRawMax > 0 ? (estCeil / totals.externalRawMax) * 100 : 0;
      const expectedFinal =
        internalUsed +
        (totals.externalRawMax > 0
          ? (estCeil / totals.externalRawMax) * totals.externalWeightedMax
          : 0);

      let cost = estCeil;
      if (strategy === 'balanced') {
        cost = estPct * estPct + estCeil * 0.01;
      } else if (strategy === 'high-credit') {
        cost = estCeil / (1 + credits * 0.35) + (10 - GRADE_MAP[grade].gradePoint) * credits * 0.05;
      }

      options.push({
        grade,
        gradePoint: GRADE_MAP[grade].gradePoint,
        creditPoints: credits * GRADE_MAP[grade].gradePoint,
        estRawRequired: estCeil,
        estPctRequired: estPct,
        expectedFinal,
        cost,
      });
    }

    if (options.length === 0) {
      options.push({
        grade: 'F',
        gradePoint: 0,
        creditPoints: 0,
        estRawRequired: totals.externalRawMax,
        estPctRequired: 100,
        expectedFinal: maxAchievableFinal,
        cost: 1e6,
      });
    }

    subjectOptions.push({
      res,
      internalUsed,
      internalMax: totals.internalMax,
      extRawMax: totals.externalRawMax,
      extWeightedMax: totals.externalWeightedMax,
      options,
    });
  }

  const maxBestOptions = subjectOptions.map((s) => s.options[s.options.length - 1]);
  const maxPossibleCP = maxBestOptions.reduce((sum, o) => sum + o.creditPoints, 0);
  const maxPossibleSGPA = totalCredits > 0 ? maxPossibleCP / totalCredits : 0;

  type DPState = { cost: number; choices: number[] };
  let dp = new Map<number, DPState>();
  dp.set(0, { cost: 0, choices: [] });

  for (let i = 0; i < subjectOptions.length; i += 1) {
    const nextDp = new Map<number, DPState>();
    const opts = subjectOptions[i].options;

    for (const [cpScaled, stateEntry] of dp.entries()) {
      for (let optIdx = 0; optIdx < opts.length; optIdx += 1) {
        const opt = opts[optIdx];
        const nextScaled = cpScaled + Math.round(opt.creditPoints * 100);
        const nextCost = stateEntry.cost + opt.cost;
        const existing = nextDp.get(nextScaled);
        if (!existing || nextCost < existing.cost - 1e-9) {
          nextDp.set(nextScaled, {
            cost: nextCost,
            choices: [...stateEntry.choices, optIdx],
          });
        }
      }
    }
    dp = nextDp;
  }

  const requiredScaledCP = targetSGPA * totalCredits * 100 - 1e-6;
  let bestMatch: DPState | null = null;
  let bestChoices: number[] | null = null;

  for (const [cpScaled, entry] of dp.entries()) {
    if (cpScaled >= requiredScaledCP) {
      if (!bestMatch || entry.cost < bestMatch.cost - 1e-9) {
        bestMatch = entry;
        bestChoices = entry.choices;
      }
    }
  }

  const feasible = bestChoices !== null && targetSGPA <= 10 + 1e-9 && targetSGPA >= 0;
  const chosenIndices =
    bestChoices ?? subjectOptions.map((s) => s.options.length - 1);

  const chosenOptions = chosenIndices.map(
    (optIdx, subjIdx) => subjectOptions[subjIdx].options[optIdx]
  );

  const verifiedCalc = calculateSGPAFromPairs(
    chosenOptions.map((opt, idx) => ({
      credits: subjectOptions[idx].res.credits!,
      gradePoint: opt.gradePoint,
    }))
  );

  const verifiedSGPA = verifiedCalc.sgpa ?? 0;
  const totalMinimumESTMarks = chosenOptions.reduce(
    (sum, o) => sum + o.estRawRequired,
    0
  );
  const totalMaxESTMarks = subjectOptions.reduce(
    (sum, s) => sum + (s.extRawMax ?? 0),
    0
  );

  const rows: PlannedSubjectRow[] = subjectOptions.map((s, idx) => {
    const opt = chosenOptions[idx];
    let improvementNeededLevel: PlannedSubjectRow['improvementNeededLevel'] = 'none';
    if (s.res.isTheory) {
      if (opt.estPctRequired >= 80) improvementNeededLevel = 'high';
      else if (opt.estPctRequired >= 60) improvementNeededLevel = 'medium';
      else if (opt.estPctRequired > 0) improvementNeededLevel = 'low';
    }

    return {
      subjectId: s.res.id,
      subjectName: s.res.name,
      shortName: s.res.shortName,
      isTheory: s.res.isTheory,
      credits: s.res.credits!,
      currentInternal: s.internalUsed,
      internalMax: s.internalMax,
      externalRawMax: s.extRawMax,
      externalWeightedMax: s.extWeightedMax,
      targetESTRaw: s.res.isTheory ? opt.estRawRequired : null,
      targetESTPercentage: s.res.isTheory ? opt.estPctRequired : null,
      expectedFinal: opt.expectedFinal,
      requiredGrade: opt.grade,
      gradePoint: opt.gradePoint,
      creditPoints: opt.creditPoints,
      improvementNeededLevel,
    };
  });

  const maxEstPct = Math.max(
    ...rows.filter((r) => r.isTheory).map((r) => r.targetESTPercentage ?? 0),
    0
  );
  const subjectsRequiringMaxImprovement = rows
    .filter(
      (r) =>
        r.isTheory &&
        r.targetESTPercentage !== null &&
        r.targetESTPercentage > 0 &&
        r.targetESTPercentage >= Math.max(70, maxEstPct - 10)
    )
    .map((r) => r.shortName);

  const reasonIfInfeasible = !feasible
    ? targetSGPA > 10
      ? 'Target SGPA cannot exceed 10.00.'
      : `Target SGPA (${targetSGPA.toFixed(2)}) exceeds the maximum achievable SGPA (${maxPossibleSGPA.toFixed(2)}) given current internal marks and expected GP/UC grades.`
    : undefined;

  return {
    strategy,
    feasible,
    hasMissingPrerequisites: false,
    targetSGPA,
    achievedSGPA: verifiedSGPA,
    verifiedSGPA,
    maxPossibleSGPA,
    totalCredits: verifiedCalc.totalCredits,
    totalCreditPoints: verifiedCalc.totalCreditPoints,
    totalMinimumESTMarks,
    totalMaxESTMarks,
    rows,
    subjectsRequiringMaxImprovement,
    reasonIfInfeasible,
    missingCreditsSubjects,
  };
}

// ============================================================================
// CGPA Calculator
// ============================================================================

export interface CGPASummary {
  previousCredits: number;
  previousCreditPoints: number;
  previousCGPA: number | null;
  latestPreviousSGPA: number | null;
  currentSemesterSGPA: number | null;
  currentSemesterCredits: number;
  projectedCGPA: number | null;
  totalCreditsWithCurrent: number;
  requiredFutureSGPA: number | null;
  isTargetCGPAFeasible: boolean | null;
  semestersChartData: {
    label: string;
    sgpa: number;
    cumulativeCGPA: number;
    credits: number;
    isCurrent?: boolean;
  }[];
}

export function calculateCGPASummary(params: {
  previousSemesters: PreviousSemesterEntry[];
  currentSGPA: number | null;
  currentCredits: number;
  targetCGPA: number;
  futurePlannedCredits: number;
}): CGPASummary {
  const {
    previousSemesters,
    currentSGPA,
    currentCredits,
    targetCGPA,
    futurePlannedCredits,
  } = params;

  const validPrev = [...previousSemesters]
    .filter(
      (s) =>
        s.sgpa !== null &&
        s.credits !== null &&
        Number.isFinite(s.sgpa) &&
        Number.isFinite(s.credits) &&
        s.credits > 0 &&
        s.sgpa >= 0 &&
        s.sgpa <= 10
    )
    .sort((a, b) => a.semesterNumber - b.semesterNumber);

  let runningCredits = 0;
  let runningCP = 0;
  const semestersChartData: CGPASummary['semestersChartData'] = [];

  for (const sem of validPrev) {
    const c = sem.credits!;
    const s = sem.sgpa!;
    runningCredits += c;
    runningCP += s * c;
    semestersChartData.push({
      label: `Sem ${sem.semesterNumber}`,
      sgpa: Number(s.toFixed(2)),
      cumulativeCGPA: Number((runningCP / runningCredits).toFixed(2)),
      credits: c,
    });
  }

  const previousCredits = runningCredits;
  const previousCreditPoints = runningCP;
  const previousCGPA = previousCredits > 0 ? previousCreditPoints / previousCredits : null;
  const latestPreviousSGPA =
    validPrev.length > 0 ? validPrev[validPrev.length - 1].sgpa : null;

  let totalCreditsWithCurrent = previousCredits;
  let totalCPWithCurrent = previousCreditPoints;

  if (currentSGPA !== null && currentCredits > 0) {
    totalCreditsWithCurrent += currentCredits;
    totalCPWithCurrent += currentSGPA * currentCredits;
    semestersChartData.push({
      label: 'Current',
      sgpa: Number(currentSGPA.toFixed(2)),
      cumulativeCGPA: Number((totalCPWithCurrent / totalCreditsWithCurrent).toFixed(2)),
      credits: currentCredits,
      isCurrent: true,
    });
  }

  const projectedCGPA =
    totalCreditsWithCurrent > 0
      ? totalCPWithCurrent / totalCreditsWithCurrent
      : null;

  let requiredFutureSGPA: number | null = null;
  let isTargetCGPAFeasible: boolean | null = null;

  if (futurePlannedCredits > 0 && targetCGPA >= 0 && targetCGPA <= 10) {
    const baseCredits = totalCreditsWithCurrent;
    const baseCP = totalCPWithCurrent;
    const totalFutureCredits = baseCredits + futurePlannedCredits;
    requiredFutureSGPA =
      (targetCGPA * totalFutureCredits - baseCP) / futurePlannedCredits;
    isTargetCGPAFeasible = requiredFutureSGPA <= 10 + 1e-9;
  }

  return {
    previousCredits,
    previousCreditPoints,
    previousCGPA,
    latestPreviousSGPA,
    currentSemesterSGPA: currentSGPA,
    currentSemesterCredits: currentCredits,
    projectedCGPA,
    totalCreditsWithCurrent,
    requiredFutureSGPA,
    isTargetCGPAFeasible,
    semestersChartData,
  };
}

export const SIMULATOR_GRADE_LIST: readonly GradeLetter[] = PASSING_GRADES;
