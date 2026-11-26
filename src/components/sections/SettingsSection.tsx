import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  Download,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { useCalculator } from '@/context/CalculatorContext';
import { validateBoundaries } from '@/engine/validation';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { NumericInput } from '@/components/ui/NumericInput';
import { exportJSONBackup, exportLegacyBusinessEconomicsBackup } from '@/lib/export';
import type { AutoAssignableGrade, IncompleteRule } from '@/types/academic';

export const SettingsSection: React.FC = () => {
  const {
    state,
    toggleTheme,
    updateGradingSettings,
    resetGradingBoundaries,
    loadExampleCredits,
    loadDemoDataset,
    resetAllData,
    importBackupJSON,
    notify,
  } = useCalculator();

  const [resetOpen, setResetOpen] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const boundaryValidation = validateBoundaries(state.gradingSettings.boundaries);

  const handleBoundaryChange = (grade: AutoAssignableGrade, minPercentage: number | null) => {
    const next = state.gradingSettings.boundaries.map((b) =>
      b.grade === grade ? { ...b, minPercentage: minPercentage ?? 0 } : b
    );
    updateGradingSettings({ boundaries: next });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = importBackupJSON(String(reader.result ?? ''));
      if (!result.ok) {
        setImportError(result.error ?? 'Failed to import JSON.');
      } else {
        setImportError(null);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          Settings
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Manage display theme, grading boundaries, incomplete credit rules, and local backups.
        </p>
      </div>

      {/* Appearance & Grading Policies */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Appearance &amp; Credit Rules</CardTitle>
            <CardDescription>
              Saved automatically in your browser localStorage with no account required.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 dark:border-white/10">
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  Color Theme
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Switch between crisp Light mode and cosmic Dark mode
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={toggleTheme}>
                {state.theme === 'dark' ? (
                  <>
                    <Sun className="h-4 w-4 text-amber-400" /> Light Mode
                  </>
                ) : (
                  <>
                    <Moon className="h-4 w-4 text-indigo-600" /> Dark Mode
                  </>
                )}
              </Button>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Treatment of Incomplete (I) &amp; Not Registered (X) Subjects in SGPA
              </label>
              <select
                value={state.gradingSettings.incompleteRule}
                onChange={(e) =>
                  updateGradingSettings({
                    incompleteRule: e.target.value as IncompleteRule,
                  })
                }
                className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium dark:border-white/12 dark:bg-black dark:text-zinc-100"
              >
                <option value="include-zero">
                  Default CU Rule: Include in ΣCi with 0.00 Grade Points
                </option>
                <option value="exclude-i">
                  Exclude Incomplete (I) credits from SGPA denominator
                </option>
                <option value="exclude-x">
                  Exclude Not Registered (X) credits from SGPA denominator
                </option>
                <option value="exclude-ix">
                  Exclude both (I) and (X) credits from SGPA denominator
                </option>
              </select>
            </div>
          </CardContent>
        </Card>

        {/* Backup & Data Controls */}
        <Card>
          <CardHeader>
            <CardTitle>Data Storage &amp; Backups</CardTitle>
            <CardDescription>
              All marks and settings remain locally on this device unless exported.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-2.5 sm:grid-cols-2">
              <Button
                variant="outline"
                onClick={() => {
                  exportJSONBackup(state);
                  notify('JSON backup exported.', 'success');
                }}
              >
                <Download className="h-4 w-4" />
                Export JSON Backup
              </Button>
              <Button
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="h-4 w-4" />
                Import JSON Backup
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={handleFileUpload}
              />
            </div>

            {state.legacyBusinessEconomicsMigration ? (
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => {
                  exportLegacyBusinessEconomicsBackup(
                    state.legacyBusinessEconomicsMigration!.previousSchemeBackup
                  );
                  notify('Legacy Business Economics backup exported.', 'success');
                }}
              >
                <Download className="h-3.5 w-3.5" />
                Download Preserved Legacy Business Economics (40/60) Backup
              </Button>
            ) : null}

            {importError ? (
              <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {importError}
              </div>
            ) : null}

            <div className="grid gap-2.5 sm:grid-cols-2 pt-1">
              <Button variant="secondary" onClick={loadExampleCredits}>
                Load Sample Credits (28)
              </Button>
              <Button variant="secondary" onClick={loadDemoDataset}>
                <Sparkles className="h-4 w-4 text-cyan-500" />
                Load Sample Demo Data
              </Button>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-white/10">
              <Button
                variant="destructive"
                className="w-full"
                onClick={() => setResetOpen(true)}
              >
                <Trash2 className="h-4 w-4" />
                Reset All Data
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Editable Numerical Grading Boundaries */}
      <Card>
        <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-3">
          <div>
            <CardTitle>Provisional / University-Confirmed Grading Boundaries</CardTitle>
            <CardDescription>
              Edit minimum final percentage thresholds (A+ down to F). Boundaries must remain
              strictly descending without overlap.
            </CardDescription>
          </div>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={state.gradingSettings.useProvisionalBoundaries}
                onChange={(e) =>
                  updateGradingSettings({ useProvisionalBoundaries: e.target.checked })
                }
                className="h-4 w-4 rounded text-indigo-600"
              />
              Auto Grade Prediction Active
            </label>
            <Button variant="outline" size="sm" onClick={resetGradingBoundaries}>
              <RotateCcw className="h-3.5 w-3.5" />
              Restore Defaults
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {!boundaryValidation.valid ? (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {boundaryValidation.error} (Default provisional scale is used as fallback until
              corrected.)
            </div>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-4 lg:grid-cols-8">
            {state.gradingSettings.boundaries.map((b) => (
              <NumericInput
                key={b.grade}
                label={`Min % for ${b.grade}`}
                value={b.minPercentage}
                min={0}
                max={100}
                step={1}
                disabled={b.grade === 'F'}
                suffix="%"
                onChange={(val) =>
                  handleBoundaryChange(b.grade as AutoAssignableGrade, val)
                }
              />
            ))}
          </div>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="Reset All Academic Data?"
        description="This clears all entered subject marks, custom credits, manual grades, student details, and previous semesters stored in localStorage. Export a JSON backup first if you want to keep a copy."
        confirmLabel="Yes, Reset Everything"
        onConfirm={resetAllData}
      />
    </div>
  );
};
