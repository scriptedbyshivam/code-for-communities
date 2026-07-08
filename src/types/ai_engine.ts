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
  weather: number;
  satellite: number;
  soil: number;
  water: number;
  history: number;
}

export interface DecisionObject {
  id: string;
  type: DecisionType;
  recommendation: string;
  reason: string;
  confidence: number;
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
  aiSelfConfidence: number;
}
