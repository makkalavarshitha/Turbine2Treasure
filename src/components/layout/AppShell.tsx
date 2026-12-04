import React from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  Box,
  Calculator,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  FileText,
  GitBranch,
  Layers,
  RotateCcw,
  Wind,
} from 'lucide-react';
import { useBladeContext } from '../../context/BladeContext';
import { ToastHost } from '../ui/ToastHost';

export interface NavItem {
  path: string;
  label: string;
  shortLabel: string;
  stepCode: string;
  icon: React.FC<{ className?: string }>;
}

export const NAV_ITEMS: NavItem[] = [
  { path: '/', label: 'Command Centre', shortLabel: 'Command', stepCode: '01', icon: Activity },
  { path: '/explorer', label: '3D Blade Explorer', shortLabel: '3D Blade', stepCode: '02', icon: Box },
  { path: '/assessment', label: 'Blade Assessment', shortLabel: 'Assess', stepCode: '03', icon: ClipboardCheck },
  { path: '/materials', label: 'Material Intelligence', shortLabel: 'Materials', stepCode: '04', icon: Layers },
  { path: '/recovery', label: 'Recovery Intelligence', shortLabel: 'Recovery', stepCode: '05', icon: GitBranch },
  { path: '/economics', label: 'Economic Optimisation', shortLabel: 'Economics', stepCode: '06', icon: Calculator },
  { path: '/report', label: 'Final Recovery Report', shortLabel: 'Report', stepCode: '07', icon: FileText },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { blades, selectedBlade, selectBlade, recommendation, resetAllData } = useBladeContext();
  const location = useLocation();
  const navigate = useNavigate();

  const currentIdx = Math.max(
    0,
    NAV_ITEMS.findIndex((n) => n.path === location.pathname)
  );
  const currentItem = NAV_ITEMS[currentIdx];
  const prevItem = currentIdx > 0 ? NAV_ITEMS[currentIdx - 1] : null;
  const nextItem = currentIdx < NAV_ITEMS.length - 1 ? NAV_ITEMS[currentIdx + 1] : null;

  return (
    <div className="min-h-screen bg-[#070b10] text-slate-100 engineering-grid">
      {/* Top Precision Engineering Header — clean, spacious, zero crowding */}
      <header className="no-print sticky top-0 z-40 border-b border-slate-800/80 bg-[#080d14]/92 backdrop-blur-md">
        <div className="flex h-16 w-full items-center justify-between gap-4 px-4 lg:px-6">
          {/* Brand Identity */}
          <button
            type="button"
            onClick={() => navigate('/')}
            className="group flex items-center gap-3 text-left focus:outline-none cursor-pointer shrink-0"
          >
            <div className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-500/35 bg-gradient-to-br from-cyan-500/20 via-sky-500/10 to-slate-900 shadow-inner transition-all duration-300 group-hover:border-cyan-400/70 group-hover:shadow-[0_0_20px_-4px_rgba(34,211,238,0.45)]">
              <Wind className="h-5 w-5 text-cyan-300 transition-transform duration-500 group-hover:rotate-45" />
              <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-teal-400 ring-2 ring-[#080d14]" />
            </div>
            <div className="hidden lg:block">
              <span className="font-display text-base font-bold tracking-wider text-white sm:text-[17px]">
                TURBINE2TREASURE
              </span>
              <p className="text-[11px] font-medium tracking-wide text-slate-400">
                Intelligent Wind Blade Recovery Platform
              </p>
            </div>
          </button>

          {/* Center Module Stepper & Context Breadcrumb (Desktop) */}
          <div className="hidden xl:flex items-center gap-2 rounded-full border border-slate-800/90 bg-slate-900/70 px-2 py-1">
            <button
              type="button"
              disabled={!prevItem}
              onClick={() => prevItem && navigate(prevItem.path)}
              title={prevItem ? `Previous: ${prevItem.label}` : 'Start of workflow'}
              className="flex h-6 w-6 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-800 hover:text-cyan-300 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>

            <div className="flex items-center gap-1 px-1">
              {NAV_ITEMS.map((item) => {
                const active = item.path === currentItem.path;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    title={`${item.stepCode}. ${item.label}`}
                    className={`relative rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      active ? 'text-cyan-200' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="headerStepPill"
                        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-cyan-500/15 ring-1 ring-cyan-500/40"
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-1.5">
                      <span className="font-mono-tech text-[10px] opacity-70">{item.stepCode}</span>
                      <span>{item.shortLabel}</span>
                    </span>
                  </NavLink>
                );
              })}
            </div>

            <button
              type="button"
              disabled={!nextItem}
              onClick={() => nextItem && navigate(nextItem.path)}
              title={nextItem ? `Next: ${nextItem.label}` : 'End of workflow'}
              className="flex h-6 w-6 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-800 hover:text-cyan-300 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Right Workspace Controls: Active Blade Selector + Preferred Route + Reset */}
          <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
            <div className="flex items-center gap-2 rounded-xl border border-slate-700/70 bg-slate-900/90 px-3 py-1.5 transition hover:border-cyan-500/40">
              <span className="hidden font-mono-tech text-[10px] uppercase tracking-wider text-slate-400 sm:inline">
                Blade
              </span>
              <select
                aria-label="Select active blade profile"
                value={selectedBlade.id}
                onChange={(e) => selectBlade(e.target.value)}
                className="bg-transparent font-mono-tech text-xs font-semibold text-cyan-300 focus:outline-none cursor-pointer"
              >
                {blades.map((b) => (
                  <option key={b.id} value={b.id} className="bg-slate-900 text-slate-100">
                    {b.id} ({b.bladeLengthM}m)
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => navigate('/recovery')}
              title="Open Recovery Intelligence Engine"
              className="inline-flex w-[150px] max-sm:w-[140px] shrink-0 justify-center whitespace-nowrap items-center gap-1.5 rounded-xl border border-teal-500/30 bg-teal-500/10 px-2.5 sm:px-3 py-1.5 text-[11px] text-teal-200 transition hover:border-teal-400/60 hover:bg-teal-500/15 cursor-pointer"
            >
              <span className="font-mono-tech text-[10px] uppercase text-teal-400">Route:</span>
              <span className="font-semibold">{recommendation.recommendedPathway.shortName}</span>
            </button>

            <button
              type="button"
              onClick={resetAllData}
              title="Reset workspace to baseline sample profiles"
              className="btn-ghost px-2.5 py-1.5 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          </div>
        </div>
      </header>

      <div className="flex w-full">
        {/* Compact Precision Navigation Rail (Desktop) */}
        <aside className="no-print hidden lg:flex w-[84px] shrink-0 flex-col items-center border-r border-slate-800/80 bg-[#080d14]/90 py-5 sticky top-16 h-[calc(100vh-4rem)] justify-between">
          <nav aria-label="Primary modules" className="flex flex-col items-center gap-2 w-full px-2">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={`group relative flex w-full flex-col items-center justify-center gap-1.5 rounded-xl py-2.5 transition-all duration-200 ${
                    isActive
                      ? 'text-cyan-300'
                      : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
                  }`}
                >
                  {isActive && (
                    <>
                      <motion.span
                        layoutId="railActiveBg"
                        transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                        className="absolute inset-0 rounded-xl bg-cyan-500/12 ring-1 ring-cyan-500/40 shadow-[0_0_24px_-6px_rgba(34,211,238,0.4)]"
                      />
                      <span className="absolute -left-2 top-2.5 bottom-2.5 w-1 rounded-r-full bg-cyan-400" />
                    </>
                  )}
                  <Icon className="relative z-10 h-4.5 w-4.5 transition-transform duration-200 group-hover:scale-110" />
                  <span className="relative z-10 text-[10px] font-medium tracking-tight leading-none">
                    {item.shortLabel}
                  </span>

                  {/* Precision Hover Tooltip */}
                  <span className="pointer-events-none absolute left-[78px] z-50 hidden whitespace-nowrap rounded-lg border border-slate-700/80 bg-slate-950/95 px-2.5 py-1.5 text-[11px] font-medium text-slate-100 shadow-xl backdrop-blur-md group-hover:flex items-center gap-2">
                    <span className="font-mono-tech text-[10px] text-cyan-400">{item.stepCode}</span>
                    <span>{item.label}</span>
                  </span>
                </NavLink>
              );
            })}
          </nav>

          <div className="flex flex-col items-center gap-1.5 px-2 text-center">
            <span className="h-2 w-2 rounded-full bg-teal-400/85 shadow-[0_0_8px_rgba(45,212,191,0.65)]" />
            <span className="font-mono-tech text-[9px] leading-tight tracking-wider text-slate-500">
              SAMPLE
              <br />
              DATA
            </span>
          </div>
        </aside>

        {/* Main Workspace Canvas — expands smoothly to full screen width */}
        <main className="min-w-0 flex-1 px-4 pb-24 pt-5 sm:px-6 lg:px-8 lg:pb-10">
          <div className="mx-auto max-w-[1680px]">{children}</div>
        </main>
      </div>

      {/* Mobile Compact Bottom Navigation Rail */}
      <nav
        aria-label="Mobile navigation"
        className="no-print fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around border-t border-slate-800 bg-[#080d14]/95 px-1 py-1.5 backdrop-blur-lg lg:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[10px] font-medium transition ${
                isActive ? 'bg-cyan-500/15 text-cyan-300' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span className="truncate max-w-[50px]">{item.shortLabel}</span>
            </NavLink>
          );
        })}
      </nav>

      <ToastHost />
    </div>
  );
};
