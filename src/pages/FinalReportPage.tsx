import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Archive,
  CheckCircle2,
  Download,
  FileCheck2,
  Printer,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import { useBladeContext } from '../context/BladeContext';
import { SavedReport } from '../types/blade';
import { SectionHeader } from '../components/ui/SectionHeader';
import { DemoBadge } from '../components/ui/DemoBadge';

export const FinalReportPage: React.FC = () => {
  const {
    selectedBlade,
    recommendation,
    economicInputs,
    economicResult,
    savedReports,
    generateAndSaveReport,
    deleteSavedReport,
    pushToast,
  } = useBladeContext();

  const [viewingReportId, setViewingReportId] = useState<string | null>(null);

  const activeArchive = viewingReportId
    ? savedReports.find((r) => r.reportId === viewingReportId) ?? null
    : null;

  // Either show a selected archived snapshot or the live active blade dossier
  const reportData: Omit<SavedReport, 'reportId' | 'generatedAt'> & {
    reportId: string;
    generatedAt: string;
    isLiveDraft: boolean;
  } = activeArchive
    ? { ...activeArchive, isLiveDraft: false }
    : {
        reportId: `DRAFT-${selectedBlade.id}`,
        generatedAt: new Date().toISOString(),
        blade: selectedBlade,
        recommendation,
        economics: economicResult,
        economicAssumptions: economicInputs,
        isLiveDraft: true,
      };

  const handleGenerate = () => {
    const created = generateAndSaveReport();
    setViewingReportId(created.reportId);
  };

  const handleDownloadTextReport = () => {
    const { blade, recommendation: rec, economics: econ, reportId, generatedAt } = reportData;
    const lines = [
      '====================================================================',
      'TURBINE2TREASURE — DIGITAL BLADE RECOVERY ASSESSMENT REPORT',
      'Intelligent Wind Blade Recovery Platform',
      '====================================================================',
      `Report ID:            ${reportId}`,
      `Date of Assessment:   ${new Date(generatedAt).toLocaleString()}`,
      `Blade ID:             ${blade.id}`,
      `Profile Name:         ${blade.name}`,
      `Blade Length:         ${blade.bladeLengthM} m`,
      `Estimated Age:        ${blade.estimatedAgeYears} years`,
      `Total Estimated Mass: ${blade.totalMassKg.toLocaleString()} kg`,
      `Resin System:         ${blade.resinType}`,
      '',
      '--- MATERIAL COMPOSITION (ILLUSTRATIVE) ---',
      `Glass Fibre (GFRP):   ${blade.materials.glassFibrePct}%`,
      `Carbon Fibre (CFRP):  ${blade.materials.carbonFibrePct}%`,
      `Resin Matrix:         ${blade.materials.resinMatrixPct}%`,
      `Core Material:        ${blade.materials.coreMaterialPct}%`,
      `Metals & Coatings:    ${blade.materials.metalsAndCoatingsPct}%`,
      '',
      '--- CONDITION & INSPECTION SUMMARY ---',
      `Inspection Status:    ${blade.inspectionStatus}`,
      `Condition Class:      ${blade.conditionClass}`,
      `Surface Score:        ${blade.inspection.surfaceConditionScore}/100`,
      `Structural Integrity: ${blade.inspection.structuralIntegrityScore}/100`,
      `Material Confidence:  ${blade.inspection.materialConfidencePct}%`,
      `Completeness:         ${blade.inspection.inspectionCompletenessPct}%`,
      '',
      '--- RECOVERY ROUTE COMPARISON (RULE-BASED PROTOTYPE) ---',
      ...rec.rankedPathways.map(
        (p, i) =>
          `${i + 1}. ${p.name} | Score: ${p.overallSuitabilityScore}/100 | Suitability: ${p.technicalSuitability} | Est. Recovery: ${p.potentialMaterialRecoveryKg} kg | Est. Net: $${p.estimatedNetValue}`
      ),
      '',
      `RECOMMENDED PATHWAY:  ${rec.recommendedPathway.name}`,
      `RATIONALE:            ${rec.whyRecommended}`,
      '',
      '--- ECONOMIC CALCULATIONS (ILLUSTRATIVE ASSUMPTIONS) ---',
      `Recoverable Material: ${Math.round(econ.recoverableMaterialKg).toLocaleString()} kg (${econ.recoverableMaterialPct}%)`,
      `Est. Recovered Mass:  ${Math.round(econ.actualRecoveredMaterialKg).toLocaleString()} kg (${econ.recoveryEfficiencyPct}% eff.)`,
      `Gross Output Value:   $${Math.round(econ.grossOutputValue).toLocaleString()}`,
      `Total Processing Cost:$${Math.round(econ.totalProcessingCost).toLocaleString()}`,
      `Estimated Net Value:  $${Math.round(econ.estimatedNetValue).toLocaleString()}`,
      '',
      '--- LIMITATIONS & SCIENTIFIC TRANSPARENCY ---',
      ...rec.limitations.map((l) => `- ${l}`),
      '====================================================================',
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${reportId}-recovery-report.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    pushToast({
      title: 'Report downloaded',
      description: `Saved ${reportId}-recovery-report.txt locally.`,
      variant: 'success',
    });
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.26 }}
      className="space-y-6"
    >
      <div className="no-print">
        <SectionHeader
          eyebrow="Digital Recovery Dossier"
          title="Final Recovery Assessment Report"
          subtitle="Generate, inspect, print, or locally download a structured engineering recovery report reflecting the selected blade's current inputs and calculations."
          badgeText="Local Browser Persistence"
          actions={
            <>
              <button
                type="button"
                onClick={handleGenerate}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-sky-500 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:from-cyan-400 hover:to-sky-400 cursor-pointer"
              >
                <FileCheck2 className="h-4 w-4" />
                <span>GENERATE REPORT</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadTextReport}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-cyan-400/50 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 text-cyan-400" />
                <span>Save Local File</span>
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-cyan-400/50 cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5 text-cyan-400" />
                <span>Print Report</span>
              </button>
            </>
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Saved Local Report Archive (Sidebar) */}
        <aside className="no-print panel-surface rounded-2xl p-4 xl:col-span-3 space-y-3 h-fit">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Archive className="h-4 w-4 text-cyan-400" />
              <h2 className="font-display text-sm font-semibold text-white">Saved Local Reports</h2>
            </div>
            <span className="font-mono-tech text-[11px] text-slate-400">{savedReports.length}</span>
          </div>

          <button
            type="button"
            onClick={() => setViewingReportId(null)}
            className={`w-full rounded-xl border p-3 text-left text-xs transition cursor-pointer ${
              viewingReportId === null
                ? 'border-cyan-400/60 bg-cyan-500/10 text-cyan-100'
                : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-mono-tech font-bold text-cyan-300">LIVE PREVIEW</span>
              <span className="text-[10px] text-slate-400">{selectedBlade.id}</span>
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              Current active blade & economic workspace state
            </p>
          </button>

          {savedReports.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-800 p-4 text-center text-[11px] text-slate-500">
              No saved snapshots yet. Click <strong>GENERATE REPORT</strong> to persist a report across browser refreshes.
            </div>
          ) : (
            <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
              {savedReports.map((rep) => {
                const active = viewingReportId === rep.reportId;
                return (
                  <div
                    key={rep.reportId}
                    className={`rounded-xl border p-3 text-xs transition ${
                      active
                        ? 'border-cyan-400/60 bg-cyan-500/10'
                        : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setViewingReportId(rep.reportId)}
                        className="text-left flex-1 cursor-pointer"
                      >
                        <p className="font-mono-tech text-[11px] font-bold text-cyan-300">
                          {rep.reportId}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-200">
                          {rep.blade.id} • {rep.recommendation.recommendedPathway.shortName}
                        </p>
                        <p className="mt-0.5 font-mono-tech text-[10px] text-slate-500">
                          {new Date(rep.generatedAt).toLocaleString()}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (viewingReportId === rep.reportId) setViewingReportId(null);
                          deleteSavedReport(rep.reportId);
                        }}
                        className="rounded p-1 text-slate-500 hover:bg-slate-800 hover:text-rose-400 cursor-pointer"
                        aria-label={`Delete report ${rep.reportId}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </aside>

        {/* Formal Digital Report Document */}
        <article className="print-only-report panel-surface-elevated rounded-2xl p-6 md:p-8 xl:col-span-9 space-y-6">
          {/* Report Masthead */}
          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display text-xl font-bold tracking-wider text-white">
                  TURBINE2TREASURE
                </span>
                <DemoBadge
                  label={reportData.isLiveDraft ? 'Live Workspace Draft' : 'Saved Snapshot'}
                  tone={reportData.isLiveDraft ? 'cyan' : 'teal'}
                  compact
                />
              </div>
              <p className="mt-1 text-xs text-slate-400">
                Intelligent Wind Blade Recovery Platform — Prototype Digital Assessment Dossier
              </p>
            </div>

            <div className="text-left sm:text-right font-mono-tech text-xs space-y-1">
              <p className="text-cyan-300 font-semibold">{reportData.reportId}</p>
              <p className="text-slate-400">
                Date: {new Date(reportData.generatedAt).toLocaleString()}
              </p>
            </div>
          </header>

          {/* 1. Blade Identification & Condition */}
          <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4 space-y-2">
              <h3 className="font-mono-tech text-[11px] font-semibold uppercase tracking-wider text-cyan-400">
                1. Blade Identification & Profile
              </h3>
              <dl className="grid grid-cols-2 gap-y-1.5 text-xs">
                <dt className="text-slate-400">Blade ID</dt>
                <dd className="font-mono-tech font-bold text-white">{reportData.blade.id}</dd>
                <dt className="text-slate-400">Reference Name</dt>
                <dd className="text-slate-200">{reportData.blade.name}</dd>
                <dt className="text-slate-400">Blade Length</dt>
                <dd className="font-mono-tech text-slate-200">{reportData.blade.bladeLengthM} m</dd>
                <dt className="text-slate-400">Estimated Age</dt>
                <dd className="font-mono-tech text-slate-200">{reportData.blade.estimatedAgeYears} yrs</dd>
                <dt className="text-slate-400">Total Mass</dt>
                <dd className="font-mono-tech text-slate-200">
                  {reportData.blade.totalMassKg.toLocaleString()} kg
                </dd>
                <dt className="text-slate-400">Resin System</dt>
                <dd className="text-slate-200">{reportData.blade.resinType}</dd>
              </dl>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4 space-y-2">
              <h3 className="font-mono-tech text-[11px] font-semibold uppercase tracking-wider text-cyan-400">
                2. Condition & Inspection Summary
              </h3>
              <dl className="grid grid-cols-2 gap-y-1.5 text-xs">
                <dt className="text-slate-400">Inspection Status</dt>
                <dd className="font-semibold text-white">{reportData.blade.inspectionStatus}</dd>
                <dt className="text-slate-400">Condition Class</dt>
                <dd className="text-slate-200">{reportData.blade.conditionClass}</dd>
                <dt className="text-slate-400">Surface Score</dt>
                <dd className="font-mono-tech text-slate-200">
                  {reportData.blade.inspection.surfaceConditionScore}/100
                </dd>
                <dt className="text-slate-400">Structural Integrity</dt>
                <dd className="font-mono-tech text-slate-200">
                  {reportData.blade.inspection.structuralIntegrityScore}/100
                </dd>
                <dt className="text-slate-400">Material Confidence</dt>
                <dd className="font-mono-tech text-slate-200">
                  {reportData.blade.inspection.materialConfidencePct}%
                </dd>
                <dt className="text-slate-400">NDT Completeness</dt>
                <dd className="font-mono-tech text-slate-200">
                  {reportData.blade.inspection.inspectionCompletenessPct}%
                </dd>
              </dl>
            </div>
          </section>

          {/* 3. Material Composition */}
          <section className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
            <h3 className="font-mono-tech text-[11px] font-semibold uppercase tracking-wider text-cyan-400 mb-3">
              3. Illustrative Material Composition
            </h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5 text-xs">
              <CompBox label="Glass Fibre (GFRP)" pct={reportData.blade.materials.glassFibrePct} mass={reportData.blade.totalMassKg} />
              <CompBox label="Carbon Fibre (CFRP)" pct={reportData.blade.materials.carbonFibrePct} mass={reportData.blade.totalMassKg} />
              <CompBox label="Resin Matrix" pct={reportData.blade.materials.resinMatrixPct} mass={reportData.blade.totalMassKg} />
              <CompBox label="Core Material" pct={reportData.blade.materials.coreMaterialPct} mass={reportData.blade.totalMassKg} />
              <CompBox label="Metals & Coatings" pct={reportData.blade.materials.metalsAndCoatingsPct} mass={reportData.blade.totalMassKg} />
            </div>
          </section>

          {/* 4. Recommended Route & Pathway Comparison Table */}
          <section className="space-y-3">
            <div className="rounded-xl border border-cyan-500/35 bg-cyan-500/10 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4.5 w-4.5 text-teal-400" />
                  <h3 className="font-display text-base font-bold text-white">
                    4. Recommended Recovery Route: {reportData.recommendation.recommendedPathway.name}
                  </h3>
                </div>
                <span className="font-mono-tech text-xs font-bold text-cyan-300">
                  Score: {reportData.recommendation.recommendedPathway.overallSuitabilityScore}/100
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-200">
                {reportData.recommendation.whyRecommended}
              </p>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900/90 font-mono-tech text-[10px] uppercase text-slate-400">
                  <tr>
                    <th className="px-3.5 py-2.5">Recovery Pathway</th>
                    <th className="px-3.5 py-2.5">Suitability</th>
                    <th className="px-3.5 py-2.5">Score</th>
                    <th className="px-3.5 py-2.5">Est. Recovery</th>
                    <th className="px-3.5 py-2.5">Processing + Handling</th>
                    <th className="px-3.5 py-2.5">Est. Net Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 bg-slate-950/40">
                  {reportData.recommendation.rankedPathways.map((p, idx) => (
                    <tr key={p.id} className={idx === 0 ? 'bg-cyan-500/5' : ''}>
                      <td className="px-3.5 py-2.5 font-medium text-slate-100">
                        {p.name} {idx === 0 ? '(Preferred)' : ''}
                      </td>
                      <td className="px-3.5 py-2.5 text-slate-300">{p.technicalSuitability}</td>
                      <td className="px-3.5 py-2.5 font-mono-tech text-cyan-300">
                        {p.overallSuitabilityScore}/100
                      </td>
                      <td className="px-3.5 py-2.5 font-mono-tech text-slate-200">
                        {p.potentialMaterialRecoveryKg.toLocaleString()} kg
                      </td>
                      <td className="px-3.5 py-2.5 font-mono-tech text-slate-300">
                        ${(p.estimatedProcessingCost + p.additionalHandlingCost).toLocaleString()}
                      </td>
                      <td className="px-3.5 py-2.5 font-mono-tech font-semibold text-teal-300">
                        ${p.estimatedNetValue.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 5. Economic Calculations */}
          <section className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
            <h3 className="font-mono-tech text-[11px] font-semibold uppercase tracking-wider text-cyan-400 mb-3">
              5. Economic Value Estimate (Illustrative Assumptions)
            </h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5 text-xs">
              <div>
                <span className="text-slate-400">Recoverable Mass</span>
                <p className="mt-0.5 font-mono-tech font-bold text-white">
                  {Math.round(reportData.economics.recoverableMaterialKg).toLocaleString()} kg
                </p>
              </div>
              <div>
                <span className="text-slate-400">Actual Recovered</span>
                <p className="mt-0.5 font-mono-tech font-bold text-teal-300">
                  {Math.round(reportData.economics.actualRecoveredMaterialKg).toLocaleString()} kg
                </p>
              </div>
              <div>
                <span className="text-slate-400">Gross Output Value</span>
                <p className="mt-0.5 font-mono-tech font-bold text-sky-300">
                  ${Math.round(reportData.economics.grossOutputValue).toLocaleString()}
                </p>
              </div>
              <div>
                <span className="text-slate-400">Total Processing Cost</span>
                <p className="mt-0.5 font-mono-tech font-bold text-amber-300">
                  ${Math.round(reportData.economics.totalProcessingCost).toLocaleString()}
                </p>
              </div>
              <div>
                <span className="text-slate-400">Estimated Net Value</span>
                <p className="mt-0.5 font-mono-tech font-bold text-cyan-300">
                  ${Math.round(reportData.economics.estimatedNetValue).toLocaleString()}
                </p>
              </div>
            </div>
          </section>

          {/* 6. Limitations & Prototype Disclaimer */}
          <section className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-200">
              <AlertTriangle className="h-4 w-4 text-amber-400" />
              <span>6. Limitations, Uncertainty & Validation Requirements</span>
            </div>
            <ul className="list-disc pl-5 space-y-1 text-xs text-slate-300">
              {reportData.recommendation.limitations.map((lim) => (
                <li key={lim}>{lim}</li>
              ))}
              <li>
                This digital report is generated by a software innovation prototype (TURBINE2TREASURE) and does not represent commercial certification or physical recycling execution.
              </li>
            </ul>
          </section>
        </article>
      </div>
    </motion.div>
  );
};

const CompBox: React.FC<{ label: string; pct: number; mass: number }> = ({
  label,
  pct,
  mass,
}) => (
  <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
    <span className="block text-[10px] text-slate-400">{label}</span>
    <span className="font-mono-tech text-sm font-bold text-white">{pct}%</span>
    <span className="block font-mono-tech text-[10px] text-slate-500">
      ~{Math.round((mass * pct) / 100).toLocaleString()} kg
    </span>
  </div>
);
