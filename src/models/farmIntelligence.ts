export interface LatLng {
  lat: number;
  lng: number;
}

export interface FarmProfile {
  farmId: string;
  ownerId: string;
  latitude: number;
  longitude: number;
  polygonBoundary: LatLng[];
  area: number; // in acres
  village: string;
  district: string;
  state: string;
  elevation: number; // in meters
  slope: number; // in degrees
  soilType: string;
  waterSource: string;
  crop: string;
  currentSeason: string;
  groundWaterDepth: string;
  lastRain: string;
  ndvi: number;
  moisture: number;
  temperature: number;
  humidity: number;
  wind: number;
  cloudCover: number;
  healthScore: number; // 0-100
  riskScore: number; // 0-100
  updatedTime: string;
}

export interface SatelliteCache {
  farmId: string;
  ndvi: number; // Normalized Difference Vegetation Index (-1 to 1)
  ndwi: number; // Normalized Difference Water Index (-1 to 1)
  vegetationIndex: number; // EVI or similar (0 to 1)
  lst: number; // Land Surface Temperature in Celsius
  greenCover: number; // Percentage (0-100)
  updatedTime: string;
}

export interface WeatherCache {
  farmId: string;
  temp: number;
  humidity: number;
  wind: number;
  pressure: number;
  uvIndex: number;
  heatIndex: number;
  hourlyForecast: { time: string; temp: number; icon: string; condition: string }[];
  dailyForecast: { date: string; tempMax: number; tempMin: number; condition: string; rainProb: number }[];
  updatedTime: string;
}

export interface SoilAnalysis {
  farmId: string;
  soilType: string;
  organicCarbon: number; // percentage
  nitrogen: number; // mg/kg
  phosphorus: number; // mg/kg
  potassium: number; // mg/kg
  pH: number; // 0-14
  salinity: number; // dS/m
  texture: string; // e.g. "Sandy Loam", "Clayey"
  waterHoldingCapacity: number; // percentage
  drainage: string; // e.g. "Good", "Poor"
  updatedTime: string;
}

export interface WaterAnalysis {
  farmId: string;
  sourceType: string; // e.g. "Borewell", "Canal", "Rainfed"
  groundwater: number; // availability level (0-100)
  canal: number; // availability level (0-100)
  river: number; // availability level (0-100)
  lake: number; // availability level (0-100)
  borewell: number; // availability level (0-100)
  waterStress: string; // "Low", "Moderate", "High"
  waterAvailability: number; // overall availability percentage (0-100)
  updatedTime: string;
}

export interface RiskAnalysis {
  farmId: string;
  heatRisk: number; // 0-100
  floodRisk: number; // 0-100
  droughtRisk: number; // 0-100
  pestRisk: number; // 0-100
  diseaseRisk: number; // 0-100
  waterRisk: number; // 0-100
  stormRisk: number; // 0-100
  warnings: string[];
  updatedTime: string;
}

export interface FarmAnalysis {
  farmId: string;
  lastUpdated: string;
  soilScore: number;
  waterScore: number;
  satelliteScore: number;
  weatherScore: number;
}

export interface FarmHealth {
  farmId: string;
  healthScore: number; // 0-100
  trend: number[]; // historic health scores
  recommendations: string[];
  lastCheck: string;
}

/**
 * The consolidated Digital Farm Twin representation.
 * Every future AI feature must consume this object to operate.
 */
export interface FarmDigitalTwin {
  farmId: string;
  profile: FarmProfile;
  satellite: SatelliteCache;
  weather: WeatherCache;
  soil: SoilAnalysis;
  water: WaterAnalysis;
  risks: RiskAnalysis;
  health: FarmHealth;
  analysisSummary: FarmAnalysis;
}
