import { DEFAULT_PROVISIONAL_BOUNDARIES } from '@/config/grading';
import {
  DEFAULT_THEORY_CONFIG,
  EXAMPLE_TESTING_CREDITS,
  SUBJECT_DEFINITIONS,
  createDefaultSubjectState,
  createEmptyTheoryInput,
} from '@/config/subjects';
import type { CalculatorState, SubjectUserState } from '@/types/academic';

export const STORAGE_KEY = 'cu_smart_academic_calculator_state_v1';
export const CURRENT_SCHEMA_VERSION = 2;

export function createInitialCalculatorState(): CalculatorState {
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
      programme: 'B.Com. LL.B. (Hons.) / BBA LL.B.',
      semester: 'Semester I',
      section: '',
      academicSession: '2026-27',
    },
    theoryConfig: { ...DEFAULT_THEORY_CONFIG },
    gradingSettings: {
      useProvisionalBoundaries: true,
      boundaries: DEFAULT_PROVISIONAL_BOUNDARIES.map((b) => ({ ...b })),
      incompleteRule: 'include-zero',
      includeConfiguredGradeBasedMarksInCombinedSummary: false,
    },
    subjects,
    targetSGPA: 8.5,
    previousSemesters: [],
    targetCGPA: 8.5,
    futurePlannedCredits: 24,
    legacyBusinessEconomicsMigration: null,
  };
}

export function createSampleDemoState(currentTheme: 'light' | 'dark' = 'light'): CalculatorState {
  const base = createInitialCalculatorState();
  base.theme = currentTheme;
  base.studentInfo = {
    name: 'Aarav Sharma (Sample)',
    uid: '26BCL10042',
    programme: 'B.B.A. LL.B. (Hons.)',
    semester: 'Semester I',
    section: 'Group A',
    academicSession: '2026-27',
  };

  for (const def of SUBJECT_DEFINITIONS) {
    base.subjects[def.id].credits = EXAMPLE_TESTING_CREDITS[def.id];
  }

  // Test Case 1 — Business Economics under updated unified 50/50 scheme (43/50 int + 40/50 ext = 83/100 A)
  base.subjects['business-economics'].theory = {
    ...createEmptyTheoryInput(),
    surpriseTest: 8,
    attendance: 2,
    mst1: 16,
    mst2: 18,
    project: 25,
    assignment: 27,
    est: 48,
  };

  base.subjects['business-org-mgmt'].theory = {
    ...createEmptyTheoryInput(),
    surpriseTest: 8,
    attendance: 2,
    mst1: 16,
    mst2: 18,
    project: 25,
    assignment: 27,
    est: 48,
  };

  base.subjects['law-of-torts'].theory = {
    ...createEmptyTheoryInput(),
    surpriseTest: 9,
    attendance: 2,
    mst1: 17,
    mst2: 18,
    project: 26,
    assignment: 28,
    est: 50,
  };

  base.subjects['legal-english'].theory = {
    ...createEmptyTheoryInput(),
    surpriseTest: 9.5,
    attendance: 2,
    mst1: 18,
    mst2: 19,
    project: 28,
    assignment: 28,
    est: 54,
  };

  base.subjects['business-accounting'].theory = {
    ...createEmptyTheoryInput(),
    surpriseTest: 7,
    attendance: 1.5,
    mst1: 14,
    mst2: 15,
    project: 23,
    assignment: 24,
    est: 42,
  };

  base.subjects['law-of-contract-1'].theory = {
    ...createEmptyTheoryInput(),
    surpriseTest: 8,
    attendance: 2,
    mst1: 16,
    mst2: 17,
    project: 24,
    assignment: 25,
    est: 46,
  };

  base.subjects['english-1'].theory = {
    ...createEmptyTheoryInput(),
    surpriseTest: 9,
    attendance: 2,
    mst1: 17,
    mst2: 18,
    project: 27,
    assignment: 27,
    est: 51,
  };

  // Test Case 3 & 4 — GP (A+) & UC (A)
  base.subjects['general-proficiency'].gradeBased = {
    mode: 'direct-grade',
    directGrade: 'A+',
    maxMarks: 100,
    obtainedMarks: null,
  };
  base.subjects['uc'].gradeBased = {
    mode: 'direct-grade',
    directGrade: 'A',
    maxMarks: 100,
    obtainedMarks: null,
  };

  base.previousSemesters = [];
  base.targetSGPA = 8.75;
  return base;
}

function hasAnyLegacyModelAValue(modelA: unknown): boolean {
  if (!modelA || typeof modelA !== 'object') return false;
  return Object.values(modelA as Record<string, unknown>).some(
    (v) => v !== null && v !== undefined
  );
}

export function mergeWithDefaultState(raw: unknown): CalculatorState {
  const defaults = createInitialCalculatorState();
  if (!raw || typeof raw !== 'object') {
    return defaults;
  }

  const candidate = raw as Record<string, unknown>;
  const rawSubjects =
    candidate.subjects && typeof candidate.subjects === 'object'
      ? (candidate.subjects as Record<string, Record<string, unknown>>)
      : {};

  const mergedSubjects: Record<string, SubjectUserState> = { ...defaults.subjects };
  let migrationNotice = (candidate.legacyBusinessEconomicsMigration ??
    null) as CalculatorState['legacyBusinessEconomicsMigration'];

  for (const def of SUBJECT_DEFINITIONS) {
    const savedSub = rawSubjects[def.id];
    const defSub = defaults.subjects[def.id];

    if (!savedSub || typeof savedSub !== 'object') continue;

    if (def.isTheory) {
      // Detect v1 legacy Business Economics (modelA) or v1 modelB payload
      if (def.id === 'business-economics' && 'modelA' in savedSub && !('theory' in savedSub)) {
        const oldModelA = savedSub.modelA;
        if (hasAnyLegacyModelAValue(oldModelA)) {
          migrationNotice = {
            migratedAt: new Date().toISOString(),
            dismissed: false,
            previousSchemeBackup: {
              credits: savedSub.credits ?? null,
              manualGrade: savedSub.manualGrade ?? null,
              modelA: oldModelA,
              modelAConfig: candidate.modelAConfig ?? null,
            },
          };
        }
        // Reset Business Economics marks to pending rather than silently reinterpreting old 40/60 scheme
        mergedSubjects[def.id] = {
          ...defSub,
          credits:
            typeof savedSub.credits === 'number' || savedSub.credits === null
              ? (savedSub.credits as number | null)
              : defSub.credits,
          manualGrade: (savedSub.manualGrade as SubjectUserState['manualGrade']) ?? null,
          targetFinalMarks:
            typeof savedSub.targetFinalMarks === 'number'
              ? savedSub.targetFinalMarks
              : null,
          theory: createEmptyTheoryInput(),
        };
        continue;
      }

      const rawTheory =
        (savedSub.theory as Record<string, unknown> | undefined) ??
        (savedSub.modelB as Record<string, unknown> | undefined);

      mergedSubjects[def.id] = {
        ...defSub,
        id: def.id,
        credits:
          typeof savedSub.credits === 'number' || savedSub.credits === null
            ? (savedSub.credits as number | null)
            : defSub.credits,
        manualGrade: (savedSub.manualGrade as SubjectUserState['manualGrade']) ?? null,
        targetFinalMarks:
          typeof savedSub.targetFinalMarks === 'number'
            ? savedSub.targetFinalMarks
            : null,
        theory: defSub.theory
          ? {
              ...defSub.theory,
              ...(rawTheory ?? {}),
              projectSubComponents: Array.isArray(rawTheory?.projectSubComponents)
                ? (rawTheory.projectSubComponents as NonNullable<
                    SubjectUserState['theory']
                  >['projectSubComponents'])
                : defSub.theory.projectSubComponents,
              assignmentSubComponents: Array.isArray(rawTheory?.assignmentSubComponents)
                ? (rawTheory.assignmentSubComponents as NonNullable<
                    SubjectUserState['theory']
                  >['assignmentSubComponents'])
                : defSub.theory.assignmentSubComponents,
            }
          : undefined,
      };
    } else {
      const rawGB =
        (savedSub.gradeBased as Record<string, unknown> | undefined) ??
        (savedSub.modelC as Record<string, unknown> | undefined);

      mergedSubjects[def.id] = {
        ...defSub,
        id: def.id,
        credits:
          typeof savedSub.credits === 'number' || savedSub.credits === null
            ? (savedSub.credits as number | null)
            : defSub.credits,
        manualGrade: (savedSub.manualGrade as SubjectUserState['manualGrade']) ?? null,
        targetFinalMarks:
          typeof savedSub.targetFinalMarks === 'number'
            ? savedSub.targetFinalMarks
            : null,
        gradeBased: defSub.gradeBased
          ? {
              ...defSub.gradeBased,
              ...(rawGB ?? {}),
            }
          : undefined,
      };
    }
  }

  const rawTheoryConfig =
    (candidate.theoryConfig as Record<string, unknown> | undefined) ??
    (candidate.modelBConfig as Record<string, unknown> | undefined);

  const rawGrading =
    (candidate.gradingSettings as Record<string, unknown> | undefined) ?? {};

  return {
    version: CURRENT_SCHEMA_VERSION,
    theme: candidate.theme === 'dark' ? 'dark' : 'light',
    studentInfo: {
      ...defaults.studentInfo,
      ...((candidate.studentInfo as Record<string, string> | undefined) ?? {}),
    },
    theoryConfig: {
      ...defaults.theoryConfig,
      ...(rawTheoryConfig ?? {}),
    },
    gradingSettings: {
      ...defaults.gradingSettings,
      ...rawGrading,
      includeConfiguredGradeBasedMarksInCombinedSummary:
        typeof rawGrading.includeConfiguredGradeBasedMarksInCombinedSummary === 'boolean'
          ? rawGrading.includeConfiguredGradeBasedMarksInCombinedSummary
          : typeof rawGrading.includeConfiguredModelCMarksInCombinedSummary === 'boolean'
            ? rawGrading.includeConfiguredModelCMarksInCombinedSummary
            : defaults.gradingSettings.includeConfiguredGradeBasedMarksInCombinedSummary,
      boundaries:
        Array.isArray(rawGrading.boundaries) && rawGrading.boundaries.length === 8
          ? (rawGrading.boundaries as CalculatorState['gradingSettings']['boundaries'])
          : defaults.gradingSettings.boundaries,
    },
    subjects: mergedSubjects,
    targetSGPA:
      typeof candidate.targetSGPA === 'number' && Number.isFinite(candidate.targetSGPA)
        ? candidate.targetSGPA
        : defaults.targetSGPA,
    previousSemesters: Array.isArray(candidate.previousSemesters)
      ? (candidate.previousSemesters as CalculatorState['previousSemesters'])
      : [],
    targetCGPA:
      typeof candidate.targetCGPA === 'number' && Number.isFinite(candidate.targetCGPA)
        ? candidate.targetCGPA
        : defaults.targetCGPA,
    futurePlannedCredits:
      typeof candidate.futurePlannedCredits === 'number' &&
      Number.isFinite(candidate.futurePlannedCredits)
        ? candidate.futurePlannedCredits
        : defaults.futurePlannedCredits,
    legacyBusinessEconomicsMigration: migrationNotice ?? null,
  };
}

export function loadStateFromStorage(): CalculatorState {
  if (typeof window === 'undefined') {
    return createInitialCalculatorState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialCalculatorState();
    return mergeWithDefaultState(JSON.parse(raw));
  } catch {
    return createInitialCalculatorState();
  }
}

export function saveStateToStorage(state: CalculatorState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}
