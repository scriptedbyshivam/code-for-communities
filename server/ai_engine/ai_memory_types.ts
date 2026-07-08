import { SeverityType } from '../../src/types/crop_health';

export interface FarmerFact {
  uid: string;
  fullName: string;
  language: string;
  favoriteCrop: string;
  preferredIrrigation: string;
  preferredFertilizer: string;
  preferredExpert: string;
  previousQuestions: string[];
}

export interface ConversationMessage {
  id: string;
  sender: 'user' | 'assistant';
  timestamp: string;
  text: string;
}

export interface ConversationSession {
  sessionId: string;
  farmId: string;
  userId: string;
  messages: ConversationMessage[];
  lastUpdated: string;
}

export interface FarmHistoryLog {
  id: string;
  farmId: string;
  activity: string; // e.g. "Tilling", "Sowing", "Fertilizing", "Spraying", "Watering", "Harvesting"
  timestamp: string;
  notes: string;
  operator: string;
}

export interface CropHistoryRecord {
  id: string;
  farmId: string;
  cropName: string;
  variety?: string;
  season: string; // "Kharif" | "Rabi" | "Zaid"
  year: number;
  sowingDate: string;
  harvestDate?: string;
  status: 'Growing' | 'Harvested' | 'Failed';
  areaPlanted: number; // in acres
}

export interface WeatherHistoryLog {
  id: string;
  farmId: string;
  timestamp: string;
  temp: number;
  humidity: number;
  precipitation: number; // in mm
  uvIndex: number;
  conditions: string;
}

export interface SatelliteHistoryLog {
  id: string;
  farmId: string;
  timestamp: string;
  ndvi: number;
  ndwi: number;
  lst: number;
  greenCover: number;
}

export interface MedicineHistoryRecord {
  id: string;
  farmId: string;
  timestamp: string;
  diseaseName: string;
  cropName: string;
  symptoms: string;
  medicineName: string; // fungicide / pesticide / medicine used
  dosage: string;
  result: 'Effective' | 'Partial' | 'Ineffective';
  recoveryDays: number;
  notes?: string;
}

export interface YieldHistoryRecord {
  id: string;
  farmId: string;
  cropName: string;
  season: string;
  year: number;
  quantity: number; // in quintals or metric tons
  unit: string; // e.g. "Quintals", "Kg", "Tons"
  revenue: number; // in INR
  marketRatePerUnit: number;
  qualityGrade: 'A' | 'B' | 'C';
}

export interface NotificationHistoryLog {
  id: string;
  farmId: string;
  timestamp: string;
  type: 'heavy_rain' | 'heat_wave' | 'dry_spell' | 'disease_risk' | 'pest_alert' | 'system';
  title: string;
  description: string;
  severity: SeverityType;
  read: boolean;
}

export interface ExpertHistoryRecord {
  id: string;
  farmId: string;
  caseId: string;
  timestamp: string;
  expertName: string;
  role: string; // e.g. "Agronomist", "Pathologist"
  symptomsObserved: string;
  adviceGiven: string;
  recommendedMedicine?: string;
  followUpDate?: string;
  rating?: number; // 1-5
}

// Knowledge Graph Nodes & Edges Representation
export interface GraphNode {
  id: string;
  label: string; // e.g., the name/identifier of node
  type: 'Farmer' | 'Farm' | 'Season' | 'Crop' | 'Disease' | 'Medicine' | 'Result' | 'Yield';
  properties: Record<string, any>;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  relation: string; // e.g., "OWNS", "PLANTED_IN", "EXPERIENCED", "TREATED_WITH", "PRODUCED"
}

export interface FarmKnowledgeGraph {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

// Unified Memory Database interface
export interface AIMemoryDatabase {
  farmerFacts: Record<string, FarmerFact>; // Key: userId
  conversationMemory: Record<string, ConversationSession>; // Key: sessionId
  farmHistory: FarmHistoryLog[];
  cropHistory: CropHistoryRecord[];
  weatherHistory: WeatherHistoryLog[];
  satelliteHistory: SatelliteHistoryLog[];
  medicineHistory: MedicineHistoryRecord[];
  yieldHistory: YieldHistoryRecord[];
  notificationHistory: NotificationHistoryLog[];
  expertHistory: ExpertHistoryRecord[];
}
