import {
  BladeProfile,
  EconomicCalculationResult,
  EconomicInputs,
  PathwayEvaluation,
  RecommendationResult,
  RecoveryPathwayId,
} from '../types/blade';

/**
 * Exact deterministic economic calculation required by project specification:
 * - Recoverable material = Total blade mass × Recoverable material percentage
 * - Actual recovered material = Recoverable material × Recovery efficiency
 * - Gross output value = Actual recovered material × Estimated output value per unit mass
 * - Total processing cost = Processing cost + Additional handling cost
 * - Estimated net value = Gross output value - Total processing cost
 */
export function calculateEconomics(inputs: EconomicInputs): EconomicCalculationResult {
  const totalMassKg = Math.max(0, inputs.totalMassKg);
  const recoverablePct = Math.min(100, Math.max(0, inputs.recoverableMaterialPct));
  const efficiencyPct = Math.min(100, Math.max(0, inputs.recoveryEfficiencyPct));
  const outputValuePerKg = Math.max(0, inputs.outputValuePerKg);
  const processingCost = Math.max(0, inputs.processingCostTotal);
  const additionalHandling = Math.max(0, inputs.additionalHandlingCost);

  const recoverableMaterialKg = totalMassKg * (recoverablePct / 100);
  const actualRecoveredMaterialKg = recoverableMaterialKg * (efficiencyPct / 100);
  const grossOutputValue = actualRecoveredMaterialKg * outputValuePerKg;
  const totalProcessingCost = processingCost + additionalHandling;
  const estimatedNetValue = grossOutputValue - totalProcessingCost;

  return {
    totalMassKg,
    recoverableMaterialKg,
    actualRecoveredMaterialKg,
    grossOutputValue,
    totalProcessingCost,
    estimatedNetValue,
    recoveryEfficiencyPct: efficiencyPct,
    recoverableMaterialPct: recoverablePct,
  };
}

function clampScore(val: number): number {
  return Math.round(Math.min(98, Math.max(12, val)));
}

function suitabilityBand(score: number): 'High' | 'Moderate' | 'Low' {
  if (score >= 70) return 'High';
  if (score >= 48) return 'Moderate';
  return 'Low';
}

/**
 * Transparent rule-based Recovery Intelligence Engine (prototype).
 * Evaluates all four pathways using explicit engineering heuristics rather than black-box claims.
 */
export function evaluateRecoveryPathways(blade: BladeProfile): RecommendationResult {
  const massTonnes = blade.totalMassKg / 1000;
  const isGoodCondition = blade.conditionClass === 'Good (Structurally Sound)';
  const isFairCondition = blade.conditionClass === 'Fair (Moderate Wear)';
  const isPoorCondition = blade.conditionClass === 'Poor (Delamination / Erosion)';
  const hasCarbon = blade.carbonSparCapPresent || blade.materials.carbonFibrePct >= 8;
  const isCleavableResin = blade.resinType === 'Recyclable Epoxy (Cleavable)';
  const isPolyesterOrVinyl =
    blade.resinType === 'Polyester (Thermoset)' || blade.resinType === 'Vinyl Ester (Thermoset)';
  const recoverableFrac = blade.estimatedRecoverablePct / 100;

  // 1. MECHANICAL RECOVERY
  const mechMaterialCompat = clampScore(
    74 + (blade.materials.glassFibrePct * 0.25) - (hasCarbon ? 10 : 0) + (isPolyesterOrVinyl ? 6 : 0)
  );
  const mechConditionSuit = clampScore(
    isPoorCondition ? 64 : isFairCondition ? 82 : 76 - blade.surfaceWearLevel * 0.8
  );
  const mechCost = Math.round(massTonnes * 195 + (blade.delaminationDetected ? 240 : 120));
  const mechHandling = Math.round(massTonnes * 55 + 180);
  const mechEff = isPoorCondition ? 74 : 84;
  const mechValuePerKg = hasCarbon ? 0.52 : 0.44; // illustrative USD/kg for composite recyclate/filler
  const mechEcon = calculateEconomics({
    totalMassKg: blade.totalMassKg,
    recoverableMaterialPct: blade.estimatedRecoverablePct,
    recoveryEfficiencyPct: mechEff,
    outputValuePerKg: mechValuePerKg,
    processingCostTotal: mechCost,
    additionalHandlingCost: mechHandling,
  });
  const mechCap = blade.capabilities.mechanicalShredding;
  const mechNetBonus = mechEcon.estimatedNetValue > 0 ? Math.min(12, mechEcon.estimatedNetValue / 250) : -8;
  const mechScore = clampScore(
    mechMaterialCompat * 0.36 +
      mechConditionSuit * 0.3 +
      (mechCap ? 22 : -25) +
      mechNetBonus +
      (!hasCarbon && !isCleavableResin ? 8 : 0)
  );

  const mechanical: PathwayEvaluation = {
    id: 'mechanical',
    name: 'Mechanical Recovery',
    shortName: 'Mechanical',
    summary:
      'Mechanical size reduction and material processing can produce composite-derived material for suitable applications such as composite fillers or construction-grade feedstocks.',
    technicalSuitability: suitabilityBand(mechScore),
    materialCompatibility: mechMaterialCompat,
    conditionSuitability: mechConditionSuit,
    estimatedProcessingCost: mechCost,
    additionalHandlingCost: mechHandling,
    defaultRecoveryEfficiencyPct: mechEff,
    defaultOutputValuePerKg: mechValuePerKg,
    potentialMaterialRecoveryKg: Math.round(mechEcon.actualRecoveredMaterialKg),
    potentialOutputValue: Math.round(mechEcon.grossOutputValue),
    estimatedNetValue: Math.round(mechEcon.estimatedNetValue),
    environmentalConsiderations:
      'Lower direct thermal energy demand compared with high-temperature furnaces; dust capture and steel-insert pre-separation are essential.',
    mainLimitations:
      'Fibre length shortening reduces reinforcement performance compared to virgin fibres; high-value carbon fibres lose structural orientation.',
    overallSuitabilityScore: mechScore,
    capabilityAvailable: mechCap,
    rationalePoints: [
      `Glass-fibre dominant mass (${blade.materials.glassFibrePct}%) aligns well with shredding & grading.`,
      `Lower illustrative processing cost (\$${(mechCost + mechHandling).toLocaleString()} total) than thermal or chemical routes.`,
      blade.delaminationDetected
        ? 'Tolerates localized delamination after moisture drying and metal extraction.'
        : 'Predictable throughput for moderate-wear composite sections.',
    ],
  };

  // 2. THERMAL RECOVERY (Pyrolysis / Fluidised Bed)
  const thermMaterialCompat = clampScore(
    55 + blade.materials.carbonFibrePct * 1.4 + (blade.resinType === 'Epoxy (Thermoset)' ? 8 : 0) - (isPolyesterOrVinyl ? 6 : 0)
  );
  const thermConditionSuit = clampScore(isPoorCondition ? 58 : isFairCondition ? 70 : 78);
  const thermCost = Math.round(massTonnes * 365 + 420);
  const thermHandling = Math.round(massTonnes * 75 + 220);
  const thermEff = hasCarbon ? 76 : 64;
  const thermValuePerKg = hasCarbon ? 1.38 : 0.54;
  const thermEcon = calculateEconomics({
    totalMassKg: blade.totalMassKg,
    recoverableMaterialPct: blade.estimatedRecoverablePct,
    recoveryEfficiencyPct: thermEff,
    outputValuePerKg: thermValuePerKg,
    processingCostTotal: thermCost,
    additionalHandlingCost: thermHandling,
  });
  const thermCap = blade.capabilities.thermalPyrolysis;
  const thermNetBonus = thermEcon.estimatedNetValue > 0 ? Math.min(14, thermEcon.estimatedNetValue / 380) : -10;
  const thermScore = clampScore(
    thermMaterialCompat * 0.38 +
      thermConditionSuit * 0.25 +
      (thermCap ? 18 : -28) +
      thermNetBonus +
      (hasCarbon && !isCleavableResin ? 9 : 0)
  );

  const thermal: PathwayEvaluation = {
    id: 'thermal',
    name: 'Thermal Recovery',
    shortName: 'Thermal',
    summary:
      'Heat-based processes (such as controlled pyrolysis) can recover certain fibre components by decomposing the resin matrix, though performance and economics depend strongly on composite chemistry and energy controls.',
    technicalSuitability: suitabilityBand(thermScore),
    materialCompatibility: thermMaterialCompat,
    conditionSuitability: thermConditionSuit,
    estimatedProcessingCost: thermCost,
    additionalHandlingCost: thermHandling,
    defaultRecoveryEfficiencyPct: thermEff,
    defaultOutputValuePerKg: thermValuePerKg,
    potentialMaterialRecoveryKg: Math.round(thermEcon.actualRecoveredMaterialKg),
    potentialOutputValue: Math.round(thermEcon.grossOutputValue),
    estimatedNetValue: Math.round(thermEcon.estimatedNetValue),
    environmentalConsiderations:
      'Requires off-gas scrubbing, emissions abatement, and heat-recovery integration; energy intensity is higher than mechanical grinding.',
    mainLimitations:
      'Glass fibres often suffer tensile strength loss at elevated temperatures; economics are only attractive when higher-value carbon fibres are present.',
    overallSuitabilityScore: thermScore,
    capabilityAvailable: thermCap,
    rationalePoints: [
      hasCarbon
        ? `Carbon-fibre fraction (${blade.materials.carbonFibrePct}%) raises potential recovered fibre value under thermal separation.`
        : 'Absence of carbon-fibre spar caps limits recovered fibre market value relative to thermal energy cost.',
      `Illustrative total processing & handling cost: \$${(thermCost + thermHandling).toLocaleString()}.`,
      isPoorCondition
        ? 'Trapped core moisture increases thermal energy requirement and pre-drying effort.'
        : 'Controlled feedstock sizing required before reactor loading.',
    ],
  };

  // 3. CHEMICAL RECOVERY (Solvolysis)
  const chemMaterialCompat = clampScore(
    (isCleavableResin ? 88 : blade.resinType === 'Epoxy (Thermoset)' ? 56 : 36) +
      blade.materials.carbonFibrePct * 0.85
  );
  const chemConditionSuit = clampScore(isPoorCondition ? 48 : isFairCondition ? 66 : 84);
  const chemCost = Math.round(massTonnes * 420 + (isCleavableResin ? 180 : 650));
  const chemHandling = Math.round(massTonnes * 80 + 250);
  const chemEff = isCleavableResin ? 86 : 62;
  const chemValuePerKg = isCleavableResin && hasCarbon ? 1.85 : hasCarbon ? 1.42 : 0.72;
  const chemEcon = calculateEconomics({
    totalMassKg: blade.totalMassKg,
    recoverableMaterialPct: blade.estimatedRecoverablePct,
    recoveryEfficiencyPct: chemEff,
    outputValuePerKg: chemValuePerKg,
    processingCostTotal: chemCost,
    additionalHandlingCost: chemHandling,
  });
  const chemCap = blade.capabilities.chemicalSolvolysis;
  const chemNetBonus = chemEcon.estimatedNetValue > 0 ? Math.min(15, chemEcon.estimatedNetValue / 450) : -12;
  const chemScore = clampScore(
    chemMaterialCompat * 0.42 +
      chemConditionSuit * 0.24 +
      (chemCap ? 18 : -35) +
      chemNetBonus +
      (isCleavableResin ? 10 : -6)
  );

  const chemical: PathwayEvaluation = {
    id: 'chemical',
    name: 'Chemical Recovery',
    shortName: 'Chemical',
    summary:
      'Suitable chemical processes (such as solvolysis) may help separate resin matrices and recover higher-integrity fibres from compatible or cleavable resin systems.',
    technicalSuitability: suitabilityBand(chemScore),
    materialCompatibility: chemMaterialCompat,
    conditionSuitability: chemConditionSuit,
    estimatedProcessingCost: chemCost,
    additionalHandlingCost: chemHandling,
    defaultRecoveryEfficiencyPct: chemEff,
    defaultOutputValuePerKg: chemValuePerKg,
    potentialMaterialRecoveryKg: Math.round(chemEcon.actualRecoveredMaterialKg),
    potentialOutputValue: Math.round(chemEcon.grossOutputValue),
    estimatedNetValue: Math.round(chemEcon.estimatedNetValue),
    environmentalConsiderations:
      'Requires closed-loop solvent recovery, chemical effluent treatment, and verified resin characterization to avoid hazardous byproducts.',
    mainLimitations:
      'Highly sensitive to unknown thermoset formulations and repair patches; specialized solvolysis capacity remains limited.',
    overallSuitabilityScore: chemScore,
    capabilityAvailable: chemCap,
    rationalePoints: [
      isCleavableResin
        ? 'Cleavable epoxy resin profile significantly improves chemical depolymerisation compatibility.'
        : `Resin system (${blade.resinType}) increases chemical reaction severity and solvent cost.`,
      chemCap
        ? 'Chemical solvolysis capability marked available for this scenario.'
        : 'Chemical solvolysis facility marked unavailable in current capability assumptions.',
      hasCarbon
        ? 'Preserves higher-value carbon-fibre properties better than harsh thermal treatment.'
        : 'Without carbon fibre, chemical processing cost can outweigh glass-fibre output value.',
    ],
  };

  // 4. REUSE & REPURPOSING
  const reuseMaterialCompat = clampScore(
    68 + (blade.bladeLengthM >= 45 ? 10 : 4) - (isPoorCondition ? 22 : 0)
  );
  const reuseConditionSuit = clampScore(
    (isGoodCondition ? 88 : isFairCondition ? 64 : 24) -
      (blade.delaminationDetected ? 24 : 0) -
      blade.surfaceWearLevel * 1.6
  );
  const reuseCost = Math.round(massTonnes * 165 + (isGoodCondition ? 220 : 460));
  const reuseHandling = Math.round(massTonnes * 95 + 320); // oversized transport & structural cut/seal
  const reuseEff = isGoodCondition ? 88 : isFairCondition ? 66 : 35;
  const reuseValuePerKg = isGoodCondition ? 0.92 : isFairCondition ? 0.62 : 0.35;
  const reuseEcon = calculateEconomics({
    totalMassKg: blade.totalMassKg,
    recoverableMaterialPct: blade.estimatedRecoverablePct,
    recoveryEfficiencyPct: reuseEff,
    outputValuePerKg: reuseValuePerKg,
    processingCostTotal: reuseCost,
    additionalHandlingCost: reuseHandling,
  });
  const reuseCap = blade.capabilities.structuralRepurposing;
  const reusePenalty = blade.delaminationDetected || isPoorCondition ? -24 : 0;
  const reuseScore = clampScore(
    reuseMaterialCompat * 0.25 +
      reuseConditionSuit * 0.45 +
      (reuseCap ? 18 : -28) +
      (reuseEcon.estimatedNetValue > 0 ? Math.min(12, reuseEcon.estimatedNetValue / 380) : -10) +
      reusePenalty
  );

  const reuse: PathwayEvaluation = {
    id: 'reuse',
    name: 'Reuse & Repurposing',
    shortName: 'Reuse',
    summary:
      'Structurally sound blade sections may be evaluated for secondary engineering applications (such as pedestrian bridges, urban shelters, or structural barriers), subject to strict safety certification.',
    technicalSuitability: suitabilityBand(reuseScore),
    materialCompatibility: reuseMaterialCompat,
    conditionSuitability: reuseConditionSuit,
    estimatedProcessingCost: reuseCost,
    additionalHandlingCost: reuseHandling,
    defaultRecoveryEfficiencyPct: reuseEff,
    defaultOutputValuePerKg: reuseValuePerKg,
    potentialMaterialRecoveryKg: Math.round(reuseEcon.actualRecoveredMaterialKg),
    potentialOutputValue: Math.round(reuseEcon.grossOutputValue),
    estimatedNetValue: Math.round(reuseEcon.estimatedNetValue),
    environmentalConsiderations:
      'Preserves embodied composite energy by avoiding energy-intensive breakdown; requires long-term coating sealing against fibre shedding.',
    mainLimitations:
      'Blocked by structural delamination, moisture ingress, or low inspection completeness; requires independent civil structural certification and oversized logistics.',
    overallSuitabilityScore: reuseScore,
    capabilityAvailable: reuseCap,
    rationalePoints: [
      isGoodCondition && !blade.delaminationDetected
        ? 'High structural integrity and absence of delamination support secondary structural section screening.'
        : 'Condition wear or delamination flags reduce eligibility for structural load-bearing reuse.',
      `Oversized section transport & finishing add \$${reuseHandling.toLocaleString()} illustrative handling cost.`,
      blade.inspection.inspectionCompletenessPct < 75
        ? 'Inspection completeness below 75% requires additional NDT before any reuse sign-off.'
        : 'Inspection completeness supports preliminary structural section mapping.',
    ],
  };

  const rankedPathways = [mechanical, thermal, chemical, reuse].sort(
    (a, b) => b.overallSuitabilityScore - a.overallSuitabilityScore
  );

  const recommended = rankedPathways[0];
  const runnerUp = rankedPathways[1];

  const whyRecommended = buildExplanation(blade, recommended, runnerUp, recoverableFrac);

  const ruleTrace = [
    `Rule 1 — Material Profile: ${blade.materials.glassFibrePct}% GFRP / ${blade.materials.carbonFibrePct}% CFRP, Resin: ${blade.resinType}.`,
    `Rule 2 — Structural Condition: "${blade.conditionClass}", Wear ${blade.surfaceWearLevel}/10, Delamination: ${blade.delaminationDetected ? 'Detected (penalises Reuse)' : 'Not flagged'}.`,
    `Rule 3 — Recoverable Mass Estimate: ${Math.round(blade.totalMassKg * recoverableFrac).toLocaleString()} kg (${blade.estimatedRecoverablePct}% of ${blade.totalMassKg.toLocaleString()} kg).`,
    `Rule 4 — Capability Filter: Enabled pathways = ${rankedPathways.filter((p) => p.capabilityAvailable).map((p) => p.shortName).join(', ') || 'None'}.`,
    `Rule 5 — Economic Margin Check: ${recommended.name} yields illustrative net value of \$${recommended.estimatedNetValue.toLocaleString()} vs runner-up ${runnerUp.shortName} (\$${runnerUp.estimatedNetValue.toLocaleString()}).`,
  ];

  const limitations = [
    ...blade.inspection.missingInfo.map((m) => `Missing input: ${m}`),
    'All processing costs and output material values are illustrative prototype assumptions, not verified market quotes.',
    'Final industrial routing requires certified structural engineering sign-off, environmental permitting, and laboratory resin verification.',
  ];

  const confidenceNote =
    blade.inspection.materialConfidencePct >= 80
      ? `Illustrative decision confidence: Moderate-High (${blade.inspection.materialConfidencePct}% material confidence).`
      : blade.inspection.materialConfidencePct >= 65
        ? `Illustrative decision confidence: Moderate (${blade.inspection.materialConfidencePct}% material confidence — verify estimated fractions).`
        : `Illustrative decision confidence: Low (${blade.inspection.materialConfidencePct}% — further NDT inspection recommended before pathway commitment).`;

  return {
    bladeId: blade.id,
    recommendedPathway: recommended,
    rankedPathways,
    whyRecommended,
    ruleTrace,
    limitations,
    confidenceNote,
  };
}

function buildExplanation(
  blade: BladeProfile,
  best: PathwayEvaluation,
  second: PathwayEvaluation,
  _recoverableFrac: number
): string {
  const id = best.id as RecoveryPathwayId;
  if (id === 'mechanical') {
    return `Mechanical recovery is currently the preferred illustrative pathway for ${blade.id} (score ${best.overallSuitabilityScore}/100 vs ${second.overallSuitabilityScore}/100 for ${second.shortName}) because the blade's predominantly glass-fibre profile (${blade.materials.glassFibrePct}% GFRP) and ${blade.resinType} matrix align with size-reduction processing while keeping illustrative processing costs lower (\$${(best.estimatedProcessingCost + best.additionalHandlingCost).toLocaleString()}) than thermal or chemical alternatives.`;
  }
  if (id === 'chemical') {
    return `Chemical recovery is currently the preferred illustrative pathway for ${blade.id} (score ${best.overallSuitabilityScore}/100 vs ${second.overallSuitabilityScore}/100 for ${second.shortName}) because the ${blade.resinType} system and ${blade.materials.carbonFibrePct}% carbon-fibre reinforcement enable higher-value fibre separation, with chemical solvolysis marked available in the current scenario.`;
  }
  if (id === 'thermal') {
    return `Thermal recovery is currently the preferred illustrative pathway for ${blade.id} (score ${best.overallSuitabilityScore}/100 vs ${second.overallSuitabilityScore}/100 for ${second.shortName}) because the presence of ${blade.materials.carbonFibrePct}% carbon-fibre reinforcement improves recovered fibre value potential when chemical separation is unavailable or unsuited to the thermoset resin.`;
  }
  return `Reuse and repurposing is currently the preferred illustrative pathway for ${blade.id} (score ${best.overallSuitabilityScore}/100 vs ${second.overallSuitabilityScore}/100 for ${second.shortName}) because the blade retains "${blade.conditionClass}" structural integrity without flagged delamination, preserving embodied composite value pending civil safety certification.`;
}
