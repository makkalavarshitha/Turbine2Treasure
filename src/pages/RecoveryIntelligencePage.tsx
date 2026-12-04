import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  Cpu,
  FileText,
  Flame,
  FlaskConical,
  Hammer,
  Leaf,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';
import { useBladeContext } from '../context/BladeContext';
import { ConditionClass, RecoveryPathwayId, ResinType } from '../types/blade';
import { SectionHeader } from '../components/ui/SectionHeader';
import { DemoBadge } from '../components/ui/DemoBadge';

const PATHWAY_ICONS: Record<RecoveryPathwayId, React.ReactNode> = {
  mechanical: <Hammer className="h-4.5 w-4.5 text-sky-400" />,
  thermal: <Flame className="h-4.5 w-4.5 text-amber-400" />,
  chemical: <FlaskConical className="h-4.5 w-4.5 text-purple-400" />,
  reuse: <RefreshCw className="h-4.5 w-4.5 text-teal-400" />,
};

export const RecoveryIntelligencePage: React.FC = () => {
  const { selectedBlade, updateBlade, recommendation, economicResult } = useBladeContext();
  const navigate = useNavigate();
  const best = recommendation.recommendedPathway;
  const alternatives = recommendation.rankedPathways.slice(1);

  const handleQuickResin = (resinType: ResinType) => {
    updateBlade(
      { ...selectedBlade, resinType },
      `Resin scenario adjusted to ${resinType}`
    );
  };

  const handleQuickCondition = (conditionClass: ConditionClass) => {
    updateBlade(
      { ...selectedBlade, conditionClass },
      `Condition scenario adjusted to ${conditionClass}`
    );
  };

  const toggleCapability = (key: keyof typeof selectedBlade.capabilities) => {
    updateBlade({
      ...selectedBlade,
      capabilities: {
        ...selectedBlade.capabilities,
        [key]: !selectedBlade.capabilities[key],
      },
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.26 }}
      className="space-y-6"
    >
      <SectionHeader
        eyebrow="Recovery Intelligence Engine & Optimisation Result"
        title="Pathway Comparison & Rule-Based Recommendation"
        subtitle="Transparent multi-criteria comparison of Mechanical, Thermal, Chemical, and Reuse recovery routes based on active blade inputs."
        badgeText="Rule-Based Logic (Not Trained AI)"
        actions={
          <>
            <button
              type="button"
              onClick={() => navigate('/economics')}
              className="inline-flex items-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-3.5 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25 cursor-pointer"
            >
              <span>Economic Calculator</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/report')}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-800 border border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-cyan-400/50 cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5 text-cyan-400" />
              <span>Digital Report</span>
            </button>
          </>
        }
      />

      {/* Interactive Scenario Controls Strip — lets jury test live recommendation sensitivity */}
      <section className="panel-surface rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-cyan-400" />
            <span className="text-xs font-semibold text-white">
              Live Sensitivity Controls ({selectedBlade.id})
            </span>
            <span className="hidden text-[11px] text-slate-400 sm:inline">
              — Change inputs to see recommendation & explanation update immediately
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <select
              aria-label="Scenario resin type"
              value={selectedBlade.resinType}
              onChange={(e) => handleQuickResin(e.target.value as ResinType)}
              className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200 focus:border-cyan-400 focus:outline-none"
            >
              <option value="Polyester (Thermoset)">Resin: Polyester (Thermoset)</option>
              <option value="Epoxy (Thermoset)">Resin: Epoxy (Thermoset)</option>
              <option value="Vinyl Ester (Thermoset)">Resin: Vinyl Ester (Thermoset)</option>
              <option value="Recyclable Epoxy (Cleavable)">Resin: Recyclable Epoxy (Cleavable)</option>
              <option value="Unknown">Resin: Unknown</option>
            </select>

            <select
              aria-label="Scenario condition classification"
              value={selectedBlade.conditionClass}
              onChange={(e) => handleQuickCondition(e.target.value as ConditionClass)}
              className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200 focus:border-cyan-400 focus:outline-none"
            >
              <option value="Good (Structurally Sound)">Condition: Good</option>
              <option value="Fair (Moderate Wear)">Condition: Fair</option>
              <option value="Poor (Delamination / Erosion)">Condition: Poor</option>
            </select>

            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-800 bg-slate-950/60 px-2.5 py-1.5 text-[11px]">
              <span className="text-slate-400">Capabilities:</span>
              {(
                [
                  ['mechanicalShredding', 'Mech'],
                  ['thermalPyrolysis', 'Therm'],
                  ['chemicalSolvolysis', 'Chem'],
                  ['structuralRepurposing', 'Reuse'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="inline-flex items-center gap-1 cursor-pointer text-slate-200">
                  <input
                    type="checkbox"
                    checked={selectedBlade.capabilities[key]}
                    onChange={() => toggleCapability(key)}
                    className="accent-cyan-400"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* DEDICATED OPTIMISATION RESULT PRESENTATION */}
      <section className="panel-surface-elevated relative overflow-hidden rounded-2xl p-6">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-cyan-500/10 blur-3xl" />

        <div className="relative grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Selected Blade & Recommended Pathway */}
          <div className="space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-500/40 bg-teal-500/15 px-3 py-1 text-[11px] font-semibold text-teal-200">
                <Award className="h-3.5 w-3.5" />
                OPTIMISATION RESULT
              </span>
              <DemoBadge label="Deterministic Rule Output" tone="cyan" compact />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                <span className="font-mono-tech text-[10px] uppercase tracking-wider text-slate-400">
                  Selected Blade
                </span>
                <p className="mt-1 font-mono-tech text-base font-bold text-cyan-300">
                  {selectedBlade.id}
                </p>
                <p className="text-xs text-slate-300">
                  {selectedBlade.bladeLengthM} m • {selectedBlade.totalMassKg.toLocaleString()} kg •{' '}
                  {selectedBlade.resinType}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">{selectedBlade.conditionClass}</p>
              </div>

              <div className="rounded-xl border border-cyan-500/40 bg-cyan-500/10 p-3.5">
                <span className="font-mono-tech text-[10px] uppercase tracking-wider text-cyan-300">
                  Recommended Pathway
                </span>
                <p className="mt-1 font-display text-xl font-bold text-white">{best.name}</p>
                <p className="text-xs text-cyan-200">
                  Suitability Score:{' '}
                  <strong className="font-mono-tech">{best.overallSuitabilityScore}/100</strong> (
                  {best.technicalSuitability} Suitability)
                </p>
              </div>
            </div>

            {/* WHY THIS PATHWAY */}
            <div className="rounded-xl border border-slate-800 bg-slate-950/65 p-4">
              <p className="font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-cyan-400">
                Why This Pathway
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-100">
                {recommendation.whyRecommended}
              </p>
              <div className="mt-3 space-y-1 border-t border-slate-800/80 pt-3">
                <p className="font-mono-tech text-[10px] uppercase text-slate-400">
                  Transparent Rule Evaluation Trace:
                </p>
                {recommendation.ruleTrace.map((line) => (
                  <p key={line} className="font-mono-tech text-[11px] text-slate-400">
                    • {line}
                  </p>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Expected Material Recovery, Economic Estimate, Alternatives, Limitations */}
          <div className="space-y-3.5 lg:col-span-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                <span className="font-mono-tech text-[10px] uppercase text-slate-400">
                  Expected Material Recovery
                </span>
                <p className="mt-1 font-mono-tech text-lg font-bold text-teal-300">
                  {best.potentialMaterialRecoveryKg.toLocaleString()} kg
                </p>
                <p className="text-[11px] text-slate-400">
                  {best.defaultRecoveryEfficiencyPct}% pathway efficiency
                </p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                <span className="font-mono-tech text-[10px] uppercase text-slate-400">
                  Illustrative Economic Est.
                </span>
                <p
                  className={`mt-1 font-mono-tech text-lg font-bold ${
                    economicResult.estimatedNetValue >= 0 ? 'text-cyan-300' : 'text-amber-300'
                  }`}
                >
                  Net ${Math.round(economicResult.estimatedNetValue).toLocaleString()}
                </p>
                <p className="text-[11px] text-slate-400">
                  Gross ${Math.round(economicResult.grossOutputValue).toLocaleString()} − Cost $
                  {Math.round(economicResult.totalProcessingCost).toLocaleString()}
                </p>
              </div>
            </div>

            {/* Alternative Pathways */}
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
              <p className="font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Alternative Pathways Comparison
              </p>
              <div className="mt-2 space-y-1.5">
                {alternatives.map((alt) => (
                  <div
                    key={alt.id}
                    className="flex items-center justify-between rounded-lg bg-slate-900/80 px-2.5 py-1.5 text-xs"
                  >
                    <span className="flex items-center gap-2 text-slate-200">
                      {PATHWAY_ICONS[alt.id]}
                      {alt.name}
                    </span>
                    <span className="font-mono-tech text-slate-300">
                      {alt.overallSuitabilityScore}/100 • Net ${alt.estimatedNetValue.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Important Limitations */}
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-200">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
                <span>Important Limitations & Validation</span>
              </div>
              <p className="mt-1 text-[11px] text-amber-100/90">{recommendation.confidenceNote}</p>
              <ul className="mt-1.5 space-y-1 text-[11px] text-slate-300">
                {recommendation.limitations.slice(0, 3).map((lim) => (
                  <li key={lim}>• {lim}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Detailed 4-Pathway Comparison Cards */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-cyan-400" />
            <h2 className="font-display text-base font-semibold text-white">
              Detailed Recovery Route Evaluation
            </h2>
          </div>
          <span className="text-xs text-slate-400">Sorted by rule-based suitability score</span>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {recommendation.rankedPathways.map((pathway, idx) => {
            const isRecommended = idx === 0;
            return (
              <div
                key={pathway.id}
                className={`rounded-2xl border p-5 transition ${
                  isRecommended
                    ? 'panel-surface-elevated border-cyan-400/50'
                    : 'panel-surface border-slate-800'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-900">
                      {PATHWAY_ICONS[pathway.id]}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-display text-base font-semibold text-white">
                          {pathway.name}
                        </h3>
                        {isRecommended && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-cyan-500/20 px-2 py-0.5 font-mono-tech text-[10px] font-bold text-cyan-300">
                            <CheckCircle2 className="h-3 w-3" /> PREFERRED
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400">
                        Technical Suitability: <strong className="text-slate-200">{pathway.technicalSuitability}</strong>
                        {!pathway.capabilityAvailable && ' • Capability marked unavailable'}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="font-mono-tech text-2xl font-bold text-cyan-300">
                      {pathway.overallSuitabilityScore}
                    </span>
                    <span className="font-mono-tech text-xs text-slate-500">/100</span>
                  </div>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-300">{pathway.summary}</p>

                {/* Metrics Grid */}
                <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4 text-xs">
                  <MiniMetric label="Material Compat." val={`${pathway.materialCompatibility}%`} />
                  <MiniMetric label="Condition Suit." val={`${pathway.conditionSuitability}%`} />
                  <MiniMetric
                    label="Est. Recovery"
                    val={`${pathway.potentialMaterialRecoveryKg.toLocaleString()} kg`}
                  />
                  <MiniMetric
                    label="Est. Net Value"
                    val={`$${pathway.estimatedNetValue.toLocaleString()}`}
                    highlight={pathway.estimatedNetValue >= 0}
                  />
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2.5 text-[11px] text-slate-400">
                  <div className="rounded-lg border border-slate-800 bg-slate-950/40 px-3 py-2">
                    <span>Est. Processing + Handling: </span>
                    <strong className="font-mono-tech text-slate-200">
                      ${(pathway.estimatedProcessingCost + pathway.additionalHandlingCost).toLocaleString()}
                    </strong>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-950/40 px-3 py-2">
                    <span>Potential Output Value: </span>
                    <strong className="font-mono-tech text-slate-200">
                      ${pathway.potentialOutputValue.toLocaleString()}
                    </strong>
                  </div>
                </div>

                <div className="mt-3 space-y-2 text-[11px]">
                  <div className="flex items-start gap-2 rounded-lg border border-slate-800/80 bg-slate-900/50 p-2.5">
                    <Leaf className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-400" />
                    <span className="text-slate-300">
                      <strong className="text-slate-200">Environmental:</strong>{' '}
                      {pathway.environmentalConsiderations}
                    </span>
                  </div>
                  <div className="flex items-start gap-2 rounded-lg border border-slate-800/80 bg-slate-900/50 p-2.5">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                    <span className="text-slate-300">
                      <strong className="text-slate-200">Main Limitations:</strong>{' '}
                      {pathway.mainLimitations}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </motion.div>
  );
};

const MiniMetric: React.FC<{ label: string; val: string; highlight?: boolean }> = ({
  label,
  val,
  highlight,
}) => (
  <div className="rounded-xl border border-slate-800/90 bg-slate-900/70 p-2.5">
    <span className="block text-[10px] text-slate-400">{label}</span>
    <span
      className={`font-mono-tech text-xs font-bold ${
        highlight === undefined
          ? 'text-slate-100'
          : highlight
            ? 'text-teal-300'
            : 'text-amber-300'
      }`}
    >
      {val}
    </span>
  </div>
);
