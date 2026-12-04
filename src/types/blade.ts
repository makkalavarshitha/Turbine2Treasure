export type BladeRegionId = 'root' | 'middle' | 'tip';

export type ResinType =
  | 'Epoxy (Thermoset)'
  | 'Polyester (Thermoset)'
  | 'Vinyl Ester (Thermoset)'
  | 'Recyclable Epoxy (Cleavable)'
  | 'Unknown';

export type ConditionClass = 'Fair (Moderate Wear)' | 'Good (Structurally Sound)' | 'Poor (Delamination / Erosion)';

export type InspectionStatus = 'Initial Scan Complete' | 'Detailed NDT Complete' | 'Further Inspection Required';

export type RecoveryPathwayId = 'mechanical' | 'thermal' | 'chemical' | 'reuse';

export interface MaterialBreakdown {
  glassFibrePct: number;
  carbonFibrePct: number;
  resinMatrixPct: number;
  coreMaterialPct: number;
  metalsAndCoatingsPct: number;
}

export interface RegionDetails {
  title: string;
  spanRange: string;
  primaryMaterials: string;
  structuralRole: string;
  conditionSummary: string;
  inspectionNote: string;
  recoveryNote: string;
  estimatedMassSharePct: number;
  damageRisk: 'Low' | 'Moderate' | 'Elevated';
}

export interface InspectionMetrics {
  surfaceConditionScore: number; // 0-100
  structuralIntegrityScore: number; // 0-100
  materialConfidencePct: number; // 0-100
  inspectionCompletenessPct: number; // 0-100
  damageIndicators: string[];
  knownInfo: string[];
  estimatedInfo: string[];
  missingInfo: string[];
}

export interface CapabilityAvailability {
  mechanicalShredding: boolean;
  thermalPyrolysis: boolean;
  chemicalSolvolysis: boolean;
  structuralRepurposing: boolean;
}

export interface BladeProfile {
  id: string;
  name: string;
  turbineClass: string;
  manufacturerRef: string;
  bladeLengthM: number;
  estimatedAgeYears: number;
  totalMassKg: number;
  resinType: ResinType;
  materials: MaterialBreakdown;
  inspectionStatus: InspectionStatus;
  conditionClass: ConditionClass;
  estimatedRecoverablePct: number;
  surfaceWearLevel: number; // 1 (low) to 10 (severe)
  delaminationDetected: boolean;
  carbonSparCapPresent: boolean;
  lastAnalysedAt: string;
  isCustom?: boolean;
  notes: string;
  regions: Record<BladeRegionId, RegionDetails>;
  inspection: InspectionMetrics;
  capabilities: CapabilityAvailability;
}

export interface EconomicInputs {
  totalMassKg: number;
  recoverableMaterialPct: number; // 0-100
  recoveryEfficiencyPct: number; // 0-100
  outputValuePerKg: number; // illustrative INR or USD/kg; we use USD ($) with clear illustrative note
  processingCostTotal: number;
  additionalHandlingCost: number;
}

export interface EconomicCalculationResult {
  totalMassKg: number;
  recoverableMaterialKg: number;
  actualRecoveredMaterialKg: number;
  grossOutputValue: number;
  totalProcessingCost: number;
  estimatedNetValue: number;
  recoveryEfficiencyPct: number;
  recoverableMaterialPct: number;
}

export interface PathwayEvaluation {
  id: RecoveryPathwayId;
  name: string;
  shortName: string;
  summary: string;
  technicalSuitability: 'High' | 'Moderate' | 'Low';
  materialCompatibility: number; // 0-100
  conditionSuitability: number; // 0-100
  estimatedProcessingCost: number;
  additionalHandlingCost: number;
  defaultRecoveryEfficiencyPct: number;
  defaultOutputValuePerKg: number;
  potentialMaterialRecoveryKg: number;
  potentialOutputValue: number;
  estimatedNetValue: number;
  environmentalConsiderations: string;
  mainLimitations: string;
  overallSuitabilityScore: number; // 0-100
  capabilityAvailable: boolean;
  rationalePoints: string[];
}

export interface RecommendationResult {
  bladeId: string;
  recommendedPathway: PathwayEvaluation;
  rankedPathways: PathwayEvaluation[];
  whyRecommended: string;
  ruleTrace: string[];
  limitations: string[];
  confidenceNote: string;
}

export interface SavedReport {
  reportId: string;
  generatedAt: string;
  blade: BladeProfile;
  recommendation: RecommendationResult;
  economics: EconomicCalculationResult;
  economicAssumptions: EconomicInputs;
}

export interface ActivityEvent {
  id: string;
  timestamp: string;
  bladeId: string;
  action: string;
  detail: string;
  type: 'analysis' | 'economic' | 'report' | 'explorer';
}
