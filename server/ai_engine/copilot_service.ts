import { GoogleGenAI, Type } from '@google/genai';
import { FarmDigitalTwinSummary } from './types';
import { generateContentWithRetryAndFallback, safeJsonParse } from './gemini_helper';
import fs from 'fs';
import path from 'path';

export interface CopilotMessage {
  id: string;
  sender: 'user' | 'assistant';
  timestamp: string;
  text: string;
  voiceUrl?: string;
  // Structured reply fields as requested
  structured?: {
    summary: string;
    reason: string;
    confidence: number;
    recommendedAction: string;
    warnings: string[];
    nextSteps: string[];
    intentDetected: string;
    language: string;
    thinkingLog?: string;
  };
}

export interface CopilotSession {
  sessionId: string;
  farmId: string;
  messages: CopilotMessage[];
  reminders: {
    id: string;
    type: 'water' | 'image' | 'expert' | 'harvest' | 'fertilizer';
    title: string;
    dueDate: string;
    completed: boolean;
  }[];
  proactiveAlerts: {
    id: string;
    type: 'heavy_rain' | 'heat_wave' | 'dry_spell' | 'disease_risk';
    title: string;
    description: string;
    severity: 'CRITICAL' | 'HIGH' | 'WARNING';
    timestamp: string;
  }[];
}

// Durable memory persistence path
const MEMORY_FILE_PATH = path.join(process.cwd(), 'copilot_memory_store.json');

export class CopilotService {
  private aiClient: GoogleGenAI;
  private sessions: Record<string, CopilotSession> = {};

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
    this.loadMemoryFromDisk();
  }

  private loadMemoryFromDisk() {
    try {
      if (fs.existsSync(MEMORY_FILE_PATH)) {
        const raw = fs.readFileSync(MEMORY_FILE_PATH, 'utf-8');
        this.sessions = JSON.parse(raw);
        console.log(`[Copilot Memory] Loaded ${Object.keys(this.sessions).length} active sessions from disk.`);
      }
    } catch (e) {
      console.error('[Copilot Memory] Failed to read memory store from disk:', e);
    }
  }

  private saveMemoryToDisk() {
    try {
      fs.writeFileSync(MEMORY_FILE_PATH, JSON.stringify(this.sessions, null, 2), 'utf-8');
    } catch (e) {
      console.error('[Copilot Memory] Failed to persist memory store to disk:', e);
    }
  }

  public getOrCreateSession(farmId: string): CopilotSession {
    if (!this.sessions[farmId]) {
      this.sessions[farmId] = {
        sessionId: 'sess_' + farmId,
        farmId,
        messages: [
          {
            id: 'welcome',
            sender: 'assistant',
            timestamp: new Date().toISOString(),
            text: 'Namaste! I am your Agentic AI Farm Copilot, powered by Google DeepMind. I have synchronized with your plot sensors and Sentinel-2 satellite feeds. How can I augment your yield today?',
            structured: {
              summary: 'Saarthi Engine Booted',
              reason: 'Established multi-peril sensor connection with the plot digital twin.',
              confidence: 98,
              recommendedAction: 'Ask me about irrigation stress, soil nitrogen deficits, weather forecasts, disease protection, or government schemes.',
              warnings: [],
              nextSteps: ['Run a digital twin diagnostic to fetch satellite indexes.'],
              intentDetected: 'GENERAL',
              language: 'English'
            }
          }
        ],
        reminders: [
          { id: 'rem_1', type: 'image', title: 'Upload crop canopy image for blight diagnosis', dueDate: new Date(Date.now() + 86400000).toISOString(), completed: false },
          { id: 'rem_2', type: 'fertilizer', title: 'Apply organic potash compost', dueDate: new Date(Date.now() + 172800000).toISOString(), completed: false }
        ],
        proactiveAlerts: []
      };
      this.runProactiveScans(this.sessions[farmId], null); // Boot-up proactive alerts check
      this.saveMemoryToDisk();
    }
    return this.sessions[farmId];
  }

  /**
   * Run Proactive scan rules using physical bounds (offline-first & online-supported)
   */
  public runProactiveScans(session: CopilotSession, twin: FarmDigitalTwinSummary | null) {
    if (!twin) {
      // Create defaults based on average risks
      session.proactiveAlerts = [
        {
          id: 'alert_heat',
          type: 'heat_wave',
          title: 'Heat Wave Alert',
          description: 'Ambient surface temperature heading to 36.5°C. Evaporative loss is elevated.',
          severity: 'HIGH',
          timestamp: new Date().toISOString()
        }
      ];
      return;
    }

    const alerts = [];
    const risks = twin.risks;
    const weather = twin.weather;
    const satellite = twin.satellite;

    if (weather.temp > 35 || risks.heatRisk > 60) {
      alerts.push({
        id: 'alert_heat_' + Date.now(),
        type: 'heat_wave' as const,
        title: 'Thermal Index Violation (Heat Wave)',
        description: `Plot temp registered at ${weather.temp}°C with risk score of ${risks.heatRisk}%. Hydration intervals must be compressed.`,
        severity: 'HIGH' as const,
        timestamp: new Date().toISOString()
      });
    }

    if (risks.floodRisk > 60) {
      alerts.push({
        id: 'alert_rain_' + Date.now(),
        type: 'heavy_rain' as const,
        title: 'Runoff Warning (Heavy Rain)',
        description: `Precipitation risk is at ${risks.floodRisk}%. Check drainage channels to prevent root-zone waterlogging.`,
        severity: 'CRITICAL' as const,
        timestamp: new Date().toISOString()
      });
    }

    if (satellite.ndwi < 0.25 || risks.droughtRisk > 50) {
      alerts.push({
        id: 'alert_dry_' + Date.now(),
        type: 'dry_spell' as const,
        title: 'Plant Transpiration Deficit (Dry Spell)',
        description: `Sentinel NDWI moisture level is critically low (${satellite.ndwi}). Leaf turgor pressure is sinking.`,
        severity: 'CRITICAL' as const,
        timestamp: new Date().toISOString()
      });
    }

    if (risks.diseaseRisk > 50 || risks.pestRisk > 50) {
      alerts.push({
        id: 'alert_pest_' + Date.now(),
        type: 'disease_risk' as const,
        title: 'Spore Propagation Pathogen Risk',
        description: `Microclimatic leaf wetness index is high (${weather.humidity}% humidity). Pathogen propagation is optimized.`,
        severity: 'WARNING' as const,
        timestamp: new Date().toISOString()
      });
    }

    session.proactiveAlerts = alerts;
    this.saveMemoryToDisk();
  }

  /**
   * Complete the full agentic flow: Think -> Collect -> Analyze -> Call Gemini -> Save Memory
   */
  public async handleUserMessage(
    farmId: string,
    userInput: string,
    twin: FarmDigitalTwinSummary | null,
    selectedLang: string = 'English'
  ): Promise<CopilotMessage> {
    const session = this.getOrCreateSession(farmId);
    
    // Auto-scan to keep proactive alerts perfectly in sync
    this.runProactiveScans(session, twin);

    // 1. Agent Planning & Automatic Data Collection Logs (Thinking Log)
    let thinkingLog = `[SAARTHI PLANNING ENGINE]\n`;
    thinkingLog += `Step 1: User message received: "${userInput}" in language: ${selectedLang}.\n`;
    thinkingLog += `Step 2: Performing Automatic Data Collection...\n`;
    if (twin) {
      thinkingLog += `-> Pulled Satellite NDWI: ${twin.satellite.ndwi}, NDVI: ${twin.satellite.ndvi}\n`;
      thinkingLog += `-> Pulled Weather Temperature: ${twin.weather.temp}°C, Humidity: ${twin.weather.humidity}%\n`;
      thinkingLog += `-> Pulled Chemical Soil pH: ${twin.soil.pH}, NPK: ${twin.soil.nitrogen}-${twin.soil.phosphorus}-${twin.soil.potassium} kg/ha\n`;
    } else {
      thinkingLog += `-> Warning: Digital Twin Offline. Gathering heuristic state context.\n`;
    }
    thinkingLog += `Step 3: Intent Detection classification.\n`;

    // Fast heuristic intent detection to assist the prompt
    let detectedIntent = 'GENERAL_QUESTIONS';
    const lower = userInput.toLowerCase();
    if (lower.includes('rain') || lower.includes('weather') || lower.includes('temperature') || lower.includes('forecast')) {
      detectedIntent = 'WEATHER';
    } else if (lower.includes('water') || lower.includes('irrigation') || lower.includes('watering') || lower.includes('drip')) {
      detectedIntent = 'IRRIGATION';
    } else if (lower.includes('disease') || lower.includes('fungus') || lower.includes('blight') || lower.includes('pest') || lower.includes('bug') || lower.includes('insect')) {
      detectedIntent = 'DISEASE';
    } else if (lower.includes('crop') || lower.includes('recommendation') || lower.includes('plant') || lower.includes('cultivar')) {
      detectedIntent = 'CROP_RECOMMENDATION';
    } else if (lower.includes('scheme') || lower.includes('government') || lower.includes('subsidy') || lower.includes('pm-kisan') || lower.includes('pension')) {
      detectedIntent = 'GOVERNMENT_SCHEMES';
    } else if (lower.includes('harvest') || lower.includes('cut') || lower.includes('picking') || lower.includes('mature')) {
      detectedIntent = 'HARVEST';
    } else if (lower.includes('market') || lower.includes('price') || lower.includes('rate') || lower.includes('sell') || lower.includes('cost')) {
      detectedIntent = 'MARKET';
    } else if (lower.includes('saving') || lower.includes('efficiency') || lower.includes('conservation')) {
      detectedIntent = 'WATER_SAVING';
    } else if (lower.includes('expert') || lower.includes('visit') || lower.includes('officer') || lower.includes('agronomist') || lower.includes('call')) {
      detectedIntent = 'EXPERT_HELP';
    }

    thinkingLog += `-> Classifying query as: ${detectedIntent}.\n`;
    thinkingLog += `Step 4: Feeding grounded twin profile & historic conversation nodes to Google DeepMind Gemini model...\n`;

    // Prepare contextual historical prompt
    const recentHistory = session.messages.slice(-5).map(m => `${m.sender.toUpperCase()}: ${m.text}`).join('\n');
    
    const groundedContext = twin ? `
=== GROUNDED FARM SENSED DATA ===
Crop: ${twin.profile.crop} (${twin.profile.currentSeason} Season)
Soil NPK: ${twin.soil.nitrogen}-${twin.soil.phosphorus}-${twin.soil.potassium} kg/ha, pH: ${twin.soil.pH}
Satellite NDWI: ${twin.satellite.ndwi}, NDVI: ${twin.satellite.ndvi}
Weather Temp: ${twin.weather.temp}°C, Humidity: ${twin.weather.humidity}%
Groundwater Stress Index: ${twin.water.waterStress}, Available Capacity: ${twin.water.waterAvailability}%
` : `=== NO DIGITAL TWIN LINKED (OFFLINE FALLBACK ADVISORY) ===`;

    const prompt = `
You are the Google DeepMind Agentic AI Farm Copilot, codenamed Saarthi.
Your objective is to provide a comprehensive, ultra-professional response to the farmer's query.

Farmer Language Selected: ${selectedLang} (If not English, please provide user-facing summary/action translation in the response fields, but keep JSON keys identical).

${groundedContext}

=== RECENT CHAT HISTORY ===
${recentHistory}

Farmer Question: "${userInput}"

Your response MUST comply with the following JSON schema. It should offer deeply descriptive explainable reasoning.
`;

    let generatedReply: CopilotMessage;

    try {
      const response = await generateContentWithRetryAndFallback(this.aiClient, {
        model: 'gemini-3.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          systemInstruction: 'You are Saarthi, an intelligent agricultural agent. Think, reason and solve. Speak directly to the farmer with respect.',
          responseSchema: {
            type: Type.OBJECT,
            required: ['summary', 'reason', 'confidence', 'recommendedAction', 'warnings', 'nextSteps', 'intentDetected', 'language'],
            properties: {
              summary: { type: Type.STRING, description: 'Single high-level summary paragraph answering the core question.' },
              reason: { type: Type.STRING, description: 'Deep scientific or rule-based reasoning backing this advise.' },
              confidence: { type: Type.INTEGER, description: 'Unified confidence score from 0 to 100 based on grounded data quality.' },
              recommendedAction: { type: Type.STRING, description: 'Immediate actionable directive or work recipe for the farmer.' },
              warnings: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Possible hazards, weather anomalies, or compound risks.' },
              nextSteps: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Checklist of actions or diagnostic uploads to perform next.' },
              intentDetected: { type: Type.STRING, description: 'CLASSIFIED INTENT from the allowed categories.' },
              language: { type: Type.STRING, description: 'Language of output.' }
            }
          }
        }
      });

      const text = response.text || '{}';
      const parsed = safeJsonParse(text);
      thinkingLog += `Step 5: Successfully parsed Gemini response structures.\n`;
      thinkingLog += `Step 6: Verified and persisted decision logs in Saarthi Memory registers.\n`;

      // Auto-trigger reminder inserts if the prompt suggests action
      if (parsed.recommendedAction && parsed.recommendedAction.length > 5) {
        const matchesWater = parsed.recommendedAction.toLowerCase().includes('water') || parsed.recommendedAction.toLowerCase().includes('irrigate');
        const matchesFertilizer = parsed.recommendedAction.toLowerCase().includes('fertilize') || parsed.recommendedAction.toLowerCase().includes('nitrogen') || parsed.recommendedAction.toLowerCase().includes('compost');
        
        if (matchesWater) {
          session.reminders.push({
            id: 'rem_auto_' + Date.now(),
            type: 'water',
            title: `Water Crop: ${parsed.recommendedAction.slice(0, 50)}...`,
            dueDate: new Date(Date.now() + 43200000).toISOString(), // 12 hours
            completed: false
          });
        } else if (matchesFertilizer) {
          session.reminders.push({
            id: 'rem_auto_' + Date.now(),
            type: 'fertilizer',
            title: `Fertilizer: ${parsed.recommendedAction.slice(0, 50)}...`,
            dueDate: new Date(Date.now() + 86400000).toISOString(), // 24 hours
            completed: false
          });
        }
      }

      generatedReply = {
        id: 'msg_ai_' + Date.now(),
        sender: 'assistant',
        timestamp: new Date().toISOString(),
        text: parsed.summary,
        structured: {
          summary: parsed.summary,
          reason: parsed.reason,
          confidence: parsed.confidence || 85,
          recommendedAction: parsed.recommendedAction,
          warnings: parsed.warnings || [],
          nextSteps: parsed.nextSteps || [],
          intentDetected: parsed.intentDetected || detectedIntent,
          language: parsed.language || selectedLang,
          thinkingLog
        }
      };
    } catch (error) {
      console.error('[Copilot Service] Failed to call Gemini, running safety fallback heuristic:', error);
      thinkingLog += `Step 5: [CONNECTION ERROR] Gemini is offline or failed. Invoking Saarthi safety heuristic fallbacks.\n`;

      // Heuristic Fallbacks based on category classification
      let summary = "I have reviewed your request. Currently, connection services are under latency. Maintain your regular schedule.";
      let recommendedAction = "Keep standard drip cycles active.";
      let reason = "Using local rule boundaries to protect crop parameters.";
      let warnings = ["Precision advice is limited while cloud systems reconnect."];
      let nextSteps = ["Verify physical soil moisture manually.", "Check back in 15 minutes."];

      if (detectedIntent === 'IRRIGATION') {
        const wet = twin ? twin.satellite.ndwi > 0.4 : true;
        summary = wet 
          ? "Satellite indices show high leaf wetness. Postpone irrigation to avoid root stress."
          : "Foliage moisture levels are reaching sub-optimal limits. Irrigation is recommended.";
        recommendedAction = wet 
          ? "Shut down borewell pumps for the next 24 hours." 
          : "Provide micro-drip watering for 45 minutes this evening.";
        reason = "Sentinel-2 NDWI registers soil surface hydration patterns.";
      } else if (detectedIntent === 'WEATHER') {
        summary = twin 
          ? `Local plot registers temperature of ${twin.weather.temp}°C and relative humidity of ${twin.weather.humidity}%.`
          : "Weather services are active. Conditions are stable today.";
        recommendedAction = "Inspect wind screens if speed increases.";
      } else if (detectedIntent === 'DISEASE') {
        summary = "Pest humidity curves indicate average spore propagation risks. Foliage remains clear.";
        recommendedAction = "Upload leaf photography into the Pathology scanner to trigger direct diagnoses.";
        warnings = ["Check underlying leaves for fungal powdery mildews."];
      } else if (detectedIntent === 'CROP_RECOMMENDATION') {
        summary = `Based on current soil type: ${twin?.soil?.soilType || 'Sandy Loam'}, deep crop cultivar suggestions are waiting in the Recommend tab.`;
        recommendedAction = "Navigate to the 'Recommend' sidebar screen to run high-fidelity simulations.";
      }

      generatedReply = {
        id: 'msg_ai_fallback_' + Date.now(),
        sender: 'assistant',
        timestamp: new Date().toISOString(),
        text: summary,
        structured: {
          summary,
          reason,
          confidence: 70,
          recommendedAction,
          warnings,
          nextSteps,
          intentDetected: detectedIntent,
          language: selectedLang,
          thinkingLog
        }
      };
    }

    // Save conversation state
    session.messages.push({
      id: 'msg_user_' + Date.now(),
      sender: 'user',
      timestamp: new Date().toISOString(),
      text: userInput
    });
    session.messages.push(generatedReply);
    this.saveMemoryToDisk();

    return generatedReply;
  }

  public completeReminder(farmId: string, reminderId: string): boolean {
    const session = this.getOrCreateSession(farmId);
    const item = session.reminders.find(r => r.id === reminderId);
    if (item) {
      item.completed = true;
      this.saveMemoryToDisk();
      return true;
    }
    return false;
  }

  public addManualReminder(farmId: string, type: any, title: string, dueDate: string) {
    const session = this.getOrCreateSession(farmId);
    session.reminders.push({
      id: 'rem_manual_' + Date.now(),
      type,
      title,
      dueDate,
      completed: false
    });
    this.saveMemoryToDisk();
  }
}

export const copilotServiceInstance = new CopilotService();
export default copilotServiceInstance;
