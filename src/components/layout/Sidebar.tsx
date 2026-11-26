import React from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Calculator,
  Compass,
  FileSpreadsheet,
  GraduationCap,
  LayoutDashboard,
  ListChecks,
  PanelLeftClose,
  PanelLeftOpen,
  Scale,
  Settings,
  Sigma,
  Sliders,
  Target,
  X,
} from 'lucide-react';
import { useCalculator } from '@/context/CalculatorContext';
import { cn } from '@/lib/utils';
import type { NavSectionId } from '@/types/academic';

export interface NavItem {
  id: NavSectionId;
  label: string;
  icon: React.FC<{ className?: string }>;
  group: 'calculators' | 'planners' | 'reports';
}

export const NAV_ITEMS: readonly NavItem[] = [
  { id: 'overview', label: 'Overview Dashboard', icon: LayoutDashboard, group: 'calculators' },
  { id: 'all-subjects', label: 'All Subjects Calculator', icon: Calculator, group: 'calculators' },
  { id: 'internal-marks', label: 'Internal Marks Calculator', icon: ListChecks, group: 'calculators' },
  { id: 'grade-calculator', label: 'Grade Calculator', icon: Award, group: 'calculators' },
  { id: 'gp-uc', label: 'GP & UC Calculator', icon: BookOpen, group: 'calculators' },
  { id: 'sgpa-calculator', label: 'Overall SGPA Calculator', icon: Sigma, group: 'calculators' },
  { id: 'est-predictor', label: 'EST Target Predictor', icon: Target, group: 'planners' },
  { id: 'target-planner', label: 'Target SGPA Planner', icon: Compass, group: 'planners' },
  { id: 'simulator', label: 'What-If Simulator', icon: Sliders, group: 'planners' },
  { id: 'cgpa-calculator', label: 'CGPA Calculator', icon: GraduationCap, group: 'planners' },
  { id: 'analytics', label: 'Performance Analytics', icon: BarChart3, group: 'reports' },
  { id: 'result-sheet', label: 'Semester Result Sheet', icon: FileSpreadsheet, group: 'reports' },
  { id: 'rules', label: 'Assessment & Grading Rules', icon: Scale, group: 'reports' },
  { id: 'settings', label: 'Settings', icon: Settings, group: 'reports' },
] as const;

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const { activeSection, setActiveSection, summary } = useCalculator();

  const handleSelect = (id: NavSectionId) => {
    setActiveSection(id);
    onCloseMobile();
  };

  const renderGroup = (group: NavItem['group'], heading: string) => {
    const items = NAV_ITEMS.filter((i) => i.group === group);
    return (
      <div className="space-y-1">
        {!collapsed ? (
          <div className="px-3 pt-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
            {heading}
          </div>
        ) : null}
        {items.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              title={collapsed ? item.label : undefined}
              className={cn(
                'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition-all duration-150 cursor-pointer',
                active
                  ? 'bg-gradient-to-r from-cyan-600 via-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/25'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white',
                collapsed ? 'justify-center px-2' : ''
              )}
            >
              <Icon className={cn('h-4 w-4 shrink-0', active ? 'text-white' : '')} />
              {!collapsed ? <span className="truncate">{item.label}</span> : null}
            </button>
          );
        })}
      </div>
    );
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white/95 backdrop-blur-xl dark:bg-[#050507]/95">
      {/* Brand Logo Area */}
      <div className="flex h-16 items-center justify-between border-b border-slate-200/80 px-3.5 dark:border-white/[0.08]">
        {!collapsed ? (
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 via-blue-600 to-purple-600 text-white shadow-sm">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="font-display truncate text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">
                CU Smart Calc
              </div>
              <div className="truncate text-[10px] font-medium text-slate-500 dark:text-slate-400">
                Academic Suite
              </div>
            </div>
          </div>
        ) : (
          <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 text-white">
            <GraduationCap className="h-5 w-5" />
          </div>
        )}

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:inline-flex cursor-pointer dark:hover:bg-slate-800 dark:hover:text-slate-200"
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4 w-4" />
          ) : (
            <PanelLeftClose className="h-4 w-4" />
          )}
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 lg:hidden cursor-pointer dark:hover:bg-slate-800"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1">
        {renderGroup('calculators', 'Core Calculators')}
        {renderGroup('planners', 'Predictors & Planners')}
        {renderGroup('reports', 'Insights & Export')}
      </nav>

      {/* Bottom Live SGPA Pill */}
      {!collapsed ? (
        <div className="border-t border-slate-200/80 p-3 dark:border-white/[0.08]">
          <div className="rounded-xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-blue-50 p-3 dark:border-white/[0.08] dark:from-[#0f0f13] dark:to-[#09090b]">
            <div className="flex items-center justify-between text-[11px] font-medium text-slate-600 dark:text-zinc-300">
              <span>{summary.isAllSGPAReady ? 'Live SGPA' : 'Partial SGPA'}</span>
              <span className="tabular-nums font-bold text-indigo-700 dark:text-cyan-300">
                {(summary.overallSGPA ?? summary.partialSGPA)?.toFixed(2) ?? '—'} / 10
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500 dark:text-zinc-400">
              <span>Theory Marks</span>
              <span className="tabular-nums font-semibold">
                {summary.theoryObtainedTotal.toFixed(1)}/{summary.theoryMaxTotal}
              </span>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside
        className={cn(
          'no-print hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:shrink-0 lg:flex-col border-r border-slate-200/80 transition-all duration-200 dark:border-white/[0.08]',
          collapsed ? 'w-[70px]' : 'w-64'
        )}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] border-r border-slate-200 shadow-2xl dark:border-white/[0.08]">
            {sidebarContent}
          </aside>
        </div>
      ) : null}
    </>
  );
};
