export type DecisionType =
  | 'CROP_RECOMMENDATION'
  | 'IRRIGATION_DECISION'
  | 'FERTILIZER_DECISION'
  | 'DISEASE_RISK'
  | 'HARVEST_PREDICTION'
  | 'YIELD_PREDICTION'
  | 'WATER_SAVING_ADVICE'
  | 'GOVERNMENT_SCHEME_SUGGESTION';

export type DecisionPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface ExplainableAIContributions {
  weather: number;    // 0-100
  satellite: number;  // 0-100
  soil: number;       // 0-100
  water: number;      // 0-100
  history: number;    // 0-100
}

export interface DecisionObject {
  id: string;
  type: DecisionType;
  recommendation: string;
  reason: string;
  confidence: number; // Final unified confidence score (0-100) calculated by confidence engine
  evidence: string[];
  priority: DecisionPriority;
  risk: string;
  impact: string;
  alternatives: string[];
  generatedTime: string;

  // Explainable AI Attributes
  why: string;
  whyNot: string;
  evidenceUsed: string[];
  contributions: ExplainableAIContributions;
  aiSelfConfidence: number; // self reported confidence from model
}

// Mirroring the client-side digital twin so we can receive it on backend
export interface FarmDigitalTwinSummary {
  profile: {
    farmId: string;
    ownerId: string;
    farmName: string;
    area: number;
    soilType: string;
    waterSource: string;
    latitude: number;
    longitude: number;
    crop: string;
    currentSeason: string;
    healthScore: number;
    riskScore: number;
    village: string;
    district: string;
    state: string;
  };
  weather: {
    temp: number;
    humidity: number;
    wind: number;
    heatIndex: number;
    precipitationChance?: number;
  };
  satellite: {
    ndvi: number;
    ndwi: number;
    lst: number;
    greenCover: number;
  };
  soil: {
    soilType: string;
    nitrogen: number;
    phosphorus: number;
    potassium: number;
    organicCarbon: number;
    pH: number;
    waterHoldingCapacity: number;
  };
  water: {
    groundwater: number;
    waterStress: string;
    waterAvailability: number;
  };
  risks: {
    heatRisk: number;
    floodRisk: number;
    droughtRisk: number;
    pestRisk: number;
    diseaseRisk: number;
  };
}
