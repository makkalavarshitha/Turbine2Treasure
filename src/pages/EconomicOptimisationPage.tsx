import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Calculator,
  ChevronDown,
  ChevronUp,
  Info,
  RotateCcw,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useBladeContext } from '../context/BladeContext';
import { SectionHeader } from '../components/ui/SectionHeader';
import { AnimatedNumber } from '../components/ui/AnimatedNumber';
import { DemoBadge } from '../components/ui/DemoBadge';

export const EconomicOptimisationPage: React.FC = () => {
  const {
    selectedBlade,
    recommendation,
    economicInputs,
    economicResult,
    updateEconomicInputs,
    resetEconomicInputs,
  } = useBladeContext();
  const navigate = useNavigate();
  const [showFormulas, setShowFormulas] = useState(true);

  const pathwayChartData = useMemo(() => {
    return recommendation.rankedPathways.map((p) => ({
      name: p.shortName,
      grossValue: p.potentialOutputValue,
      totalCost: p.estimatedProcessingCost + p.additionalHandlingCost,
      netValue: p.estimatedNetValue,
    }));
  }, [recommendation]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.26 }}
      className="space-y-6"
    >
      <SectionHeader
        eyebrow="Economic Value Optimisation"
        title={`Recovery Value Calculator — ${selectedBlade.id}`}
        subtitle="Modify blade mass, recoverable fraction, recovery efficiency, and cost/price assumptions to evaluate illustrative economic feasibility."
        badgeText="Illustrative Assumptions — Not Market Quotes"
        actions={
          <>
            <button
              type="button"
              onClick={resetEconomicInputs}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-cyan-400/50 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Assumptions</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/report')}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-sky-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:from-cyan-400 hover:to-sky-400 cursor-pointer"
            >
              <span>Generate Final Report</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </>
        }
      />

      {/* Top Disclaimer */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cyan-500/25 bg-cyan-500/5 px-4 py-2.5 text-xs text-slate-300">
        <div className="flex items-center gap-2">
          <Info className="h-4 w-4 shrink-0 text-cyan-400" />
          <span>
            All currency figures ($) represent <strong>illustrative scenario assumptions</strong> for prototype demonstration—not verified market prices or guaranteed profitability.
          </span>
        </div>
        <button
          type="button"
          onClick={() => setShowFormulas((v) => !v)}
          className="inline-flex items-center gap-1 font-mono-tech text-[11px] font-semibold text-cyan-300 hover:underline cursor-pointer"
        >
          <span>{showFormulas ? 'Hide Formulas' : 'Show Formulas'}</span>
          {showFormulas ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
      </div>

      {/* Expandable Formula Reference */}
      {showFormulas && (
        <section className="panel-surface rounded-2xl p-4">
          <p className="mb-2.5 font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-cyan-400">
            Transparent Economic Equations
          </p>
          <div className="grid grid-cols-1 gap-2.5 text-xs md:grid-cols-5">
            <FormulaBox
              title="1. Recoverable Material"
              formula="Total Mass × Recoverable %"
              value={`${Math.round(economicResult.recoverableMaterialKg).toLocaleString()} kg`}
            />
            <FormulaBox
              title="2. Actual Recovered"
              formula="Recoverable × Efficiency %"
              value={`${Math.round(economicResult.actualRecoveredMaterialKg).toLocaleString()} kg`}
            />
            <FormulaBox
              title="3. Gross Output Value"
              formula="Actual Recovered × Value/kg"
              value={`$${Math.round(economicResult.grossOutputValue).toLocaleString()}`}
            />
            <FormulaBox
              title="4. Total Processing Cost"
              formula="Processing + Handling Cost"
              value={`$${Math.round(economicResult.totalProcessingCost).toLocaleString()}`}
            />
            <FormulaBox
              title="5. Estimated Net Value"
              formula="Gross Value − Total Cost"
              value={`$${Math.round(economicResult.estimatedNetValue).toLocaleString()}`}
              highlight
            />
          </div>
        </section>
      )}

      {/* Main Calculator Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Interactive Inputs & Sliders */}
        <div className="panel-surface rounded-2xl p-5 md:p-6 xl:col-span-5 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calculator className="h-4.5 w-4.5 text-cyan-400" />
              <h2 className="font-display text-base font-semibold text-white">
                Editable Economic Assumptions
              </h2>
            </div>
            <DemoBadge label="Live Sync" tone="teal" compact />
          </div>

          {/* Preset Loaders by Pathway */}
          <div>
            <p className="mb-1.5 text-[11px] text-slate-400">Load pathway baseline assumptions:</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {recommendation.rankedPathways.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() =>
                    updateEconomicInputs({
                      recoveryEfficiencyPct: p.defaultRecoveryEfficiencyPct,
                      outputValuePerKg: p.defaultOutputValuePerKg,
                      processingCostTotal: p.estimatedProcessingCost,
                      additionalHandlingCost: p.additionalHandlingCost,
                    })
                  }
                  className="rounded-lg border border-slate-700 bg-slate-900/80 px-2 py-1.5 text-[11px] font-medium text-slate-200 transition hover:border-cyan-400/60 hover:text-cyan-200 cursor-pointer"
                >
                  {p.shortName}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <SliderNumberInput
              label="Total Blade Mass (kg)"
              value={economicInputs.totalMassKg}
              min={1000}
              max={30000}
              step={100}
              unit="kg"
              onChange={(v) => updateEconomicInputs({ totalMassKg: v })}
            />
            <SliderNumberInput
              label="Estimated Recoverable Material (%)"
              value={economicInputs.recoverableMaterialPct}
              min={10}
              max={95}
              step={1}
              unit="%"
              onChange={(v) => updateEconomicInputs({ recoverableMaterialPct: v })}
            />
            <SliderNumberInput
              label="Recovery Process Efficiency (%)"
              value={economicInputs.recoveryEfficiencyPct}
              min={20}
              max={95}
              step={1}
              unit="%"
              onChange={(v) => updateEconomicInputs({ recoveryEfficiencyPct: v })}
            />
            <SliderNumberInput
              label="Illustrative Output Value ($ / kg)"
              value={economicInputs.outputValuePerKg}
              min={0.1}
              max={3.5}
              step={0.05}
              unit="$/kg"
              onChange={(v) => updateEconomicInputs({ outputValuePerKg: v })}
            />
            <SliderNumberInput
              label="Estimated Processing Cost ($)"
              value={economicInputs.processingCostTotal}
              min={200}
              max={15000}
              step={50}
              unit="$"
              onChange={(v) => updateEconomicInputs({ processingCostTotal: v })}
            />
            <SliderNumberInput
              label="Additional Handling & Transport Cost ($)"
              value={economicInputs.additionalHandlingCost}
              min={0}
              max={6000}
              step={50}
              unit="$"
              onChange={(v) => updateEconomicInputs({ additionalHandlingCost: v })}
            />
          </div>
        </div>

        {/* Right: Live Results + Pathway Comparison Chart */}
        <div className="space-y-6 xl:col-span-7">
          {/* KPI Output Tiles */}
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
            <OutputTile
              label="Total Blade Mass"
              value={economicResult.totalMassKg}
              suffix=" kg"
            />
            <OutputTile
              label="Recoverable Material"
              value={economicResult.recoverableMaterialKg}
              suffix=" kg"
            />
            <OutputTile
              label="Est. Recovered Material"
              value={economicResult.actualRecoveredMaterialKg}
              suffix=" kg"
              accent="text-teal-300"
            />
            <OutputTile
              label="Recovery Efficiency"
              value={economicResult.recoveryEfficiencyPct}
              suffix="%"
            />
            <OutputTile
              label="Gross Output Value"
              value={economicResult.grossOutputValue}
              prefix="$"
              accent="text-sky-300"
            />
            <OutputTile
              label="Total Processing Cost"
              value={economicResult.totalProcessingCost}
              prefix="$"
              accent="text-amber-300"
            />
            <div className="col-span-2 panel-surface-elevated rounded-2xl p-4 border-cyan-500/35">
              <span className="font-mono-tech text-[10px] uppercase tracking-wider text-cyan-300">
                Estimated Net Value (Illustrative)
              </span>
              <div
                className={`mt-1.5 text-2xl font-bold ${
                  economicResult.estimatedNetValue >= 0 ? 'text-teal-300' : 'text-rose-400'
                }`}
              >
                <AnimatedNumber value={economicResult.estimatedNetValue} prefix="$" />
              </div>
              <p className="mt-1 text-[11px] text-slate-400">
                Subject to facility distance, tipping fees, and real buyer off-take contracts.
              </p>
            </div>
          </div>

          {/* All-Pathways Economic Comparison Chart */}
          <div className="panel-surface rounded-2xl p-5">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-semibold text-white">
                  Pathway Economic Comparison ({selectedBlade.id})
                </h3>
                <p className="text-xs text-slate-400">
                  Illustrative gross output value, total processing cost, and estimated net value across routes
                </p>
              </div>
              <DemoBadge label="Illustrative" tone="slate" compact />
            </div>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={pathwayChartData} margin={{ top: 10, right: 16, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickFormatter={(v) => `$${v}`} />
                  <Tooltip
                    formatter={(val) => [`$${Number(val).toLocaleString()}`, undefined]}
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: 'rgba(56,189,248,0.25)',
                      borderRadius: '10px',
                      fontSize: '12px',
                      color: '#e2e8f0',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="grossValue" name="Gross Output Value ($)" fill="#38bdf8" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="totalCost" name="Processing + Handling ($)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="netValue" name="Estimated Net Value ($)" fill="#2dd4bf" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

const FormulaBox: React.FC<{
  title: string;
  formula: string;
  value: string;
  highlight?: boolean;
}> = ({ title, formula, value, highlight }) => (
  <div
    className={`rounded-xl border p-3 ${
      highlight
        ? 'border-cyan-500/40 bg-cyan-500/10'
        : 'border-slate-800 bg-slate-950/60'
    }`}
  >
    <p className="text-[11px] font-semibold text-slate-200">{title}</p>
    <p className="mt-0.5 font-mono-tech text-[10px] text-slate-400">{formula}</p>
    <p className="mt-1.5 font-mono-tech text-sm font-bold text-cyan-300">{value}</p>
  </div>
);

const SliderNumberInput: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (val: number) => void;
}> = ({ label, value, min, max, step, unit, onChange }) => (
  <div className="space-y-1.5">
    <div className="flex items-center justify-between gap-2 text-xs">
      <label className="text-slate-300 font-medium">{label}</label>
      <div className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1">
        <input
          type="number"
          step={step}
          min={0}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
          className="w-20 bg-transparent text-right font-mono-tech text-xs font-semibold text-cyan-300 focus:outline-none"
        />
        <span className="font-mono-tech text-[10px] text-slate-500">{unit}</span>
      </div>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={Math.min(max, Math.max(min, value))}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="w-full accent-cyan-400 cursor-pointer"
    />
  </div>
);

const OutputTile: React.FC<{
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  accent?: string;
}> = ({ label, value, prefix = '', suffix = '', accent = 'text-white' }) => (
  <div className="panel-surface rounded-2xl p-4">
    <span className="text-[11px] text-slate-400">{label}</span>
    <div className={`mt-1.5 text-lg font-bold ${accent}`}>
      <AnimatedNumber value={value} prefix={prefix} suffix={suffix} />
    </div>
  </div>
);
