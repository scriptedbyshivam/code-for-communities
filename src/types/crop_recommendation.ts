export interface CropScore {
  waterScore: number;       // out of 25
  soilScore: number;        // out of 20
  weatherScore: number;     // out of 20
  marketScore: number;      // out of 15
  riskScore: number;        // out of 10
  historyScore: number;     // out of 10
  totalScore: number;       // sum out of 100
}

export interface CropInsight {
  whyThisCrop: string;
  whyNotOtherCrops: string;
  contributions: {
    soil: number;         // percentage contribution to score (e.g. 20)
    weather: number;      // percentage contribution
    water: number;        // percentage contribution
    satellite: number;    // percentage contribution
    market: number;       // percentage contribution
  };
}

export interface CropRecommendation {
  cropName: string;
  score: number;
  profitEstimate: string;     // e.g. "₹85,000 - ₹1,20,000 / Acre"
  waterRequirement: string;   // e.g. "Medium (450-600 mm)"
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  reason: string;
  confidence: number;
  advantages: string[];
  disadvantages: string[];
  scores: CropScore;
  insight: CropInsight;
}

export interface CropRecommendationResponse {
  topRecommendations: CropRecommendation[];
  bestCrop: string;
  summaryReason: string;
  farmSuitabilityScore: number;
  generatedAt: string;
}

export interface CropComparison {
  crops: string[];
  metrics: {
    label: string;
    values: Record<string, string | number>;
  }[];
}

export interface RecommendationHistory {
  id: string;
  farmId: string;
  timestamp: string;
  inputCriteria: {
    soilType: string;
    pH: number;
    waterSource: string;
    season: 'Kharif' | 'Rabi' | 'Zaid';
    prevCrops: string[];
  };
  recommendation: CropRecommendationResponse;
}
