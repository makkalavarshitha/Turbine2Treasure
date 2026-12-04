import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { INITIAL_ACTIVITY_LOG, INITIAL_SAMPLE_BLADES } from '../data/sampleBlades';
import { calculateEconomics, evaluateRecoveryPathways } from '../engine/recoveryEngine';
import {
  ActivityEvent,
  BladeProfile,
  BladeRegionId,
  EconomicCalculationResult,
  EconomicInputs,
  RecommendationResult,
  SavedReport,
} from '../types/blade';

export type CameraPreset = 'isometric' | 'top' | 'side' | 'root' | 'tip';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'info' | 'success' | 'warning';
}

interface BladeContextValue {
  blades: BladeProfile[];
  selectedBladeId: string;
  selectedBlade: BladeProfile;
  selectBlade: (id: string) => void;
  updateBlade: (updated: BladeProfile, activityNote?: string) => void;
  createBlade: (newBlade: BladeProfile) => void;
  resetAllData: () => void;

  selectedRegion: BladeRegionId;
  setSelectedRegion: (region: BladeRegionId) => void;
  cutawayMode: boolean;
  setCutawayMode: (enabled: boolean) => void;
  cameraPreset: CameraPreset;
  cameraResetNonce: number;
  setCameraView: (preset: CameraPreset) => void;
  resetCamera: () => void;

  recommendation: RecommendationResult;
  economicInputs: EconomicInputs;
  economicResult: EconomicCalculationResult;
  updateEconomicInputs: (patch: Partial<EconomicInputs>) => void;
  resetEconomicInputs: () => void;

  savedReports: SavedReport[];
  generateAndSaveReport: () => SavedReport;
  deleteSavedReport: (reportId: string) => void;

  activityLog: ActivityEvent[];
  logActivity: (event: Omit<ActivityEvent, 'id' | 'timestamp'>) => void;

  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const STORAGE_KEYS = {
  blades: 't2t_blades_v1',
  selectedId: 't2t_selected_blade_v1',
  econOverrides: 't2t_econ_overrides_v1',
  reports: 't2t_saved_reports_v1',
  activity: 't2t_activity_v1',
};

function safeReadStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function defaultEconomicsForBlade(blade: BladeProfile, rec: RecommendationResult): EconomicInputs {
  const pathway = rec.recommendedPathway;
  return {
    totalMassKg: blade.totalMassKg,
    recoverableMaterialPct: blade.estimatedRecoverablePct,
    recoveryEfficiencyPct: pathway.defaultRecoveryEfficiencyPct,
    outputValuePerKg: pathway.defaultOutputValuePerKg,
    processingCostTotal: pathway.estimatedProcessingCost,
    additionalHandlingCost: pathway.additionalHandlingCost,
  };
}

const BladeContext = createContext<BladeContextValue | null>(null);

export const BladeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [blades, setBlades] = useState<BladeProfile[]>(() =>
    safeReadStorage<BladeProfile[]>(STORAGE_KEYS.blades, INITIAL_SAMPLE_BLADES)
  );
  const [selectedBladeId, setSelectedBladeId] = useState<string>(() =>
    safeReadStorage<string>(STORAGE_KEYS.selectedId, INITIAL_SAMPLE_BLADES[0].id)
  );
  const [econOverrides, setEconOverrides] = useState<Record<string, EconomicInputs>>(() =>
    safeReadStorage<Record<string, EconomicInputs>>(STORAGE_KEYS.econOverrides, {})
  );
  const [savedReports, setSavedReports] = useState<SavedReport[]>(() =>
    safeReadStorage<SavedReport[]>(STORAGE_KEYS.reports, [])
  );
  const [activityLog, setActivityLog] = useState<ActivityEvent[]>(() =>
    safeReadStorage<ActivityEvent[]>(STORAGE_KEYS.activity, INITIAL_ACTIVITY_LOG)
  );

  const [selectedRegion, setSelectedRegion] = useState<BladeRegionId>('middle');
  const [cutawayMode, setCutawayMode] = useState<boolean>(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('isometric');
  const [cameraResetNonce, setCameraResetNonce] = useState<number>(0);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.blades, JSON.stringify(blades));
    } catch {
      // ignore storage quota errors
    }
  }, [blades]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.selectedId, JSON.stringify(selectedBladeId));
    } catch {
      // ignore
    }
  }, [selectedBladeId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.econOverrides, JSON.stringify(econOverrides));
    } catch {
      // ignore
    }
  }, [econOverrides]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.reports, JSON.stringify(savedReports));
    } catch {
      // ignore
    }
  }, [savedReports]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.activity, JSON.stringify(activityLog));
    } catch {
      // ignore
    }
  }, [activityLog]);

  const selectedBlade = useMemo(
    () => blades.find((b) => b.id === selectedBladeId) ?? blades[0],
    [blades, selectedBladeId]
  );

  const recommendation = useMemo(() => evaluateRecoveryPathways(selectedBlade), [selectedBlade]);

  const economicInputs = useMemo(() => {
    const override = econOverrides[selectedBlade.id];
    if (override) return override;
    return defaultEconomicsForBlade(selectedBlade, recommendation);
  }, [econOverrides, selectedBlade, recommendation]);

  const economicResult = useMemo(() => calculateEconomics(economicInputs), [economicInputs]);

  const pushToast = (toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const logActivity = (event: Omit<ActivityEvent, 'id' | 'timestamp'>) => {
    const entry: ActivityEvent = {
      ...event,
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
    };
    setActivityLog((prev) => [entry, ...prev].slice(0, 18));
  };

  const selectBlade = (id: string) => {
    setSelectedBladeId(id);
  };

  const updateBlade = (updated: BladeProfile, activityNote?: string) => {
    setBlades((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
    // Reset economic override for this blade so newly analysed mass/recoverable% sync cleanly
    setEconOverrides((prev) => {
      const next = { ...prev };
      delete next[updated.id];
      return next;
    });
    if (activityNote) {
      logActivity({
        bladeId: updated.id,
        action: 'Blade assessment updated',
        detail: activityNote,
        type: 'analysis',
      });
    }
  };

  const createBlade = (newBlade: BladeProfile) => {
    setBlades((prev) => [newBlade, ...prev]);
    setSelectedBladeId(newBlade.id);
    logActivity({
      bladeId: newBlade.id,
      action: 'New sample profile created',
      detail: `${newBlade.name} (${newBlade.bladeLengthM} m, ${newBlade.totalMassKg.toLocaleString()} kg)`,
      type: 'analysis',
    });
  };

  const updateEconomicInputs = (patch: Partial<EconomicInputs>) => {
    setEconOverrides((prev) => {
      const current = prev[selectedBlade.id] ?? defaultEconomicsForBlade(selectedBlade, recommendation);
      return {
        ...prev,
        [selectedBlade.id]: { ...current, ...patch },
      };
    });
  };

  const resetEconomicInputs = () => {
    setEconOverrides((prev) => {
      const next = { ...prev };
      delete next[selectedBlade.id];
      return next;
    });
    pushToast({
      title: 'Assumptions reset',
      description: `Restored illustrative economic defaults for ${selectedBlade.id}.`,
      variant: 'info',
    });
  };

  const setCameraView = (preset: CameraPreset) => {
    setCameraPreset(preset);
    setCameraResetNonce((n) => n + 1);
  };

  const resetCamera = () => {
    setCameraPreset('isometric');
    setCameraResetNonce((n) => n + 1);
  };

  const generateAndSaveReport = (): SavedReport => {
    const report: SavedReport = {
      reportId: `T2T-${selectedBlade.id}-${Date.now().toString().slice(-5)}`,
      generatedAt: new Date().toISOString(),
      blade: JSON.parse(JSON.stringify(selectedBlade)) as BladeProfile,
      recommendation: JSON.parse(JSON.stringify(recommendation)) as RecommendationResult,
      economics: JSON.parse(JSON.stringify(economicResult)) as EconomicCalculationResult,
      economicAssumptions: JSON.parse(JSON.stringify(economicInputs)) as EconomicInputs,
    };
    setSavedReports((prev) => [report, ...prev].slice(0, 20));
    logActivity({
      bladeId: selectedBlade.id,
      action: 'Digital recovery report generated',
      detail: `${report.reportId} — Recommended: ${recommendation.recommendedPathway.name}`,
      type: 'report',
    });
    pushToast({
      title: 'Recovery report generated',
      description: `${report.reportId} saved to local browser storage.`,
      variant: 'success',
    });
    return report;
  };

  const deleteSavedReport = (reportId: string) => {
    setSavedReports((prev) => prev.filter((r) => r.reportId !== reportId));
    pushToast({
      title: 'Report removed',
      description: `${reportId} deleted from local archive.`,
      variant: 'info',
    });
  };

  const resetAllData = () => {
    setBlades(INITIAL_SAMPLE_BLADES);
    setSelectedBladeId(INITIAL_SAMPLE_BLADES[0].id);
    setEconOverrides({});
    setSavedReports([]);
    setActivityLog(INITIAL_ACTIVITY_LOG);
    setSelectedRegion('middle');
    setCutawayMode(false);
    resetCamera();
    pushToast({
      title: 'Prototype workspace reset',
      description: 'Restored default illustrative blade profiles and cleared overrides.',
      variant: 'info',
    });
  };

  return (
    <BladeContext.Provider
      value={{
        blades,
        selectedBladeId,
        selectedBlade,
        selectBlade,
        updateBlade,
        createBlade,
        resetAllData,
        selectedRegion,
        setSelectedRegion,
        cutawayMode,
        setCutawayMode,
        cameraPreset,
        cameraResetNonce,
        setCameraView,
        resetCamera,
        recommendation,
        economicInputs,
        economicResult,
        updateEconomicInputs,
        resetEconomicInputs,
        savedReports,
        generateAndSaveReport,
        deleteSavedReport,
        activityLog,
        logActivity,
        toasts,
        pushToast,
        dismissToast,
      }}
    >
      {children}
    </BladeContext.Provider>
  );
};

export function useBladeContext(): BladeContextValue {
  const ctx = useContext(BladeContext);
  if (!ctx) throw new Error('useBladeContext must be used within a BladeProvider');
  return ctx;
}
