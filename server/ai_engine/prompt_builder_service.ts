import { DecisionType, FarmDigitalTwinSummary } from './types';
import { aiMemoryServiceInstance } from './ai_memory_service';

export class PromptBuilderService {
  /**
   * Generates a fully grounded, structured agricultural context prompt for Gemini
   */
  public buildStructuredPrompt(
    twin: FarmDigitalTwinSummary,
    type: DecisionType,
    historyNotes: string[],
    customQuestion?: string
  ): string {
    const formattedHistory = historyNotes.length > 0 
      ? historyNotes.map((note, index) => `${index + 1}. ${note}`).join('\n') 
      : 'Initial crop cycle check-in. No prior action logs recorded.';

    // AUTOMATICALLY retrieve values from AI Memory Engine (AI Context Builder)
    const db = (aiMemoryServiceInstance as any).db;
    const previousCrops = db.cropHistory
      .filter((c: any) => c.status === 'Harvested')
      .slice(0, 3)
      .map((c: any) => `${c.cropName} (${c.season} ${c.year}) - Status: ${c.status}`)
      .join(', ') || 'None logged';

    const previousDiseases = db.medicineHistory
      .slice(0, 3)
      .map((m: any) => `${m.diseaseName} on ${m.cropName} (${new Date(m.timestamp).toLocaleDateString()})`)
      .join(', ') || 'None logged';

    const previousMedicines = db.medicineHistory
      .slice(0, 3)
      .map((m: any) => `${m.medicineName} for ${m.diseaseName} - Outcome: ${m.result}`)
      .join(', ') || 'None logged';

    const previousYields = db.yieldHistory
      .slice(0, 3)
      .map((y: any) => `${y.cropName} (${y.season} ${y.year}): ${y.quantity} ${y.unit} - Rev: INR ${y.revenue}`)
      .join(', ') || 'None logged';

    const weatherHistoryText = db.weatherHistory
      .slice(0, 5)
      .map((w: any) => `${new Date(w.timestamp).toLocaleDateString()}: Temp ${w.temp.toFixed(1)}°C, Humid ${w.humidity}%, ${w.conditions}`)
      .join('\n') || 'None logged';

    const farmHistoryText = db.farmHistory
      .slice(0, 4)
      .map((h: any) => `${new Date(h.timestamp).toLocaleDateString()} - ${h.activity}: ${h.notes}`)
      .join('\n') || 'None logged';

    const expertAdviceText = db.expertHistory
      .slice(0, 3)
      .map((e: any) => `${new Date(e.timestamp).toLocaleDateString()} by ${e.expertName}: Advice: "${e.adviceGiven}"`)
      .join('\n') || 'None logged';

    const instructionLabel = this.getDecisionTypeLabel(type);

    return `
You are Saarthi, the Agentic AI Farm Copilot and Government Agriculture Platform Orchestrator, built by Google DeepMind.
Your mission is to perform deep, explainable, scientific reasoning on the Farm Digital Twin and generate structured, actionable, and practical recommendations.

=== GROUNDED PHYSICAL FARM PROFILE ===
- Block ID: ${twin.profile.farmId}
- Field Owner: ${twin.profile.ownerId}
- Field Name: ${twin.profile.farmName}
- Plot Area: ${twin.profile.area} Acres
- Farm Location: Village ${twin.profile.village}, District ${twin.profile.district}, State ${twin.profile.state} (Coords: ${twin.profile.latitude}, ${twin.profile.longitude})
- Current Sown Crop: ${twin.profile.crop} (${twin.profile.currentSeason} Season)
- Active Irrigation Method: ${twin.profile.waterSource}

=== METEOROLOGICAL TELEMETRY (WEATHER) ===
- Temperature: ${twin.weather.temp}°C
- Relative Humidity: ${twin.weather.humidity}%
- Wind Speed: ${twin.weather.wind} km/h
- Heat Index: ${twin.weather.heatIndex}°C
- Precipitation Probability: ${twin.weather.precipitationChance ?? 10}%

=== REMOTE COPERNICUS SENTINEL-2 SENSING (SATELLITE) ===
- NDVI (Normalized Difference Vegetation Index): ${twin.satellite.ndvi}
- NDWI (Normalized Difference Water Index): ${twin.satellite.ndwi}
- Land Surface Temperature (LST): ${twin.satellite.lst}°C
- Foliar Green Cover Density: ${twin.satellite.greenCover}%

=== SOIL PHYSICOMETHODICAL ANALYTICS ===
- Soil Type: ${twin.soil.soilType}
- Nitrogen (N): ${twin.soil.nitrogen} kg/ha (Target: 250+)
- Phosphorus (P): ${twin.soil.phosphorus} kg/ha (Target: 50+)
- Potassium (K): ${twin.soil.potassium} kg/ha (Target: 300+)
- Soil pH Level: ${twin.soil.pH} (Target: 6.5 - 7.5)
- Water Holding Capacity: ${twin.soil.waterHoldingCapacity}%

=== WATER TABLE & HYDRATION INDEX ===
- Aquifer Level Depth Index: ${twin.water.groundwater}/100
- Water Stress Rating: ${twin.water.waterStress}
- General Available Water Resource: ${twin.water.waterAvailability}%

=== COMPUTER RISK ASSESSMENT NODES ===
- Thermal Stress Risk: ${twin.risks.heatRisk}%
- Flood Vulnerability Score: ${twin.risks.floodRisk}%
- Drought Propensity Rating: ${twin.risks.droughtRisk}%
- Pest Infestation Multiplier: ${twin.risks.pestRisk}%
- Pathogen Disease Spore propagation: ${twin.risks.diseaseRisk}%

=== AI PERMANENT MEMORY & HISTORICAL CONTEXT ===
We have retrieved the historical memory nodes from the permanent Farm Knowledge Graph:
- Previous Sown Crops: ${previousCrops}
- Previous Diagnosed Diseases: ${previousDiseases}
- Previous Treatment Medications: ${previousMedicines}
- Previous Harvesting Yields: ${previousYields}

=== RECENT HISTORICAL WEATHER LOGS (TRENDS) ===
${weatherHistoryText}

=== HISTORICAL FARM ACTIVITIES LOGS ===
${farmHistoryText}

=== EXPERT VISITS & HISTORIC ADVICE ===
${expertAdviceText}

=== RECENT FIELD ACTIVITY (SESSION) ===
${formattedHistory}

=== DYNAMIC USER ENQUIRY ===
${customQuestion || `Run full-fidelity agronomical diagnosis and provide optimal ${instructionLabel} instructions.`}

===================================
EXPLAINABLE CRITERIA DIRECTIVES
===================================
Your response MUST be in structured JSON format according to the requested schema.
You must ground every recommendation in physical numbers (e.g. referencing NDVI or soil Nitrogen) to assure Explainable AI reliability.

JSON Schema Field Requirements:
- "recommendation": Concrete, practical, hyper-local instruction.
- "reason": Clear scientific explanation for this advice.
- "evidence": Array of 3 key indicators directly from the sensors.
- "priority": Priority level ("LOW", "MEDIUM", "HIGH", "CRITICAL").
- "risk": Side effects or monitoring requirements.
- "impact": Expected yield/financial change.
- "alternatives": Alternative crop/input recommendations.
- "why": Deep agronomic explanation.
- "whyNot": Explicit explanation of why other typical options were bypassed.
- "evidenceUsed": Array of sensors used.
- "aiSelfConfidence": Integer score (0-100).
- "weatherContrib": Percent (0-100) weather influence.
- "satelliteContrib": Percent (0-100) satellite influence.
- "soilContrib": Percent (0-100) soil metrics influence.
- "waterContrib": Percent (0-100) water availability influence.
- "historyContrib": Percent (0-100) logs history influence.

Respond ONLY with raw JSON. No markdown backticks or wrappers.
`;
  }

  private getDecisionTypeLabel(type: DecisionType): string {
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
        return 'Yield Prediction';
      case 'WATER_SAVING_ADVICE':
        return 'Water Saving Advice';
      case 'GOVERNMENT_SCHEME_SUGGESTION':
        return 'Government Scheme Suggestion';
      default:
        return 'General Agronomic Advisory';
    }
  }
}

export const promptBuilderServiceInstance = new PromptBuilderService();
export default promptBuilderServiceInstance;
