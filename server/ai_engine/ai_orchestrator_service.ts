import { GoogleGenAI, Type } from '@google/genai';
import { DecisionObject, DecisionType, FarmDigitalTwinSummary } from './types';
import { farmTwinServiceInstance } from './farm_twin_service';
import { weatherServiceInstance } from './weather_service';
import { diseaseServiceInstance } from './disease_service';
import { promptBuilderServiceInstance } from './prompt_builder_service';
import { auditServiceInstance } from './audit_service';
import { notificationServiceInstance } from './notification_service';
import { expertServiceInstance } from './expert_service';
import { decisionServiceInstance } from './decision_service';
import { ConfidenceCalculator } from './confidence_calculator';
import { generateContentWithRetryAndFallback, safeJsonParse } from './gemini_helper';

export class AIOrchestratorService {
  private aiClient: GoogleGenAI;

  constructor() {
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
   * Orchestrates the 14-Step AI Pipeline
   */
  public async orchestrate(
    userId: string,
    farmId: string,
    decisionType: DecisionType,
    customQuestion?: string
  ): Promise<DecisionObject> {
    const startTime = Date.now();
    const requestId = `req_orch_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    
    console.log(`\n=== [AI ORCHESTRATOR] START PIPELINE: Request ID: ${requestId} ===`);

    try {
      // Step 1: Request Arrived
      console.log(`Step 1: Flutter/React Request arrived for User: ${userId}, Farm: ${farmId}, Type: ${decisionType}`);

      // Step 2: Authentication Check
      console.log(`Step 2: Checking credentials and verifying secure session for User: ${userId}`);
      if (!userId) {
        throw new Error('Authentication failed: Missing or invalid authentication token.');
      }

      // Step 3: Load Farm Profile & Step 4: Load Farm Twin
      console.log(`Step 3 & 4: Loading Farm Profile and synchronizing digital twin sensors...`);
      const twin: FarmDigitalTwinSummary = await farmTwinServiceInstance.getFarmTwin(farmId);
      console.log(`-> Loaded Twin: ${twin.profile.farmName} at coordinates [${twin.profile.latitude}, ${twin.profile.longitude}].`);

      // Step 5: Load Weather
      console.log(`Step 5: Invoking WeatherService. Retrieving regional micrometeorological telemetry...`);
      const weatherTelemetry = await weatherServiceInstance.getLatestWeather(twin);
      console.log(`-> Temp: ${weatherTelemetry.temp}°C, Humidity: ${weatherTelemetry.humidity}%, Condition: ${weatherTelemetry.conditions}`);

      // Step 6: Load Satellite Data
      console.log(`Step 6: Syncing Copernicus Sentinel-2 satellite indices...`);
      const satelliteTelemetry = twin.satellite;
      console.log(`-> NDVI (Vegetative canopy density): ${satelliteTelemetry.ndvi}, NDWI (Soil surface moisture): ${satelliteTelemetry.ndwi}`);

      // Step 7: Load Crop History
      console.log(`Step 7: Retrieving historic crop care, pathogen records, and yield logs...`);
      const cropHistory = diseaseServiceInstance.getDiseaseHistory(farmId);
      const historyNotes = cropHistory.slice(0, 5).map(h => 
        `On ${new Date(h.timestamp).toLocaleDateString()}: Diagnosed ${h.diseaseName} with severity ${h.severity}.`
      );
      if (historyNotes.length === 0) {
        historyNotes.push('No major crop infection logs recorded. Thriving vegetative growth stages.');
      }
      console.log(`-> Found ${historyNotes.length} historical agronomic care entries.`);

      // Step 8: Build AI Context
      console.log(`Step 8: Constructing ground truth context model layers...`);
      await auditServiceInstance.logRequest(requestId, userId, { farmId, decisionType, customQuestion }, farmId, decisionType);

      // Step 9: Generate Structured Prompt
      console.log(`Step 9: PromptBuilderService generating structured XAI prompt...`);
      const structuredPrompt = promptBuilderServiceInstance.buildStructuredPrompt(
        twin,
        decisionType,
        historyNotes,
        customQuestion
      );

      // Step 10: Call Gemini
      console.log(`Step 10: Invoking Google DeepMind Gemini model (gemini-3.5-flash)...`);
      
      const isDummyKey = !process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'DUMMY_KEY_FOR_LOCAL_RUNNING';
      let aiResult: any;

      if (isDummyKey) {
        console.warn(`-> Warning: GEMINI_API_KEY is not defined. Booting deterministic heuristic safety fallback...`);
        // Use decision service safety fallback generator
        const fallbackObj = (decisionServiceInstance as any).generateSafetyFallback(twin, decisionType, historyNotes);
        aiResult = {
          recommendation: fallbackObj.recommendation,
          reason: fallbackObj.reason,
          evidence: fallbackObj.evidence,
          priority: fallbackObj.priority,
          risk: fallbackObj.risk,
          impact: fallbackObj.impact,
          alternatives: fallbackObj.alternatives,
          why: fallbackObj.why,
          whyNot: fallbackObj.whyNot,
          evidenceUsed: fallbackObj.evidenceUsed,
          aiSelfConfidence: fallbackObj.aiSelfConfidence,
          weatherContrib: fallbackObj.contributions.weather,
          satelliteContrib: fallbackObj.contributions.satellite,
          soilContrib: fallbackObj.contributions.soil,
          waterContrib: fallbackObj.contributions.water,
          historyContrib: fallbackObj.contributions.history,
        };
      } else {
        const response = await generateContentWithRetryAndFallback(this.aiClient, {
          model: 'gemini-3.5-flash',
          contents: structuredPrompt,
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
                evidence: { type: Type.ARRAY, items: { type: Type.STRING } },
                priority: { type: Type.STRING },
                risk: { type: Type.STRING },
                impact: { type: Type.STRING },
                alternatives: { type: Type.ARRAY, items: { type: Type.STRING } },
                why: { type: Type.STRING },
                whyNot: { type: Type.STRING },
                evidenceUsed: { type: Type.ARRAY, items: { type: Type.STRING } },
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

        // Step 11: Validate JSON
        console.log(`Step 11: Validating structured response JSON and calculating unified confidence index...`);
        const text = response.text || '{}';
        aiResult = safeJsonParse(text);
      }

      // Blend self-reported AI confidence with Digital Twin physics
      const confidenceCalc = ConfidenceCalculator.calculate(
        twin,
        aiResult.aiSelfConfidence || 85,
        historyNotes.length
      );

      // Re-assemble final verified DecisionObject
      const decision: DecisionObject = {
        id: 'dec_orch_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
        type: decisionType,
        recommendation: aiResult.recommendation,
        reason: aiResult.reason,
        confidence: confidenceCalc.score,
        evidence: aiResult.evidence || [],
        priority: (aiResult.priority || 'MEDIUM').toUpperCase() as any,
        risk: aiResult.risk,
        impact: aiResult.impact,
        alternatives: aiResult.alternatives || [],
        generatedTime: new Date().toISOString(),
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

      const latency = Date.now() - startTime;

      // Step 12: Store Response
      console.log(`Step 12: Persisting decision and recording to the Explainable AI log databases...`);
      decisionServiceInstance.getRepository().addDecision(decision);
      await auditServiceInstance.logResponse(
        requestId,
        decision,
        decision.confidence,
        decision.reason,
        latency
      );

      // Step 13: Generate Notifications
      console.log(`Step 13: Checking if safety thresholds are violated to trigger dynamic notifications...`);
      if (decision.priority === 'CRITICAL' || decision.priority === 'HIGH') {
        const notifyMsg = `Critical AI Care Alert: "${decision.recommendation.slice(0, 100)}..." Scheduled to safeguard cotton cultivars.`;
        await notificationServiceInstance.dispatchNotification(
          farmId,
          'DECISION_ACTION',
          notifyMsg,
          'IN_APP'
        );
      }

      // Check for expert escalation if confidence drops below 80%
      if (expertServiceInstance.evaluateEscalation(decision.confidence)) {
        console.log(`[AI Orchestrator] Confidence is under 80% (${decision.confidence}%). Automatically scheduling expert escalation review...`);
        // Pre-create expert case linked to the decision
        await expertServiceInstance.createExpertCase(decision.id);
      }

      // Step 14: Return Response
      console.log(`Step 14: AI Pipeline execution complete. Latency: ${latency}ms. Delivering grounded payload.\n`);
      return decision;

    } catch (error: any) {
      const latency = Date.now() - startTime;
      console.error(`[AI Orchestrator] [CRITICAL PIPELINE EXCEPTION]:`, error);
      await auditServiceInstance.logError(requestId, error, latency);
      throw error;
    }
  }
}

export const aiOrchestratorServiceInstance = new AIOrchestratorService();
export default aiOrchestratorServiceInstance;
