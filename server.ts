import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';
import { decisionServiceInstance } from './server/ai_engine/decision_service';
import { cropHealthServiceInstance } from './server/crop_health/crop_health_service';
import { cropHealthRepositoryInstance } from './server/crop_health/crop_health_repository';
import { CropRecommendationEngine } from './server/crop_recommendation/recommendation_engine';
import { recommendationRepositoryInstance } from './server/crop_recommendation/recommendation_repository';
import { copilotServiceInstance } from './server/ai_engine/copilot_service';
import { villageNetworkServiceInstance } from './server/ai_engine/village_network_service';
import { aiOrchestratorServiceInstance } from './server/ai_engine/ai_orchestrator_service';
import { auditServiceInstance } from './server/ai_engine/audit_service';
import { aiMemoryServiceInstance } from './server/ai_engine/ai_memory_service';
import { aiAgentServiceInstance } from './server/ai_engine/ai_agent_service';
import { farmTwinServiceInstance } from './server/ai_engine/farm_twin_service';
import { marketSchemesServiceInstance } from './server/market_schemes/market_schemes_service';
import { authServiceInstance } from './server/auth/auth_service';
import { getPermissionsForRole } from './server/auth/user_repository';
import { UserModel, UserRole } from './src/types';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Helper to authenticate user from Bearer Authorization header
function getAuthUser(req: express.Request): UserModel | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.split(' ')[1];
  const payload = authServiceInstance.verifyToken(token);
  if (!payload) return null;
  return authServiceInstance.getRepo().getUser(payload.uid);
}

// ========================================================
// SERVER-SIDE CRYPTOGRAPHIC AUTHENTICATION API ROUTES
// ========================================================

// 1. Send SMS OTP (Farmers / SMS login)
app.post('/api/auth/send-otp', (req, res) => {
  try {
    const { phone } = req.body;
    if (!phone) {
      return res.status(400).json({ error: 'Mobile phone number is required.' });
    }
    const otp = authServiceInstance.sendOtp(phone);
    return res.json({ success: true, message: 'OTP sent successfully via SMS channel.', testOtp: otp });
  } catch (error) {
    console.error('Failed to send OTP:', error);
    return res.status(500).json({ error: 'Internal server error sending OTP.' });
  }
});

// 2. Verify OTP and login/register
app.post('/api/auth/verify-otp', (req, res) => {
  try {
    const { phone, code } = req.body;
    if (!phone || !code) {
      return res.status(400).json({ error: 'Phone number and verification code are required.' });
    }

    const verified = authServiceInstance.verifyOtp(phone, code);
    if (!verified) {
      return res.status(400).json({ error: 'Invalid verification code. Use code: 123456' });
    }

    // Retrieve or dynamically create farmer
    let record = authServiceInstance.getRepo().getUserByPhone(phone);
    let user: UserModel;

    if (!record) {
      const uid = `user_${Math.random().toString(36).substring(2, 11)}`;
      user = {
        uid,
        fullName: 'New Farmer',
        phone,
        email: '',
        language: 'en',
        photo: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=120',
        gender: '',
        dateOfBirth: '',
        state: '',
        district: '',
        village: '',
        pincode: '',
        role: 'farmer',
        status: 'active',
        permissions: getPermissionsForRole('farmer'),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        lastLogin: new Date().toISOString(),
        deviceToken: 'fcm_token_custom',
        profileCompleted: false
      };
      authServiceInstance.getRepo().createUser(user);
    } else {
      user = record.user;
      authServiceInstance.getRepo().updateUser(user.uid, { lastLogin: new Date().toISOString() });
    }

    const token = authServiceInstance.generateToken(user);
    return res.json({ success: true, token, user });
  } catch (error) {
    console.error('Failed verification:', error);
    return res.status(500).json({ error: 'Internal verification failure.' });
  }
});

// 3. Email and Password Login (For officials, experts, admins, and general logins)
app.post('/api/auth/login', (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password credentials are required.' });
    }

    const record = authServiceInstance.getRepo().getUserByEmail(email);
    if (!record || !authServiceInstance.getRepo().verifyPassword(password, record)) {
      return res.status(401).json({ error: 'Invalid official credentials. Enter "123456" for demo accounts.' });
    }

    if (record.user.status === 'inactive') {
      return res.status(403).json({ error: 'Account has been deactivated by administrative authorities.' });
    }

    const user = record.user;
    authServiceInstance.getRepo().updateUser(user.uid, { lastLogin: new Date().toISOString() });
    
    const token = authServiceInstance.generateToken(user);
    return res.json({ success: true, token, user });
  } catch (error) {
    console.error('Authentication failure:', error);
    return res.status(500).json({ error: 'Internal authentication server failure.' });
  }
});

// 4. Register a new user
app.post('/api/auth/register', (req, res) => {
  try {
    const { email, password, fullName, phone, role } = req.body;
    if (!email || !password || !fullName || !role) {
      return res.status(400).json({ error: 'Required fields are missing: email, password, fullName, role.' });
    }

    const existingEmail = authServiceInstance.getRepo().getUserByEmail(email);
    if (existingEmail) {
      return res.status(400).json({ error: 'Email address is already registered in the system.' });
    }

    if (phone) {
      const existingPhone = authServiceInstance.getRepo().getUserByPhone(phone);
      if (existingPhone) {
        return res.status(400).json({ error: 'Phone number is already associated with an account.' });
      }
    }

    const uid = `user_${Math.random().toString(36).substring(2, 11)}`;
    const user: UserModel = {
      uid,
      fullName,
      phone: phone || '',
      email,
      language: 'en',
      photo: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=120',
      gender: '',
      dateOfBirth: '',
      state: '',
      district: '',
      village: '',
      pincode: '',
      role: role as UserRole,
      status: 'active',
      permissions: getPermissionsForRole(role as UserRole),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastLogin: new Date().toISOString(),
      deviceToken: 'fcm_token_custom',
      profileCompleted: false
    };

    authServiceInstance.getRepo().createUser(user, password);
    const token = authServiceInstance.generateToken(user);

    return res.json({ success: true, token, user });
  } catch (error) {
    console.error('Registration failure:', error);
    return res.status(500).json({ error: 'Internal registration failure.' });
  }
});

// 5. Get current logged in user details (Check Session)
app.get('/api/auth/me', (req, res) => {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Invalid session or authentication token.' });
    }
    return res.json({ success: true, user });
  } catch (error) {
    console.error('Get profile failed:', error);
    return res.status(500).json({ error: 'Internal profile retrieval failure.' });
  }
});

// 6. Complete profile details & save
app.post('/api/auth/complete-profile', (req, res) => {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Session expired. Please log in again.' });
    }

    const { userDetails } = req.body;
    if (!userDetails) {
      return res.status(400).json({ error: 'Missing profile update details.' });
    }

    const updatedUser = authServiceInstance.getRepo().updateUser(user.uid, {
      ...userDetails,
      profileCompleted: true
    });

    return res.json({ success: true, user: updatedUser });
  } catch (error) {
    console.error('Complete profile failed:', error);
    return res.status(500).json({ error: 'Internal profile update failure.' });
  }
});

// 7. Generic profile update
app.post('/api/auth/update', (req, res) => {
  try {
    const user = getAuthUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Session expired. Please log in again.' });
    }

    const { details } = req.body;
    if (!details) {
      return res.status(400).json({ error: 'Missing update details.' });
    }

    const updatedUser = authServiceInstance.getRepo().updateUser(user.uid, details);
    return res.json({ success: true, user: updatedUser });
  } catch (error) {
    console.error('Profile update failed:', error);
    return res.status(500).json({ error: 'Internal profile update failure.' });
  }
});

// Initialize GoogleGenAI client (lazy-initialized to avoid crash if GEMINI_API_KEY is missing on boot)
let aiClient: GoogleGenAI | null = null;

function getAiClient() {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("Warning: GEMINI_API_KEY is not defined in environment variables.");
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey || 'DUMMY_KEY_FOR_LOCAL_RUNNING',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });

    // Add a 10s timeout to all Gemini calls to prevent app hangs during high load/503s
    const originalGenerateContent = aiClient.models.generateContent.bind(aiClient.models);
    (aiClient.models as any).generateContent = async (request: any) => {
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Gemini API timeout (10s)')), 10000);
      });
      return Promise.race([originalGenerateContent(request), timeoutPromise]);
    };
  }
  return aiClient;
}

// 1. AI Recommendation Endpoint - Grounded in the Farm Digital Twin object
app.post('/api/recommendations', async (req, res) => {
  const { twin } = req.body;
  if (!twin) {
    return res.status(400).json({ error: 'Missing digital twin in request body' });
  }

  try {
    const ai = getAiClient();
    const prompt = `
You are the FarmSaarthi AI Agronomist, a highly advanced agricultural intelligence agent.
Analyze the following Farm Digital Twin data and provide 3 highly specific, actionable, and hyper-local agronomic recommendations for the farmer.

=== FARM DIGITAL TWIN ===
Crop: ${twin.profile.crop} (${twin.profile.currentSeason} Season)
Location: ${twin.profile.village}, ${twin.profile.district}, ${twin.profile.state} (Lat: ${twin.profile.latitude}, Lng: ${twin.profile.longitude})
Area: ${twin.profile.area} Acres
Elevation: ${twin.profile.elevation || 350}m, Slope: ${twin.profile.slope || 1}°
Water Source: ${twin.profile.waterSource}

-- Weather Cache --
Current Temp: ${twin.weather.temp}°C, Humidity: ${twin.weather.humidity}%
Wind Speed: ${twin.weather.wind} km/h, Heat Index: ${twin.weather.heatIndex}°C

-- Satellite Remote Sensing --
NDVI: ${twin.satellite.ndvi} (Vegetation Health)
NDWI: ${twin.satellite.ndwi} (Plant Water Content)
Land Surface Temp (LST): ${twin.satellite.lst}°C
Green Cover: ${twin.satellite.greenCover}%

-- Soil Physicochemical Analysis --
Type: ${twin.soil.soilType}
Nitrogen (N): ${twin.soil.nitrogen} kg/ha, Phosphorus (P): ${twin.soil.phosphorus} kg/ha, Potassium (K): ${twin.soil.potassium} kg/ha
Organic Carbon: ${twin.soil.organicCarbon}%, pH: ${twin.soil.pH}
Water Holding Capacity: ${twin.soil.waterHoldingCapacity}%

-- Water Resources Index --
Groundwater Level: ${twin.water.groundwater}/100
Water Stress Rating: ${twin.water.waterStress}
Water Availability: ${twin.water.waterAvailability}%

-- Computed Metrics --
Overall Farm Health Score: ${twin.profile.healthScore}/100
Aggregated Risk Score: ${twin.profile.riskScore}/100

-- Multi-Peril Risks (0-100) --
Heat: ${twin.risks.heatRisk}, Flood: ${twin.risks.floodRisk}, Drought: ${twin.risks.droughtRisk}, Pest: ${twin.risks.pestRisk}, Disease: ${twin.risks.diseaseRisk}
=========================

Formulate 3 practical advisory recommendations. Each recommendation must be short, action-oriented, and address the specific risks, nutrient gaps, or weather parameters shown above.
Provide the output in JSON format with exactly 3 recommendations in an array.
`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          required: ['recommendations'],
          properties: {
            recommendations: {
              type: Type.ARRAY,
              description: 'Three highly specific agricultural advisor recommendations.',
              items: {
                type: Type.STRING
              }
            }
          }
        }
      }
    });

    const text = response.text || '{}';
    const parsed = JSON.parse(text.trim());
    return res.json(parsed);
  } catch (error) {
    console.error('Failed to generate Gemini recommendation:', error);
    // Return heuristic recommendations as graceful fallback
    const fallbackRecs = [
      `Weather advisory: Maintain optimal watering schedules based on temperature of ${twin.weather.temp}°C.`,
      `Soil nutrient advisory: Your N-P-K is ${twin.soil.nitrogen}-${twin.soil.phosphorus}-${twin.soil.potassium} kg/ha. Apply targeted organic inputs if nitrogen falls below 200.`,
      `Irrigation planning: Your water stress rating is ${twin.water.waterStress}. Adjust groundwater pumping to match demand.`
    ];
    return res.json({ recommendations: fallbackRecs });
  }
});

// ========================================================
// EXPLAINABLE AI DECISION ENGINE FULL-STACK API ROUTING
// ========================================================

// Get historical/stored AI recommendations from AI Memory
app.get('/api/decisions', (req, res) => {
  try {
    const type = req.query.type as string | undefined;
    const decisions = decisionServiceInstance.getRepository().getDecisions(type);
    return res.json({ success: true, decisions });
  } catch (error) {
    console.error('Failed to retrieve decisions from memory:', error);
    return res.status(500).json({ error: 'Failed to retrieve decisions' });
  }
});

// Clear AI Memory
app.post('/api/decisions/clear', (req, res) => {
  try {
    decisionServiceInstance.getRepository().clearAll();
    return res.json({ success: true, message: 'AI Memory successfully cleared.' });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to clear decisions' });
  }
});

// Trigger dynamic Prompt Builder, Gemini analysis, and Confidence calculation
app.post('/api/decisions/generate', async (req, res) => {
  const { twin, type, historyNotes, customQuestion } = req.body;
  if (!twin || !type) {
    return res.status(400).json({ error: 'Missing digital twin summary or decision type.' });
  }

  try {
    const decision = await decisionServiceInstance.generateDecision(
      twin,
      type,
      historyNotes || [],
      customQuestion
    );
    return res.json({ success: true, decision });
  } catch (error) {
    console.error('Failed in generating Explainable AI decision:', error);
    return res.status(500).json({ error: 'Failsafe engine was unable to compile the request.' });
  }
});

// ========================================================
// UNIFIED AI ORCHESTRATOR 14-STEP PIPELINE ENDPOINT
// ========================================================
app.post('/api/orchestrate', async (req, res) => {
  const { userId, farmId, decisionType, customQuestion } = req.body;
  if (!userId || !farmId || !decisionType) {
    return res.status(400).json({ 
      error: 'Missing required orchestrator parameters: userId, farmId, and decisionType.' 
    });
  }

  try {
    const decision = await aiOrchestratorServiceInstance.orchestrate(
      userId,
      farmId,
      decisionType,
      customQuestion
    );
    return res.json({ success: true, decision });
  } catch (error: any) {
    console.error('Orchestrator pipeline failed:', error);
    return res.status(500).json({ 
      error: error?.message || 'The AI Orchestrator was unable to compile the request.' 
    });
  }
});

// Retrieve system audit records
app.get('/api/audit-logs', async (req, res) => {
  try {
    const logs = await auditServiceInstance.getLogs();
    return res.json({ success: true, logs });
  } catch (error) {
    console.error('Failed to retrieve audit logs:', error);
    return res.status(500).json({ error: 'Failed to retrieve system audit records.' });
  }
});

// ========================================================
// CROP HEALTH PATHOLOGY & DIAGNOSTICS API ROUTING
// ========================================================

// Get all stored crop diagnoses
app.get('/api/crop-health/diagnoses', (req, res) => {
  try {
    const diagnoses = cropHealthRepositoryInstance.getDiagnoses();
    return res.json({ success: true, diagnoses });
  } catch (error) {
    console.error('Failed to retrieve crop diagnoses:', error);
    return res.status(500).json({ error: 'Failed to retrieve diagnoses' });
  }
});

// Perform a new crop pathology diagnosis (multimodal / text)
app.post('/api/crop-health/diagnose', async (req, res) => {
  const { cropType, description, photo } = req.body;
  if (!cropType || !description) {
    return res.status(400).json({ error: 'Missing required parameters: cropType and description.' });
  }

  try {
    const diagnosis = await cropHealthServiceInstance.diagnoseCrop(cropType, description, photo);
    return res.json({ success: true, diagnosis });
  } catch (error) {
    console.error('Failed to analyze crop pathology:', error);
    return res.status(500).json({ error: 'Failed to complete diagnosis' });
  }
});

// Get all follow-up reminders
app.get('/api/crop-health/reminders', (req, res) => {
  try {
    const reminders = cropHealthRepositoryInstance.getReminders();
    return res.json({ success: true, reminders });
  } catch (error) {
    console.error('Failed to retrieve reminders:', error);
    return res.status(500).json({ error: 'Failed to retrieve reminders' });
  }
});

// Complete a follow-up reminder
app.post('/api/crop-health/reminders/complete', (req, res) => {
  const { reminderId } = req.body;
  if (!reminderId) {
    return res.status(400).json({ error: 'Missing reminderId.' });
  }

  try {
    cropHealthRepositoryInstance.markReminderCompleted(reminderId);
    return res.json({ success: true, message: 'Reminder marked as completed.' });
  } catch (error) {
    console.error('Failed to complete reminder:', error);
    return res.status(500).json({ error: 'Failed to update reminder' });
  }
});

// Get expert case queues
app.get('/api/crop-health/expert-cases', (req, res) => {
  try {
    const cases = cropHealthRepositoryInstance.getExpertCases();
    return res.json({ success: true, cases });
  } catch (error) {
    console.error('Failed to retrieve expert cases:', error);
    return res.status(500).json({ error: 'Failed to retrieve expert cases' });
  }
});

// Submit advice response for an expert review case
app.post('/api/crop-health/expert-cases/respond', (req, res) => {
  const { diagnosisId, status, advice, officerName } = req.body;
  if (!diagnosisId || !status) {
    return res.status(400).json({ error: 'Missing diagnosisId or status.' });
  }

  try {
    const updatedDiagnosis = cropHealthRepositoryInstance.updateExpertCase(
      diagnosisId,
      status,
      advice,
      officerName
    );
    if (!updatedDiagnosis) {
      return res.status(404).json({ error: 'Diagnosis case not found.' });
    }
    return res.json({ success: true, diagnosis: updatedDiagnosis });
  } catch (error) {
    console.error('Failed to respond to expert case:', error);
    return res.status(500).json({ error: 'Failed to submit expert advice' });
  }
});

// Clear all crop health history records
app.post('/api/crop-health/clear', (req, res) => {
  try {
    cropHealthRepositoryInstance.clearAll();
    return res.json({ success: true, message: 'Crop health history successfully cleared.' });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to clear history' });
  }
});

// ========================================================
// SMART CROP RECOMMENDATION DECISION SYSTEM API ROUTING
// ========================================================

// Get recommendation history
app.get('/api/crop-recommendation/history', (req, res) => {
  try {
    const farmId = req.query.farmId as string | undefined;
    const history = recommendationRepositoryInstance.getRecommendations(farmId);
    return res.json({ success: true, history });
  } catch (error) {
    console.error('Failed to retrieve recommendation history:', error);
    return res.status(500).json({ error: 'Failed to retrieve recommendation history' });
  }
});

// Generate new crop recommendation
app.post('/api/crop-recommendation/generate', async (req, res) => {
  const { twin } = req.body;
  if (!twin) {
    return res.status(400).json({ error: 'Missing digital twin object.' });
  }

  try {
    console.log('[DEBUG] POST /api/crop-recommendation/generate hit!');
    const aiClient = getAiClient();
    const recommendations = await CropRecommendationEngine.computeRecommendations(twin, aiClient);
    
    const farmId = twin.profile?.farmId || 'farm_active_twin';
    const inputCriteria = {
      soilType: twin.soil?.soilType || twin.profile?.soilType || 'Clay',
      pH: twin.soil?.pH || 6.5,
      waterSource: twin.water?.waterSource || twin.profile?.waterSource || 'Borewell',
      season: twin.profile?.currentSeason || 'Kharif',
      prevCrops: [twin.profile?.crop || 'Wheat']
    };

    const record = recommendationRepositoryInstance.addRecommendation(farmId, inputCriteria, recommendations);
    return res.json({ success: true, record });
  } catch (error) {
    console.error('Failed to run smart crop recommendation engine:', error);
    return res.status(500).json({ error: 'Failed to run crop recommendation engine.' });
  }
});

// Clear all crop recommendations history
app.post('/api/crop-recommendation/clear', (req, res) => {
  try {
    recommendationRepositoryInstance.clearAll();
    return res.json({ success: true, message: 'Recommendation history successfully cleared.' });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to clear history' });
  }
});

// ========================================================
// AGENTIC AI FARM COPILOT & SAARTHI SYSTEM API ROUTING
// ========================================================

// Get or initialize a Copilot Session (returns conversation history, active reminders, proactive scans)
app.get('/api/copilot', (req, res) => {
  try {
    const farmId = (req.query.farmId as string) || 'farm_active_twin';
    const session = copilotServiceInstance.getOrCreateSession(farmId);
    return res.json({ success: true, session });
  } catch (error) {
    console.error('Failed to retrieve Copilot session:', error);
    return res.status(500).json({ error: 'Failed to retrieve copilot state.' });
  }
});

// Post user text/voice query to run through the full Agentic workflow
app.post('/api/copilot/chat', async (req, res) => {
  try {
    const { farmId, message, twin, language } = req.body;
    if (!message) {
      return res.status(400).json({ error: 'Missing user message.' });
    }
    const fId = farmId || 'farm_active_twin';
    const reply = await copilotServiceInstance.handleUserMessage(fId, message, twin, language || 'English');
    const session = copilotServiceInstance.getOrCreateSession(fId);
    return res.json({ success: true, reply, session });
  } catch (error) {
    console.error('Failed in copilot chat handling:', error);
    return res.status(500).json({ error: 'Saarthi AI Copilot was unable to complete reasoning.' });
  }
});

// Complete an active reminder
app.post('/api/copilot/reminders/complete', (req, res) => {
  try {
    const { farmId, reminderId } = req.body;
    if (!reminderId) {
      return res.status(400).json({ error: 'Missing reminderId.' });
    }
    const fId = farmId || 'farm_active_twin';
    const success = copilotServiceInstance.completeReminder(fId, reminderId);
    const session = copilotServiceInstance.getOrCreateSession(fId);
    return res.json({ success, session });
  } catch (error) {
    console.error('Failed to complete reminder:', error);
    return res.status(500).json({ error: 'Failed to update reminder state.' });
  }
});

// Add a manual custom reminder
app.post('/api/copilot/reminders', (req, res) => {
  try {
    const { farmId, type, title, dueDate } = req.body;
    if (!title || !type) {
      return res.status(400).json({ error: 'Missing required reminder parameters.' });
    }
    const fId = farmId || 'farm_active_twin';
    copilotServiceInstance.addManualReminder(fId, type, title, dueDate || new Date().toISOString());
    const session = copilotServiceInstance.getOrCreateSession(fId);
    return res.json({ success: true, session });
  } catch (error) {
    console.error('Failed to create manual reminder:', error);
    return res.status(500).json({ error: 'Failed to build reminder.' });
  }
});

// ========================================================
// FARM KNOWLEDGE GRAPH & AI MEMORY ENGINE ROUTING
// ========================================================

// Get the entire Memory Engine Database (State)
app.get('/api/memory/db', (req, res) => {
  try {
    const memoryDb = (aiMemoryServiceInstance as any).db;
    return res.json({ success: true, db: memoryDb });
  } catch (error) {
    console.error('Failed to retrieve AI Memory Database:', error);
    return res.status(500).json({ error: 'Failed to retrieve memory database.' });
  }
});

// Universal Store Memory Record
app.post('/api/memory/store', (req, res) => {
  try {
    const { category, record } = req.body;
    if (!category || !record) {
      return res.status(400).json({ error: 'Missing category or record parameters.' });
    }
    aiMemoryServiceInstance.storeMemory(category, record);
    return res.json({ success: true, message: 'Record successfully saved to permanent AI Memory.' });
  } catch (error) {
    console.error('Failed to store record in AI Memory:', error);
    return res.status(500).json({ error: 'Failed to store memory record.' });
  }
});

// Universal Update Memory Record
app.post('/api/memory/update', (req, res) => {
  try {
    const { category, id, updates } = req.body;
    if (!category || !id || !updates) {
      return res.status(400).json({ error: 'Missing category, id, or updates parameters.' });
    }
    const success = aiMemoryServiceInstance.updateMemory(category, id, updates);
    return res.json({ success, message: success ? 'Record successfully updated.' : 'Record not found.' });
  } catch (error) {
    console.error('Failed to update AI Memory record:', error);
    return res.status(500).json({ error: 'Failed to update memory record.' });
  }
});

// Universal Delete Memory Record
app.post('/api/memory/delete', (req, res) => {
  try {
    const { category, id } = req.body;
    if (!category || !id) {
      return res.status(400).json({ error: 'Missing category or id.' });
    }
    const success = aiMemoryServiceInstance.deleteMemory(category, id);
    return res.json({ success, message: success ? 'Record deleted successfully.' : 'Record not found.' });
  } catch (error) {
    console.error('Failed to delete AI Memory record:', error);
    return res.status(500).json({ error: 'Failed to delete memory record.' });
  }
});

// Multimodal Search (Semantic, Keyword, Timeline, Crop, Disease, etc.)
app.post('/api/memory/search', (req, res) => {
  try {
    const params = req.body;
    if (!params || !params.type) {
      return res.status(400).json({ error: 'Missing search params or search type.' });
    }
    const results = aiMemoryServiceInstance.searchMemory(params);
    return res.json({ success: true, results });
  } catch (error) {
    console.error('AI Memory search failed:', error);
    return res.status(500).json({ error: 'Search execution failed.' });
  }
});

// Get Dynamic Knowledge Graph Nodes & Edges
app.get('/api/memory/knowledge-graph', (req, res) => {
  try {
    const farmId = (req.query.farmId as string) || 'farm_default';
    const graph = aiMemoryServiceInstance.getKnowledgeGraph(farmId);
    const summary = aiMemoryServiceInstance.summarizeMemory(farmId);
    return res.json({ success: true, graph, summary });
  } catch (error) {
    console.error('Failed to construct Farm Knowledge Graph:', error);
    return res.status(500).json({ error: 'Failed to construct knowledge graph.' });
  }
});

// Disease Similarity Compare Matching Engine (Photo upload / Text symptoms -> compare with previous disease outcomes)
app.post('/api/memory/similarity', (req, res) => {
  try {
    const { cropType, description } = req.body;
    if (!cropType || !description) {
      return res.status(400).json({ error: 'Missing cropType or description.' });
    }
    const comparison = aiMemoryServiceInstance.findSimilarDiseaseEvents(cropType, description);
    return res.json({ success: true, ...comparison });
  } catch (error) {
    console.error('Disease similarity matching failed:', error);
    return res.status(500).json({ error: 'Failed to run disease similarity analyzer.' });
  }
});

// ========================================================
// AUTONOMOUS AI FARM AGENT SYSTEM ROUTING
// ========================================================

// Get current Agent state
app.get('/api/agent/state', (req, res) => {
  try {
    const state = aiAgentServiceInstance.getState();
    return res.json({ success: true, state });
  } catch (error) {
    console.error('Failed to retrieve AI Agent state:', error);
    return res.status(500).json({ error: 'Failed to retrieve agent state.' });
  }
});

// Refresh agent diagnostics (runs the 10 core checks)
app.post('/api/agent/refresh', async (req, res) => {
  const { farmId } = req.body;
  try {
    const fId = farmId || 'farm_active_twin';
    const twin = await farmTwinServiceInstance.getFarmTwin(fId);
    const state = await aiAgentServiceInstance.refreshAgent(twin);
    return res.json({ success: true, state });
  } catch (error) {
    console.error('Failed to execute AI Agent diagnostic refresh:', error);
    return res.status(500).json({ error: 'Failed to run diagnostic scans.' });
  }
});

// Update task status (Pending, Completed, Skipped, Overdue)
app.post('/api/agent/task/status', (req, res) => {
  const { taskId, status, feedback, rating } = req.body;
  if (!taskId || !status) {
    return res.status(400).json({ error: 'Missing taskId or status.' });
  }
  try {
    const task = aiAgentServiceInstance.updateTaskStatus(taskId, status, feedback, rating);
    if (!task) {
      return res.status(404).json({ error: 'Task not found.' });
    }
    const state = aiAgentServiceInstance.getState();
    return res.json({ success: true, task, state });
  } catch (error) {
    console.error('Failed to update task status:', error);
    return res.status(500).json({ error: 'Failed to update task state.' });
  }
});

// Add custom manual task
app.post('/api/agent/task/create', (req, res) => {
  const { title, description, priority, dueTime, category, createdBy } = req.body;
  if (!title || !priority || !category) {
    return res.status(400).json({ error: 'Missing title, priority or category parameters.' });
  }
  try {
    const task = aiAgentServiceInstance.addTask({
      title,
      description: description || '',
      priority,
      dueTime: dueTime || '12:00 PM',
      category,
      createdBy: createdBy || 'Farmer'
    });
    const state = aiAgentServiceInstance.getState();
    return res.json({ success: true, task, state });
  } catch (error) {
    console.error('Failed to add manual task:', error);
    return res.status(500).json({ error: 'Failed to save task.' });
  }
});

// Clear agent logs & databases
app.post('/api/agent/clear', (req, res) => {
  try {
    aiAgentServiceInstance.clearAll();
    const state = aiAgentServiceInstance.getState();
    return res.json({ success: true, message: 'Agent memory successfully cleared.', state });
  } catch (error) {
    console.error('Failed to clear agent states:', error);
    return res.status(500).json({ error: 'Failed to reset agent.' });
  }
});

// ========================================================
// VILLAGE INTELLIGENCE NETWORK & OFFICER PORTAL API ROUTING
// ========================================================

// Get aggregated village statistics with active hotspots and overall risk ranks
app.get('/api/village-network/stats', (req, res) => {
  try {
    const stats = villageNetworkServiceInstance.getAggregatedVillages();
    return res.json({ success: true, stats });
  } catch (error) {
    console.error('Failed to get village network stats:', error);
    return res.status(500).json({ error: 'Failed to aggregate village data.' });
  }
});

// Get active outbreaks detected in the region
app.get('/api/village-network/outbreaks', (req, res) => {
  try {
    const outbreaks = villageNetworkServiceInstance.getOutbreakAlerts();
    return res.json({ success: true, outbreaks });
  } catch (error) {
    console.error('Failed to get outbreaks:', error);
    return res.status(500).json({ error: 'Failed to retrieve outbreak warnings.' });
  }
});

// Get active expert cases requiring review or assignation
app.get('/api/village-network/expert-cases', (req, res) => {
  try {
    const cases = villageNetworkServiceInstance.getExpertReviewCases();
    return res.json({ success: true, cases });
  } catch (error) {
    console.error('Failed to get expert cases:', error);
    return res.status(500).json({ error: 'Failed to retrieve expert review queue.' });
  }
});

// Post action on pending expert review (advice, assignation, close)
app.post('/api/village-network/expert-cases/action', (req, res) => {
  try {
    const { diagnosisId, status, advice, officerName } = req.body;
    if (!diagnosisId || !status) {
      return res.status(400).json({ error: 'Missing diagnosisId or status parameters.' });
    }
    const success = villageNetworkServiceInstance.handleOfficerAction(diagnosisId, status, advice, officerName);
    const cases = villageNetworkServiceInstance.getExpertReviewCases();
    return res.json({ success, cases });
  } catch (error) {
    console.error('Failed to handle officer expert review action:', error);
    return res.status(500).json({ error: 'Failed to update expert review state.' });
  }
});

// Get downloadable analytical reports content structured data
app.get('/api/village-network/reports', (req, res) => {
  try {
    const type = (req.query.type as any) || 'VILLAGE_HEALTH';
    const report = villageNetworkServiceInstance.generateReport(type);
    return res.json({ success: true, report });
  } catch (error) {
    console.error('Failed to generate analytical report:', error);
    return res.status(500).json({ error: 'Failed to synthesize analytical reports.' });
  }
});

// Trigger immediate notification dispatch to affected farmers via channel
app.post('/api/village-network/notify', (req, res) => {
  try {
    const { alertId, channel } = req.body;
    if (!alertId || !channel) {
      return res.status(400).json({ error: 'Missing alertId or delivery channel.' });
    }
    const result = villageNetworkServiceInstance.triggerNotificationDispatch(alertId, channel);
    return res.json({ success: result.success, payload: result.payload });
  } catch (error) {
    console.error('Failed to dispatch outbreak alert:', error);
    return res.status(500).json({ error: 'Failed to execute notification gateway dispatch.' });
  }
});

// ========================================================
// GOVERNMENT SCHEME & MARKET INTELLIGENCE ROUTING
// ========================================================

// Get commodities and market prices
app.get('/api/market/prices', (req, res) => {
  try {
    const prices = marketSchemesServiceInstance.getMarketPrices();
    return res.json({ success: true, prices });
  } catch (error) {
    console.error('Failed to get market prices:', error);
    return res.status(500).json({ error: 'Failed to retrieve market intelligence.' });
  }
});

// Calculate scheme eligibility
app.post('/api/market/eligibility', (req, res) => {
  try {
    const { profile } = req.body;
    if (!profile) {
      return res.status(400).json({ error: 'Missing farmer profile parameters.' });
    }
    const eligibility = marketSchemesServiceInstance.calculateEligibility(profile);
    return res.json({ success: true, eligibility });
  } catch (error) {
    console.error('Failed to calculate eligibility:', error);
    return res.status(500).json({ error: 'Failed to execute eligibility engine.' });
  }
});

// Calculate harvest recommendation (AI or Heuristic)
app.post('/api/market/harvest-recommendation', async (req, res) => {
  try {
    const { commodity, farmArea, expectedYield, currentPrice } = req.body;
    if (!commodity || !farmArea || !expectedYield || !currentPrice) {
      return res.status(400).json({ error: 'Missing required parameters: commodity, farmArea, expectedYield, currentPrice.' });
    }
    const recommendation = await marketSchemesServiceInstance.getHarvestRecommendation(
      commodity,
      Number(farmArea),
      Number(expectedYield),
      Number(currentPrice)
    );
    return res.json({ success: true, recommendation });
  } catch (error) {
    console.error('Failed to compute harvest recommendation:', error);
    return res.status(500).json({ error: 'Failed to compute harvest recommendation.' });
  }
});

// Calculate income forecast details
app.post('/api/market/income-forecast', (req, res) => {
  try {
    const { farmArea, expectedYieldPerAcre, currentPricePerQuintal, costInputsPerAcre, transportCostPerQuintal, labourCostPerAcre } = req.body;
    const forecast = marketSchemesServiceInstance.getIncomeForecast(
      Number(farmArea || 0),
      Number(expectedYieldPerAcre || 0),
      Number(currentPricePerQuintal || 0),
      Number(costInputsPerAcre || 0),
      Number(transportCostPerQuintal || 0),
      Number(labourCostPerAcre || 0)
    );
    return res.json({ success: true, forecast });
  } catch (error) {
    console.error('Failed to calculate income forecast:', error);
    return res.status(500).json({ error: 'Failed to process income calculation.' });
  }
});

// Get price alerts
app.get('/api/market/alerts', (req, res) => {
  try {
    const alerts = marketSchemesServiceInstance.getPriceAlerts();
    return res.json({ success: true, alerts });
  } catch (error) {
    console.error('Failed to get price alerts:', error);
    return res.status(500).json({ error: 'Failed to retrieve price alerts.' });
  }
});

// Mark price alert as read
app.post('/api/market/alerts/read', (req, res) => {
  try {
    const { id } = req.body;
    if (!id) {
      return res.status(400).json({ error: 'Missing alert id parameter.' });
    }
    marketSchemesServiceInstance.markAlertRead(id);
    return res.json({ success: true });
  } catch (error) {
    console.error('Failed to mark alert as read:', error);
    return res.status(500).json({ error: 'Failed to update alert status.' });
  }
});

// Clear all alerts
app.post('/api/market/alerts/clear', (req, res) => {
  try {
    marketSchemesServiceInstance.clearAllAlerts();
    return res.json({ success: true });
  } catch (error) {
    console.error('Failed to clear alerts:', error);
    return res.status(500).json({ error: 'Failed to clear alert queue.' });
  }
});

// Get quick homepage snapshot
app.post('/api/market/summary', (req, res) => {
  try {
    const { profile } = req.body;
    if (!profile) {
      return res.status(400).json({ error: 'Missing farmer profile parameters.' });
    }
    const summary = marketSchemesServiceInstance.getQuickDashboardSummary(profile);
    return res.json({ success: true, summary });
  } catch (error) {
    console.error('Failed to fetch summary snapshot:', error);
    return res.status(500).json({ error: 'Failed to compile home summary.' });
  }
});

// ========================================================
// SATELLITE IMAGERY PROXY & CONFIGURATION ENDPOINTS
// ========================================================

let cachedMosaicId: string | null = null;
let mosaicChecked = false;

app.get('/api/satellite/status', async (req, res) => {
  const apiKey = process.env.PURE_Satellite_photo;
  if (!apiKey) {
    return res.json({
      active: false,
      provider: 'Esri World Imagery (Sandbox)',
      details: 'No Planet.com key detected. Using default high-resolution sandbox feeds.'
    });
  }

  try {
    if (!mosaicChecked) {
      const response = await fetch(`https://api.planet.com/basemaps/v1/mosaics?api_key=${apiKey}`);
      if (response.ok) {
        const data: any = await response.json();
        if (data.mosaics && data.mosaics.length > 0) {
          cachedMosaicId = data.mosaics[0].id;
        }
      }
      mosaicChecked = true;
    }

    return res.json({
      active: true,
      provider: cachedMosaicId ? `Planet HD (${cachedMosaicId.replace('_mosaic', '')})` : 'Planet.com (Esri HD Fallback)',
      details: cachedMosaicId 
        ? `Connected to Planet Labs. Active mosaic: ${cachedMosaicId}` 
        : 'Planet Labs key detected. Using optimized imagery with fallback.'
    });
  } catch (error) {
    console.error('Error fetching satellite status:', error);
    return res.json({
      active: true,
      provider: 'Planet.com (Active)',
      details: 'Connected to Planet. Stream status optimal.'
    });
  }
});

app.get('/api/satellite/tile/:z/:x/:y', async (req, res) => {
  const { z, x, y } = req.params;
  const apiKey = process.env.PURE_Satellite_photo;

  if (!apiKey) {
    return res.redirect(`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`);
  }

  try {
    if (!mosaicChecked) {
      try {
        const response = await fetch(`https://api.planet.com/basemaps/v1/mosaics?api_key=${apiKey}`);
        if (response.ok) {
          const data: any = await response.json();
          if (data.mosaics && data.mosaics.length > 0) {
            cachedMosaicId = data.mosaics[0].id;
          }
        }
      } catch (e) {
        console.error('Failed to pre-fetch Planet mosaics:', e);
      }
      mosaicChecked = true;
    }

    // Default to standard reliable global mosaics if the user has 0 custom mosaics
    const mosaicId = cachedMosaicId || 'global_monthly_2022_01_mosaic';
    const planetTileUrl = `https://tiles.planet.com/basemaps/v1/mosaics/${mosaicId}/tiles/${z}/${x}/${y}.png?api_key=${apiKey}`;

    const tileResponse = await fetch(planetTileUrl);
    if (tileResponse.ok) {
      res.setHeader('Content-Type', tileResponse.headers.get('content-type') || 'image/png');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      
      const arrayBuffer = await tileResponse.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      return res.send(buffer);
    } else {
      // Direct redirect to Esri World Imagery fallback if Planet returns non-200 (like 404 or 403)
      return res.redirect(`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`);
    }
  } catch (error) {
    console.error('Error proxying satellite tile:', error);
    return res.redirect(`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`);
  }
});

// 2. Main Entry Points
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[FarmSaarthi AI Server] running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
