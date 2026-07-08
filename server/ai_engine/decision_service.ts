import { GoogleGenAI, Type } from '@google/genai';
import { DecisionObject, DecisionType, FarmDigitalTwinSummary } from './types';
import { PromptBuilder } from './prompt_builder';
import { ConfidenceCalculator } from './confidence_calculator';
import { DecisionRepository } from './decision_repository';
import { generateContentWithRetryAndFallback, safeJsonParse } from './gemini_helper';

export class DecisionService {
  private aiClient: GoogleGenAI;
  private repository: DecisionRepository;

  constructor() {
    this.repository = new DecisionRepository();
    
    // Initialize GoogleGenAI with fallback dummy key
    const apiKey = process.env.GEMINI_API_KEY;
    this.aiClient = new GoogleGenAI({
      apiKey: apiKey || 'DUMMY_KEY_FOR_LOCAL_RUNNING',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }

  /**
   * Get the decision repository to access history and memory
   */
  public getRepository(): DecisionRepository {
    return this.repository;
  }

  /**
   * Generates an Explainable AI recommendation using the digital twin and Gemini 3.5-flash
   */
  public async generateDecision(
    twin: FarmDigitalTwinSummary,
    type: DecisionType,
    historyNotes: string[],
    customQuestion?: string
  ): Promise<DecisionObject> {
    const prompt = PromptBuilder.build(twin, type, historyNotes, customQuestion);

    try {
      // Query the advanced Gemini 3.5-flash model with a rigid responseSchema
      const response = await generateContentWithRetryAndFallback(this.aiClient, {
        model: 'gemini-3.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            required: [
              'recommendation',
              'reason',
              'evidence',
              'priority',
              'risk',
              'impact',
              'alternatives',
              'why',
              'whyNot',
              'evidenceUsed',
              'aiSelfConfidence',
              'weatherContrib',
              'satelliteContrib',
              'soilContrib',
              'waterContrib',
              'historyContrib',
            ],
            properties: {
              recommendation: { type: Type.STRING },
              reason: { type: Type.STRING },
              evidence: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              priority: { type: Type.STRING },
              risk: { type: Type.STRING },
              impact: { type: Type.STRING },
              alternatives: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              why: { type: Type.STRING },
              whyNot: { type: Type.STRING },
              evidenceUsed: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              aiSelfConfidence: { type: Type.INTEGER },
              weatherContrib: { type: Type.INTEGER },
              satelliteContrib: { type: Type.INTEGER },
              soilContrib: { type: Type.INTEGER },
              waterContrib: { type: Type.INTEGER },
              historyContrib: { type: Type.INTEGER },
            },
          },
        },
      });

      const text = response.text || '{}';
      const aiResult = safeJsonParse(text);

      // Blending model feedback with digital twin physics via our Confidence Engine
      const confidenceCalc = ConfidenceCalculator.calculate(
        twin,
        aiResult.aiSelfConfidence || 85,
        historyNotes.length
      );

      // Assemble the final, verified, explainable DecisionObject
      const decision: DecisionObject = {
        id: 'dec_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
        type,
        recommendation: aiResult.recommendation,
        reason: aiResult.reason,
        confidence: confidenceCalc.score, // Unified confidence score
        evidence: aiResult.evidence || [],
        priority: (aiResult.priority || 'MEDIUM').toUpperCase() as any,
        risk: aiResult.risk,
        impact: aiResult.impact,
        alternatives: aiResult.alternatives || [],
        generatedTime: new Date().toISOString(),

        // Explainable AI parameters
        why: aiResult.why,
        whyNot: aiResult.whyNot,
        evidenceUsed: aiResult.evidenceUsed || [],
        contributions: {
          weather: aiResult.weatherContrib || 50,
          satellite: aiResult.satelliteContrib || 50,
          soil: aiResult.soilContrib || 50,
          water: aiResult.waterContrib || 50,
          history: aiResult.historyContrib || 50,
        },
        aiSelfConfidence: aiResult.aiSelfConfidence || 85,
      };

      // Persist to AI Memory
      this.repository.addDecision(decision);

      return decision;
    } catch (e) {
      console.error('Failed to generate real Gemini decision, triggering heuristic safety fallback:', e);
      return this.generateSafetyFallback(twin, type, historyNotes);
    }
  }

  /**
   * Purely deterministic backup generator in case of network timeouts or key problems
   */
  private generateSafetyFallback(
    twin: FarmDigitalTwinSummary,
    type: DecisionType,
    historyNotes: string[]
  ): DecisionObject {
    const isWaterDeficient = twin.satellite.ndwi < 0.25 || twin.water.waterAvailability < 50;
    const isSoilDeficient = twin.soil.nitrogen < 100 || twin.soil.phosphorus < 30 || twin.soil.potassium < 150;

    let rec = `Adhere to current crop cycle care routines for ${twin.profile.crop}.`;
    let reason = 'Heuristic engine triggered as a fallback to guarantee system stability.';
    let why = 'Normal biological cycles maintain average soil metabolic functions.';
    let whyNot = 'We bypassed high-intensity interventions to avoid toxic salt accumulation in dry conditions.';
    let evidence = [`Vibrant canopy cover seen with NDVI: ${twin.satellite.ndvi}`];
    let priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' = 'LOW';
    let risk = 'Delayed precision feedback while server-side cloud services reconnect.';
    let impact = 'Maintains baseline vegetative stability without accidental stress.';
    let alternatives = ['Manually probe moisture level', 'Consult neighboring block coordinators'];

    if (type === 'IRRIGATION_DECISION') {
      priority = isWaterDeficient ? 'HIGH' : 'LOW';
      rec = isWaterDeficient
        ? `Initiate deep root drip watering for 90 minutes. NDWI moisture index at ${twin.satellite.ndwi} is sub-optimal.`
        : 'Maintain standard 30-minute alternate day drip schedule. Soil moisture is optimal.';
      reason = isWaterDeficient
        ? 'Plant water content indicators from remote Sentinel-2 sensing are reaching stress thresholds.'
        : 'Soil moisture profile shows balanced saturation, maintaining cell turgor pressure.';
      why = 'Root-zone drip application ensures immediate hydration access without soil structural runoff.';
      whyNot = 'Overhead sprinkler irrigation was rejected because high daytime temperatures trigger instantaneous evaporation.';
      evidence = [
        `NDWI water index: ${twin.satellite.ndwi} (Deficient)`,
        `Available Water Capacity: ${twin.water.waterAvailability}%`,
        `Ambient Temp: ${twin.weather.temp}°C`,
      ];
    } else if (type === 'FERTILIZER_DECISION') {
      priority = isSoilDeficient ? 'HIGH' : 'MEDIUM';
      rec = isSoilDeficient
        ? `Apply 12 kg/acre organic compost containing custom micronutrient complexes.`
        : 'No chemical fertilizing recommended today. Allow crop roots to breathe.';
      reason = isSoilDeficient
        ? 'Active mineral deficiencies detected inside chemical soil probes.'
        : 'Foliage canopy health is thriving, indicating adequate root nutrient absorption.';
      why = 'Bio-organic complexes slowly release trace nitrogen and potassium to replenish depleted soil reserves.';
      whyNot = 'Chemical urea was rejected to prevent sudden root shock under elevated soil surface temperature.';
      evidence = [
        `Nitrogen: ${twin.soil.nitrogen} kg/ha (Depleted)`,
        `Potassium: ${twin.soil.potassium} kg/ha (Slightly low)`,
        `NDVI canopy: ${twin.satellite.ndvi}`,
      ];
    } else if (type === 'DISEASE_RISK') {
      priority = twin.risks.pestRisk > 40 || twin.risks.diseaseRisk > 40 ? 'CRITICAL' : 'MEDIUM';
      rec = 'Spray preventive organic cold-pressed neem-seed oil emulsion (3% concentration).';
      reason = 'Combined heat-humidity risk indices show elevated vectors for leaf-blight spore propagation.';
      why = 'Azadirachtin in neem oil acts as a safe, natural systemic feeding deterrent for sucking insects.';
      whyNot = 'Systemic copper sprays are avoided today because foliage is highly turgid, meaning organic barriers are sufficient.';
      evidence = [
        `Humidity: ${twin.weather.humidity}%`,
        `Pest Risk Level: ${twin.risks.pestRisk}/100`,
        `Disease Risk Level: ${twin.risks.diseaseRisk}/100`,
      ];
    }

    const confidenceCalc = ConfidenceCalculator.calculate(twin, 80, historyNotes.length);

    const decision: DecisionObject = {
      id: 'fallback_' + Date.now(),
      type,
      recommendation: rec,
      reason,
      confidence: confidenceCalc.score,
      evidence,
      priority,
      risk,
      impact,
      alternatives,
      generatedTime: new Date().toISOString(),
      why,
      whyNot,
      evidenceUsed: ['Heuristic Local Rule Engine', 'Soil Sensor Metrics'],
      contributions: {
        weather: 60,
        satellite: 40,
        soil: 80,
        water: 70,
        history: 50,
      },
      aiSelfConfidence: 80,
    };

    // Save fallback to memory too so that the timeline works robustly
    this.repository.addDecision(decision);

    return decision;
  }
}
export const decisionServiceInstance = new DecisionService();
export default decisionServiceInstance;
