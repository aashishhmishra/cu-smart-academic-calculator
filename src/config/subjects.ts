import type {
  GradeBasedInput,
  SubjectDefinition,
  SubjectUserState,
  TheoryAssessmentConfig,
  TheoryMarksInput,
} from '@/types/academic';

export const SUBJECT_DEFINITIONS: readonly SubjectDefinition[] = [
  {
    id: 'business-economics',
    serialNo: 1,
    name: 'Business Economics',
    shortName: 'Business Economics',
    assessmentType: 'Theory',
    isTheory: true,
    defaultCredits: null,
  },
  {
    id: 'business-org-mgmt',
    serialNo: 2,
    name: 'Business Organization and Management',
    shortName: 'Bus. Org. & Mgmt.',
    assessmentType: 'Theory',
    isTheory: true,
    defaultCredits: null,
  },
  {
    id: 'law-of-torts',
    serialNo: 3,
    name: 'Law of Torts Including Motor Vehicles Act',
    shortName: 'Law of Torts',
    assessmentType: 'Theory',
    isTheory: true,
    defaultCredits: null,
  },
  {
    id: 'legal-english',
    serialNo: 4,
    name: 'Legal English',
    shortName: 'Legal English',
    assessmentType: 'Theory',
    isTheory: true,
    defaultCredits: null,
  },
  {
    id: 'business-accounting',
    serialNo: 5,
    name: 'Business Accounting',
    shortName: 'Bus. Accounting',
    assessmentType: 'Theory',
    isTheory: true,
    defaultCredits: null,
  },
  {
    id: 'law-of-contract-1',
    serialNo: 6,
    name: 'Law of Contract-I',
    shortName: 'Law of Contract-I',
    assessmentType: 'Theory',
    isTheory: true,
    defaultCredits: null,
  },
  {
    id: 'english-1',
    serialNo: 7,
    name: 'English-I',
    shortName: 'English-I',
    assessmentType: 'Theory',
    isTheory: true,
    defaultCredits: null,
  },
  {
    id: 'general-proficiency',
    serialNo: 8,
    name: 'General Proficiency',
    shortName: 'GP',
    assessmentType: 'Grade-based',
    isTheory: false,
    defaultCredits: 1,
    creditsLockedByDefault: true,
  },
  {
    id: 'uc',
    serialNo: 9,
    name: 'UC',
    shortName: 'UC',
    assessmentType: 'Grade-based',
    isTheory: false,
    defaultCredits: 1,
    creditsLockedByDefault: true,
  },
] as const;

export const DEFAULT_THEORY_CONFIG: TheoryAssessmentConfig = {
  surpriseTestRawMax: 10,
  surpriseTestWeightedMax: 4,
  attendanceRawMax: 2,
  attendanceWeightedMax: 2,
  mst1RawMax: 20,
  mst1WeightedMax: 10,
  mst2RawMax: 20,
  mst2WeightedMax: 10,
  projectRawMax: 30,
  projectWeightedMax: 12,
  assignmentRawMax: 30,
  assignmentWeightedMax: 12,
  externalRawMax: 60,
  externalWeightedMax: 50,
};

export const EXAMPLE_TESTING_CREDITS: Record<string, number> = {
  'business-economics': 4,
  'business-org-mgmt': 4,
  'law-of-torts': 4,
  'legal-english': 3,
  'business-accounting': 4,
  'law-of-contract-1': 4,
  'english-1': 3,
  'general-proficiency': 1,
  uc: 1,
};

export function createEmptyTheoryInput(): TheoryMarksInput {
  return {
    surpriseTest: null,
    attendance: null,
    mst1: null,
    mst2: null,
    projectMode: 'single',
    project: null,
    projectSubComponents: [
      { id: 'proj-1', name: 'Proposal / Synopsis', rawMax: 10, obtained: null },
      { id: 'proj-2', name: 'Report / Case Study', rawMax: 10, obtained: null },
      { id: 'proj-3', name: 'Presentation / Viva', rawMax: 10, obtained: null },
    ],
    assignmentMode: 'single',
    assignment: null,
    assignmentSubComponents: [
      { id: 'assign-1', name: 'Assignment 1', rawMax: 10, obtained: null },
      { id: 'assign-2', name: 'Assignment 2', rawMax: 10, obtained: null },
      { id: 'assign-3', name: 'Assignment 3', rawMax: 10, obtained: null },
    ],
    est: null,
  };
}

export function createEmptyGradeBasedInput(): GradeBasedInput {
  return {
    mode: 'direct-grade',
    directGrade: null,
    maxMarks: 100,
    obtainedMarks: null,
  };
}

export function createDefaultSubjectState(def: SubjectDefinition): SubjectUserState {
  return {
    id: def.id,
    credits: def.defaultCredits,
    manualGrade: null,
    targetFinalMarks: null,
    ...(def.isTheory
      ? { theory: createEmptyTheoryInput() }
      : { gradeBased: createEmptyGradeBasedInput() }),
  };
}
