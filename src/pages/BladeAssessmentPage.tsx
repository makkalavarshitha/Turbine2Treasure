import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Cpu,
  Plus,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { useBladeContext } from '../context/BladeContext';
import { INITIAL_SAMPLE_BLADES } from '../data/sampleBlades';
import {
  BladeProfile,
  ConditionClass,
  InspectionStatus,
  ResinType,
} from '../types/blade';
import { SectionHeader } from '../components/ui/SectionHeader';
import { DemoBadge } from '../components/ui/DemoBadge';

const RESIN_OPTIONS: ResinType[] = [
  'Polyester (Thermoset)',
  'Epoxy (Thermoset)',
  'Vinyl Ester (Thermoset)',
  'Recyclable Epoxy (Cleavable)',
  'Unknown',
];

const CONDITION_OPTIONS: ConditionClass[] = [
  'Good (Structurally Sound)',
  'Fair (Moderate Wear)',
  'Poor (Delamination / Erosion)',
];

const INSPECTION_STATUS_OPTIONS: InspectionStatus[] = [
  'Detailed NDT Complete',
  'Initial Scan Complete',
  'Further Inspection Required',
];

export const BladeAssessmentPage: React.FC = () => {
  const {
    blades,
    selectedBlade,
    selectBlade,
    updateBlade,
    createBlade,
    recommendation,
    pushToast,
  } = useBladeContext();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [draft, setDraft] = useState<BladeProfile>(selectedBlade);
  const [errors, setErrors] = useState<string[]>([]);
  const [isAnalysing, setIsAnalysing] = useState(false);
  const [analysisStep, setAnalysisStep] = useState<string>('');
  const [showNewModal, setShowNewModal] = useState(false);
  const [newId, setNewId] = useState('');
  const [newName, setNewName] = useState('');
  const [newLength, setNewLength] = useState(48);
  const [newMass, setNewMass] = useState(8900);
  const [newAge, setNewAge] = useState(16);
  const [newResin, setNewResin] = useState<ResinType>('Epoxy (Thermoset)');

  useEffect(() => {
    setDraft(selectedBlade);
    setErrors([]);
  }, [selectedBlade]);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setShowNewModal(true);
      setNewId(`BLADE-00${blades.length + 1}`);
      setNewName('Custom End-of-Life Sample Blade');
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, blades.length, setSearchParams]);

  const compositionSum =
    draft.materials.glassFibrePct +
    draft.materials.carbonFibrePct +
    draft.materials.resinMatrixPct +
    draft.materials.coreMaterialPct +
    draft.materials.metalsAndCoatingsPct;

  const validateDraft = (candidate: BladeProfile): string[] => {
    const errs: string[] = [];
    if (!candidate.bladeLengthM || candidate.bladeLengthM < 10 || candidate.bladeLengthM > 130) {
      errs.push('Blade length must be between 10 m and 130 m.');
    }
    if (!candidate.totalMassKg || candidate.totalMassKg < 500 || candidate.totalMassKg > 80000) {
      errs.push('Total estimated mass must be between 500 kg and 80,000 kg.');
    }
    if (candidate.estimatedAgeYears < 0 || candidate.estimatedAgeYears > 50) {
      errs.push('Estimated age must be between 0 and 50 years.');
    }
    if (candidate.estimatedRecoverablePct < 5 || candidate.estimatedRecoverablePct > 98) {
      errs.push('Estimated recoverable fraction must be between 5% and 98%.');
    }
    const sum =
      candidate.materials.glassFibrePct +
      candidate.materials.carbonFibrePct +
      candidate.materials.resinMatrixPct +
      candidate.materials.coreMaterialPct +
      candidate.materials.metalsAndCoatingsPct;
    if (Math.abs(sum - 100) > 0.1) {
      errs.push(`Material composition must sum to 100% (currently ${sum.toFixed(1)}%).`);
    }
    return errs;
  };

  const handleAnalyseBlade = () => {
    const validationErrors = validateDraft(draft);
    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      pushToast({
        title: 'Validation check failed',
        description: validationErrors[0],
        variant: 'warning',
      });
      return;
    }
    setErrors([]);
    setIsAnalysing(true);
    setAnalysisStep('Validating blade dimensions & composite fractions...');

    window.setTimeout(() => {
      setAnalysisStep('Evaluating condition indicators & recovery rule matrix...');
    }, 240);

    window.setTimeout(() => {
      const surfaceScore = Math.max(
        20,
        Math.min(96, Math.round(98 - draft.surfaceWearLevel * 6.5 - (draft.delaminationDetected ? 12 : 0)))
      );
      const structuralScore =
        draft.conditionClass === 'Good (Structurally Sound)'
          ? 88
          : draft.conditionClass === 'Fair (Moderate Wear)'
            ? 72
            : 42;
      const completeness =
        draft.inspectionStatus === 'Detailed NDT Complete'
          ? 88
          : draft.inspectionStatus === 'Initial Scan Complete'
            ? 74
            : 58;
      const confidence =
        draft.resinType === 'Unknown'
          ? Math.min(draft.inspection.materialConfidencePct, 54)
          : Math.round((completeness + (draft.carbonSparCapPresent ? 84 : 78)) / 2);

      const updated: BladeProfile = {
        ...draft,
        carbonSparCapPresent: draft.materials.carbonFibrePct >= 5,
        lastAnalysedAt: new Date().toISOString(),
        inspection: {
          ...draft.inspection,
          surfaceConditionScore: surfaceScore,
          structuralIntegrityScore: draft.delaminationDetected
            ? Math.min(structuralScore, 52)
            : structuralScore,
          inspectionCompletenessPct: completeness,
          materialConfidencePct: confidence,
        },
      };

      updateBlade(
        updated,
        `${updated.bladeLengthM} m, ${updated.totalMassKg.toLocaleString()} kg, ${updated.conditionClass}, Recoverable ${updated.estimatedRecoverablePct}%`
      );
      setIsAnalysing(false);
      setAnalysisStep('');
      pushToast({
        title: `${updated.id} analysis complete`,
        description: 'Material intelligence & recovery pathway scores updated.',
        variant: 'success',
      });
    }, 620);
  };

  const handleResetSelectedBlade = () => {
    const initial = INITIAL_SAMPLE_BLADES.find((b) => b.id === selectedBlade.id);
    if (initial) {
      updateBlade(initial, 'Reset sample profile to baseline illustrative values');
      setDraft(initial);
      setErrors([]);
      pushToast({
        title: `${initial.id} restored`,
        description: 'Reset inputs to illustrative baseline profile.',
        variant: 'info',
      });
    } else {
      setDraft(selectedBlade);
      setErrors([]);
    }
  };

  const handleCreateNewBlade = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = newId.trim().toUpperCase();
    if (!cleanId) return;
    if (blades.some((b) => b.id === cleanId)) {
      pushToast({
        title: 'Duplicate Blade ID',
        description: `${cleanId} already exists in the prototype registry.`,
        variant: 'warning',
      });
      return;
    }

    const template = INITIAL_SAMPLE_BLADES[0];
    const hasCleavable = newResin === 'Recyclable Epoxy (Cleavable)';
    const created: BladeProfile = {
      ...JSON.parse(JSON.stringify(template)),
      id: cleanId,
      name: newName.trim() || `${cleanId} Prototype Sample`,
      turbineClass: 'Custom Prototype Profile (Illustrative)',
      manufacturerRef: 'User-Entered Sample Assessment',
      bladeLengthM: Number(newLength),
      totalMassKg: Number(newMass),
      estimatedAgeYears: Number(newAge),
      resinType: newResin,
      isCustom: true,
      lastAnalysedAt: new Date().toISOString(),
      capabilities: {
        mechanicalShredding: true,
        thermalPyrolysis: true,
        chemicalSolvolysis: hasCleavable,
        structuralRepurposing: true,
      },
      notes: 'Custom illustrative assessment profile created in browser session.',
    };
    createBlade(created);
    setShowNewModal(false);
    pushToast({
      title: `${created.id} created`,
      description: 'Edit parameters below and click ANALYSE BLADE to compute routing.',
      variant: 'success',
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
        eyebrow="Blade Digital Assessment"
        title="Blade Profile & Input Assessment"
        subtitle="Select a sample blade profile, modify illustrative physical & material inputs, or create a new sample assessment."
        actions={
          <button
            type="button"
            onClick={() => {
              setNewId(`BLADE-00${blades.length + 1}`);
              setNewName('Custom Sample Turbine Blade');
              setShowNewModal(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-3.5 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Sample Assessment</span>
          </button>
        }
      />

      {/* Sample Blade Selector Cards */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {blades.map((b) => {
          const active = b.id === selectedBlade.id;
          return (
            <button
              key={b.id}
              type="button"
              onClick={() => selectBlade(b.id)}
              className={`rounded-2xl border p-4 text-left transition cursor-pointer ${
                active
                  ? 'panel-surface-elevated border-cyan-400/60 ring-1 ring-cyan-400/30'
                  : 'panel-surface border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-tech text-xs font-bold text-cyan-300">{b.id}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                    b.inspectionStatus === 'Further Inspection Required'
                      ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                      : 'bg-teal-500/15 text-teal-300 border border-teal-500/30'
                  }`}
                >
                  {b.inspectionStatus}
                </span>
              </div>
              <p className="mt-1.5 font-display text-sm font-semibold text-white">{b.name}</p>
              <p className="mt-0.5 text-[11px] text-slate-400">{b.manufacturerRef}</p>

              <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-800/80 pt-3 text-[11px]">
                <div>
                  <span className="text-slate-500">Length</span>
                  <p className="font-mono-tech font-semibold text-slate-200">{b.bladeLengthM} m</p>
                </div>
                <div>
                  <span className="text-slate-500">Mass</span>
                  <p className="font-mono-tech font-semibold text-slate-200">
                    {(b.totalMassKg / 1000).toFixed(1)} t
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Recoverable</span>
                  <p className="font-mono-tech font-semibold text-cyan-300">{b.estimatedRecoverablePct}%</p>
                </div>
              </div>
            </button>
          );
        })}
      </section>

      {/* Main Editable Assessment Form + Result Panel */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Editable Inputs */}
        <div className="panel-surface rounded-2xl p-5 md:p-6 xl:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Parameters for {draft.id}
              </h2>
              <p className="text-xs text-slate-400">
                Modify illustrative dimensions, resin system, material share, or condition flags.
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetSelectedBlade}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-300 hover:border-slate-500 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Restore Baseline</span>
            </button>
          </div>

          {errors.length > 0 && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-200">
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="h-4 w-4 text-rose-400" />
                <span>Input Validation Required</span>
              </div>
              <ul className="mt-1.5 list-disc pl-5 space-y-0.5">
                {errors.map((err) => (
                  <li key={err}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Core Physical Properties */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <NumberField
              label="Blade Length (m)"
              value={draft.bladeLengthM}
              step={0.5}
              onChange={(v) => setDraft({ ...draft, bladeLengthM: v })}
            />
            <NumberField
              label="Estimated Age (yrs)"
              value={draft.estimatedAgeYears}
              step={1}
              onChange={(v) => setDraft({ ...draft, estimatedAgeYears: v })}
            />
            <NumberField
              label="Total Est. Mass (kg)"
              value={draft.totalMassKg}
              step={100}
              onChange={(v) => setDraft({ ...draft, totalMassKg: v })}
            />
            <NumberField
              label="Recoverable Share (%)"
              value={draft.estimatedRecoverablePct}
              step={1}
              onChange={(v) => setDraft({ ...draft, estimatedRecoverablePct: v })}
            />
          </div>

          {/* Resin, Condition, Status */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1.5">
                Resin Type (if known)
              </label>
              <select
                value={draft.resinType}
                onChange={(e) => setDraft({ ...draft, resinType: e.target.value as ResinType })}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
              >
                {RESIN_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1.5">
                Condition Classification
              </label>
              <select
                value={draft.conditionClass}
                onChange={(e) =>
                  setDraft({ ...draft, conditionClass: e.target.value as ConditionClass })
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
              >
                {CONDITION_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1.5">
                Inspection Status
              </label>
              <select
                value={draft.inspectionStatus}
                onChange={(e) =>
                  setDraft({ ...draft, inspectionStatus: e.target.value as InspectionStatus })
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
              >
                {INSPECTION_STATUS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Material Composition Inputs */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-200">
                Illustrative Material Composition (%)
              </span>
              <span
                className={`font-mono-tech text-xs font-bold ${
                  Math.abs(compositionSum - 100) < 0.1 ? 'text-teal-400' : 'text-rose-400'
                }`}
              >
                Total: {compositionSum}% {Math.abs(compositionSum - 100) < 0.1 ? '✓' : '(must = 100%)'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              <NumberField
                label="Glass Fibre %"
                value={draft.materials.glassFibrePct}
                onChange={(v) =>
                  setDraft({ ...draft, materials: { ...draft.materials, glassFibrePct: v } })
                }
              />
              <NumberField
                label="Carbon Fibre %"
                value={draft.materials.carbonFibrePct}
                onChange={(v) =>
                  setDraft({ ...draft, materials: { ...draft.materials, carbonFibrePct: v } })
                }
              />
              <NumberField
                label="Resin Matrix %"
                value={draft.materials.resinMatrixPct}
                onChange={(v) =>
                  setDraft({ ...draft, materials: { ...draft.materials, resinMatrixPct: v } })
                }
              />
              <NumberField
                label="Core Material %"
                value={draft.materials.coreMaterialPct}
                onChange={(v) =>
                  setDraft({ ...draft, materials: { ...draft.materials, coreMaterialPct: v } })
                }
              />
              <NumberField
                label="Metals / Coat %"
                value={draft.materials.metalsAndCoatingsPct}
                onChange={(v) =>
                  setDraft({
                    ...draft,
                    materials: { ...draft.materials, metalsAndCoatingsPct: v },
                  })
                }
              />
            </div>
          </div>

          {/* Surface Wear & Condition Flags & Capabilities */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300 font-medium">Surface Wear Severity</span>
                <span className="font-mono-tech font-bold text-cyan-300">
                  {draft.surfaceWearLevel} / 10
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                value={draft.surfaceWearLevel}
                onChange={(e) => setDraft({ ...draft, surfaceWearLevel: Number(e.target.value) })}
                className="w-full accent-cyan-400 cursor-pointer"
              />
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.delaminationDetected}
                  onChange={(e) =>
                    setDraft({ ...draft, delaminationDetected: e.target.checked })
                  }
                  className="rounded border-slate-600 bg-slate-900 accent-cyan-400"
                />
                <span>Sub-surface delamination flagged (NDT)</span>
              </label>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4 space-y-2">
              <p className="text-xs font-medium text-slate-300">
                Available Processing Capabilities (Scenario)
              </p>
              <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-300">
                {(
                  [
                    ['mechanicalShredding', 'Mechanical Grinding'],
                    ['thermalPyrolysis', 'Thermal Pyrolysis'],
                    ['chemicalSolvolysis', 'Chemical Solvolysis'],
                    ['structuralRepurposing', 'Structural Reuse'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.capabilities[key]}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          capabilities: { ...draft.capabilities, [key]: e.target.checked },
                        })
                      }
                      className="accent-cyan-400"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Primary Analyse CTA */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="text-[11px] text-slate-400">
              {isAnalysing ? (
                <span className="inline-flex items-center gap-2 text-cyan-300">
                  <Cpu className="h-3.5 w-3.5 animate-spin" />
                  {analysisStep}
                </span>
              ) : (
                <span>Last updated: {new Date(selectedBlade.lastAnalysedAt).toLocaleString()}</span>
              )}
            </div>

            <button
              type="button"
              disabled={isAnalysing}
              onClick={handleAnalyseBlade}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-sky-500 px-6 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:from-cyan-400 hover:to-sky-400 disabled:opacity-60 cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              <span>{isAnalysing ? 'ANALYSING...' : 'ANALYSE BLADE'}</span>
            </button>
          </div>
        </div>

        {/* Live Assessment Output Panel */}
        <div className="panel-surface-elevated rounded-2xl p-5 md:p-6 xl:col-span-5 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="h-5 w-5 text-cyan-400" />
                <h2 className="font-display text-lg font-semibold text-white">
                  Assessment Result & Status
                </h2>
              </div>
              <DemoBadge label="Deterministic Output" tone="teal" compact />
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Active Blade ID</span>
                <span className="font-mono-tech font-bold text-cyan-300">{selectedBlade.id}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Inspection Status</span>
                <span className="font-semibold text-slate-100">{selectedBlade.inspectionStatus}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Condition Class</span>
                <span className="font-semibold text-slate-100">{selectedBlade.conditionClass}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Estimated Recoverable Mass</span>
                <span className="font-mono-tech font-bold text-teal-300">
                  {Math.round(
                    selectedBlade.totalMassKg * (selectedBlade.estimatedRecoverablePct / 100)
                  ).toLocaleString()}{' '}
                  kg ({selectedBlade.estimatedRecoverablePct}%)
                </span>
              </div>
            </div>

            {/* Resulting Recommendation Snapshot */}
            <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                  Current Preferred Pathway
                </span>
                <span className="font-mono-tech text-xs font-bold text-white">
                  Score {recommendation.recommendedPathway.overallSuitabilityScore}/100
                </span>
              </div>
              <p className="font-display text-xl font-bold text-white">
                {recommendation.recommendedPathway.name}
              </p>
              <p className="text-xs leading-relaxed text-slate-300">
                {recommendation.whyRecommended}
              </p>
            </div>

            {/* Confidence & Completeness Indicators */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <span className="text-[11px] text-slate-400">Surface Score</span>
                <p className="mt-1 font-mono-tech text-lg font-bold text-slate-100">
                  {selectedBlade.inspection.surfaceConditionScore}/100
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <span className="text-[11px] text-slate-400">Structural Integrity</span>
                <p className="mt-1 font-mono-tech text-lg font-bold text-slate-100">
                  {selectedBlade.inspection.structuralIntegrityScore}/100
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={() => navigate('/materials')}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-cyan-400/50 cursor-pointer"
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-teal-400" />
              <span>Material Intelligence</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/recovery')}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-cyan-500/15 border border-cyan-500/40 px-3.5 py-2.5 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25 cursor-pointer"
            >
              <span>Compare Pathways</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Create New Sample Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleCreateNewBlade}
            className="panel-surface-elevated w-full max-w-md rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-white">
                New Sample Blade Assessment
              </h3>
              <DemoBadge label="Local Prototype" tone="cyan" compact />
            </div>
            <p className="text-xs text-slate-400">
              Create a new illustrative blade profile stored locally in your browser.
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-400 mb-1">
                  Blade ID
                </label>
                <input
                  type="text"
                  required
                  value={newId}
                  onChange={(e) => setNewId(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 font-mono-tech text-xs text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-400 mb-1">
                  Profile Name
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <NumberField label="Length (m)" value={newLength} onChange={setNewLength} />
                <NumberField label="Mass (kg)" value={newMass} onChange={setNewMass} />
                <NumberField label="Age (yrs)" value={newAge} onChange={setNewAge} />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-400 mb-1">
                  Resin System
                </label>
                <select
                  value={newResin}
                  onChange={(e) => setNewResin(e.target.value as ResinType)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
                >
                  {RESIN_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400 cursor-pointer"
              >
                Create Profile
              </button>
            </div>
          </form>
        </div>
      )}
    </motion.div>
  );
};

const NumberField: React.FC<{
  label: string;
  value: number;
  step?: number;
  onChange: (val: number) => void;
}> = ({ label, value, step = 1, onChange }) => (
  <div>
    <label className="block text-[11px] font-medium text-slate-400 mb-1">{label}</label>
    <input
      type="number"
      step={step}
      value={Number.isNaN(value) ? 0 : value}
      onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
      className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 font-mono-tech text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
    />
  </div>
);
