export type AssessmentType = 'Theory' | 'Grade-based';

export type GradeLetter =
  | 'A+'
  | 'A'
  | 'B+'
  | 'B'
  | 'C+'
  | 'C'
  | 'D'
  | 'E'
  | 'F'
  | 'I'
  | 'X';

export type AutoAssignableGrade = 'A+' | 'A' | 'B+' | 'B' | 'C+' | 'C' | 'D' | 'F';

export type ResultStatus = 'Pass' | 'Non-passing' | 'Incomplete' | 'Not Registered';

export type GradeColourName =
  | 'Emerald Green'
  | 'Green'
  | 'Teal'
  | 'Blue'
  | 'Indigo'
  | 'Amber'
  | 'Orange'
  | 'Red'
  | 'Grey'
  | 'Slate Grey';

export interface GradeDefinition {
  grade: GradeLetter;
  performance: string;
  gradePoint: number;
  resultStatus: ResultStatus;
  colourName: GradeColourName;
  badgeClass: string;
  dotClass: string;
  hex: string;
}

export interface GradeBoundary {
  grade: AutoAssignableGrade;
  minPercentage: number;
  label: string;
}

export interface SubComponentEntry {
  id: string;
  name: string;
  rawMax: number;
  obtained: number | null;
}

export interface TheoryAssessmentConfig {
  surpriseTestRawMax: number;
  surpriseTestWeightedMax: number;
  attendanceRawMax: number;
  attendanceWeightedMax: number;
  mst1RawMax: number;
  mst1WeightedMax: number;
  mst2RawMax: number;
  mst2WeightedMax: number;
  projectRawMax: number;
  projectWeightedMax: number;
  assignmentRawMax: number;
  assignmentWeightedMax: number;
  externalRawMax: number;
  externalWeightedMax: number;
}

export type TheoryComponentMode = 'single' | 'split';

export interface TheoryMarksInput {
  surpriseTest: number | null;
  attendance: number | null;
  mst1: number | null;
  mst2: number | null;
  projectMode: TheoryComponentMode;
  project: number | null;
  projectSubComponents: SubComponentEntry[];
  assignmentMode: TheoryComponentMode;
  assignment: number | null;
  assignmentSubComponents: SubComponentEntry[];
  est: number | null;
}

export type GradeBasedAssessmentMode = 'direct-grade' | 'marks-based';

export interface GradeBasedInput {
  mode: GradeBasedAssessmentMode;
  directGrade: GradeLetter | null;
  maxMarks: number;
  obtainedMarks: number | null;
}

export interface SubjectDefinition {
  id: string;
  serialNo: number;
  name: string;
  shortName: string;
  assessmentType: AssessmentType;
  isTheory: boolean;
  defaultCredits: number | null;
  creditsLockedByDefault?: boolean;
}

export interface SubjectUserState {
  id: string;
  credits: number | null;
  manualGrade: GradeLetter | null;
  targetFinalMarks: number | null;
  theory?: TheoryMarksInput;
  gradeBased?: GradeBasedInput;
  theoryConfigOverride?: Partial<TheoryAssessmentConfig>;
}

export interface WeightedComponentBreakdown {
  key: string;
  label: string;
  rawObtained: number | null;
  rawMax: number;
  weightedObtained: number | null;
  weightedMax: number;
  isPending: boolean;
}

export interface SubjectCalculationResult {
  id: string;
  serialNo: number;
  name: string;
  shortName: string;
  assessmentType: AssessmentType;
  isTheory: boolean;
  credits: number | null;
  components: WeightedComponentBreakdown[];
  internalObtained: number | null;
  internalEnteredSoFar: number;
  internalEnteredMaxSoFar: number;
  internalMax: number;
  internalStatus: 'empty' | 'partial' | 'complete';
  externalRawObtained: number | null;
  externalRawMax: number | null;
  externalWeightedObtained: number | null;
  externalWeightedMax: number | null;
  externalStatus: 'empty' | 'complete' | 'unsupported';
  finalMarks: number | null;
  finalMax: number | null;
  percentage: number | null;
  estimatedGrade: GradeLetter | null;
  manualGrade: GradeLetter | null;
  activeGrade: GradeLetter | null;
  gradeSource: 'manual' | 'estimated' | 'direct' | 'pending';
  gradeDefinition: GradeDefinition | null;
  gradePoint: number | null;
  creditPoints: number | null;
  estimatedGradePoint: number | null;
  estimatedCreditPoints: number | null;
  resultStatus: ResultStatus | 'Pending';
  isPendingData: boolean;
  missingReasons: string[];
  hasValidationErrors: boolean;
  validationErrors: string[];
}

export type IncompleteRule =
  | 'include-zero'
  | 'exclude-i'
  | 'exclude-x'
  | 'exclude-ix';

export interface GradingSettings {
  useProvisionalBoundaries: boolean;
  boundaries: GradeBoundary[];
  incompleteRule: IncompleteRule;
  includeConfiguredGradeBasedMarksInCombinedSummary: boolean;
}

export interface StudentInfo {
  name: string;
  uid: string;
  programme: string;
  semester: string;
  section: string;
  academicSession: string;
}

export interface PreviousSemesterEntry {
  id: string;
  semesterNumber: number;
  sgpa: number | null;
  credits: number | null;
}

export type PlannerStrategy = 'min-est' | 'balanced' | 'high-credit';

export interface LegacyBusinessEconomicsMigration {
  migratedAt: string;
  dismissed: boolean;
  previousSchemeBackup: Record<string, unknown>;
}

export interface CalculatorState {
  version: number;
  theme: 'light' | 'dark';
  studentInfo: StudentInfo;
  theoryConfig: TheoryAssessmentConfig;
  gradingSettings: GradingSettings;
  subjects: Record<string, SubjectUserState>;
  targetSGPA: number;
  previousSemesters: PreviousSemesterEntry[];
  targetCGPA: number;
  futurePlannedCredits: number;
  legacyBusinessEconomicsMigration?: LegacyBusinessEconomicsMigration | null;
}

export type NavSectionId =
  | 'overview'
  | 'all-subjects'
  | 'internal-marks'
  | 'grade-calculator'
  | 'gp-uc'
  | 'sgpa-calculator'
  | 'est-predictor'
  | 'target-planner'
  | 'simulator'
  | 'cgpa-calculator'
  | 'analytics'
  | 'result-sheet'
  | 'rules'
  | 'settings';
