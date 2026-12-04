import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  Box,
  ClipboardPlus,
  Compass,
  DollarSign,
  Layers,
  Recycle,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useBladeContext } from '../context/BladeContext';
import { evaluateRecoveryPathways } from '../engine/recoveryEngine';
import { AnimatedNumber } from '../components/ui/AnimatedNumber';
import { DemoBadge } from '../components/ui/DemoBadge';

const ROUTE_COLORS: Record<string, string> = {
  Mechanical: '#38bdf8',
  Thermal: '#f59e0b',
  Chemical: '#a855f7',
  Reuse: '#2dd4bf',
};

const WORKFLOW_STAGES = [
  'End-of-Life Blade',
  'Blade Identification',
  'Material & Condition',
  'Recovery Potential',
  'Route Comparison',
  'Economic Optimisation',
  'Final Recommendation',
];

export const CommandCentrePage: React.FC = () => {
  const { blades, selectedBlade, selectBlade, activityLog } = useBladeContext();
  const navigate = useNavigate();

  const fleetSummary = useMemo(() => {
    let totalRecoverableKg = 0;
    let totalPotentialGrossValue = 0;
    let totalRecoveryPct = 0;
    let inspectionFlagCount = 0;

    const routeCounts: Record<string, number> = {
      Mechanical: 0,
      Thermal: 0,
      Chemical: 0,
      Reuse: 0,
    };

    blades.forEach((blade) => {
      const rec = evaluateRecoveryPathways(blade);
      totalRecoverableKg += blade.totalMassKg * (blade.estimatedRecoverablePct / 100);
      totalPotentialGrossValue += rec.recommendedPathway.potentialOutputValue;
      totalRecoveryPct += blade.estimatedRecoverablePct;
      if (blade.inspectionStatus === 'Further Inspection Required') {
        inspectionFlagCount += 1;
      }
      routeCounts[rec.recommendedPathway.shortName] =
        (routeCounts[rec.recommendedPathway.shortName] ?? 0) + 1;
    });

    const routeChartData = Object.entries(routeCounts).map(([name, count]) => ({
      name,
      count,
      fill: ROUTE_COLORS[name] ?? '#38bdf8',
    }));

    const compositionData = blades.map((b) => ({
      id: b.id,
      GFRP: b.materials.glassFibrePct,
      CFRP: b.materials.carbonFibrePct,
      Resin: b.materials.resinMatrixPct,
      Core: b.materials.coreMaterialPct,
      Metals: b.materials.metalsAndCoatingsPct,
    }));

    return {
      count: blades.length,
      totalRecoverableTonnes: totalRecoverableKg / 1000,
      avgRecoveryPct: blades.length > 0 ? totalRecoveryPct / blades.length : 0,
      totalPotentialGrossValue,
      inspectionFlagCount,
      routeChartData,
      compositionData,
    };
  }, [blades]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="space-y-6"
    >
      {/* Hero Command Header */}
      <section className="panel-surface-elevated relative overflow-hidden rounded-2xl p-6 md:p-8">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-teal-500/10 blur-3xl" />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-3xl space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <DemoBadge label="Illustrative Data Only" tone="cyan" />
              <span className="font-mono-tech text-[11px] uppercase tracking-widest text-slate-400">
                Active Focus: {selectedBlade.id}
              </span>
            </div>

            <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-[2.6rem]">
              TURBINE2TREASURE
            </h1>

            <p className="text-base font-medium text-cyan-200/90 sm:text-lg">
              From retired turbine blades to recoverable economic value.
            </p>

            <p className="max-w-2xl text-sm leading-relaxed text-slate-300">
              An engineering decision-support prototype demonstrating blade-level material intelligence,
              rule-based recovery pathway comparison, and transparent economic value estimation for
              end-of-life composite wind turbine blades.
            </p>
          </div>

          {/* Primary Actions */}
          <div className="flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
            <button
              type="button"
              onClick={() => navigate('/explorer')}
              className="group inline-flex items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-sky-500 px-5 py-3.5 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:from-cyan-400 hover:to-sky-400 cursor-pointer"
            >
              <Box className="h-4.5 w-4.5" />
              <span>EXPLORE 3D BLADE</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </button>

            <button
              type="button"
              onClick={() => navigate('/assessment?new=1')}
              className="inline-flex items-center justify-center gap-2.5 rounded-xl border border-cyan-500/40 bg-slate-900/80 px-5 py-3.5 text-sm font-semibold text-cyan-200 transition hover:border-cyan-400 hover:bg-slate-800 cursor-pointer"
            >
              <ClipboardPlus className="h-4.5 w-4.5 text-cyan-400" />
              <span>START NEW ASSESSMENT</span>
            </button>
          </div>
        </div>

        {/* 7-Stage Pipeline Indicator */}
        <div className="relative mt-6 border-t border-slate-800/80 pt-5">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-mono-tech text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              Proposed Decision Pipeline
            </span>
            <span className="text-[11px] text-slate-500">Click any stage in navigation to inspect</span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
            {WORKFLOW_STAGES.map((stage, idx) => (
              <div
                key={stage}
                className="flex items-center gap-2 rounded-lg border border-slate-800/90 bg-slate-950/50 px-2.5 py-2"
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-cyan-500/15 font-mono-tech text-[10px] font-bold text-cyan-300">
                  {idx + 1}
                </span>
                <span className="text-[11px] font-medium leading-tight text-slate-300">{stage}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5 Overview Metrics (Explicitly Illustrative Sample Data) */}
      <section aria-label="Illustrative fleet overview metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <MetricCard
          label="Blades Assessed"
          value={fleetSummary.count}
          subtitle="Illustrative sample registry"
          icon={<Compass className="h-4 w-4 text-cyan-400" />}
          accent="border-cyan-500/20"
        />
        <MetricCard
          label="Est. Recoverable Material"
          value={fleetSummary.totalRecoverableTonnes}
          decimals={1}
          suffix=" t"
          subtitle="Sum of illustrative blade fractions"
          icon={<Scale className="h-4 w-4 text-teal-400" />}
          accent="border-teal-500/20"
        />
        <MetricCard
          label="Avg. Recovery Potential"
          value={fleetSummary.avgRecoveryPct}
          decimals={1}
          suffix="%"
          subtitle="Mean estimated recoverable share"
          icon={<Recycle className="h-4 w-4 text-sky-400" />}
          accent="border-sky-500/20"
        />
        <MetricCard
          label="Est. Potential Material Value"
          value={fleetSummary.totalPotentialGrossValue}
          prefix="$"
          subtitle="Illustrative gross output assumption"
          icon={<DollarSign className="h-4 w-4 text-purple-400" />}
          accent="border-purple-500/20"
        />
        <MetricCard
          label="Further Inspection Needed"
          value={fleetSummary.inspectionFlagCount}
          subtitle="Blades with incomplete NDT / wear"
          icon={<AlertCircle className="h-4 w-4 text-amber-400" />}
          accent="border-amber-500/25"
        />
      </section>

      {/* Charts & Recent Activity */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Recovery Route Distribution */}
        <div className="panel-surface rounded-2xl p-5 lg:col-span-4">
          <div className="mb-4 flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Recovery Route Distribution
              </h2>
              <p className="text-xs text-slate-400">
                Rule-based preferred pathways across sample blades
              </p>
            </div>
            <DemoBadge label="Illustrative" tone="slate" compact />
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={fleetSummary.routeChartData}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={80}
                  paddingAngle={4}
                  stroke="rgba(15,23,42,0.9)"
                  strokeWidth={2}
                >
                  {fleetSummary.routeChartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: 'rgba(56,189,248,0.25)',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: '#e2e8f0',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-2 grid grid-cols-2 gap-2">
            {fleetSummary.routeChartData.map((r) => (
              <div
                key={r.name}
                className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/60 px-2.5 py-1.5 text-xs"
              >
                <span className="flex items-center gap-2 text-slate-300">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: r.fill }} />
                  {r.name}
                </span>
                <span className="font-mono-tech font-semibold text-white">{r.count}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Material Composition Comparison */}
        <div className="panel-surface rounded-2xl p-5 lg:col-span-5">
          <div className="mb-4 flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Sample Blade Material Composition
              </h2>
              <p className="text-xs text-slate-400">
                Illustrative mass fractions (%) across registered profiles
              </p>
            </div>
            <DemoBadge label="Illustrative" tone="slate" compact />
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={fleetSummary.compositionData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                <XAxis dataKey="id" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} unit="%" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: 'rgba(56,189,248,0.25)',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: '#e2e8f0',
                  }}
                />
                <Bar dataKey="GFRP" stackId="a" fill="#38bdf8" name="Glass Fibre (GFRP)" />
                <Bar dataKey="CFRP" stackId="a" fill="#a855f7" name="Carbon Fibre (CFRP)" />
                <Bar dataKey="Resin" stackId="a" fill="#2dd4bf" name="Resin Matrix" />
                <Bar dataKey="Core" stackId="a" fill="#f59e0b" name="Core Material" />
                <Bar dataKey="Metals" stackId="a" fill="#64748b" name="Metals & Coatings" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Assessment Activity & Quick Blade Switch */}
        <div className="panel-surface rounded-2xl p-5 lg:col-span-3 flex flex-col justify-between">
          <div>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-white">
                Recent Prototype Activity
              </h2>
              <Layers className="h-4 w-4 text-cyan-400" />
            </div>

            <div className="space-y-3">
              {activityLog.slice(0, 4).map((act) => (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => {
                    selectBlade(act.bladeId);
                    navigate('/assessment');
                  }}
                  className="w-full rounded-xl border border-slate-800/90 bg-slate-900/60 p-3 text-left transition hover:border-cyan-500/35 hover:bg-slate-900 cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tech text-[11px] font-semibold text-cyan-300">
                      {act.bladeId}
                    </span>
                    <span className="font-mono-tech text-[10px] text-slate-500">
                      {new Date(act.timestamp).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-slate-200">{act.action}</p>
                  <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-400">{act.detail}</p>
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/recovery')}
            className="mt-4 flex w-full items-center justify-between rounded-xl border border-slate-700/70 bg-slate-900/90 px-3.5 py-2.5 text-xs font-medium text-slate-200 transition hover:border-cyan-500/40 hover:text-cyan-200 cursor-pointer"
          >
            <span>Inspect Recommendation Engine</span>
            <ArrowRight className="h-3.5 w-3.5 text-cyan-400" />
          </button>
        </div>
      </section>

      {/* Scientific Honesty & Prototype Boundary Strip */}
      <section className="panel-surface rounded-2xl p-5">
        <div className="mb-3 flex items-center gap-2">
          <ShieldCheck className="h-4.5 w-4.5 text-teal-400" />
          <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-slate-200">
            Prototype Scope & Scientific Transparency
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          <ScopeBox
            title="1. Existing Technologies"
            text="Visual inspection, 3D laser scanning, ultrasonic NDT, IR thermography, mechanical shredding, pyrolysis, and solvolysis exist in specialized research/industrial contexts."
          />
          <ScopeBox
            title="2. Proposed System Features"
            text="Integrating blade-level digital identity, material uncertainty tracking, cross-pathway scoring, and economic sensitivity analysis in a unified workspace."
          />
          <ScopeBox
            title="3. Prototype Demonstration"
            text="Uses local illustrative blade profiles, procedural 3D geometry, deterministic rule-based logic, and browser storage with zero fabricated sensor feeds."
          />
          <ScopeBox
            title="4. Future Validation Needed"
            text="Commercial deployment requires laboratory resin assays, certified NDT equipment links, regional recycling facility quotes, and environmental compliance audits."
          />
        </div>
      </section>
    </motion.div>
  );
};

interface MetricCardProps {
  label: string;
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  subtitle: string;
  icon: React.ReactNode;
  accent: string;
}

const MetricCard: React.FC<MetricCardProps> = ({
  label,
  value,
  decimals = 0,
  prefix = '',
  suffix = '',
  subtitle,
  icon,
  accent,
}) => (
  <div className={`panel-surface rounded-2xl border p-4 ${accent}`}>
    <div className="flex items-center justify-between">
      <span className="text-xs font-medium text-slate-400">{label}</span>
      <div className="rounded-lg bg-slate-900/90 p-1.5">{icon}</div>
    </div>
    <div className="mt-2.5 text-2xl font-bold text-white">
      <AnimatedNumber value={value} decimals={decimals} prefix={prefix} suffix={suffix} />
    </div>
    <p className="mt-1 text-[11px] text-slate-500">{subtitle}</p>
  </div>
);

const ScopeBox: React.FC<{ title: string; text: string }> = ({ title, text }) => (
  <div className="rounded-xl border border-slate-800/80 bg-slate-950/50 p-3.5">
    <p className="font-mono-tech text-[11px] font-semibold text-cyan-300">{title}</p>
    <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{text}</p>
  </div>
);
