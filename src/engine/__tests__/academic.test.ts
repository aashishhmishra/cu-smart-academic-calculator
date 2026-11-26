import { describe, expect, it } from 'vitest';
import { DEFAULT_PROVISIONAL_BOUNDARIES, GRADE_MAP } from '@/config/grading';
import {
  DEFAULT_THEORY_CONFIG,
  EXAMPLE_TESTING_CREDITS,
  SUBJECT_DEFINITIONS,
  createDefaultSubjectState,
} from '@/config/subjects';
import { estimateGradeFromPercentage } from '@/engine/grading';
import {
  calculateCGPASummary,
  planTargetSGPA,
  predictESTForSubject,
} from '@/engine/predictor';
import { calculateOverallAcademicSummary } from '@/engine/sgpa';
import { calculateAllSubjects, calculateSubjectResult } from '@/engine/subjects';
import { validateBoundaries, validateMark } from '@/engine/validation';
import { buildResultCSVContent, buildResultPDFDocument } from '@/lib/export';
import {
  CURRENT_SCHEMA_VERSION,
  createInitialCalculatorState,
  createSampleDemoState,
  mergeWithDefaultState,
} from '@/lib/storage';
import type { CalculatorState, GradingSettings, SubjectUserState } from '@/types/academic';

const defaultGradingSettings: GradingSettings = {
  useProvisionalBoundaries: true,
  boundaries: DEFAULT_PROVISIONAL_BOUNDARIES,
  incompleteRule: 'include-zero',
  includeConfiguredGradeBasedMarksInCombinedSummary: false,
};

function createBaseState(): CalculatorState {
  const subjects: Record<string, SubjectUserState> = {};
  for (const def of SUBJECT_DEFINITIONS) {
    subjects[def.id] = createDefaultSubjectState(def);
  }
  return {
    version: CURRENT_SCHEMA_VERSION,
    theme: 'light',
    studentInfo: {
      name: '',
      uid: '',
      programme: '',
      semester: '',
      section: '',
      academicSession: '',
    },
    theoryConfig: DEFAULT_THEORY_CONFIG,
    gradingSettings: defaultGradingSettings,
    subjects,
    targetSGPA: 8.5,
    previousSemesters: [],
    targetCGPA: 8.5,
    futurePlannedCredits: 24,
    legacyBusinessEconomicsMigration: null,
  };
}

describe('CU Smart Academic Calculator — Unified 50/50 Theory & Grading Tests', () => {
  it('Test Case 1 — Business Economics and all 7 theory subjects use the unified 50/50 scheme', () => {
    const theoryDefs = SUBJECT_DEFINITIONS.filter((s) => s.isTheory);
    expect(theoryDefs.length).toBe(7);

    for (const def of theoryDefs) {
      const state = createDefaultSubjectState(def);
      state.credits = 4;
      state.theory = {
        ...state.theory!,
        surpriseTest: 8,
        attendance: 2,
        mst1: 16,
        mst2: 18,
        projectMode: 'single',
        project: 25,
        assignmentMode: 'single',
        assignment: 27,
        est: 48,
      };

      const result = calculateSubjectResult(
        def,
        state,
        DEFAULT_THEORY_CONFIG,
        defaultGradingSettings
      );

      expect(result.components.find((c) => c.key === 'surpriseTest')?.weightedObtained).toBeCloseTo(3.2, 6);
      expect(result.components.find((c) => c.key === 'attendance')?.weightedObtained).toBeCloseTo(2.0, 6);
      expect(result.components.find((c) => c.key === 'mst1')?.weightedObtained).toBeCloseTo(8.0, 6);
      expect(result.components.find((c) => c.key === 'mst2')?.weightedObtained).toBeCloseTo(9.0, 6);
      expect(result.components.find((c) => c.key === 'project')?.weightedObtained).toBeCloseTo(10.0, 6);
      expect(result.components.find((c) => c.key === 'assignment')?.weightedObtained).toBeCloseTo(10.8, 6);
      expect(result.components.some((c) => c.key === 'quiz')).toBe(false);

      expect(result.internalObtained).toBeCloseTo(43.0, 6);
      expect(result.internalMax).toBe(50);
      expect(result.externalWeightedObtained).toBeCloseTo(40.0, 6);
      expect(result.externalWeightedMax).toBe(50);
      expect(result.finalMarks).toBeCloseTo(83.0, 6);
      expect(result.finalMax).toBe(100);
      expect(result.estimatedGrade).toBe('A');
      expect(result.gradePoint).toBe(9.0);
    }
  });

  it('Test Case 2 — Full Marks across unified theory scheme', () => {
    const def = SUBJECT_DEFINITIONS.find((s) => s.id === 'business-economics')!;
    const state = createDefaultSubjectState(def);
    state.credits = 4;
    state.theory = {
      ...state.theory!,
      surpriseTest: 10,
      attendance: 2,
      mst1: 20,
      mst2: 20,
      project: 30,
      assignment: 30,
      est: 60,
    };

    const result = calculateSubjectResult(
      def,
      state,
      DEFAULT_THEORY_CONFIG,
      defaultGradingSettings
    );

    expect(result.internalObtained).toBe(50);
    expect(result.externalWeightedObtained).toBe(50);
    expect(result.finalMarks).toBe(100);
    expect(result.estimatedGrade).toBe('A+');
    expect(result.gradePoint).toBe(10);
  });

  it('Split sub-components totaling 30 match single-entry precision and do not double count', () => {
    const def = SUBJECT_DEFINITIONS.find((s) => s.id === 'business-economics')!;
    const state = createDefaultSubjectState(def);
    state.theory = {
      ...state.theory!,
      surpriseTest: 8,
      attendance: 2,
      mst1: 16,
      mst2: 18,
      projectMode: 'split',
      project: 30, // stale combined value must be ignored in split mode
      projectSubComponents: [
        { id: 'p1', name: 'Synopsis', rawMax: 10, obtained: 8 },
        { id: 'p2', name: 'Report', rawMax: 10, obtained: 9 },
        { id: 'p3', name: 'Viva', rawMax: 10, obtained: 8 },
      ],
      assignmentMode: 'split',
      assignment: 30, // stale combined value must be ignored in split mode
      assignmentSubComponents: [
        { id: 'a1', name: 'A1', rawMax: 15, obtained: 13.5 },
        { id: 'a2', name: 'A2', rawMax: 15, obtained: 13.5 },
      ],
      est: 48,
    };

    const result = calculateSubjectResult(
      def,
      state,
      DEFAULT_THEORY_CONFIG,
      defaultGradingSettings
    );

    expect(result.internalObtained).toBeCloseTo(43, 6);
    expect(result.externalWeightedObtained).toBeCloseTo(40, 6);
    expect(result.finalMarks).toBeCloseTo(83, 6);
  });

  it('Test Case 3 & 4 — General Proficiency (GP) and UC', () => {
    const gpDef = SUBJECT_DEFINITIONS.find((s) => s.id === 'general-proficiency')!;
    const ucDef = SUBJECT_DEFINITIONS.find((s) => s.id === 'uc')!;

    const gpState = createDefaultSubjectState(gpDef);
    gpState.gradeBased!.directGrade = 'A+';

    const ucState = createDefaultSubjectState(ucDef);
    ucState.gradeBased!.directGrade = 'A';

    const gpRes = calculateSubjectResult(
      gpDef,
      gpState,
      DEFAULT_THEORY_CONFIG,
      defaultGradingSettings
    );
    const ucRes = calculateSubjectResult(
      ucDef,
      ucState,
      DEFAULT_THEORY_CONFIG,
      defaultGradingSettings
    );

    expect(gpRes.credits).toBe(1);
    expect(gpRes.gradePoint).toBe(10);
    expect(gpRes.creditPoints).toBe(10);

    expect(ucRes.credits).toBe(1);
    expect(ucRes.gradePoint).toBe(9);
    expect(ucRes.creditPoints).toBe(9);
  });

  it('Test Case 5 — Overall SGPA (240 / 28 = 8.57)', () => {
    const state = createBaseState();
    for (const def of SUBJECT_DEFINITIONS) {
      state.subjects[def.id].credits = EXAMPLE_TESTING_CREDITS[def.id];
    }

    state.subjects['business-economics'].manualGrade = 'A';
    state.subjects['business-org-mgmt'].manualGrade = 'B+';
    state.subjects['law-of-torts'].manualGrade = 'A';
    state.subjects['legal-english'].manualGrade = 'A+';
    state.subjects['business-accounting'].manualGrade = 'B';
    state.subjects['law-of-contract-1'].manualGrade = 'B+';
    state.subjects['english-1'].manualGrade = 'A';
    state.subjects['general-proficiency'].gradeBased!.directGrade = 'A+';
    state.subjects['uc'].gradeBased!.directGrade = 'A';

    const results = calculateAllSubjects(
      state.subjects,
      state.theoryConfig,
      state.gradingSettings
    );
    const summary = calculateOverallAcademicSummary(results, state);

    expect(summary.totalSemesterCredits).toBe(28);
    expect(summary.totalCreditPoints).toBe(240);
    expect(summary.overallSGPA).not.toBeNull();
    expect(summary.overallSGPA!.toFixed(2)).toBe('8.57');
  });

  it('Test Case 6 — Maximum Semester Marks (350 internal + 350 external = 700 theory)', () => {
    const state = createBaseState();
    const results = calculateAllSubjects(
      state.subjects,
      state.theoryConfig,
      state.gradingSettings
    );
    const summary = calculateOverallAcademicSummary(results, state);

    expect(summary.totalSubjects).toBe(9);
    expect(summary.theorySubjectsCount).toBe(7);
    expect(summary.additionalSubjectsCount).toBe(2);
    expect(summary.internalMaxTotal).toBe(350);
    expect(summary.externalMaxTotal).toBe(350);
    expect(summary.theoryMaxTotal).toBe(700);
    expect(GRADE_MAP['A+'].gradePoint).toBe(10);
    expect(summary.maximumAchievableSGPA).toBeCloseTo(10.0, 6);
  });

  it('Test Case 7 — EST Target Prediction (35/50 internal, 75/100 target => 48/60) & Impossible Target', () => {
    const prediction = predictESTForSubject({
      subjectId: 'business-economics',
      subjectName: 'Business Economics',
      internalMarks: 35,
      internalMax: 50,
      externalRawMax: 60,
      externalWeightedMax: 50,
      targetFinalMarks: 75,
      gradingSettings: defaultGradingSettings,
      isInternalComplete: true,
    });

    expect(prediction.feasible).toBe(true);
    expect(prediction.requiredESTRawCeil).toBe(48);
    expect(prediction.expectedFinalMarks).toBeCloseTo(75, 6);
    expect(prediction.isProvisionalDueToPendingInternal).toBe(false);

    // Impossible target (> 60 EST)
    const impossible = predictESTForSubject({
      subjectId: 'business-economics',
      subjectName: 'Business Economics',
      internalMarks: 25,
      internalMax: 50,
      externalRawMax: 60,
      externalWeightedMax: 50,
      targetFinalMarks: 90,
      gradingSettings: defaultGradingSettings,
      isInternalComplete: false,
    });

    expect(impossible.feasible).toBe(false);
    expect(impossible.warningMessage).toBe(
      'Target not achievable with current internal marks.'
    );
    expect(impossible.isProvisionalDueToPendingInternal).toBe(true);
  });

  it('Treats blank inputs as pending while accepting 0 as valid mark', () => {
    const def = SUBJECT_DEFINITIONS.find((s) => s.id === 'business-economics')!;

    const emptyState = createDefaultSubjectState(def);
    const emptyRes = calculateSubjectResult(
      def,
      emptyState,
      DEFAULT_THEORY_CONFIG,
      defaultGradingSettings
    );
    expect(emptyRes.internalStatus).toBe('empty');
    expect(emptyRes.internalObtained).toBeNull();
    expect(emptyRes.finalMarks).toBeNull();
    expect(emptyRes.activeGrade).toBeNull();
    expect(emptyRes.resultStatus).toBe('Pending');

    const zeroState = createDefaultSubjectState(def);
    zeroState.credits = 4;
    zeroState.theory = {
      ...zeroState.theory!,
      surpriseTest: 0,
      attendance: 0,
      mst1: 0,
      mst2: 0,
      project: 0,
      assignment: 0,
      est: 0,
    };
    const zeroRes = calculateSubjectResult(
      def,
      zeroState,
      DEFAULT_THEORY_CONFIG,
      defaultGradingSettings
    );
    expect(zeroRes.internalStatus).toBe('complete');
    expect(zeroRes.internalObtained).toBe(0);
    expect(zeroRes.externalWeightedObtained).toBe(0);
    expect(zeroRes.finalMarks).toBe(0);
    expect(zeroRes.estimatedGrade).toBe('F');
    expect(zeroRes.gradePoint).toBe(0);
    expect(zeroRes.resultStatus).toBe('Non-passing');
  });

  it('Supports decimal marks without premature intermediate rounding', () => {
    const def = SUBJECT_DEFINITIONS.find((s) => s.id === 'business-accounting')!;
    const decState = createDefaultSubjectState(def);
    decState.theory = {
      ...decState.theory!,
      surpriseTest: 7.5,
      attendance: 1.5,
      mst1: 15.5,
      mst2: 16.5,
      project: 22.5,
      assignment: 25,
      est: 45.5,
    };
    const decRes = calculateSubjectResult(
      def,
      decState,
      DEFAULT_THEORY_CONFIG,
      defaultGradingSettings
    );
    expect(decRes.internalObtained).toBeCloseTo(39.5, 6);
    expect(decRes.finalMarks).toBeCloseTo(39.5 + (45.5 / 60) * 50, 8);
  });

  it('Evaluates exact grade boundaries and validates invalid marks & overlaps', () => {
    expect(estimateGradeFromPercentage(100, defaultGradingSettings)).toBe('A+');
    expect(estimateGradeFromPercentage(90, defaultGradingSettings)).toBe('A+');
    expect(estimateGradeFromPercentage(89.99, defaultGradingSettings)).toBe('A');
    expect(estimateGradeFromPercentage(80, defaultGradingSettings)).toBe('A');
    expect(estimateGradeFromPercentage(79.99, defaultGradingSettings)).toBe('B+');
    expect(estimateGradeFromPercentage(70, defaultGradingSettings)).toBe('B+');
    expect(estimateGradeFromPercentage(60, defaultGradingSettings)).toBe('B');
    expect(estimateGradeFromPercentage(50, defaultGradingSettings)).toBe('C+');
    expect(estimateGradeFromPercentage(45, defaultGradingSettings)).toBe('C');
    expect(estimateGradeFromPercentage(40, defaultGradingSettings)).toBe('D');
    expect(estimateGradeFromPercentage(39.99, defaultGradingSettings)).toBe('F');
    expect(estimateGradeFromPercentage(0, defaultGradingSettings)).toBe('F');

    expect(validateMark(-1, 20, 'MST 1').valid).toBe(false);
    expect(validateMark(21, 20, 'MST 1').valid).toBe(false);
    expect(validateMark(11, 10, 'Surprise Test').valid).toBe(false);
    expect(validateMark(3, 2, 'Attendance').valid).toBe(false);
    expect(validateMark(61, 60, 'EST').valid).toBe(false);

    const overlapping = [
      ...DEFAULT_PROVISIONAL_BOUNDARIES.slice(0, 2),
      { grade: 'B+' as const, minPercentage: 85, label: '' },
      ...DEFAULT_PROVISIONAL_BOUNDARIES.slice(3),
    ];
    expect(validateBoundaries(overlapping).valid).toBe(false);
  });

  it('Handles non-passing, incomplete, unregistered grades & missing credits', () => {
    const state = createBaseState();
    for (const def of SUBJECT_DEFINITIONS) {
      state.subjects[def.id].credits = EXAMPLE_TESTING_CREDITS[def.id];
      state.subjects[def.id].manualGrade = 'A';
    }
    state.subjects['general-proficiency'].manualGrade = 'E';
    state.subjects['uc'].manualGrade = 'I';

    let results = calculateAllSubjects(
      state.subjects,
      state.theoryConfig,
      state.gradingSettings
    );
    let summary = calculateOverallAcademicSummary(results, state);
    expect(summary.eligibleSGPAIncludedCredits).toBe(28);
    expect(summary.overallSGPA).toBeCloseTo(234 / 28, 6);

    state.gradingSettings = { ...state.gradingSettings, incompleteRule: 'exclude-i' };
    results = calculateAllSubjects(
      state.subjects,
      state.theoryConfig,
      state.gradingSettings
    );
    summary = calculateOverallAcademicSummary(results, state);
    expect(summary.eligibleSGPAIncludedCredits).toBe(27);
    expect(summary.overallSGPA).toBeCloseTo(234 / 27, 6);

    // Missing credits partial SGPA test
    const missingState = createBaseState();
    missingState.subjects['general-proficiency'].gradeBased!.directGrade = 'A+';
    missingState.subjects['uc'].gradeBased!.directGrade = 'A';
    const mRes = calculateAllSubjects(
      missingState.subjects,
      missingState.theoryConfig,
      missingState.gradingSettings
    );
    const mSum = calculateOverallAcademicSummary(mRes, missingState);
    expect(mSum.isAllSGPAReady).toBe(false);
    expect(mSum.overallSGPA).toBeNull();
    expect(mSum.missingCreditsSubjects.length).toBe(7);
    expect(mSum.partialSGPA).toBeCloseTo(9.5, 6);
  });

  it('Target SGPA Planner handles feasible targets, impossible targets, and missing prerequisites', () => {
    const state = createBaseState();
    const emptyPlan = planTargetSGPA({
      state,
      results: calculateAllSubjects(state.subjects, state.theoryConfig, state.gradingSettings),
      targetSGPA: 8.5,
      strategy: 'balanced',
    });
    expect(emptyPlan.hasMissingPrerequisites).toBe(true);
    expect(emptyPlan.rows.length).toBe(0);

    for (const def of SUBJECT_DEFINITIONS) {
      state.subjects[def.id].credits = EXAMPLE_TESTING_CREDITS[def.id];
      if (def.isTheory) {
        state.subjects[def.id].theory = {
          ...state.subjects[def.id].theory!,
          surpriseTest: 8,
          attendance: 2,
          mst1: 16,
          mst2: 16,
          project: 24,
          assignment: 24,
          est: null,
        };
      }
    }

    const results = calculateAllSubjects(
      state.subjects,
      state.theoryConfig,
      state.gradingSettings
    );

    const feasiblePlan = planTargetSGPA({
      state,
      results,
      targetSGPA: 8.5,
      strategy: 'balanced',
      expectedGPGrade: 'A+',
      expectedUCGrade: 'A',
    });

    expect(feasiblePlan.feasible).toBe(true);
    expect(feasiblePlan.verifiedSGPA).toBeGreaterThanOrEqual(8.5 - 1e-6);

    // Make Business Economics max achievable < 90 so 10.00 SGPA is impossible
    state.subjects['business-economics'].theory!.mst1 = 0;
    state.subjects['business-economics'].theory!.mst2 = 0;
    state.subjects['business-economics'].theory!.project = 0;
    const lowerResults = calculateAllSubjects(
      state.subjects,
      state.theoryConfig,
      state.gradingSettings
    );
    const impossiblePlan = planTargetSGPA({
      state,
      results: lowerResults,
      targetSGPA: 10.0,
      strategy: 'min-est',
      expectedGPGrade: 'A+',
      expectedUCGrade: 'A+',
    });

    expect(impossiblePlan.feasible).toBe(false);
    expect(impossiblePlan.maxPossibleSGPA).toBeLessThan(10.0);
  });

  it('Calculates credit-weighted CGPA and required future SGPA accurately', () => {
    const cgpa = calculateCGPASummary({
      previousSemesters: [
        { id: 's1', semesterNumber: 1, sgpa: 8.0, credits: 20 },
        { id: 's2', semesterNumber: 2, sgpa: 9.0, credits: 30 },
      ],
      currentSGPA: 8.5,
      currentCredits: 25,
      targetCGPA: 8.75,
      futurePlannedCredits: 25,
    });

    expect(cgpa.previousCGPA).toBeCloseTo(8.6, 6);
    expect(cgpa.projectedCGPA).toBeCloseTo(642.5 / 75, 6);
    expect(cgpa.requiredFutureSGPA).toBeCloseTo(9.3, 6);
    expect(cgpa.isTargetCGPAFeasible).toBe(true);
  });

  it('Safely migrates legacy v1 Business Economics (40/60) without silently reinterpreting marks', () => {
    const legacyV1Payload = {
      version: 1,
      theme: 'dark',
      subjects: {
        'business-economics': {
          id: 'business-economics',
          credits: 4,
          manualGrade: null,
          modelA: {
            assignment1: 8,
            assignment2: 9,
            assignment3: 10,
            surpriseTest: 9,
            quiz: 3,
            mst1: 16,
            mst2: 18,
            attendance: 2,
            est: 45,
          },
        },
        'business-org-mgmt': {
          id: 'business-org-mgmt',
          credits: 4,
          modelB: {
            surpriseTest: 8,
            attendance: 2,
            mst1: 16,
            mst2: 18,
            projectMode: 'single',
            project: 25,
            assignmentMode: 'single',
            assignment: 27,
            est: 48,
          },
        },
        'general-proficiency': {
          id: 'general-proficiency',
          credits: 1,
          modelC: { mode: 'direct-grade', directGrade: 'A+', maxMarks: 100, obtainedMarks: null },
        },
      },
    };

    const migrated = mergeWithDefaultState(legacyV1Payload);
    expect(migrated.version).toBe(CURRENT_SCHEMA_VERSION);
    expect(migrated.theme).toBe('dark');

    // Business Economics old 40/60 marks MUST NOT be silently mapped into new 50/50 inputs
    expect(migrated.subjects['business-economics'].theory?.mst1).toBeNull();
    expect(migrated.subjects['business-economics'].theory?.est).toBeNull();
    expect(migrated.subjects['business-economics'].credits).toBe(4);
    expect(migrated.legacyBusinessEconomicsMigration).not.toBeNull();
    expect(migrated.legacyBusinessEconomicsMigration?.dismissed).toBe(false);
    expect(
      (
        migrated.legacyBusinessEconomicsMigration?.previousSchemeBackup
          .modelA as Record<string, unknown>
      ).quiz
    ).toBe(3);

    // Other Model B & Model C subjects migrate seamlessly
    expect(migrated.subjects['business-org-mgmt'].theory?.project).toBe(25);
    expect(migrated.subjects['general-proficiency'].gradeBased?.directGrade).toBe('A+');

    // Demo state roundtrip
    const demo = createSampleDemoState('light');
    const restored = mergeWithDefaultState(JSON.parse(JSON.stringify(demo)));
    expect(restored.subjects['business-economics'].theory?.est).toBe(48);
    expect(mergeWithDefaultState(null).subjects['uc'].credits).toBe(1);
    expect(createInitialCalculatorState().subjects['business-economics'].credits).toBeNull();
  });

  it('Generates valid CSV and PDF exports with N/A for GP/UC marks columns and 350/350/700 totals', () => {
    const state = createSampleDemoState('light');
    const results = calculateAllSubjects(
      state.subjects,
      state.theoryConfig,
      state.gradingSettings
    );
    const summary = calculateOverallAcademicSummary(results, state);

    const csv = buildResultCSVContent(state, results, summary);
    expect(csv).toContain('Internal /50,EST Raw /60,EST Weighted /50,Final /100');
    expect(csv).toContain('8,General Proficiency,Grade-based,N/A,N/A,N/A,N/A,A+');
    expect(csv).toContain('9,UC,Grade-based,N/A,N/A,N/A,N/A,A');
    expect(csv).toContain('Total Internal Marks (out of 350)');
    expect(csv).toContain('Total External Weighted Marks (out of 350)');
    expect(csv).toContain('Total Theory Marks (out of 700)');

    const pdf = buildResultPDFDocument(state, results, summary);
    const pdfBytes = pdf.output('arraybuffer');
    expect(pdfBytes.byteLength).toBeGreaterThan(2000);
  });
});
