export type UserRole = 'farmer' | 'officer' | 'expert' | 'district_admin' | 'super_admin';

export interface UserPermission {
  canReadOwnFarm: boolean;
  canReadOwnDisease: boolean;
  canReadOwnRecommendations: boolean;
  canViewOtherFarmers: boolean;
  canDeleteReports: boolean;
  canAccessOfficerDashboard: boolean;
  canViewAssignedFarmers: boolean;
  canViewAssignedVillages: boolean;
  canReviewCases: boolean;
  canUploadAdvice: boolean;
  canViewEntireDistrict: boolean;
  canAssignOfficers: boolean;
  canGenerateReports: boolean;
  canModifySuperAdmin: boolean;
  canManageSystem: boolean;
}

export interface UserModel {
  uid: string;
  fullName: string;
  phone: string;
  email: string;
  language: string;
  photo: string;
  gender: string;
  dateOfBirth: string;
  state: string;
  district: string;
  village: string;
  pincode: string;
  aadhaar?: string;
  role: UserRole;
  status: 'active' | 'inactive';
  permissions: UserPermission;
  createdAt: string;
  updatedAt: string;
  lastLogin: string;
  deviceToken: string;
  profileCompleted: boolean;
}

export interface FarmModel {
  farmId: string;
  ownerId: string;
  farmName: string;
  farmArea: string; // in acres
  soilType: string;
  waterSource: string;
  latitude: number;
  longitude: number;
  crop: string;
  cropSeason: string;
  irrigationMethod: string;
  groundwaterDepth: string;
  createdAt: string;
  updatedAt: string;
}

export interface OfficerProfileModel {
  uid: string;
  badgeNumber: string;
  assignedDistrict: string;
  assignedVillages: string[];
  department: string;
  rank: string;
  activeCasesCount: number;
}

export interface ExpertProfileModel {
  uid: string;
  specialization: string;
  degree: string;
  yearsExperience: number;
  consultationCount: number;
  rating: number;
}

export interface DistrictAdminProfileModel {
  uid: string;
  jurisdiction: string;
  officeAddress: string;
  managedOfficersCount: number;
  managedExpertsCount: number;
}

export interface NotificationModel {
  id: string;
  userId: string;
  role: UserRole;
  title: string;
  message: string;
  type: 'weather' | 'disease' | 'ai' | 'pending_case' | 'alert' | 'new_diagnosis' | 'system_alert';
  read: boolean;
  createdAt: string;
}

export interface DiseaseCaseModel {
  id: string;
  farmerId: string;
  farmerName: string;
  cropName: string;
  symptoms: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  imageUrl: string;
  status: 'pending_expert' | 'under_review' | 'resolved';
  prediction: string;
  expertId?: string;
  expertName?: string;
  expertAdvice?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogModel {
  id: string;
  userId: string;
  userEmail: string;
  userRole: UserRole;
  action: string;
  details: string;
  ipAddress: string;
  timestamp: string;
}

export interface SystemMetricsModel {
  activeUsers: number;
  apiRequests: number;
  diseaseDetections: number;
  activeAlerts: number;
  firebaseStatus: 'healthy' | 'warning' | 'error';
  aiLatency: string;
}

export interface LanguageModel {
  code: string;
  name: string;
  nativeName: string;
}

export const SUPPORTED_LANGUAGES: LanguageModel[] = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ' },
];
