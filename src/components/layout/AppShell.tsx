import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Info,
  Menu,
  Moon,
  Sun,
  X,
  XCircle,
} from 'lucide-react';
import { useCalculator } from '@/context/CalculatorContext';
import { NAV_ITEMS, Sidebar } from '@/components/layout/Sidebar';
import { Button } from '@/components/ui/Button';
import { AllSubjectsSection } from '@/components/sections/AllSubjectsSection';
import { AnalyticsSection } from '@/components/sections/AnalyticsSection';
import { CgpaCalculatorSection } from '@/components/sections/CgpaCalculatorSection';
import { EstPredictorSection } from '@/components/sections/EstPredictorSection';
import { GpUcSection } from '@/components/sections/GpUcSection';
import { GradeCalculatorSection } from '@/components/sections/GradeCalculatorSection';
import { InternalMarksSection } from '@/components/sections/InternalMarksSection';
import { OverviewDashboard } from '@/components/sections/OverviewDashboard';
import { ResultSheetSection } from '@/components/sections/ResultSheetSection';
import { RulesSection } from '@/components/sections/RulesSection';
import { SettingsSection } from '@/components/sections/SettingsSection';
import { SgpaCalculatorSection } from '@/components/sections/SgpaCalculatorSection';
import { TargetPlannerSection } from '@/components/sections/TargetPlannerSection';
import { WhatIfSimulatorSection } from '@/components/sections/WhatIfSimulatorSection';
import { exportLegacyBusinessEconomicsBackup } from '@/lib/export';

export const AppShell: React.FC = () => {
  const {
    state,
    summary,
    activeSection,
    setActiveSection,
    openSubjectInCalculator,
    toggleTheme,
    dismissMigrationNotice,
    toast,
    notify,
  } = useCalculator();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const currentNav = NAV_ITEMS.find((n) => n.id === activeSection);

  const renderSection = () => {
    switch (activeSection) {
      case 'overview':
        return <OverviewDashboard />;
      case 'all-subjects':
        return <AllSubjectsSection />;
      case 'internal-marks':
        return <InternalMarksSection />;
      case 'grade-calculator':
        return <GradeCalculatorSection />;
      case 'gp-uc':
        return <GpUcSection />;
      case 'sgpa-calculator':
        return <SgpaCalculatorSection />;
      case 'est-predictor':
        return <EstPredictorSection />;
      case 'target-planner':
        return <TargetPlannerSection />;
      case 'simulator':
        return <WhatIfSimulatorSection />;
      case 'cgpa-calculator':
        return <CgpaCalculatorSection />;
      case 'analytics':
        return <AnalyticsSection />;
      case 'result-sheet':
        return <ResultSheetSection />;
      case 'rules':
        return <RulesSection />;
      case 'settings':
        return <SettingsSection />;
      default:
        return <OverviewDashboard />;
    }
  };

  const migration = state.legacyBusinessEconomicsMigration;

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-black dark:text-zinc-100">
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((v) => !v)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="relative flex min-w-0 flex-1 flex-col">
        <div className="pointer-events-none fixed inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_top,rgba(56,189,248,0.08),transparent_70%)] dark:bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.045),transparent_62%)]" />

        {/* Sticky Top Header */}
        <header className="no-print sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl dark:border-white/[0.08] dark:bg-black/85">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                aria-label="Open navigation menu"
                onClick={() => setMobileOpen(true)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 lg:hidden cursor-pointer dark:border-white/12 dark:bg-[#0c0c0f] dark:text-zinc-200"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="font-display truncate text-sm sm:text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
                    CU Smart Academic Calculator
                  </h1>
                  <span className="hidden xl:inline-flex shrink-0 items-center gap-1 rounded-full border border-cyan-500/25 bg-cyan-500/10 px-2.5 py-0.5 text-[10px] font-bold text-cyan-700 dark:border-white/12 dark:bg-white/[0.06] dark:text-cyan-300">
                    › {currentNav?.label}
                  </span>
                </div>
                <p className="hidden sm:block truncate text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                  Calculate Your Marks. Predict Your Grades. Achieve Your Goals.
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <div className="hidden xl:flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/90 px-3 py-1.5 text-xs dark:border-white/10 dark:bg-[#0b0b0e]">
                <span className="text-slate-500 dark:text-zinc-400">
                  SGPA:{' '}
                  <strong className="tabular-nums font-mono text-cyan-600 dark:text-cyan-300">
                    {(summary.overallSGPA ?? summary.partialSGPA)?.toFixed(2) ?? 'Pending'}
                  </strong>
                </span>
                <span className="h-3.5 w-px bg-slate-300 dark:bg-white/15" />
                <span className="text-slate-500 dark:text-zinc-400">
                  Theory:{' '}
                  <strong className="tabular-nums font-mono text-slate-800 dark:text-white">
                    {summary.theoryObtainedTotal.toFixed(1)}/{summary.theoryMaxTotal}
                  </strong>
                </span>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setActiveSection('result-sheet')}
                className="hidden sm:inline-flex whitespace-nowrap"
              >
                Result Sheet
              </Button>

              <button
                type="button"
                aria-label="Toggle color theme"
                onClick={toggleTheme}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 cursor-pointer dark:border-white/12 dark:bg-[#0c0c0f] dark:text-zinc-300 dark:hover:bg-[#16161b]"
              >
                {state.theme === 'dark' ? (
                  <Sun className="h-4 w-4 text-amber-400" />
                ) : (
                  <Moon className="h-4 w-4 text-indigo-600" />
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Main Content Workspace */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 pb-8">
          {/* Business Economics v1 -> v2 Migration Review Banner */}
          {migration && !migration.dismissed ? (
            <div className="no-print mb-5 rounded-2xl border border-amber-300/80 bg-amber-50/90 p-4 text-xs text-amber-950 shadow-sm dark:border-amber-400/30 dark:bg-amber-500/10 dark:text-amber-200">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <div className="space-y-1">
                    <p className="font-bold">
                      Business Economics Migrated to Updated 50 Internal / 50 EST Scheme
                    </p>
                    <p className="leading-relaxed opacity-90">
                      Previous Business Economics marks (entered under the old 40/60 scheme) were{' '}
                      <strong>preserved in a backup</strong> and not silently reinterpreted. Please
                      review and re-enter your Business Economics marks under the unified 50/50
                      assessment components.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap shrink-0 items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      exportLegacyBusinessEconomicsBackup(migration.previousSchemeBackup);
                      notify('Legacy Business Economics backup downloaded.', 'success');
                    }}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Backup JSON
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => openSubjectInCalculator('business-economics', 'all-subjects')}
                  >
                    Review Inputs
                  </Button>
                  <button
                    type="button"
                    aria-label="Dismiss migration notice"
                    onClick={dismissMigrationNotice}
                    className="rounded-lg p-1.5 text-amber-700 hover:bg-amber-200/50 cursor-pointer dark:text-amber-300 dark:hover:bg-amber-900/40"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          <AnimatePresence mode="wait">
            <motion.div
              key={activeSection}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
            >
              {renderSection()}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Sticky Floating Quick Result Summary on Mobile Phones */}
        <div className="no-print fixed bottom-3 left-3 right-3 z-20 flex items-center justify-between rounded-2xl border border-slate-200/90 bg-white/95 px-4 py-2.5 text-xs shadow-xl backdrop-blur-md md:hidden dark:border-white/12 dark:bg-[#0a0a0d]/95">
          <div>
            <span className="text-slate-500 dark:text-zinc-400">
              {summary.isAllSGPAReady ? 'Overall SGPA: ' : 'Partial SGPA: '}
            </span>
            <strong className="tabular-nums text-sm font-extrabold text-indigo-600 dark:text-cyan-400">
              {(summary.overallSGPA ?? summary.partialSGPA)?.toFixed(2) ?? 'Pending'}
            </strong>
          </div>
          <div className="flex items-center gap-3">
            <span className="tabular-nums font-semibold text-slate-700 dark:text-zinc-200">
              {summary.theoryObtainedTotal.toFixed(1)}/{summary.theoryMaxTotal}
            </span>
            <button
              type="button"
              onClick={() => setActiveSection('result-sheet')}
              className="rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer"
            >
              Sheet
            </button>
          </div>
        </div>

        {/* Required Footer */}
        <footer className="no-print border-t border-slate-200/80 bg-white/80 px-4 pt-6 pb-20 md:pb-6 text-center text-xs text-slate-500 dark:border-white/[0.08] dark:bg-black/90 dark:text-zinc-400">
          <div className="mx-auto max-w-4xl space-y-1">
            <p className="font-display text-sm font-bold text-slate-800 dark:text-slate-200">
              CU Smart Academic Calculator
            </p>
            <p>Designed for Chandigarh University Students.</p>
            <p className="font-medium text-indigo-600 dark:text-indigo-400">
              Calculate • Analyse • Predict • Achieve
            </p>
            <p className="pt-1 text-[11px] text-slate-400 dark:text-slate-500">
              Unofficial Academic Calculator | Estimated results are subject to university
              regulations.
            </p>
          </div>
        </footer>
      </div>

      {/* Toast Notification */}
      <AnimatePresence>
        {toast ? (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="no-print fixed bottom-16 right-4 z-50 flex max-w-sm items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-medium text-slate-800 shadow-lg lg:bottom-5 dark:border-white/15 dark:bg-[#0e0e12] dark:text-zinc-100"
          >
            {toast.tone === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
            ) : toast.tone === 'error' ? (
              <XCircle className="h-4 w-4 shrink-0 text-red-500" />
            ) : (
              <Info className="h-4 w-4 shrink-0 text-indigo-500" />
            )}
            <span>{toast.text}</span>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
};
