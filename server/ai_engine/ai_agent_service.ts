import fs from 'fs';
import path from 'path';
import { GoogleGenAI, Type } from '@google/genai';
import { AIAgentState, AIAgentTask, AlertItem, DailyActionPlan, LearningRecord, RecommendationReason } from './ai_agent_types';
import { FarmDigitalTwinSummary } from './types';
import { cropHealthRepositoryInstance } from '../crop_health/crop_health_repository';
import { generateContentWithRetryAndFallback, safeJsonParse } from './gemini_helper';

const AGENT_STORE_FILE = path.join(process.cwd(), 'ai_agent_store.json');

export class AIAgentService {
  private state: AIAgentState = {
    tasks: [],
    alerts: [],
    dailyPlan: null,
    learningHistory: [],
    agentStatus: 'Monitoring',
    refreshRateHours: 4,
    lastRefreshed: new Date().toISOString(),
    aiConfidenceScore: 85,
    reasoning: null,
  };

  private aiClient: GoogleGenAI | null = null;

  constructor() {
    this.initAiClient();
    this.loadState();
  }

  private initAiClient() {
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

  private loadState() {
    try {
      if (fs.existsSync(AGENT_STORE_FILE)) {
        const raw = fs.readFileSync(AGENT_STORE_FILE, 'utf-8');
        this.state = JSON.parse(raw);
        console.log('[AI Agent Service] Agent state successfully loaded from disk.');
      } else {
        console.log('[AI Agent Service] Agent store not found. Initializing beautiful mock agricultural agent datasets...');
        this.seedInitialState();
        this.saveState();
      }
    } catch (e) {
      console.error('[AI Agent Service] Failed to load agent state, using defaults:', e);
      this.seedInitialState();
    }
  }

  private saveState() {
    try {
      fs.writeFileSync(AGENT_STORE_FILE, JSON.stringify(this.state, null, 2), 'utf-8');
    } catch (e) {
      console.error('[AI Agent Service] Failed to save agent state to disk:', e);
    }
  }

  private seedInitialState() {
    this.state = {
      agentStatus: 'Monitoring',
      refreshRateHours: 4,
      lastRefreshed: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
      aiConfidenceScore: 88,
      reasoning: {
        weather: "Moderate temperature of 31.5°C with 68% humidity. Low chance of precipitation (20%). High winds of 14.5 km/h predicted in the afternoon.",
        soil: "Clayey Black Soil has high water retention. Nitrogen is low (185 kg/ha) against target 220 kg/ha. Phosphorus is moderate (38 kg/ha).",
        satellite: "Sentinel NDVI is stable at 0.68. NDWI of 0.38 indicates minor moisture depletion in root zone canopy.",
        cropStage: "Cotton is at squaring / early boll development phase, needing high nitrogen and balanced watering.",
        historicalMemory: "Similar weather last season caused a red rust outbreak due to microclimatic humidity spikes. Potash application reduced transmission by 30%."
      },
      tasks: [
        {
          id: 'task_1',
          title: 'Apply targeted organic potash compost',
          description: 'Apply potash compost to Cotton block #B2 to offset early-stage water stress and boost boll structural integrity.',
          priority: 'High',
          dueTime: '08:00 AM',
          status: 'Pending',
          createdBy: 'AI',
          category: 'Fertilizer'
        },
        {
          id: 'task_2',
          title: 'Assess Cotton leaves for red rust pathogen spores',
          description: 'Examine Cotton foliage in lower nodes where overnight dew and 68% relative humidity might cultivate fungal pathogens.',
          priority: 'Critical',
          dueTime: '10:30 AM',
          status: 'Pending',
          createdBy: 'AI',
          category: 'Crop inspection'
        },
        {
          id: 'task_3',
          title: 'Prune dead weeds & promote localized air circulation',
          description: 'Weed out high-canopy wild grass near irrigation nodes to reduce localized water-sharing and improve sunlight penetration.',
          priority: 'Medium',
          dueTime: '03:00 PM',
          status: 'Completed',
          createdBy: 'Farmer',
          category: 'Crop inspection',
          completedTime: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
          feedback: 'Cleared the weeds in block #B2, air flow seems better now.',
          predictionAccuracy: 90,
          updatedConfidence: 89
        },
        {
          id: 'task_4',
          title: 'Schedule drip irrigation interval for tomorrow morning',
          description: 'Based on high surface evaporation and wind forecast, set Cotton drip lines to deliver 12 liters/sq.m at dawn.',
          priority: 'High',
          dueTime: '06:00 PM',
          status: 'Pending',
          createdBy: 'AI',
          category: 'Irrigation'
        },
        {
          id: 'task_5',
          title: 'Submit Expert Case for Cotton boll spot review',
          description: 'Automated referral to AAO Smt. Kavitha Rao due to uncertain symptom signature on specimen #C4.',
          priority: 'Low',
          dueTime: '05:00 PM',
          status: 'Pending',
          createdBy: 'Expert',
          category: 'Expert visit'
        }
      ],
      alerts: [
        {
          id: 'alert_1',
          title: 'High Transpiration Evaporative Draft',
          description: 'High afternoon wind speed (14.5 km/h) combined with 31.5°C temp accelerates canopy moisture exhaustion. Risk of water stress is moderate.',
          type: 'High wind',
          priority: 'Medium',
          timestamp: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
          active: true
        },
        {
          id: 'alert_2',
          title: 'Elevated Disease Propagation Hazard',
          description: 'Leaf wetness is high. Soil moisture combined with 68% humidity provides ideal incubation for fungal blight spores.',
          type: 'Disease risk',
          priority: 'High',
          timestamp: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
          active: true
        }
      ],
      dailyPlan: {
        id: 'plan_1',
        date: new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
        morning: [
          'Run a manual soil moisture check in Cotton block #B2.',
          'Inject organic nitrogenous compost to bridge the 185 kg/ha nitrogen gap.'
        ],
        afternoon: [
          'Avoid liquid foliar sprays to prevent waste from high afternoon winds.',
          'Double check drainage channels for any clogging anomalies.'
        ],
        evening: [
          'Inspect the lower canopy nodes for rust or blight symptom spots.',
          'Upload specimen photos if any yellowing or necrosis is visible.'
        ],
        tomorrow: [
          'No significant rainfall expected (20% chance). Continue planned drip irrigation.',
          'Prepare potash composting beds for secondary application block.'
        ]
      },
      learningHistory: [
        {
          id: 'learn_1',
          taskId: 'task_old_1',
          taskTitle: 'Skip evening flood-irrigation before light rain',
          outcome: 'Rainfall registered at 4.2mm. Skipping irrigation saved approximately 18,000 liters of water without moisture stress.',
          farmerFeedback: 'Soil remained perfectly damp. No pooling. Excellent forecast.',
          aiPredictionAccuracy: 95,
          updatedConfidence: 87,
          timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString()
        },
        {
          id: 'learn_2',
          taskId: 'task_old_2',
          taskTitle: 'Apply neem-oil spray on Cotton boll spots',
          outcome: 'Spore spread was successfully arrested. Active infection count reduced from 14% to 3% in treated rows.',
          farmerFeedback: 'Worked beautifully, avoided buying expensive chemical fungicide.',
          aiPredictionAccuracy: 92,
          updatedConfidence: 88,
          timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
        }
      ]
    };
  }

  public getState(): AIAgentState {
    return this.state;
  }

  /**
   * Refreshes agent conditions by executing the 10-step diagnostics.
   * Leverages Gemini if API key is active, otherwise triggers stateful heuristic engine.
   */
  public async refreshAgent(twin: FarmDigitalTwinSummary): Promise<AIAgentState> {
    this.state.agentStatus = 'Analyzing';
    this.saveState();

    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (apiKey && apiKey !== 'DUMMY_KEY_FOR_LOCAL_RUNNING') {
        await this.runGeminiDiagnostics(twin);
      } else {
        await this.runHeuristicDiagnostics(twin);
      }
      
      this.state.agentStatus = 'Monitoring';
      this.state.lastRefreshed = new Date().toISOString();
      this.saveState();
      return this.state;
    } catch (error) {
      console.error('[AI Agent Service] Failed to refresh agent with AI, falling back to heuristics:', error);
      await this.runHeuristicDiagnostics(twin);
      this.state.agentStatus = 'Monitoring';
      this.state.lastRefreshed = new Date().toISOString();
      this.saveState();
      return this.state;
    }
  }

  /**
   * AI-powered periodic evaluation (10-step checks with Gemini)
   */
  private async runGeminiDiagnostics(twin: FarmDigitalTwinSummary): Promise<void> {
    const prompt = `
You are the KrishiSaarthi Autonomous AI Farm Agent, engineered by Google DeepMind.
You are NOT a chatbot. You are an advanced autonomous monitoring agent that continuously evaluates registered farm conditions and plans proactive interventions.

Evaluate the following Farm Digital Twin against these 10 distinct, proactive checks:
1. Weather parameters check
2. Rainfall forecast check (precipitationChance: ${twin.weather.precipitationChance || 0}%)
3. Drought risk check (NDWI: ${twin.satellite.ndwi}, Groundwater: ${twin.water.groundwater}, droughtRisk: ${twin.risks.droughtRisk}%)
4. Flood/waterlogging risk check (floodRisk: ${twin.risks.floodRisk}%)
5. Heat stress check (Temperature: ${twin.weather.temp}°C, heatRisk: ${twin.risks.heatRisk}%)
6. Disease probability check (Humidity: ${twin.weather.humidity}%, diseaseRisk: ${twin.risks.diseaseRisk}%)
7. Irrigation requirements check (Water Stress: ${twin.water.waterStress}, groundwater: ${twin.water.groundwater}%)
8. Fertilizer needs check (Nitrogen: ${twin.soil.nitrogen} kg/ha, Phosphorus: ${twin.soil.phosphorus} kg/ha, Potassium: ${twin.soil.potassium} kg/ha)
9. Expert follow-up checks (Active disease cases, previous AAO review schedules)
10. Generate a highly detailed morning/afternoon/evening/tomorrow daily action plan.

=== FARM DIGITAL TWIN ===
Crop: ${twin.profile.crop} (${twin.profile.currentSeason} Season)
Location: ${twin.profile.village}, ${twin.profile.district}, ${twin.profile.state} (Lat: ${twin.profile.latitude}, Lng: ${twin.profile.longitude})
Area: ${twin.profile.area} Acres
Health Score: ${twin.profile.healthScore}/100, Risk Score: ${twin.profile.riskScore}/100

-- Sensor & Weather --
Current Temp: ${twin.weather.temp}°C, Humidity: ${twin.weather.humidity}%, Wind Speed: ${twin.weather.wind} km/h, Precipitation Chance: ${twin.weather.precipitationChance || 20}%

-- Satellite Remote Sensing --
NDVI: ${twin.satellite.ndvi} (Vegetation Density), NDWI: ${twin.satellite.ndwi} (Canopy Hydration), LST: ${twin.satellite.lst}°C

-- Soil Physicochemical Analysis --
Type: ${twin.soil.soilType}
Nitrogen (N): ${twin.soil.nitrogen} kg/ha (Optimal > 220), Phosphorus (P): ${twin.soil.phosphorus} kg/ha (Optimal > 40), Potassium (K): ${twin.soil.potassium} kg/ha (Optimal > 200)
pH: ${twin.soil.pH} (Optimal 6.5-7.5), Organic Carbon: ${twin.soil.organicCarbon}%

-- Water Resource Index --
Groundwater Status: ${twin.water.groundwater}/100, Water Stress Level: ${twin.water.waterStress}

-- Multi-Peril Calculated Risks (0-100) --
Heat Risk: ${twin.risks.heatRisk}, Flood Risk: ${twin.risks.floodRisk}, Drought Risk: ${twin.risks.droughtRisk}, Pest Risk: ${twin.risks.pestRisk}, Disease Risk: ${twin.risks.diseaseRisk}

=======================

Generate output strictly conforming to the following JSON structure. All fields are required.
You must return 3 to 5 highly specific tasks and 1 to 3 active alerts based on the diagnostics. 

{
  "confidenceScore": 85, // Current calculated agent confidence index (0-100)
  "reasoning": {
    "weather": "Detailed concise analysis of weather risks...",
    "soil": "Detailed concise analysis of soil deficits...",
    "satellite": "Detailed concise analysis of NDVI/NDWI sensors...",
    "cropStage": "Detailed concise analysis of crop development stage needs...",
    "historicalMemory": "Analysis comparing current conditions with previous crop blast/rust/wilt memory log..."
  },
  "alerts": [
    {
      "title": "Alert Title",
      "description": "Risk description...",
      "type": "Rain expected" | "Dry spell" | "Heat wave" | "Frost risk" | "High wind" | "Disease risk" | "Irrigation overdue" | "Expert follow-up due",
      "priority": "Critical" | "High" | "Medium" | "Low"
    }
  ],
  "tasks": [
    {
      "title": "Task title (e.g. Apply organic urea)",
      "description": "Highly precise location-specific description of the task...",
      "priority": "Critical" | "High" | "Medium" | "Low",
      "dueTime": "09:30 AM",
      "category": "Irrigation" | "Fertilizer" | "Crop inspection" | "Image upload" | "Expert visit" | "Harvest",
      "createdBy": "AI"
    }
  ],
  "dailyPlan": {
    "morning": [
      "Task to complete in the morning..."
    ],
    "afternoon": [
      "Task to complete in the afternoon..."
    ],
    "evening": [
      "Task to complete in the evening..."
    ],
    "tomorrow": [
      "Task expected for tomorrow..."
    ]
  }
}
`;

    const response = await generateContentWithRetryAndFallback(this.aiClient!, {
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          required: ['confidenceScore', 'reasoning', 'alerts', 'tasks', 'dailyPlan'],
          properties: {
            confidenceScore: { type: Type.INTEGER },
            reasoning: {
              type: Type.OBJECT,
              required: ['weather', 'soil', 'satellite', 'cropStage', 'historicalMemory'],
              properties: {
                weather: { type: Type.STRING },
                soil: { type: Type.STRING },
                satellite: { type: Type.STRING },
                cropStage: { type: Type.STRING },
                historicalMemory: { type: Type.STRING }
              }
            },
            alerts: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ['title', 'description', 'type', 'priority'],
                properties: {
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  type: { type: Type.STRING },
                  priority: { type: Type.STRING }
                }
              }
            },
            tasks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ['title', 'description', 'priority', 'dueTime', 'category', 'createdBy'],
                properties: {
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  priority: { type: Type.STRING },
                  dueTime: { type: Type.STRING },
                  category: { type: Type.STRING },
                  createdBy: { type: Type.STRING }
                }
              }
            },
            dailyPlan: {
              type: Type.OBJECT,
              required: ['morning', 'afternoon', 'evening', 'tomorrow'],
              properties: {
                morning: { type: Type.ARRAY, items: { type: Type.STRING } },
                afternoon: { type: Type.ARRAY, items: { type: Type.STRING } },
                evening: { type: Type.ARRAY, items: { type: Type.STRING } },
                tomorrow: { type: Type.ARRAY, items: { type: Type.STRING } }
              }
            }
          }
        }
      }
    });

    const dataText = response.text || '{}';
    const parsed = safeJsonParse(dataText);

    // Merge existing user-created or expert tasks that are pending
    const existingUserTasks = this.state.tasks.filter(t => t.createdBy !== 'AI' && t.status === 'Pending');

    // Create fresh task array mapping random IDs
    const aiTasks: AIAgentTask[] = parsed.tasks.map((t: any, index: number) => ({
      id: `task_ai_${Date.now()}_${index}`,
      title: t.title,
      description: t.description,
      priority: t.priority,
      dueTime: t.dueTime,
      status: 'Pending',
      createdBy: 'AI',
      category: t.category
    }));

    // Fresh alerts with generated timestamps
    const aiAlerts: AlertItem[] = parsed.alerts.map((a: any, index: number) => ({
      id: `alert_ai_${Date.now()}_${index}`,
      title: a.title,
      description: a.description,
      type: a.type,
      priority: a.priority,
      timestamp: new Date().toISOString(),
      active: true
    }));

    this.state.aiConfidenceScore = parsed.confidenceScore;
    this.state.reasoning = parsed.reasoning;
    this.state.alerts = aiAlerts;
    this.state.tasks = [...aiTasks, ...existingUserTasks];
    this.state.dailyPlan = {
      id: `plan_${Date.now()}`,
      date: new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
      ...parsed.dailyPlan
    };

    // Perform Expert Escalation checks on generated items
    this.evaluateExpertEscalation(twin);
  }

  /**
   * Stateful, offline-first agricultural rule engine (Heuristics fallback)
   */
  private async runHeuristicDiagnostics(twin: FarmDigitalTwinSummary): Promise<void> {
    const tasks: AIAgentTask[] = [];
    const alerts: AlertItem[] = [];
    const reasoning: RecommendationReason = {
      weather: `Temperature is ${twin.weather.temp}°C. Relative humidity is ${twin.weather.humidity}%. Winds are ${twin.weather.wind} km/h. Precipitation chance is ${twin.weather.precipitationChance || 20}%.`,
      soil: `Soil Type: ${twin.soil.soilType}. Soil pH is ${twin.soil.pH}. Nitrogen levels are ${twin.soil.nitrogen} kg/ha (deficit of ${Math.max(0, 220 - twin.soil.nitrogen)} kg/ha). Phosphorus is ${twin.soil.phosphorus} kg/ha. Potash is ${twin.soil.potassium} kg/ha.`,
      satellite: `Sentinel NDVI crop vegetative density sits at ${twin.satellite.ndvi}. NDWI canopy water index registered at ${twin.satellite.ndwi}. Land surface temp is ${twin.satellite.lst}°C.`,
      cropStage: `${twin.profile.crop} is in early-to-mid vegetative development stage under active ${twin.profile.currentSeason} season. Needs strict weed suppression and nitrogen stabilization.`,
      historicalMemory: `Database historical logs suggest microclimate humidity of ${twin.weather.humidity}% accelerates blight infection vector propagation on alternate host leaves nearby.`
    };

    let confidenceScore = 80;

    // Evaluate 10-step Heuristics
    // 1 & 2 & 5. Weather / Rain / Heat Stress
    if (twin.weather.temp > 33) {
      alerts.push({
        id: `alert_heat_${Date.now()}`,
        title: 'High Thermal Exposure Detected',
        description: `Ambient temperature at ${twin.weather.temp}°C. Leaf transpiration demands immediate hydration optimization.`,
        type: 'Heat wave',
        priority: 'High',
        timestamp: new Date().toISOString(),
        active: true
      });
      tasks.push({
        id: `task_heat_${Date.now()}`,
        title: 'Optimize evening drip irrigation interval',
        description: 'Compress hydration cycles to minimize water transpiration loss from overhead soil.',
        priority: 'High',
        dueTime: '05:30 PM',
        status: 'Pending',
        createdBy: 'AI',
        category: 'Irrigation'
      });
      confidenceScore -= 3;
    }

    if ((twin.weather.precipitationChance || 0) > 60) {
      alerts.push({
        id: `alert_rain_${Date.now()}`,
        title: 'Runoff Warning - Impending Showers',
        description: `Precipitation probability registered at ${twin.weather.precipitationChance}%. Soil waterlogging hazard is elevated.`,
        type: 'Rain expected',
        priority: 'High',
        timestamp: new Date().toISOString(),
        active: true
      });
      tasks.push({
        id: `task_rain_${Date.now()}`,
        title: 'Clear drainage channel blockages',
        description: 'Ensure field bypass outlets are completely unblocked to prevent surface soil water saturation.',
        priority: 'Critical',
        dueTime: '08:00 AM',
        status: 'Pending',
        createdBy: 'AI',
        category: 'Irrigation'
      });
    }

    // 3 & 4. Drought / Flood Risk
    if (twin.risks.droughtRisk > 45 || twin.satellite.ndwi < 0.3) {
      alerts.push({
        id: `alert_drought_${Date.now()}`,
        title: 'Severe Root-Zone Moisture Deficit',
        description: `Canopy index NDWI is critical (${twin.satellite.ndwi}). Water stress level is ${twin.water.waterStress}. Drought risk: ${twin.risks.droughtRisk}%.`,
        type: 'Dry spell',
        priority: 'Critical',
        timestamp: new Date().toISOString(),
        active: true
      });
      tasks.push({
        id: `task_drought_${Date.now()}`,
        title: 'Deliver organic mulch root covers',
        description: 'Apply high-carbon agricultural leaf compost across plant root collars to trap moisture.',
        priority: 'Critical',
        dueTime: '09:00 AM',
        status: 'Pending',
        createdBy: 'AI',
        category: 'Crop inspection'
      });
      confidenceScore -= 5;
    }

    // 6. Disease Probability check
    if (twin.risks.diseaseRisk > 40 || twin.weather.humidity > 75) {
      alerts.push({
        id: `alert_disease_${Date.now()}`,
        title: 'High Pathogen Spore Ingress Danger',
        description: `High microclimate humidity (${twin.weather.humidity}%) matches conditions for fungal blast transmission.`,
        type: 'Disease risk',
        priority: 'High',
        timestamp: new Date().toISOString(),
        active: true
      });
      tasks.push({
        id: `task_disease_${Date.now()}`,
        title: 'Perform diagnostic foliar scan',
        description: 'Take high-resolution smartphone photographs of the lower crop leaves to run blight diagnostics.',
        priority: 'High',
        dueTime: '11:00 AM',
        status: 'Pending',
        createdBy: 'AI',
        category: 'Image upload'
      });
    }

    // 7. Irrigation requirements check
    if (twin.water.waterStress === 'HIGH' || twin.water.waterStress === 'MEDIUM') {
      tasks.push({
        id: `task_irr_${Date.now()}`,
        title: 'Run pressurized drip flushing sequence',
        description: 'Flush Cotton drip piping lines at 1.5 bar to clear carbonate scale and verify consistent moisture flow.',
        priority: 'Medium',
        dueTime: '04:00 PM',
        status: 'Pending',
        createdBy: 'AI',
        category: 'Irrigation'
      });
    }

    // 8. Fertilizer needs check
    if (twin.soil.nitrogen < 190) {
      tasks.push({
        id: `task_fert_${Date.now()}`,
        title: 'Top-dress organic nitrogenous compost',
        description: `Nitrogen level is ${twin.soil.nitrogen} kg/ha (deficient). Top-dress with 45kg organic neem-coated nitrogenous compost.`,
        priority: 'High',
        dueTime: '07:30 AM',
        status: 'Pending',
        createdBy: 'AI',
        category: 'Fertilizer'
      });
    }

    // 9 & 10. Expert / Action Plan compilation
    const morningTasks = [
      `Run targeted drip line check on plot ${twin.profile.farmName}.`,
      tasks.find(t => t.priority === 'Critical' || t.priority === 'High')?.title || 'Apply compost top-dressing.'
    ];

    const afternoonTasks = [
      twin.weather.wind > 12 ? 'Avoid liquid foliar spraying due to high wind drift forecast.' : 'Examine under-canopy leaf wetness.',
      'Log mechanical weed counts in block B1.'
    ];

    const eveningTasks = [
      'Record evening soil moisture dial readings.',
      'Clean field perimeter drainage channels.'
    ];

    const tomorrowTasks = [
      (twin.weather.precipitationChance || 0) > 50 ? 'Rain forecasted. Keep drip lines closed.' : 'Inject nitrogenous liquid fertilizer into drip feeder.',
      'Check AAO advisor referral ticket update.'
    ];

    const existingUserTasks = this.state.tasks.filter(t => t.createdBy !== 'AI' && t.status === 'Pending');

    this.state.aiConfidenceScore = Math.max(70, Math.min(98, confidenceScore));
    this.state.reasoning = reasoning;
    this.state.alerts = alerts.length > 0 ? alerts : this.state.alerts;
    this.state.tasks = [...tasks, ...existingUserTasks];
    this.state.dailyPlan = {
      id: `plan_${Date.now()}`,
      date: new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
      morning: morningTasks,
      afternoon: afternoonTasks,
      evening: eveningTasks,
      tomorrow: tomorrowTasks
    };

    this.evaluateExpertEscalation(twin);
  }

  /**
   * Expert Escalation evaluation: automatically creates an AAO Expert Case
   * if disease confidence is low, risk is critical, or multiple follow-up tasks fail.
   */
  private evaluateExpertEscalation(twin: FarmDigitalTwinSummary): void {
    const criticalRisk = twin.profile.riskScore > 50;
    const diseaseRisk = twin.risks.diseaseRisk > 45;

    if (criticalRisk && diseaseRisk) {
      console.log('[AI Agent Service] Expert Escalation criteria matched. Spawning automatic expert case...');
      
      const expertCases = cropHealthRepositoryInstance.getExpertCases();
      const alreadyEscalated = expertCases.some(c => c.diagnosisId === 'agent_escalated_case');

      if (!alreadyEscalated) {
        cropHealthRepositoryInstance.addDiagnosis({
          id: 'agent_escalated_case',
          timestamp: new Date().toISOString(),
          symptom: {
            textDescription: 'Autonomous Agent escalation: Multi-peril analysis indicates high disease probability and high cumulative farm risk.',
            photoUrl: 'https://images.unsplash.com/photo-1592417817098-8f3d6eb19675?auto=format&fit=crop&q=80&w=400',
            cropType: twin.profile.crop,
            symptomSeverity: 'HIGH'
          },
          diseaseName: 'Pending Agent Diagnostic Review',
          confidence: 65, // Low confidence triggers escalation
          severity: 'HIGH',
          possibleCauses: ['High leaf canopy wetness', 'Elevated soil moisture retention index'],
          immediateActions: ['Limit organic manure application', 'Schedule professional agricultural officer field scan'],
          preventiveActions: ['Apply localized bio-fungicides'],
          recommendedExpert: 'District Agronomist Smt. Kavitha Rao',
          followUpAfterDays: 3,
          confidenceReason: 'Autonomous sensor fusion predicts disease outbreak with 65% automatic confidence. Professional human diagnostics required.',
          needsExpertReview: true,
          expertCase: {
            id: `case_agent_${Date.now()}`,
            diagnosisId: 'agent_escalated_case',
            status: 'Pending',
            officerName: 'District Agronomist Smt. Kavitha Rao',
            assignedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          }
        });

        // Inject Expert Visit task to notify farmer
        this.state.tasks.unshift({
          id: `task_expert_esc_${Date.now()}`,
          title: 'Prepare field specimen for AAO expert visit',
          description: 'AAO Kavitha Rao scheduled an automated check for high disease probability. Please isolate a physical leaf specimen.',
          priority: 'High',
          dueTime: '11:00 AM',
          status: 'Pending',
          createdBy: 'Expert',
          category: 'Expert visit'
        });
      }
    }
  }

  /**
   * Update task status (Pending, Completed, Skipped, Overdue)
   */
  public updateTaskStatus(
    taskId: string,
    status: 'Pending' | 'Completed' | 'Skipped' | 'Overdue',
    feedback?: string,
    rating?: number
  ): AIAgentTask | null {
    const idx = this.state.tasks.findIndex(t => t.id === taskId);
    if (idx !== -1) {
      const task = this.state.tasks[idx];
      task.status = status;
      if (feedback) task.feedback = feedback;
      if (status === 'Completed') {
        task.completedTime = new Date().toISOString();
        
        // Trigger Learning Engine
        const accuracy = rating ? rating * 20 : 90; // mock accuracy based on feedback
        task.predictionAccuracy = accuracy;
        
        const change = (accuracy - 50) / 10; // positive or negative adjustment
        task.updatedConfidence = Math.max(50, Math.min(100, Math.round(this.state.aiConfidenceScore + change)));
        this.state.aiConfidenceScore = task.updatedConfidence;

        const record: LearningRecord = {
          id: `learn_${Date.now()}`,
          taskId: task.id,
          taskTitle: task.title,
          outcome: `Completed successfully. Priority: ${task.priority}. Accuracy rating: ${accuracy}%.`,
          farmerFeedback: feedback || 'Executed as advised by Saarthi agent.',
          aiPredictionAccuracy: accuracy,
          updatedConfidence: task.updatedConfidence,
          timestamp: new Date().toISOString()
        };

        this.state.learningHistory.unshift(record);
      }
      this.saveState();
      return task;
    }
    return null;
  }

  /**
   * Add manual custom task by farmer/expert
   */
  public addTask(task: Omit<AIAgentTask, 'id' | 'status'>): AIAgentTask {
    const newTask: AIAgentTask = {
      id: `task_manual_${Date.now()}`,
      status: 'Pending',
      ...task
    };
    this.state.tasks.unshift(newTask);
    this.saveState();
    return newTask;
  }

  /**
   * Clears completed historical elements to free space/reset
   */
  public clearAll(): void {
    this.seedInitialState();
    this.saveState();
  }
}

export const aiAgentServiceInstance = new AIAgentService();
export default aiAgentServiceInstance;
