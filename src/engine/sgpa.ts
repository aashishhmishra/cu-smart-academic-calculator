import { CU_GRADING_SCHEME } from '@/config/grading';
import { estimateGradeFromPercentage, getGradePoint, isPassingGrade } from '@/engine/grading';
import { getTheoryMaxTotals, resolveTheoryConfig } from '@/engine/subjects';
import type {
  CalculatorState,
  GradeLetter,
  IncompleteRule,
  SubjectCalculationResult,
} from '@/types/academic';

export interface GradeDistributionItem {
  grade: GradeLetter;
  count: number;
  hex: string;
}

export interface SGPASummary {
  totalSubjects: number;
  theorySubjectsCount: number;
  additionalSubjectsCount: number;
  configuredCreditsCount: number;
  missingCreditsSubjects: string[];
  totalSemesterCredits: number;
  eligibleSGPAIncludedCredits: number;
  totalCreditPoints: number;
  overallSGPA: number | null;
  partialSGPA: number | null;
  partialSGPACredits: number;
  partialSGPASubjectsCount: number;
  estimatedSGPA: number | null;
  estimatedPartialSGPA: number | null;
  officialGradeSGPA: number | null;
  officialSGPASubjectsCount: number;
  officialSGPACredits: number;
  maximumAchievableSGPA: number;
  isAllSGPAReady: boolean;
  excludedSubjects: { id: string; shortName: string; grade: GradeLetter }[];

  // Marks summary across 7 theory subjects (350 internal + 350 external = 700)
  internalObtainedTotal: number;
  internalMaxTotal: number;
  internalPercentage: number | null;
  internalCompletedSubjects: number;

  externalObtainedTotal: number;
  externalMaxTotal: number;
  externalPercentage: number | null;
  externalCompletedSubjects: number;

  theoryObtainedTotal: number;
  theoryCompletedMaxTotal: number;
  theoryMaxTotal: number;
  theoryPercentageCompleteOnly: number | null;
  theoryPercentageOutOfFullMax: number | null;
  theoryCompletedSubjects: number;

  // Separate combined marks summary if GP/UC has marks-based configured
  hasConfiguredGradeBasedMarks: boolean;
  combinedMarksObtained: number;
  combinedMarksMax: number;
  combinedPercentage: number | null;

  // Grade distribution and highlights
  gradeDistribution: GradeDistributionItem[];
  subjectsPassed: number;
  subjectsNonPassing: number;
  subjectsIncompleteOrUnregistered: number;
  subjectsPending: number;
  pendingAssessmentsCount: number;
  highestScoringSubject: SubjectCalculationResult | null;
  lowestScoringSubject: SubjectCalculationResult | null;
}

function shouldExcludeByRule(
  grade: GradeLetter | null,
  rule: IncompleteRule
): boolean {
  if (!grade) return false;
  if (grade === 'I' && (rule === 'exclude-i' || rule === 'exclude-ix')) return true;
  if (grade === 'X' && (rule === 'exclude-x' || rule === 'exclude-ix')) return true;
  return false;
}

export function calculateSGPAFromPairs(
  entries: { credits: number; gradePoint: number }[]
): { sgpa: number | null; totalCredits: number; totalCreditPoints: number } {
  const totalCredits = entries.reduce((sum, e) => sum + e.credits, 0);
  const totalCreditPoints = entries.reduce(
    (sum, e) => sum + e.credits * e.gradePoint,
    0
  );
  if (totalCredits <= 0) {
    return { sgpa: null, totalCredits: 0, totalCreditPoints: 0 };
  }
  return {
    sgpa: totalCreditPoints / totalCredits,
    totalCredits,
    totalCreditPoints,
  };
}

export function calculateOverallAcademicSummary(
  results: SubjectCalculationResult[],
  state: CalculatorState
): SGPASummary {
  const { incompleteRule } = state.gradingSettings;
  const theoryResults = results.filter((r) => r.isTheory);
  const additionalResults = results.filter((r) => !r.isTheory);

  const missingCreditsSubjects = results
    .filter((r) => r.credits === null)
    .map((r) => r.shortName);

  const totalSemesterCredits = results.reduce(
    (sum, r) => sum + (r.credits ?? 0),
    0
  );

  const activePairs: { credits: number; gradePoint: number }[] = [];
  const excludedSubjects: { id: string; shortName: string; grade: GradeLetter }[] = [];
  const estimatedPairs: { credits: number; gradePoint: number }[] = [];
  const officialPairs: { credits: number; gradePoint: number }[] = [];

  let allSubjectsHaveGradeAndCredits = true;
  let allEstimatedHaveGradeAndCredits = true;

  for (const res of results) {
    const excluded = shouldExcludeByRule(res.activeGrade, incompleteRule);
    if (excluded && res.activeGrade) {
      excludedSubjects.push({
        id: res.id,
        shortName: res.shortName,
        grade: res.activeGrade,
      });
    } else if (res.credits !== null && res.gradePoint !== null) {
      activePairs.push({ credits: res.credits, gradePoint: res.gradePoint });
    } else {
      allSubjectsHaveGradeAndCredits = false;
    }

    const estExcluded = shouldExcludeByRule(res.estimatedGrade, incompleteRule);
    if (!estExcluded) {
      if (res.credits !== null && res.estimatedGradePoint !== null) {
        estimatedPairs.push({
          credits: res.credits,
          gradePoint: res.estimatedGradePoint,
        });
      } else {
        allEstimatedHaveGradeAndCredits = false;
      }
    }

    const manualExcluded = shouldExcludeByRule(res.manualGrade, incompleteRule);
    if (!manualExcluded && res.credits !== null && res.manualGrade !== null) {
      const gp = getGradePoint(res.manualGrade);
      if (gp !== null) {
        officialPairs.push({ credits: res.credits, gradePoint: gp });
      }
    }
  }

  const activeCalc = calculateSGPAFromPairs(activePairs);
  const estCalc = calculateSGPAFromPairs(estimatedPairs);
  const offCalc = calculateSGPAFromPairs(officialPairs);

  const isAllSGPAReady =
    allSubjectsHaveGradeAndCredits &&
    missingCreditsSubjects.length === 0 &&
    activeCalc.totalCredits > 0;

  const overallSGPA = isAllSGPAReady ? activeCalc.sgpa : null;
  const estimatedSGPA =
    allEstimatedHaveGradeAndCredits &&
    missingCreditsSubjects.length === 0 &&
    estCalc.totalCredits > 0
      ? estCalc.sgpa
      : null;

  const nonExcludedCount = results.length - excludedSubjects.length;
  const officialGradeSGPA =
    officialPairs.length === nonExcludedCount &&
    missingCreditsSubjects.length === 0 &&
    offCalc.totalCredits > 0
      ? offCalc.sgpa
      : null;

  // Maximum Achievable SGPA
  let maxAchievableNum = 0;
  let maxAchievableDen = 0;
  for (const res of results) {
    const creditWeight = res.credits ?? (totalSemesterCredits === 0 ? 1 : 0);
    if (creditWeight <= 0) continue;

    let maxGP = 10.0;
    if (res.manualGrade) {
      maxGP = getGradePoint(res.manualGrade) ?? 0;
    } else if (res.isTheory) {
      const userSub = state.subjects[res.id];
      const maxFinal = res.finalMax ?? 100;
      const cfg = resolveTheoryConfig(
        state.theoryConfig,
        userSub?.theoryConfigOverride
      );
      const totals = getTheoryMaxTotals(cfg);
      const remainingInternalMax = res.components.reduce(
        (sum, c) => sum + (c.isPending ? c.weightedMax : 0),
        0
      );
      const bestInternal = res.internalEnteredSoFar + remainingInternalMax;
      const bestExternal =
        res.externalWeightedObtained !== null
          ? res.externalWeightedObtained
          : totals.externalWeightedMax;
      const maxPossibleFinal = bestInternal + bestExternal;
      const maxPct = maxFinal > 0 ? (maxPossibleFinal / maxFinal) * 100 : 100;
      const maxGrade = estimateGradeFromPercentage(maxPct, state.gradingSettings);
      maxGP = getGradePoint(maxGrade) ?? 10.0;
    } else {
      const userSub = state.subjects[res.id];
      if (userSub?.gradeBased?.mode === 'marks-based' && res.gradePoint !== null) {
        maxGP = res.gradePoint;
      } else if (res.gradePoint !== null) {
        maxGP = res.gradePoint;
      } else {
        maxGP = 10.0;
      }
    }

    maxAchievableNum += creditWeight * maxGP;
    maxAchievableDen += creditWeight;
  }
  const maximumAchievableSGPA =
    maxAchievableDen > 0 ? maxAchievableNum / maxAchievableDen : 10.0;

  // Theory marks & percentages (350 internal + 350 external = 700 total)
  const internalObtainedTotal = theoryResults.reduce(
    (sum, r) => sum + r.internalEnteredSoFar,
    0
  );
  const internalMaxTotal = theoryResults.reduce(
    (sum, r) => sum + r.internalMax,
    0
  );
  const internalEnteredMaxTotal = theoryResults.reduce(
    (sum, r) => sum + r.internalEnteredMaxSoFar,
    0
  );
  const internalCompletedSubjects = theoryResults.filter(
    (r) => r.internalStatus === 'complete'
  ).length;

  const externalObtainedTotal = theoryResults.reduce(
    (sum, r) => sum + (r.externalWeightedObtained ?? 0),
    0
  );
  const externalMaxTotal = theoryResults.reduce(
    (sum, r) => sum + (r.externalWeightedMax ?? 0),
    0
  );
  const externalEnteredMaxTotal = theoryResults.reduce(
    (sum, r) =>
      sum + (r.externalWeightedObtained !== null ? r.externalWeightedMax ?? 0 : 0),
    0
  );
  const externalCompletedSubjects = theoryResults.filter(
    (r) => r.externalStatus === 'complete'
  ).length;

  const theoryCompleted = theoryResults.filter((r) => r.finalMarks !== null);
  const theoryObtainedTotal = theoryResults.reduce(
    (sum, r) => sum + r.internalEnteredSoFar + (r.externalWeightedObtained ?? 0),
    0
  );
  const theoryMaxTotal = theoryResults.reduce(
    (sum, r) => sum + (r.finalMax ?? 100),
    0
  );
  const theoryCompletedMaxTotal = theoryCompleted.reduce(
    (sum, r) => sum + (r.finalMax ?? 100),
    0
  );
  const theoryCompletedObtained = theoryCompleted.reduce(
    (sum, r) => sum + (r.finalMarks ?? 0),
    0
  );

  const internalPercentage =
    internalEnteredMaxTotal > 0 && internalMaxTotal > 0
      ? (internalObtainedTotal / internalMaxTotal) * 100
      : null;

  const externalPercentage =
    externalEnteredMaxTotal > 0 && externalMaxTotal > 0
      ? (externalObtainedTotal / externalMaxTotal) * 100
      : null;

  const theoryPercentageCompleteOnly =
    theoryCompletedMaxTotal > 0
      ? (theoryCompletedObtained / theoryCompletedMaxTotal) * 100
      : null;

  const theoryPercentageOutOfFullMax =
    theoryCompleted.length === theoryResults.length && theoryMaxTotal > 0
      ? (theoryCompletedObtained / theoryMaxTotal) * 100
      : null;

  // Separately labelled combined marks summary for GP/UC marks-based mode
  const marksBasedAdditional = additionalResults.filter((r) => {
    const sub = state.subjects[r.id];
    return (
      sub?.gradeBased?.mode === 'marks-based' &&
      r.finalMax !== null &&
      r.finalMarks !== null
    );
  });
  const hasConfiguredGradeBasedMarks = marksBasedAdditional.length > 0;
  const combinedMarksObtained =
    theoryCompletedObtained +
    marksBasedAdditional.reduce((sum, r) => sum + (r.finalMarks ?? 0), 0);
  const combinedMarksMax =
    theoryMaxTotal +
    marksBasedAdditional.reduce((sum, r) => sum + (r.finalMax ?? 0), 0);
  const combinedPercentage =
    hasConfiguredGradeBasedMarks && combinedMarksMax > 0
      ? (combinedMarksObtained / combinedMarksMax) * 100
      : null;

  // Grade distribution and outcome counts
  const gradeCounts = new Map<GradeLetter, number>();
  let subjectsPassed = 0;
  let subjectsNonPassing = 0;
  let subjectsIncompleteOrUnregistered = 0;
  let subjectsPending = 0;

  for (const res of results) {
    if (!res.activeGrade) {
      subjectsPending += 1;
    } else {
      gradeCounts.set(res.activeGrade, (gradeCounts.get(res.activeGrade) ?? 0) + 1);
      if (isPassingGrade(res.activeGrade)) {
        subjectsPassed += 1;
      } else if (res.activeGrade === 'E' || res.activeGrade === 'F') {
        subjectsNonPassing += 1;
      } else {
        subjectsIncompleteOrUnregistered += 1;
      }
    }
  }

  const gradeDistribution: GradeDistributionItem[] = CU_GRADING_SCHEME.filter((g) =>
    gradeCounts.has(g.grade)
  ).map((g) => ({
    grade: g.grade,
    count: gradeCounts.get(g.grade) ?? 0,
    hex: g.hex,
  }));

  const pendingAssessmentsCount =
    theoryResults.reduce(
      (sum, r) =>
        sum +
        r.components.filter((c) => c.isPending).length +
        (r.externalStatus === 'empty' ? 1 : 0),
      0
    ) + additionalResults.filter((r) => !r.activeGrade).length;

  const scoredTheory = theoryResults.filter((r) => r.percentage !== null);
  let highestScoringSubject: SubjectCalculationResult | null = null;
  let lowestScoringSubject: SubjectCalculationResult | null = null;
  for (const sub of scoredTheory) {
    if (
      highestScoringSubject === null ||
      (sub.percentage ?? -1) > (highestScoringSubject.percentage ?? -1)
    ) {
      highestScoringSubject = sub;
    }
    if (
      lowestScoringSubject === null ||
      (sub.percentage ?? 999) < (lowestScoringSubject.percentage ?? 999)
    ) {
      lowestScoringSubject = sub;
    }
  }

  return {
    totalSubjects: results.length,
    theorySubjectsCount: theoryResults.length,
    additionalSubjectsCount: additionalResults.length,
    configuredCreditsCount: results.filter((r) => r.credits !== null).length,
    missingCreditsSubjects,
    totalSemesterCredits,
    eligibleSGPAIncludedCredits: activeCalc.totalCredits,
    totalCreditPoints: activeCalc.totalCreditPoints,
    overallSGPA,
    partialSGPA: activeCalc.sgpa,
    partialSGPACredits: activeCalc.totalCredits,
    partialSGPASubjectsCount: activePairs.length,
    estimatedSGPA,
    estimatedPartialSGPA: estCalc.sgpa,
    officialGradeSGPA,
    officialSGPASubjectsCount: officialPairs.length,
    officialSGPACredits: offCalc.totalCredits,
    maximumAchievableSGPA,
    isAllSGPAReady,
    excludedSubjects,
    internalObtainedTotal,
    internalMaxTotal,
    internalPercentage,
    internalCompletedSubjects,
    externalObtainedTotal,
    externalMaxTotal,
    externalPercentage,
    externalCompletedSubjects,
    theoryObtainedTotal,
    theoryCompletedMaxTotal,
    theoryMaxTotal,
    theoryPercentageCompleteOnly,
    theoryPercentageOutOfFullMax,
    theoryCompletedSubjects: theoryCompleted.length,
    hasConfiguredGradeBasedMarks,
    combinedMarksObtained,
    combinedMarksMax,
    combinedPercentage,
    gradeDistribution,
    subjectsPassed,
    subjectsNonPassing,
    subjectsIncompleteOrUnregistered,
    subjectsPending,
    pendingAssessmentsCount,
    highestScoringSubject,
    lowestScoringSubject,
  };
}
