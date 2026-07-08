import { DecisionType, FarmDigitalTwinSummary } from './types';

export class PromptBuilder {
  /**
   * Generates a dynamic structured prompt for the Gemini 3.5-flash model
   */
  public static build(
    twin: FarmDigitalTwinSummary,
    type: DecisionType,
    historyNotes: string[],
    customQuestion?: string
  ): string {
    const typeLabel = this.getDecisionTypeLabel(type);

    return `You are the FarmSaarthi Explainable AI Agriculture Decision Engine, powered by Google DeepMind.
Your mission is to act as the agronomic brain of the system, synthesizing remote sensing, weather, soil, and ground conditions into deep explainable recommendations.

Analyze the provided agricultural data of the digital twin below. Provide a hyper-specific, highly actionable "${typeLabel}" recommendation.

=== 1. FARM DIGITAL TWIN SUMMARY ===
Plot Name: ${twin.profile.farmName} (${twin.profile.area} Acres)
Active Crop: ${twin.profile.crop} (${twin.profile.currentSeason} Season)
Location: Village ${twin.profile.village}, District ${twin.profile.district}, State ${twin.profile.state} (Lat/Lng: ${twin.profile.latitude}, ${twin.profile.longitude})
Watering Infrastructure: ${twin.profile.waterSource}

=== 2. MICROMETEOROLOGY (WEATHER) ===
Ambient Temperature: ${twin.weather.temp}°C
Relative Humidity: ${twin.weather.humidity}%
Wind Speed: ${twin.weather.wind} km/h
Heat Index: ${twin.weather.heatIndex}°C

=== 3. COPERNICUS SATELLITE INDICES (NDVI & VEGETATION) ===
NDVI (Normalized Difference Vegetation Index): ${twin.satellite.ndvi}
NDWI (Normalized Difference Water Index): ${twin.satellite.ndwi}
LST (Land Surface Temperature): ${twin.satellite.lst}°C
Green Cover Density: ${twin.satellite.greenCover}%

=== 4. SOIL PHYSICOMETHODICAL CONDITION ===
Soil Classification: ${twin.soil.soilType}
Nitrogen (N): ${twin.soil.nitrogen} kg/ha
Phosphorus (P): ${twin.soil.phosphorus} kg/ha
Potassium (K): ${twin.soil.potassium} kg/ha
Organic Carbon: ${twin.soil.organicCarbon}%
Soil pH Level: ${twin.soil.pH}
Water Holding Capacity: ${twin.soil.waterHoldingCapacity}%

=== 5. WATER RESOURCE INDEX ===
Groundwater Depth Index: ${twin.water.groundwater}/100
Water Stress Index: ${twin.water.waterStress}
Available Water Capacity: ${twin.water.waterAvailability}%

=== 6. COMPUTED MULTI-PERIL RISKS (0-100 scale) ===
Heat: ${twin.risks.heatRisk}, Flood: ${twin.risks.floodRisk}, Drought: ${twin.risks.droughtRisk}, Pest: ${twin.risks.pestRisk}, Disease: ${twin.risks.diseaseRisk}

=== 7. RECENT FARM HISTORY ===
${historyNotes.length > 0 ? historyNotes.map((note, i) => `- ${note}`).join('\n') : '- No previous logs recorded. Initial crop cycle stage.'}

=== 8. DIRECT ENQUIRY / QUESTION ===
${customQuestion || `Perform general diagnostic evaluation and generate optimal ${typeLabel} to bolster yield while optimizing input costs.`}

=======================================
REQUIRED SYSTEM INSTRUCTIONS FOR EXPLAINABLE AI
=======================================
You must formulate a structured response in valid JSON. You are strictly evaluated on providing deep scientific agronomic justification, explaining why this decision is optimal and why alternatives are not.

You must fill out each JSON field with realistic values based on the data:
- "recommendation": A detailed, highly actionable, localized directive.
- "reason": A single descriptive paragraph explaining the core justification.
- "evidence": An array of 3-4 key bullet proof metrics from the data that support the decision (e.g. "Low Nitrogen: ${twin.soil.nitrogen} kg/ha").
- "priority": Must be exactly one of: "LOW", "MEDIUM", "HIGH", "CRITICAL".
- "risk": Possible side effects or challenges of taking this recommendation.
- "impact": The projected quantitative or qualitative yield/financial improvement.
- "alternatives": Array of 2 fallback suggestions if the primary recommendation cannot be implemented.
- "why": Deep explanation of WHY this recommendation works (scientific or localized agronomic cause).
- "whyNot": Explicit explanation of WHY other obvious alternatives were rejected (e.g. "We rejected urea because waterlogging index was high, which causes ammonia volatilization").
- "evidenceUsed": Array of exactly which sensor domains were utilized to reach this decision (e.g. "Copernicus NDVI Sentinel-2", "Soil pH Probes").
- "aiSelfConfidence": Your own assessment of accuracy from 0 to 100 based on data completeness.
- "weatherContrib": Percentage (0-100) indicating how much the weather data influenced this specific decision.
- "satelliteContrib": Percentage (0-100) indicating how much the Copernicus satellite indices influenced this specific decision.
- "soilContrib": Percentage (0-100) indicating how much soil macronutrient metrics influenced this decision.
- "waterContrib": Percentage (0-100) indicating how much water stress and groundwater depth levels influenced this decision.
- "historyContrib": Percentage (0-100) indicating how much recent farmer activity logs/history influenced this decision.

Output must be ONLY a valid JSON object matching the requested structure. No markdown wrappers other than plain JSON.
`;
  }

  private static getDecisionTypeLabel(type: DecisionType): string {
    switch (type) {
      case 'CROP_RECOMMENDATION':
        return 'Crop Recommendation';
      case 'IRRIGATION_DECISION':
        return 'Irrigation Decision';
      case 'FERTILIZER_DECISION':
        return 'Fertilizer Decision';
      case 'DISEASE_RISK':
        return 'Disease Risk & Prevention';
      case 'HARVEST_PREDICTION':
        return 'Harvest Window Prediction';
      case 'YIELD_PREDICTION':
        return 'Yield Prediction & Estimation';
      case 'WATER_SAVING_ADVICE':
        return 'Water Saving Strategy';
      case 'GOVERNMENT_SCHEME_SUGGESTION':
        return 'Government Scheme Alignment';
      default:
        return 'General Agronomic Decision';
    }
  }
}
