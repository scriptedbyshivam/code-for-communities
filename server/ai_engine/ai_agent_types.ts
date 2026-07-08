export interface AIAgentTask {
  id: string;
  title: string;
  description: string;
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  dueTime: string;
  status: 'Pending' | 'Completed' | 'Skipped' | 'Overdue';
  createdBy: 'AI' | 'Farmer' | 'Expert';
  category: 'Irrigation' | 'Fertilizer' | 'Crop inspection' | 'Image upload' | 'Expert visit' | 'Harvest';
  completedTime?: string;
  feedback?: string;
  predictionAccuracy?: number;
  updatedConfidence?: number;
}

export interface DailyActionPlan {
  id: string;
  date: string;
  morning: string[];
  afternoon: string[];
  evening: string[];
  tomorrow: string[];
}

export interface AlertItem {
  id: string;
  title: string;
  description: string;
  type: 'Rain expected' | 'Dry spell' | 'Heat wave' | 'Frost risk' | 'High wind' | 'Disease risk' | 'Irrigation overdue' | 'Expert follow-up due';
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  timestamp: string;
  active: boolean;
}

export interface RecommendationReason {
  weather: string;
  soil: string;
  satellite: string;
  cropStage: string;
  historicalMemory: string;
}

export interface LearningRecord {
  id: string;
  taskId: string;
  taskTitle: string;
  outcome: string;
  farmerFeedback: string;
  aiPredictionAccuracy: number; // 0-100
  updatedConfidence: number; // 0-100
  timestamp: string;
}

export interface AIAgentState {
  tasks: AIAgentTask[];
  alerts: AlertItem[];
  dailyPlan: DailyActionPlan | null;
  learningHistory: LearningRecord[];
  agentStatus: 'Monitoring' | 'Analyzing' | 'Idle' | 'Offline';
  refreshRateHours: number;
  lastRefreshed: string;
  aiConfidenceScore: number;
  reasoning: RecommendationReason | null;
}
