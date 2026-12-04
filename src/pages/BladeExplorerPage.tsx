import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Camera,
  Eye,
  Layers,
  RotateCcw,
  Scissors,
  ShieldAlert,
} from 'lucide-react';
import { CameraPreset, useBladeContext } from '../context/BladeContext';
import { CUTAWAY_LAYERS } from '../data/sampleBlades';
import { BladeRegionId } from '../types/blade';
import { WindBladeScene } from '../components/three/WindBladeScene';
import { SectionHeader } from '../components/ui/SectionHeader';
import { DemoBadge } from '../components/ui/DemoBadge';

const REGION_TABS: { id: BladeRegionId; label: string; colorClass: string }[] = [
  { id: 'root', label: 'ROOT', colorClass: 'border-cyan-400/60 bg-cyan-500/15 text-cyan-200' },
  { id: 'middle', label: 'MIDDLE', colorClass: 'border-teal-400/60 bg-teal-500/15 text-teal-200' },
  { id: 'tip', label: 'TIP', colorClass: 'border-purple-400/60 bg-purple-500/15 text-purple-200' },
];

const CAMERA_ANGLES: { id: CameraPreset; label: string }[] = [
  { id: 'isometric', label: '3/4 Isometric' },
  { id: 'top', label: 'Top Planform' },
  { id: 'side', label: 'Side Profile' },
  { id: 'root', label: 'Root Flange' },
  { id: 'tip', label: 'Tip Winglet' },
];

export const BladeExplorerPage: React.FC = () => {
  const {
    selectedBlade,
    selectedRegion,
    setSelectedRegion,
    cutawayMode,
    setCutawayMode,
    cameraPreset,
    cameraResetNonce,
    setCameraView,
    resetCamera,
  } = useBladeContext();

  const navigate = useNavigate();
  const regionInfo = selectedBlade.regions[selectedRegion];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.26 }}
      className="space-y-5"
    >
      <SectionHeader
        eyebrow="Interactive Digital Twin"
        title="3D Wind Turbine Blade Explorer"
        subtitle={`Inspect procedural aerodynamic geometry, select Root / Middle / Tip zones, and toggle composite cutaway layers for ${selectedBlade.id}.`}
        badgeText="Procedural 3D Prototype"
        actions={
          <>
            <button
              type="button"
              onClick={() => setCutawayMode(!cutawayMode)}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                cutawayMode
                  ? 'border-amber-400/60 bg-amber-500/15 text-amber-200 shadow-[0_0_16px_-4px_rgba(245,158,11,0.5)]'
                  : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-cyan-400/50'
              }`}
            >
              <Scissors className="h-3.5 w-3.5" />
              <span>{cutawayMode ? 'Cutaway Mode: ON' : 'Enable Cutaway Mode'}</span>
            </button>

            <button
              type="button"
              onClick={resetCamera}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-cyan-400/50 hover:text-cyan-200 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Camera</span>
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* 3D Interactive Canvas Stage */}
        <div className="panel-surface-elevated relative overflow-hidden rounded-2xl xl:col-span-8">
          {/* Top-Left Camera & Region Control Strip */}
          <div className="pointer-events-none absolute left-3 right-3 top-3 z-10 flex flex-wrap items-center justify-between gap-2">
            {/* Section Selection Panel */}
            <div className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-950/85 p-1 backdrop-blur-md">
              <span className="px-2 font-mono-tech text-[10px] uppercase tracking-wider text-slate-400">
                Section
              </span>
              {REGION_TABS.map((tab) => {
                const active = selectedRegion === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSelectedRegion(tab.id)}
                    className={`rounded-lg border px-2.5 py-1 font-mono-tech text-[11px] font-semibold transition cursor-pointer ${
                      active
                        ? tab.colorClass
                        : 'border-transparent text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Camera Viewing Angles */}
            <div className="pointer-events-auto flex flex-wrap items-center gap-1 rounded-xl border border-slate-700/80 bg-slate-950/85 p-1 backdrop-blur-md">
              <Camera className="ml-1.5 mr-0.5 h-3.5 w-3.5 text-cyan-400" />
              {CAMERA_ANGLES.map((cam) => (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => setCameraView(cam.id)}
                  className={`rounded-lg px-2 py-1 text-[11px] font-medium transition cursor-pointer ${
                    cameraPreset === cam.id
                      ? 'bg-cyan-500/20 text-cyan-200'
                      : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                  }`}
                >
                  {cam.label}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive 3D Viewport */}
          <div className="h-[440px] w-full sm:h-[520px] lg:h-[580px]">
            <WindBladeScene
              selectedRegion={selectedRegion}
              onSelectRegion={setSelectedRegion}
              cutawayMode={cutawayMode}
              carbonSparCapPresent={selectedBlade.carbonSparCapPresent}
              bladeLengthM={selectedBlade.bladeLengthM}
              cameraPreset={cameraPreset}
              cameraResetNonce={cameraResetNonce}
            />
          </div>

          {/* Bottom Engineering Hint Bar */}
          <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
            <div className="pointer-events-auto rounded-lg border border-slate-800 bg-slate-950/85 px-3 py-1.5 text-[11px] text-slate-300 backdrop-blur-md">
              <span className="font-mono-tech text-cyan-400">Controls:</span> Drag to rotate • Scroll to zoom • Right-drag to pan • Click blade section to inspect
            </div>
            <div className="pointer-events-auto rounded-lg border border-slate-800 bg-slate-950/85 px-3 py-1.5 font-mono-tech text-[11px] text-slate-300 backdrop-blur-md">
              {selectedBlade.id} • {selectedBlade.bladeLengthM} m • {selectedBlade.totalMassKg.toLocaleString()} kg
            </div>
          </div>
        </div>

        {/* Right Side Panel: Selected Section Details + Cutaway Engineering Legend */}
        <div className="flex flex-col gap-5 xl:col-span-4">
          {/* Dynamic Region Information Panel */}
          <div className="panel-surface rounded-2xl p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-cyan-500/15 px-2 py-0.5 font-mono-tech text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                    {selectedRegion} region
                  </span>
                  <span className="font-mono-tech text-[11px] text-slate-400">
                    {regionInfo.spanRange}
                  </span>
                </div>
                <h2 className="mt-1.5 font-display text-lg font-semibold text-white">
                  {regionInfo.title}
                </h2>
              </div>

              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                  regionInfo.damageRisk === 'Low'
                    ? 'bg-teal-500/15 text-teal-300 border border-teal-500/30'
                    : regionInfo.damageRisk === 'Moderate'
                      ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                      : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                }`}
              >
                {regionInfo.damageRisk} Risk
              </span>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <InfoBlock label="Primary Materials (Illustrative)" value={regionInfo.primaryMaterials} />
              <InfoBlock label="Structural Role" value={regionInfo.structuralRole} />
              <InfoBlock label="Condition Summary" value={regionInfo.conditionSummary} />
              <InfoBlock label="Inspection Note" value={regionInfo.inspectionNote} />
              <InfoBlock label="Recovery Consideration" value={regionInfo.recoveryNote} highlight />
            </div>

            <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 px-3.5 py-2.5 text-xs">
              <span className="text-slate-400">Est. Mass Share of Region</span>
              <span className="font-mono-tech font-bold text-cyan-300">
                {regionInfo.estimatedMassSharePct}% (~
                {Math.round((selectedBlade.totalMassKg * regionInfo.estimatedMassSharePct) / 100).toLocaleString()} kg)
              </span>
            </div>

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => navigate('/assessment')}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-cyan-500/15 border border-cyan-500/35 px-3 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25 cursor-pointer"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Edit Blade Inputs</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/recovery')}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-800 border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-cyan-400/50 cursor-pointer"
              >
                <span>View Routing</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Composite Layer Engineering Legend */}
          <div className="panel-surface rounded-2xl p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-cyan-400" />
                <h3 className="font-display text-sm font-semibold text-white">
                  Illustrative Composite Layer Legend
                </h3>
              </div>
              <DemoBadge label={cutawayMode ? 'Cutaway Active' : 'Enable Cutaway'} tone={cutawayMode ? 'amber' : 'slate'} compact />
            </div>

            <p className="mb-3 text-[11px] leading-relaxed text-slate-400">
              Composite internal architecture varies significantly across blade generations and OEMs. Layers below are illustrative only.
            </p>

            <div className="space-y-2">
              {CUTAWAY_LAYERS.map((layer) => {
                const isCarbonMissing = layer.id === 'carbon' && !selectedBlade.carbonSparCapPresent;
                return (
                  <div
                    key={layer.id}
                    className={`rounded-xl border border-slate-800/80 bg-slate-900/60 p-2.5 ${
                      isCarbonMissing ? 'opacity-65' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-3 w-3 shrink-0 rounded-sm ring-1 ring-white/20"
                          style={{ backgroundColor: layer.color }}
                        />
                        <span className="text-xs font-semibold text-slate-200">{layer.name}</span>
                      </div>
                      {isCarbonMissing && (
                        <span className="font-mono-tech text-[9px] uppercase text-slate-400">
                          Not in {selectedBlade.id}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-slate-400">{layer.role}</p>
                  </div>
                );
              })}
            </div>

            {!selectedBlade.carbonSparCapPresent && (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-slate-800 bg-slate-950/60 p-2.5 text-[11px] text-slate-400">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span>
                  {selectedBlade.id} is configured as GFRP-only (no carbon spar cap). Switch to BLADE-002 to inspect active carbon spar caps in cutaway mode.
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};

const InfoBlock: React.FC<{ label: string; value: string; highlight?: boolean }> = ({
  label,
  value,
  highlight = false,
}) => (
  <div
    className={`rounded-xl border p-2.5 ${
      highlight
        ? 'border-cyan-500/25 bg-cyan-500/5'
        : 'border-slate-800/80 bg-slate-900/50'
    }`}
  >
    <p className="font-mono-tech text-[10px] uppercase tracking-wider text-slate-400">{label}</p>
    <p className="mt-1 leading-relaxed text-slate-200">{value}</p>
  </div>
);
