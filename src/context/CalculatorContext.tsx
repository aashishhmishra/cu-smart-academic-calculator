import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_PROVISIONAL_BOUNDARIES } from '@/config/grading';
import {
  DEFAULT_THEORY_CONFIG,
  EXAMPLE_TESTING_CREDITS,
  SUBJECT_DEFINITIONS,
  createDefaultSubjectState,
} from '@/config/subjects';
import { calculateOverallAcademicSummary, type SGPASummary } from '@/engine/sgpa';
import { calculateAllSubjects } from '@/engine/subjects';
import {
  createInitialCalculatorState,
  createSampleDemoState,
  loadStateFromStorage,
  mergeWithDefaultState,
  saveStateToStorage,
} from '@/lib/storage';
import type {
  CalculatorState,
  GradeBasedInput,
  GradeLetter,
  GradingSettings,
  NavSectionId,
  PreviousSemesterEntry,
  StudentInfo,
  SubjectCalculationResult,
  TheoryAssessmentConfig,
  TheoryMarksInput,
} from '@/types/academic';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'info' | 'error';
}

interface CalculatorContextValue {
  state: CalculatorState;
  results: SubjectCalculationResult[];
  summary: SGPASummary;
  activeSection: NavSectionId;
  setActiveSection: (section: NavSectionId) => void;
  focusedSubjectId: string;
  setFocusedSubjectId: (subjectId: string) => void;
  openSubjectInCalculator: (subjectId: string, section?: NavSectionId) => void;
  toast: ToastMessage | null;
  notify: (text: string, tone?: ToastMessage['tone']) => void;
  toggleTheme: () => void;
  updateStudentInfo: (patch: Partial<StudentInfo>) => void;
  updateSubjectCredits: (subjectId: string, credits: number | null) => void;
  updateManualGrade: (subjectId: string, grade: GradeLetter | null) => void;
  updateTargetFinalMarks: (subjectId: string, target: number | null) => void;
  updateTheory: (subjectId: string, patch: Partial<TheoryMarksInput>) => void;
  updateGradeBased: (subjectId: string, patch: Partial<GradeBasedInput>) => void;
  updateTheoryConfig: (patch: Partial<TheoryAssessmentConfig>) => void;
  resetTheoryConfig: () => void;
  updateGradingSettings: (patch: Partial<GradingSettings>) => void;
  resetGradingBoundaries: () => void;
  resetSubject: (subjectId: string) => void;
  resetAllData: () => void;
  loadExampleCredits: () => void;
  loadDemoDataset: () => void;
  setTargetSGPA: (target: number) => void;
  addPreviousSemester: () => void;
  updatePreviousSemester: (id: string, patch: Partial<PreviousSemesterEntry>) => void;
  removePreviousSemester: (id: string) => void;
  setTargetCGPA: (target: number) => void;
  setFuturePlannedCredits: (credits: number) => void;
  dismissMigrationNotice: () => void;
  importBackupJSON: (jsonString: string) => { ok: boolean; error?: string };
}

const CalculatorContext = createContext<CalculatorContextValue | null>(null);

export const CalculatorProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state, setState] = useState<CalculatorState>(() => loadStateFromStorage());
  const [activeSection, setActiveSection] = useState<NavSectionId>('overview');
  const [focusedSubjectId, setFocusedSubjectId] = useState<string>('business-economics');
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const openSubjectInCalculator = useCallback(
    (subjectId: string, section: NavSectionId = 'all-subjects') => {
      setFocusedSubjectId(subjectId);
      setActiveSection(section);
    },
    []
  );

  const notify = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    setToast({ id: String(Date.now()), text, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    saveStateToStorage(state);
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.theme]);

  const results = useMemo(
    () =>
      calculateAllSubjects(
        state.subjects,
        state.theoryConfig,
        state.gradingSettings
      ),
    [state.subjects, state.theoryConfig, state.gradingSettings]
  );

  const summary = useMemo(
    () => calculateOverallAcademicSummary(results, state),
    [results, state]
  );

  const toggleTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'light' ? 'dark' : 'light',
    }));
  }, []);

  const updateStudentInfo = useCallback((patch: Partial<StudentInfo>) => {
    setState((prev) => ({
      ...prev,
      studentInfo: { ...prev.studentInfo, ...patch },
    }));
  }, []);

  const updateSubjectCredits = useCallback(
    (subjectId: string, credits: number | null) => {
      setState((prev) => ({
        ...prev,
        subjects: {
          ...prev.subjects,
          [subjectId]: {
            ...prev.subjects[subjectId],
            credits,
          },
        },
      }));
    },
    []
  );

  const updateManualGrade = useCallback(
    (subjectId: string, grade: GradeLetter | null) => {
      setState((prev) => ({
        ...prev,
        subjects: {
          ...prev.subjects,
          [subjectId]: {
            ...prev.subjects[subjectId],
            manualGrade: grade,
          },
        },
      }));
    },
    []
  );

  const updateTargetFinalMarks = useCallback(
    (subjectId: string, target: number | null) => {
      setState((prev) => ({
        ...prev,
        subjects: {
          ...prev.subjects,
          [subjectId]: {
            ...prev.subjects[subjectId],
            targetFinalMarks: target,
          },
        },
      }));
    },
    []
  );

  const updateTheory = useCallback(
    (subjectId: string, patch: Partial<TheoryMarksInput>) => {
      setState((prev) => {
        const sub = prev.subjects[subjectId];
        if (!sub?.theory) return prev;
        return {
          ...prev,
          subjects: {
            ...prev.subjects,
            [subjectId]: {
              ...sub,
              theory: { ...sub.theory, ...patch },
            },
          },
        };
      });
    },
    []
  );

  const updateGradeBased = useCallback(
    (subjectId: string, patch: Partial<GradeBasedInput>) => {
      setState((prev) => {
        const sub = prev.subjects[subjectId];
        if (!sub?.gradeBased) return prev;
        return {
          ...prev,
          subjects: {
            ...prev.subjects,
            [subjectId]: {
              ...sub,
              gradeBased: { ...sub.gradeBased, ...patch },
            },
          },
        };
      });
    },
    []
  );

  const updateTheoryConfig = useCallback((patch: Partial<TheoryAssessmentConfig>) => {
    setState((prev) => ({
      ...prev,
      theoryConfig: { ...prev.theoryConfig, ...patch },
    }));
  }, []);

  const resetTheoryConfig = useCallback(() => {
    setState((prev) => ({
      ...prev,
      theoryConfig: { ...DEFAULT_THEORY_CONFIG },
    }));
    notify('Theory assessment weights reset to CU defaults (50 Internal / 50 EST).', 'info');
  }, [notify]);

  const updateGradingSettings = useCallback((patch: Partial<GradingSettings>) => {
    setState((prev) => ({
      ...prev,
      gradingSettings: { ...prev.gradingSettings, ...patch },
    }));
  }, []);

  const resetGradingBoundaries = useCallback(() => {
    setState((prev) => ({
      ...prev,
      gradingSettings: {
        ...prev.gradingSettings,
        useProvisionalBoundaries: true,
        boundaries: DEFAULT_PROVISIONAL_BOUNDARIES.map((b) => ({ ...b })),
      },
    }));
    notify('Provisional grading boundaries restored.', 'info');
  }, [notify]);

  const resetSubject = useCallback(
    (subjectId: string) => {
      const def = SUBJECT_DEFINITIONS.find((s) => s.id === subjectId);
      if (!def) return;
      setState((prev) => ({
        ...prev,
        subjects: {
          ...prev.subjects,
          [subjectId]: createDefaultSubjectState(def),
        },
      }));
      notify(`Reset marks and settings for ${def.shortName}.`, 'info');
    },
    [notify]
  );

  const resetAllData = useCallback(() => {
    setState((prev) => ({
      ...createInitialCalculatorState(),
      theme: prev.theme,
    }));
    notify('All academic data cleared back to defaults.', 'info');
  }, [notify]);

  const loadExampleCredits = useCallback(() => {
    setState((prev) => {
      const nextSubjects = { ...prev.subjects };
      for (const def of SUBJECT_DEFINITIONS) {
        nextSubjects[def.id] = {
          ...nextSubjects[def.id],
          credits: EXAMPLE_TESTING_CREDITS[def.id],
        };
      }
      return { ...prev, subjects: nextSubjects };
    });
    notify(
      'Loaded example testing credits (28 credits total). Verify with your CU syllabus.',
      'success'
    );
  }, [notify]);

  const loadDemoDataset = useCallback(() => {
    setState((prev) => createSampleDemoState(prev.theme));
    notify('Loaded sample academic dataset across all 9 subjects.', 'success');
  }, [notify]);

  const setTargetSGPA = useCallback((target: number) => {
    setState((prev) => ({ ...prev, targetSGPA: target }));
  }, []);

  const addPreviousSemester = useCallback(() => {
    setState((prev) => {
      const nextNum =
        prev.previousSemesters.reduce(
          (max, s) => Math.max(max, s.semesterNumber),
          0
        ) + 1;
      return {
        ...prev,
        previousSemesters: [
          ...prev.previousSemesters,
          {
            id: `sem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            semesterNumber: nextNum,
            sgpa: null,
            credits: null,
          },
        ],
      };
    });
  }, []);

  const updatePreviousSemester = useCallback(
    (id: string, patch: Partial<PreviousSemesterEntry>) => {
      setState((prev) => ({
        ...prev,
        previousSemesters: prev.previousSemesters.map((s) =>
          s.id === id ? { ...s, ...patch } : s
        ),
      }));
    },
    []
  );

  const removePreviousSemester = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      previousSemesters: prev.previousSemesters.filter((s) => s.id !== id),
    }));
  }, []);

  const setTargetCGPA = useCallback((target: number) => {
    setState((prev) => ({ ...prev, targetCGPA: target }));
  }, []);

  const setFuturePlannedCredits = useCallback((credits: number) => {
    setState((prev) => ({ ...prev, futurePlannedCredits: credits }));
  }, []);

  const dismissMigrationNotice = useCallback(() => {
    setState((prev) => ({
      ...prev,
      legacyBusinessEconomicsMigration: prev.legacyBusinessEconomicsMigration
        ? { ...prev.legacyBusinessEconomicsMigration, dismissed: true }
        : null,
    }));
  }, []);

  const importBackupJSON = useCallback(
    (jsonString: string): { ok: boolean; error?: string } => {
      try {
        const parsed = JSON.parse(jsonString);
        if (!parsed || typeof parsed !== 'object' || !parsed.subjects) {
          return { ok: false, error: 'Invalid backup file: missing subjects object.' };
        }
        const merged = mergeWithDefaultState(parsed);
        setState(merged);
        notify('Academic backup imported successfully.', 'success');
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Unable to parse JSON backup.',
        };
      }
    },
    [notify]
  );

  const value: CalculatorContextValue = {
    state,
    results,
    summary,
    activeSection,
    setActiveSection,
    focusedSubjectId,
    setFocusedSubjectId,
    openSubjectInCalculator,
    toast,
    notify,
    toggleTheme,
    updateStudentInfo,
    updateSubjectCredits,
    updateManualGrade,
    updateTargetFinalMarks,
    updateTheory,
    updateGradeBased,
    updateTheoryConfig,
    resetTheoryConfig,
    updateGradingSettings,
    resetGradingBoundaries,
    resetSubject,
    resetAllData,
    loadExampleCredits,
    loadDemoDataset,
    setTargetSGPA,
    addPreviousSemester,
    updatePreviousSemester,
    removePreviousSemester,
    setTargetCGPA,
    setFuturePlannedCredits,
    dismissMigrationNotice,
    importBackupJSON,
  };

  return (
    <CalculatorContext.Provider value={value}>
      {children}
    </CalculatorContext.Provider>
  );
};

export function useCalculator(): CalculatorContextValue {
  const ctx = useContext(CalculatorContext);
  if (!ctx) {
    throw new Error('useCalculator must be used inside CalculatorProvider');
  }
  return ctx;
}
