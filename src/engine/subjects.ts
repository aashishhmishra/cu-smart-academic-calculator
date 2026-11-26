import {
  DEFAULT_THEORY_CONFIG,
  SUBJECT_DEFINITIONS,
  createDefaultSubjectState,
} from '@/config/subjects';
import { estimateGradeFromPercentage, getGradeDefinition } from '@/engine/grading';
import {
  validateCredits,
  validateMark,
  validateSubComponentsTotal,
} from '@/engine/validation';
import type {
  GradingSettings,
  SubjectCalculationResult,
  SubjectDefinition,
  SubjectUserState,
  TheoryAssessmentConfig,
  WeightedComponentBreakdown,
} from '@/types/academic';

export function resolveTheoryConfig(
  globalConfig: TheoryAssessmentConfig,
  override?: Partial<TheoryAssessmentConfig>
): TheoryAssessmentConfig {
  return { ...globalConfig, ...(override ?? {}) };
}

export function getTheoryMaxTotals(config: TheoryAssessmentConfig): {
  internalMax: number;
  externalRawMax: number;
  externalWeightedMax: number;
  finalMax: number;
} {
  const internalMax =
    config.surpriseTestWeightedMax +
    config.attendanceWeightedMax +
    config.mst1WeightedMax +
    config.mst2WeightedMax +
    config.projectWeightedMax +
    config.assignmentWeightedMax;

  return {
    internalMax,
    externalRawMax: config.externalRawMax,
    externalWeightedMax: config.externalWeightedMax,
    finalMax: internalMax + config.externalWeightedMax,
  };
}

/**
 * Universal weighted marks formula:
 * Weighted Marks = (Obtained Raw Marks / Maximum Raw Marks) × Maximum Weighted Marks
 * Retains full floating-point precision internally.
 */
export function calculateWeightedMark(
  obtained: number | null,
  rawMax: number,
  weightedMax: number
): number | null {
  if (obtained === null || rawMax <= 0) return null;
  return (obtained / rawMax) * weightedMax;
}

export function calculateSubjectResult(
  definition: SubjectDefinition,
  userState: SubjectUserState | undefined,
  globalTheoryConfig: TheoryAssessmentConfig,
  gradingSettings: GradingSettings
): SubjectCalculationResult {
  const state = userState ?? createDefaultSubjectState(definition);
  const validationErrors: string[] = [];
  const missingReasons: string[] = [];

  const creditsValidation = validateCredits(state.credits);
  if (!creditsValidation.valid && creditsValidation.error) {
    validationErrors.push(creditsValidation.error);
  }
  const validCredits =
    state.credits !== null && creditsValidation.valid ? state.credits : null;
  if (validCredits === null) {
    missingReasons.push('Credits not assigned');
  }

  let components: WeightedComponentBreakdown[] = [];
  let internalObtained: number | null = null;
  let internalEnteredSoFar = 0;
  let internalEnteredMaxSoFar = 0;
  let internalMax = 0;
  let internalStatus: 'empty' | 'partial' | 'complete' = 'empty';
  let externalRawObtained: number | null = null;
  let externalRawMax: number | null = null;
  let externalWeightedObtained: number | null = null;
  let externalWeightedMax: number | null = null;
  let externalStatus: 'empty' | 'complete' | 'unsupported' = 'empty';
  let finalMarks: number | null = null;
  let finalMax: number | null = null;
  let percentage: number | null = null;
  let estimatedGrade = null;
  let gradeSource: SubjectCalculationResult['gradeSource'] = 'pending';

  if (definition.isTheory) {
    const config = resolveTheoryConfig(globalTheoryConfig, state.theoryConfigOverride);
    const input = state.theory ?? createDefaultSubjectState(definition).theory!;
    const maxTotals = getTheoryMaxTotals(config);
    internalMax = maxTotals.internalMax;
    externalRawMax = maxTotals.externalRawMax;
    externalWeightedMax = maxTotals.externalWeightedMax;
    finalMax = maxTotals.finalMax;

    const stVal = validateMark(input.surpriseTest, config.surpriseTestRawMax, 'Surprise Test');
    const attVal = validateMark(input.attendance, config.attendanceRawMax, 'Attendance');
    const mst1Val = validateMark(input.mst1, config.mst1RawMax, 'MST 1');
    const mst2Val = validateMark(input.mst2, config.mst2RawMax, 'MST 2');
    const estVal = validateMark(input.est, config.externalRawMax, 'External Theory / EST');

    for (const v of [stVal, attVal, mst1Val, mst2Val, estVal]) {
      if (!v.valid && v.error) validationErrors.push(v.error);
    }

    // Course Project / PBL / Case Study: single /30 OR split components totaling 30 (never double-counted)
    let projectRaw: number | null = null;
    if (input.projectMode === 'single') {
      const pVal = validateMark(input.project, config.projectRawMax, 'Course Project / PBL');
      if (!pVal.valid && pVal.error) validationErrors.push(pVal.error);
      projectRaw = input.project;
    } else {
      const splitTotalVal = validateSubComponentsTotal(
        input.projectSubComponents,
        config.projectRawMax,
        'Course Project / PBL'
      );
      if (!splitTotalVal.valid && splitTotalVal.error) {
        validationErrors.push(splitTotalVal.error);
      }
      for (const sub of input.projectSubComponents) {
        const sv = validateMark(sub.obtained, sub.rawMax, sub.name);
        if (!sv.valid && sv.error) validationErrors.push(sv.error);
      }
      const allProjectEntered =
        input.projectSubComponents.length > 0 &&
        input.projectSubComponents.every((s) => s.obtained !== null);
      if (allProjectEntered) {
        projectRaw = input.projectSubComponents.reduce(
          (sum, s) => sum + (s.obtained ?? 0),
          0
        );
      }
    }

    // Assignment: single /30 OR split components totaling 30 (never double-counted)
    let assignmentRaw: number | null = null;
    if (input.assignmentMode === 'single') {
      const aVal = validateMark(input.assignment, config.assignmentRawMax, 'Assignment');
      if (!aVal.valid && aVal.error) validationErrors.push(aVal.error);
      assignmentRaw = input.assignment;
    } else {
      const splitTotalVal = validateSubComponentsTotal(
        input.assignmentSubComponents,
        config.assignmentRawMax,
        'Assignment'
      );
      if (!splitTotalVal.valid && splitTotalVal.error) {
        validationErrors.push(splitTotalVal.error);
      }
      for (const sub of input.assignmentSubComponents) {
        const sv = validateMark(sub.obtained, sub.rawMax, sub.name);
        if (!sv.valid && sv.error) validationErrors.push(sv.error);
      }
      const allAssignEntered =
        input.assignmentSubComponents.length > 0 &&
        input.assignmentSubComponents.every((s) => s.obtained !== null);
      if (allAssignEntered) {
        assignmentRaw = input.assignmentSubComponents.reduce(
          (sum, s) => sum + (s.obtained ?? 0),
          0
        );
      }
    }

    const stWeighted = calculateWeightedMark(
      input.surpriseTest,
      config.surpriseTestRawMax,
      config.surpriseTestWeightedMax
    );
    const attWeighted = calculateWeightedMark(
      input.attendance,
      config.attendanceRawMax,
      config.attendanceWeightedMax
    );
    const mst1Weighted = calculateWeightedMark(
      input.mst1,
      config.mst1RawMax,
      config.mst1WeightedMax
    );
    const mst2Weighted = calculateWeightedMark(
      input.mst2,
      config.mst2RawMax,
      config.mst2WeightedMax
    );
    const projectWeighted = calculateWeightedMark(
      projectRaw,
      config.projectRawMax,
      config.projectWeightedMax
    );
    const assignmentWeighted = calculateWeightedMark(
      assignmentRaw,
      config.assignmentRawMax,
      config.assignmentWeightedMax
    );

    const partialProjectWeighted =
      projectWeighted !== null
        ? projectWeighted
        : input.projectMode === 'split'
          ? input.projectSubComponents.reduce(
              (acc, s) =>
                acc +
                (s.obtained !== null && config.projectRawMax > 0
                  ? (s.obtained / config.projectRawMax) * config.projectWeightedMax
                  : 0),
              0
            )
          : null;

    const partialAssignWeighted =
      assignmentWeighted !== null
        ? assignmentWeighted
        : input.assignmentMode === 'split'
          ? input.assignmentSubComponents.reduce(
              (acc, s) =>
                acc +
                (s.obtained !== null && config.assignmentRawMax > 0
                  ? (s.obtained / config.assignmentRawMax) * config.assignmentWeightedMax
                  : 0),
              0
            )
          : null;

    components = [
      {
        key: 'surpriseTest',
        label: 'Surprise Test',
        rawObtained: input.surpriseTest,
        rawMax: config.surpriseTestRawMax,
        weightedObtained: stWeighted,
        weightedMax: config.surpriseTestWeightedMax,
        isPending: input.surpriseTest === null,
      },
      {
        key: 'attendance',
        label: 'Attendance Marks',
        rawObtained: input.attendance,
        rawMax: config.attendanceRawMax,
        weightedObtained: attWeighted,
        weightedMax: config.attendanceWeightedMax,
        isPending: input.attendance === null,
      },
      {
        key: 'mst1',
        label: 'Mid-Semester Test 1 (MST 1)',
        rawObtained: input.mst1,
        rawMax: config.mst1RawMax,
        weightedObtained: mst1Weighted,
        weightedMax: config.mst1WeightedMax,
        isPending: input.mst1 === null,
      },
      {
        key: 'mst2',
        label: 'Mid-Semester Test 2 (MST 2)',
        rawObtained: input.mst2,
        rawMax: config.mst2RawMax,
        weightedObtained: mst2Weighted,
        weightedMax: config.mst2WeightedMax,
        isPending: input.mst2 === null,
      },
      {
        key: 'project',
        label: 'Course Project / PBL / Case Study',
        rawObtained: projectRaw,
        rawMax: config.projectRawMax,
        weightedObtained: projectWeighted,
        weightedMax: config.projectWeightedMax,
        isPending: projectRaw === null,
      },
      {
        key: 'assignment',
        label: 'Assignment',
        rawObtained: assignmentRaw,
        rawMax: config.assignmentRawMax,
        weightedObtained: assignmentWeighted,
        weightedMax: config.assignmentWeightedMax,
        isPending: assignmentRaw === null,
      },
    ];

    const enteredCount = components.filter((c) => !c.isPending).length;
    internalEnteredSoFar =
      (stWeighted ?? 0) +
      (attWeighted ?? 0) +
      (mst1Weighted ?? 0) +
      (mst2Weighted ?? 0) +
      (partialProjectWeighted ?? 0) +
      (partialAssignWeighted ?? 0);

    internalEnteredMaxSoFar = components.reduce(
      (sum, c) => sum + (c.isPending ? 0 : c.weightedMax),
      0
    );

    const anySplitSubEntered =
      (input.projectMode === 'split' &&
        input.projectSubComponents.some((s) => s.obtained !== null)) ||
      (input.assignmentMode === 'split' &&
        input.assignmentSubComponents.some((s) => s.obtained !== null));

    if (enteredCount === 0 && !anySplitSubEntered) {
      internalStatus = 'empty';
      missingReasons.push('Internal marks not entered');
    } else if (enteredCount < components.length) {
      internalStatus = 'partial';
      missingReasons.push(`${components.length - enteredCount} internal component(s) pending`);
    } else {
      internalStatus = 'complete';
      internalObtained =
        (stWeighted ?? 0) +
        (attWeighted ?? 0) +
        (mst1Weighted ?? 0) +
        (mst2Weighted ?? 0) +
        (projectWeighted ?? 0) +
        (assignmentWeighted ?? 0);
      internalEnteredSoFar = internalObtained;
    }

    externalRawObtained = input.est;
    externalWeightedObtained = calculateWeightedMark(
      input.est,
      config.externalRawMax,
      config.externalWeightedMax
    );
    if (input.est === null) {
      externalStatus = 'empty';
      missingReasons.push('EST marks pending');
    } else {
      externalStatus = 'complete';
    }

    if (
      internalStatus === 'complete' &&
      internalObtained !== null &&
      externalStatus === 'complete' &&
      externalWeightedObtained !== null &&
      finalMax > 0
    ) {
      finalMarks = internalObtained + externalWeightedObtained;
      percentage = (finalMarks / finalMax) * 100;
      estimatedGrade = estimateGradeFromPercentage(percentage, gradingSettings);
    }
  } else {
    // Grade-based Subjects — General Proficiency (GP) and UC
    const input = state.gradeBased ?? createDefaultSubjectState(definition).gradeBased!;
    externalStatus = 'unsupported';
    internalStatus = 'empty';

    if (input.mode === 'direct-grade') {
      if (input.directGrade) {
        estimatedGrade = input.directGrade;
        gradeSource = 'direct';
      } else {
        missingReasons.push('Grade not selected');
      }
    } else {
      if (!Number.isFinite(input.maxMarks) || input.maxMarks <= 0) {
        validationErrors.push(`${definition.shortName} maximum marks must be positive.`);
      } else {
        const mVal = validateMark(input.obtainedMarks, input.maxMarks, `${definition.shortName} Marks`);
        if (!mVal.valid && mVal.error) validationErrors.push(mVal.error);

        if (input.obtainedMarks !== null && mVal.valid) {
          finalMarks = input.obtainedMarks;
          finalMax = input.maxMarks;
          percentage = (input.obtainedMarks / input.maxMarks) * 100;
          estimatedGrade = estimateGradeFromPercentage(percentage, gradingSettings);
        } else {
          missingReasons.push('Marks not entered');
        }
      }
    }
  }

  const manualGrade = state.manualGrade ?? null;
  const activeGrade = manualGrade ?? estimatedGrade;

  if (manualGrade) {
    gradeSource = 'manual';
  } else if (estimatedGrade && gradeSource !== 'direct') {
    gradeSource = 'estimated';
  } else if (!activeGrade && !missingReasons.includes('Grade not selected')) {
    if (definition.isTheory && !gradingSettings.useProvisionalBoundaries && percentage !== null) {
      missingReasons.push('Provisional grade scale disabled — select manual grade or enable scale');
    }
  }

  const gradeDef = getGradeDefinition(activeGrade);
  const estGradeDef = getGradeDefinition(estimatedGrade);

  const gradePoint = gradeDef ? gradeDef.gradePoint : null;
  const creditPoints =
    gradePoint !== null && validCredits !== null ? gradePoint * validCredits : null;

  const estimatedGradePoint = estGradeDef ? estGradeDef.gradePoint : null;
  const estimatedCreditPoints =
    estimatedGradePoint !== null && validCredits !== null
      ? estimatedGradePoint * validCredits
      : null;

  const resultStatus = gradeDef ? gradeDef.resultStatus : 'Pending';
  const isPendingData =
    validCredits === null || activeGrade === null || validationErrors.length > 0;

  return {
    id: definition.id,
    serialNo: definition.serialNo,
    name: definition.name,
    shortName: definition.shortName,
    assessmentType: definition.assessmentType,
    isTheory: definition.isTheory,
    credits: validCredits,
    components,
    internalObtained,
    internalEnteredSoFar,
    internalEnteredMaxSoFar,
    internalMax,
    internalStatus,
    externalRawObtained,
    externalRawMax,
    externalWeightedObtained,
    externalWeightedMax,
    externalStatus,
    finalMarks,
    finalMax,
    percentage,
    estimatedGrade,
    manualGrade,
    activeGrade,
    gradeSource,
    gradeDefinition: gradeDef,
    gradePoint,
    creditPoints,
    estimatedGradePoint,
    estimatedCreditPoints,
    resultStatus,
    isPendingData,
    missingReasons,
    hasValidationErrors: validationErrors.length > 0,
    validationErrors,
  };
}

export function calculateAllSubjects(
  subjectsState: Record<string, SubjectUserState>,
  globalTheoryConfig: TheoryAssessmentConfig = DEFAULT_THEORY_CONFIG,
  gradingSettings: GradingSettings
): SubjectCalculationResult[] {
  return SUBJECT_DEFINITIONS.map((def) =>
    calculateSubjectResult(
      def,
      subjectsState[def.id],
      globalTheoryConfig,
      gradingSettings
    )
  );
}
