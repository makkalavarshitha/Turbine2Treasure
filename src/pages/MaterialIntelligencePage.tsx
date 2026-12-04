import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  HelpCircle,
  Radar,
  ScanLine,
  Thermometer,
  WifiOff,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useBladeContext } from '../context/BladeContext';
import { INSPECTION_METHODS } from '../data/sampleBlades';
import { SectionHeader } from '../components/ui/SectionHeader';
import { DemoBadge } from '../components/ui/DemoBadge';

const METHOD_ICONS: Record<string, React.ReactNode> = {
  visual: <Eye className="h-4.5 w-4.5 text-cyan-400" />,
  '3d-scan': <ScanLine className="h-4.5 w-4.5 text-sky-400" />,
  ultrasonic: <Radar className="h-4.5 w-4.5 text-purple-400" />,
  thermography: <Thermometer className="h-4.5 w-4.5 text-amber-400" />,
};

export const MaterialIntelligencePage: React.FC = () => {
  const { selectedBlade } = useBladeContext();
  const navigate = useNavigate();

  const compositionChartData = [
    { name: 'Glass Fibre (GFRP)', pct: selectedBlade.materials.glassFibrePct, fill: '#38bdf8' },
    { name: 'Carbon Fibre (CFRP)', pct: selectedBlade.materials.carbonFibrePct, fill: '#a855f7' },
    { name: 'Resin Matrix', pct: selectedBlade.materials.resinMatrixPct, fill: '#2dd4bf' },
    { name: 'Core Material', pct: selectedBlade.materials.coreMaterialPct, fill: '#f59e0b' },
    { name: 'Metals & Coatings', pct: selectedBlade.materials.metalsAndCoatingsPct, fill: '#64748b' },
  ];

  const { inspection } = selectedBlade;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.26 }}
      className="space-y-6"
    >
      <SectionHeader
        eyebrow="Material & Condition Intelligence"
        title={`Inspection & Uncertainty Profile — ${selectedBlade.id}`}
        subtitle="Demonstrates how multi-modal NDT inputs inform material estimation while explicitly separating verified facts from assumptions and missing data."
        badgeText="No Physical Hardware Connected"
        actions={
          <button
            type="button"
            onClick={() => navigate('/recovery')}
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-500/15 border border-cyan-500/40 px-4 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25 cursor-pointer"
          >
            <span>Proceed to Recovery Engine</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        }
      />

      {/* Explicit Hardware Boundary Notice */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
        <div className="flex items-center gap-2.5">
          <WifiOff className="h-4 w-4 shrink-0 text-amber-300" />
          <span>
            <strong>Prototype Transparency:</strong> No physical inspection scanners, ultrasonic probes, or thermal cameras are connected. Values below are illustrative scenario estimates, not confirmed laboratory measurements.
          </span>
        </div>
        <DemoBadge label="Estimated ≠ Lab Verified" tone="amber" compact />
      </div>

      {/* 4 Inspection Methods */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {INSPECTION_METHODS.map((method) => (
          <div key={method.id} className="panel-surface rounded-2xl p-4 flex flex-col justify-between space-y-3">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 border border-slate-800">
                  {METHOD_ICONS[method.id]}
                </div>
                <span className="font-mono-tech text-[10px] text-slate-400 border border-slate-800 rounded-full px-2 py-0.5">
                  {method.statusLabel}
                </span>
              </div>
              <h2 className="mt-3 font-display text-sm font-semibold text-white">{method.name}</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                {method.whatItAssesses}
              </p>
            </div>
            <div className="border-t border-slate-800/80 pt-2.5 space-y-1 text-[11px]">
              <p className="text-cyan-300/90">
                <span className="font-semibold">Assesses:</span> {method.typicalOutput}
              </p>
              <p className="text-slate-500">{method.prototypeLimitation}</p>
            </div>
          </div>
        ))}
      </section>

      {/* Illustrative Inspection Results & Material Composition Chart */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Inspection Scores & Damage Indicators */}
        <div className="panel-surface rounded-2xl p-5 lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-white">
              Illustrative Condition Indicators
            </h2>
            <DemoBadge label="Illustrative" tone="slate" compact />
          </div>

          <div className="space-y-3">
            <ScoreBar label="Surface Condition Score" value={inspection.surfaceConditionScore} color="bg-cyan-400" />
            <ScoreBar label="Structural Condition Score" value={inspection.structuralIntegrityScore} color="bg-teal-400" />
            <ScoreBar label="Material Information Confidence" value={inspection.materialConfidencePct} color="bg-purple-400" />
            <ScoreBar label="Inspection Completeness" value={inspection.inspectionCompletenessPct} color="bg-amber-400" />
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3.5">
            <p className="font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Logged Damage Indicators ({selectedBlade.id})
            </p>
            <ul className="mt-2 space-y-1.5 text-xs text-slate-300">
              {inspection.damageIndicators.map((ind) => (
                <li key={ind} className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                  <span>{ind}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Material Composition Bar Chart + Uncertainty Margin */}
        <div className="panel-surface rounded-2xl p-5 lg:col-span-7 flex flex-col justify-between">
          <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Estimated Material Composition ({selectedBlade.id})
              </h2>
              <p className="text-xs text-slate-400">
                Resin System: <span className="text-cyan-300 font-medium">{selectedBlade.resinType}</span> • Confidence Band: ±
                {Math.max(4, Math.round((100 - inspection.materialConfidencePct) / 2))}% illustrative uncertainty
              </p>
            </div>
            <DemoBadge label={`${inspection.materialConfidencePct}% Confidence`} tone="purple" compact />
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                layout="vertical"
                data={compositionChartData}
                margin={{ top: 4, right: 24, left: 28, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                <XAxis type="number" domain={[0, 80]} unit="%" stroke="#94a3b8" fontSize={11} />
                <YAxis type="category" dataKey="name" width={130} stroke="#cbd5e1" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: 'rgba(56,189,248,0.25)',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: '#e2e8f0',
                  }}
                />
                <Bar dataKey="pct" name="Estimated Mass Share (%)" radius={[0, 6, 6, 0]}>
                  {compositionChartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <p className="mt-2 text-[11px] text-slate-500">
            Estimated mass: {selectedBlade.totalMassKg.toLocaleString()} kg total •{' '}
            {Math.round((selectedBlade.totalMassKg * selectedBlade.materials.glassFibrePct) / 100).toLocaleString()} kg GFRP •{' '}
            {Math.round((selectedBlade.totalMassKg * selectedBlade.materials.carbonFibrePct) / 100).toLocaleString()} kg CFRP (illustrative).
          </p>
        </div>
      </section>

      {/* Known vs Estimated vs Missing Information */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <EpistemicColumn
          title="Known Information"
          badge="Observed / Registered"
          icon={<CheckCircle2 className="h-4 w-4 text-teal-400" />}
          accent="border-teal-500/30"
          items={inspection.knownInfo}
        />
        <EpistemicColumn
          title="Estimated Information"
          badge="Modeled / Inferred"
          icon={<HelpCircle className="h-4 w-4 text-cyan-400" />}
          accent="border-cyan-500/30"
          items={inspection.estimatedInfo}
        />
        <EpistemicColumn
          title="Missing Information"
          badge="Requires Validation"
          icon={<AlertCircle className="h-4 w-4 text-amber-400" />}
          accent="border-amber-500/30"
          items={inspection.missingInfo}
        />
      </section>
    </motion.div>
  );
};

const ScoreBar: React.FC<{ label: string; value: number; color: string }> = ({
  label,
  value,
  color,
}) => (
  <div className="space-y-1">
    <div className="flex items-center justify-between text-xs">
      <span className="text-slate-300">{label}</span>
      <span className="font-mono-tech font-semibold text-white">{value}%</span>
    </div>
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
      <div className={`h-full rounded-full transition-all duration-500 ${color}`} style={{ width: `${value}%` }} />
    </div>
  </div>
);

const EpistemicColumn: React.FC<{
  title: string;
  badge: string;
  icon: React.ReactNode;
  accent: string;
  items: string[];
}> = ({ title, badge, icon, accent, items }) => (
  <div className={`panel-surface rounded-2xl border p-5 ${accent}`}>
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        {icon}
        <h3 className="font-display text-sm font-semibold text-white">{title}</h3>
      </div>
      <span className="font-mono-tech text-[10px] text-slate-400">{badge}</span>
    </div>
    <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-300">
      {items.map((item) => (
        <li key={item} className="rounded-lg border border-slate-800/80 bg-slate-950/50 px-3 py-2">
          {item}
        </li>
      ))}
    </ul>
  </div>
);
