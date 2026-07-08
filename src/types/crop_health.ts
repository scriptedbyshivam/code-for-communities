export type SeverityType = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type ExpertCaseStatus = 'Pending' | 'Under Review' | 'Expert Assigned' | 'Advice Ready' | 'Closed';

export interface Symptom {
  textDescription: string;
  photoUrl?: string; // base64 or url
  voiceTranscribed?: string;
  detectedLanguage?: string;
  translatedText?: string;
  symptomSeverity?: SeverityType;
  cropType: string;
}

export interface ExpertCase {
  id: string;
  diagnosisId: string;
  status: ExpertCaseStatus;
  officerName?: string;
  assignedAt?: string;
  expertAdvice?: string;
  updatedAt: string;
}

export interface CropDiagnosis {
  id: string;
  timestamp: string;
  symptom: Symptom;
  
  // AI Response Fields
  diseaseName: string;
  confidence: number; // 0 to 100
  severity: SeverityType;
  possibleCauses: string[];
  immediateActions: string[];
  preventiveActions: string[];
  recommendedExpert: string;
  followUpAfterDays: number;
  confidenceReason: string;
  
  // Expert Escalation
  needsExpertReview: boolean;
  expertCase?: ExpertCase;
}

export interface FollowUpReminder {
  id: string;
  diagnosisId: string;
  cropType: string;
  diseaseName: string;
  reminderDate: string; // ISO String
  completed: boolean;
}
