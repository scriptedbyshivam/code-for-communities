import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  query, 
  where,
  getDocFromServer
} from 'firebase/firestore';
import { 
  db, 
  isFirebaseConfigured, 
  handleFirestoreError, 
  OperationType 
} from '../lib/firebase';
import { 
  LatLng, 
  FarmProfile, 
  SatelliteCache, 
  WeatherCache, 
  SoilAnalysis, 
  WaterAnalysis, 
  RiskAnalysis, 
  FarmAnalysis, 
  FarmHealth, 
  FarmDigitalTwin 
} from '../models/farmIntelligence';

// Offline Sync Manager Queue Structure
interface SyncQueueItem {
  collection: string;
  id: string;
  data: any;
  timestamp: number;
}

const SYNC_QUEUE_KEY = 'agromind_sync_queue';

/**
 * Clean Architecture Repositories for AI Farm Intelligence Engine
 */

export class SyncManager {
  static getQueue(): SyncQueueItem[] {
    const data = localStorage.getItem(SYNC_QUEUE_KEY);
    return data ? JSON.parse(data) : [];
  }

  static enqueue(collection: string, id: string, data: any) {
    const queue = this.getQueue();
    // Remove if there's already a pending sync for this document to avoid duplicates
    const filtered = queue.filter(item => !(item.collection === collection && item.id === id));
    filtered.push({
      collection,
      id,
      data,
      timestamp: Date.now()
    });
    localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(filtered));
  }

  static clearQueue() {
    localStorage.removeItem(SYNC_QUEUE_KEY);
  }

  static async processSync(): Promise<number> {
    if (!isFirebaseConfigured) return 0;
    const queue = this.getQueue();
    if (queue.length === 0) return 0;

    let syncedCount = 0;
    const remaining: SyncQueueItem[] = [];

    for (const item of queue) {
      try {
        const docRef = doc(db, item.collection, item.id);
        await setDoc(docRef, item.data);
        syncedCount++;
      } catch (error) {
        console.error(`Failed to sync ${item.collection}/${item.id}:`, error);
        remaining.push(item);
      }
    }

    if (remaining.length > 0) {
      localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(remaining));
    } else {
      localStorage.removeItem(SYNC_QUEUE_KEY);
    }

    return syncedCount;
  }
}

// Helper for local storage persistence fallback
class LocalStorageHelper {
  static get<T>(key: string, id: string): T | null {
    const data = localStorage.getItem(`${key}_${id}`);
    return data ? JSON.parse(data) : null;
  }

  static save<T>(key: string, id: string, data: T) {
    localStorage.setItem(`${key}_${id}`, JSON.stringify(data));
  }

  static listAll<T>(keyPrefix: string): T[] {
    const items: T[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(keyPrefix)) {
        const data = localStorage.getItem(key);
        if (data) {
          try {
            items.push(JSON.parse(data));
          } catch (e) {
            // Skip invalid JSON
          }
        }
      }
    }
    return items;
  }
}

// 1. Farm Repository
export class FarmRepository {
  private collectionPath = 'farm_profiles';

  async getFarmProfile(farmId: string): Promise<FarmProfile | null> {
    // Check local storage first
    const cached = LocalStorageHelper.get<FarmProfile>(this.collectionPath, farmId);
    
    if (isFirebaseConfigured) {
      try {
        const docRef = doc(db, this.collectionPath, farmId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const profile = docSnap.data() as FarmProfile;
          LocalStorageHelper.save(this.collectionPath, farmId, profile);
          return profile;
        }
      } catch (error) {
        console.warn('Firestore read failed, falling back to local storage', error);
      }
    }
    return cached;
  }

  async saveFarmProfile(profile: FarmProfile, isOffline: boolean = false): Promise<void> {
    profile.updatedTime = new Date().toISOString();
    // Always write to local storage first for offline availability
    LocalStorageHelper.save(this.collectionPath, profile.farmId, profile);

    if (isFirebaseConfigured && !isOffline) {
      try {
        const docRef = doc(db, this.collectionPath, profile.farmId);
        await setDoc(docRef, profile);
      } catch (error) {
        console.warn('Firestore save failed, enqueuing for background sync', error);
        SyncManager.enqueue(this.collectionPath, profile.farmId, profile);
      }
    } else if (isFirebaseConfigured && isOffline) {
      SyncManager.enqueue(this.collectionPath, profile.farmId, profile);
    }
  }

  async listFarmProfiles(ownerId: string): Promise<FarmProfile[]> {
    if (isFirebaseConfigured) {
      try {
        const q = query(collection(db, this.collectionPath), where('ownerId', '==', ownerId));
        const querySnapshot = await getDocs(q);
        const profiles: FarmProfile[] = [];
        querySnapshot.forEach((doc) => {
          const data = doc.data() as FarmProfile;
          profiles.push(data);
          LocalStorageHelper.save(this.collectionPath, data.farmId, data);
        });
        return profiles;
      } catch (error) {
        console.warn('Firestore query failed, returning cached list', error);
      }
    }
    // Return all farm profiles cached locally
    return LocalStorageHelper.listAll<FarmProfile>(this.collectionPath);
  }
}

// 2. Weather Repository
export class WeatherRepository {
  private collectionPath = 'weather_cache';

  async getWeatherCache(farmId: string): Promise<WeatherCache | null> {
    const cached = LocalStorageHelper.get<WeatherCache>(this.collectionPath, farmId);
    if (isFirebaseConfigured) {
      try {
        const docRef = doc(db, this.collectionPath, farmId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data() as WeatherCache;
          LocalStorageHelper.save(this.collectionPath, farmId, data);
          return data;
        }
      } catch (e) {
        // Fallback silently
      }
    }
    return cached;
  }

  async saveWeatherCache(cache: WeatherCache, isOffline: boolean = false): Promise<void> {
    LocalStorageHelper.save(this.collectionPath, cache.farmId, cache);
    if (isFirebaseConfigured && !isOffline) {
      try {
        await setDoc(doc(db, this.collectionPath, cache.farmId), cache);
      } catch (e) {
        SyncManager.enqueue(this.collectionPath, cache.farmId, cache);
      }
    } else if (isFirebaseConfigured) {
      SyncManager.enqueue(this.collectionPath, cache.farmId, cache);
    }
  }

  /**
   * Generates localized sensor telemetry simulation for Weather
   */
  async fetchWeatherData(farmId: string, lat: number, lng: number): Promise<WeatherCache> {
    // Seeded random generation based on coords to keep it consistent
    const seed = Math.sin(lat) * Math.cos(lng);
    const tempOffset = (seed * 5); // +/- 5 deg Celsius
    const humidityOffset = Math.floor(seed * 15); // +/- 15%
    const baseTemp = 28 + tempOffset;
    const baseHumidity = 65 + humidityOffset;

    const weather: WeatherCache = {
      farmId,
      temp: parseFloat(baseTemp.toFixed(1)),
      humidity: Math.max(20, Math.min(100, baseHumidity)),
      wind: parseFloat((12 + seed * 4).toFixed(1)),
      pressure: Math.floor(1010 + seed * 8),
      uvIndex: Math.max(1, Math.floor(6 + seed * 3)),
      heatIndex: parseFloat((baseTemp + 1.2).toFixed(1)),
      hourlyForecast: Array.from({ length: 24 }).map((_, i) => {
        const hour = (new Date().getHours() + i) % 24;
        const tempHour = baseTemp - 4 * Math.sin((hour * Math.PI) / 12);
        return {
          time: `${hour.toString().padStart(2, '0')}:00`,
          temp: parseFloat(tempHour.toFixed(1)),
          icon: tempHour > 28 ? 'sun' : 'cloud-sun',
          condition: tempHour > 28 ? 'Sunny' : 'Partly Cloudy'
        };
      }),
      dailyForecast: Array.from({ length: 7 }).map((_, i) => {
        const date = new Date();
        date.setDate(date.getDate() + i);
        const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
        const rainProb = Math.max(0, Math.min(100, Math.floor(40 + Math.sin(seed + i) * 50)));
        return {
          date: dayName,
          tempMax: parseFloat((baseTemp + 1 + Math.sin(i)).toFixed(1)),
          tempMin: parseFloat((baseTemp - 5 + Math.sin(i)).toFixed(1)),
          condition: rainProb > 60 ? 'Heavy Rain' : rainProb > 30 ? 'Showers' : 'Mostly Sunny',
          rainProb
        };
      }),
      updatedTime: new Date().toISOString()
    };

    await this.saveWeatherCache(weather);
    return weather;
  }
}

// 3. Satellite Repository
export class SatelliteRepository {
  private collectionPath = 'satellite_cache';

  async getSatelliteCache(farmId: string): Promise<SatelliteCache | null> {
    const cached = LocalStorageHelper.get<SatelliteCache>(this.collectionPath, farmId);
    if (isFirebaseConfigured) {
      try {
        const docRef = doc(db, this.collectionPath, farmId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data() as SatelliteCache;
          LocalStorageHelper.save(this.collectionPath, farmId, data);
          return data;
        }
      } catch (e) {}
    }
    return cached;
  }

  async saveSatelliteCache(cache: SatelliteCache, isOffline: boolean = false): Promise<void> {
    LocalStorageHelper.save(this.collectionPath, cache.farmId, cache);
    if (isFirebaseConfigured && !isOffline) {
      try {
        await setDoc(doc(db, this.collectionPath, cache.farmId), cache);
      } catch (e) {
        SyncManager.enqueue(this.collectionPath, cache.farmId, cache);
      }
    } else if (isFirebaseConfigured) {
      SyncManager.enqueue(this.collectionPath, cache.farmId, cache);
    }
  }

  /**
   * Generates mock Sentinel / Landsat multispectral sensor bands simulation
   */
  async fetchSatelliteData(farmId: string, boundary: LatLng[]): Promise<SatelliteCache> {
    // Generate based on boundaries
    let sumLat = 0;
    let sumLng = 0;
    boundary.forEach(c => {
      sumLat += c.lat;
      sumLng += c.lng;
    });
    const avgLat = boundary.length ? sumLat / boundary.length : 21.0;
    const avgLng = boundary.length ? sumLng / boundary.length : 78.0;

    const seed = Math.sin(avgLat) * Math.cos(avgLng);
    
    // NDVI represents plant health (-1 to 1, usually 0.1 to 0.8 for vegetation)
    const ndvi = parseFloat((0.45 + seed * 0.25).toFixed(3));
    // NDWI represents moisture content in vegetation
    const ndwi = parseFloat((0.32 + seed * 0.18).toFixed(3));
    // LST - Land Surface Temperature usually higher than air temp in dry periods
    const lst = parseFloat((baseTempFromCoords(avgLat, avgLng) + 4.5).toFixed(1));
    const greenCover = Math.floor(45 + seed * 35);

    const cache: SatelliteCache = {
      farmId,
      ndvi: Math.max(-1, Math.min(1, ndvi)),
      ndwi: Math.max(-1, Math.min(1, ndwi)),
      vegetationIndex: parseFloat((0.5 * ndvi + 0.5).toFixed(3)),
      lst,
      greenCover: Math.max(0, Math.min(100, greenCover)),
      updatedTime: new Date().toISOString()
    };

    await this.saveSatelliteCache(cache);
    return cache;
  }
}

// Helper
function baseTempFromCoords(lat: number, lng: number): number {
  return 25 + (Math.sin(lat) * 5);
}

// 4. Soil Repository
export class SoilRepository {
  private collectionPath = 'soil_analysis';

  async getSoilAnalysis(farmId: string): Promise<SoilAnalysis | null> {
    const cached = LocalStorageHelper.get<SoilAnalysis>(this.collectionPath, farmId);
    if (isFirebaseConfigured) {
      try {
        const docRef = doc(db, this.collectionPath, farmId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data() as SoilAnalysis;
          LocalStorageHelper.save(this.collectionPath, farmId, data);
          return data;
        }
      } catch (e) {}
    }
    return cached;
  }

  async saveSoilAnalysis(analysis: SoilAnalysis, isOffline: boolean = false): Promise<void> {
    LocalStorageHelper.save(this.collectionPath, analysis.farmId, analysis);
    if (isFirebaseConfigured && !isOffline) {
      try {
        await setDoc(doc(db, this.collectionPath, analysis.farmId), analysis);
      } catch (e) {
        SyncManager.enqueue(this.collectionPath, analysis.farmId, analysis);
      }
    } else if (isFirebaseConfigured) {
      SyncManager.enqueue(this.collectionPath, analysis.farmId, analysis);
    }
  }

  async fetchSoilData(farmId: string, lat: number, lng: number): Promise<SoilAnalysis> {
    const seed = Math.sin(lat) * Math.cos(lng);
    const ph = parseFloat((6.2 + seed * 0.8).toFixed(1)); // usually 5.5 to 7.5
    const nitrogen = Math.floor(180 + seed * 60); // kg/ha
    const phosphorus = Math.floor(25 + seed * 12); // kg/ha
    const potassium = Math.floor(240 + seed * 80); // kg/ha
    const organicCarbon = parseFloat((0.65 + seed * 0.2).toFixed(2)); // percentage

    const soilTypes = ["Clay Loam", "Sandy Loam", "Silty Clay", "Alluvial", "Black Cotton"];
    const typeIdx = Math.floor(Math.abs(seed * soilTypes.length)) % soilTypes.length;

    const analysis: SoilAnalysis = {
      farmId,
      soilType: soilTypes[typeIdx],
      organicCarbon,
      nitrogen,
      phosphorus,
      potassium,
      pH: ph,
      salinity: parseFloat((0.35 + seed * 0.15).toFixed(2)),
      texture: soilTypes[typeIdx],
      waterHoldingCapacity: Math.floor(55 + seed * 15),
      drainage: ph > 6.8 ? "Excellent" : ph > 6.0 ? "Good" : "Moderate",
      updatedTime: new Date().toISOString()
    };

    await this.saveSoilAnalysis(analysis);
    return analysis;
  }
}

// 5. Water Repository
export class WaterRepository {
  private collectionPath = 'water_analysis';

  async getWaterAnalysis(farmId: string): Promise<WaterAnalysis | null> {
    const cached = LocalStorageHelper.get<WaterAnalysis>(this.collectionPath, farmId);
    if (isFirebaseConfigured) {
      try {
        const docRef = doc(db, this.collectionPath, farmId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data() as WaterAnalysis;
          LocalStorageHelper.save(this.collectionPath, farmId, data);
          return data;
        }
      } catch (e) {}
    }
    return cached;
  }

  async saveWaterAnalysis(analysis: WaterAnalysis, isOffline: boolean = false): Promise<void> {
    LocalStorageHelper.save(this.collectionPath, analysis.farmId, analysis);
    if (isFirebaseConfigured && !isOffline) {
      try {
        await setDoc(doc(db, this.collectionPath, analysis.farmId), analysis);
      } catch (e) {
        SyncManager.enqueue(this.collectionPath, analysis.farmId, analysis);
      }
    } else if (isFirebaseConfigured) {
      SyncManager.enqueue(this.collectionPath, analysis.farmId, analysis);
    }
  }

  async fetchWaterData(farmId: string, lat: number, lng: number): Promise<WaterAnalysis> {
    const seed = Math.sin(lat) * Math.cos(lng);
    const groundwater = Math.floor(60 + seed * 25);
    const canal = Math.floor(45 + seed * 30);
    const availability = Math.floor(55 + seed * 20);

    const waterStress = availability > 75 ? "Low" : availability > 45 ? "Moderate" : "High";

    const analysis: WaterAnalysis = {
      farmId,
      sourceType: groundwater > canal ? "Borewell (Groundwater)" : "Canal Irrigation",
      groundwater,
      canal,
      river: Math.floor(30 + seed * 20),
      lake: Math.floor(40 + seed * 15),
      borewell: groundwater,
      waterStress,
      waterAvailability: Math.max(0, Math.min(100, availability)),
      updatedTime: new Date().toISOString()
    };

    await this.saveWaterAnalysis(analysis);
    return analysis;
  }
}

// 6. Farm Twin Repository (The Master Aggregation Engine!)
export class FarmTwinRepository {
  private farmRepo = new FarmRepository();
  private weatherRepo = new WeatherRepository();
  private satelliteRepo = new SatelliteRepository();
  private soilRepo = new SoilRepository();
  private waterRepo = new WaterRepository();

  private healthCollection = 'farm_health';
  private riskCollection = 'risk_analysis';
  private analysisCollection = 'farm_analysis';

  async getDigitalTwin(farmId: string): Promise<FarmDigitalTwin | null> {
    const profile = await this.farmRepo.getFarmProfile(farmId);
    if (!profile) return null;

    const weather = await this.weatherRepo.getWeatherCache(farmId);
    const satellite = await this.satelliteRepo.getSatelliteCache(farmId);
    const soil = await this.soilRepo.getSoilAnalysis(farmId);
    const water = await this.waterRepo.getWaterAnalysis(farmId);
    const risks = await this.getRiskAnalysis(farmId);
    const health = await this.getFarmHealth(farmId);
    const analysisSummary = await this.getFarmAnalysisSummary(farmId);

    if (!weather || !satellite || !soil || !water || !risks || !health || !analysisSummary) {
      return null;
    }

    return {
      farmId,
      profile,
      satellite,
      weather,
      soil,
      water,
      risks,
      health,
      analysisSummary
    };
  }

  /**
   * Primary Engine: Synthesizes a new Digital Twin by coordinating all domain feeds,
   * calculating the unified Health & Risk Scores mathematically.
   */
  async createDigitalTwin(farmId: string, customProfile?: Partial<FarmProfile>): Promise<FarmDigitalTwin> {
    let profile = await this.farmRepo.getFarmProfile(farmId);
    
    if (!profile) {
      // Create default mock profile if not found
      profile = {
        farmId,
        ownerId: customProfile?.ownerId || 'farmer_1',
        latitude: customProfile?.latitude || 21.1458,
        longitude: customProfile?.longitude || 79.0882,
        polygonBoundary: customProfile?.polygonBoundary || [
          { lat: 21.1450, lng: 79.0875 },
          { lat: 21.1465, lng: 79.0875 },
          { lat: 21.1465, lng: 79.0890 },
          { lat: 21.1450, lng: 79.0890 }
        ],
        area: customProfile?.area || 4.5,
        village: customProfile?.village || "Karanja",
        district: customProfile?.district || "Wardha",
        state: customProfile?.state || "Maharashtra",
        elevation: customProfile?.elevation || 278,
        slope: customProfile?.slope || 1.8,
        soilType: customProfile?.soilType || "Clay Loam",
        waterSource: customProfile?.waterSource || "Borewell",
        crop: customProfile?.crop || "Cotton",
        currentSeason: customProfile?.currentSeason || "Kharif",
        groundWaterDepth: customProfile?.groundWaterDepth || "Medium (30-60m)",
        lastRain: customProfile?.lastRain || "3 days ago",
        ndvi: 0.62,
        moisture: 42,
        temperature: 31,
        humidity: 68,
        wind: 14,
        cloudCover: 25,
        healthScore: 78,
        riskScore: 24,
        updatedTime: new Date().toISOString()
      };
    }

    // 1. Fetch domain sensor feeds
    const weather = await this.weatherRepo.fetchWeatherData(farmId, profile.latitude, profile.longitude);
    const satellite = await this.satelliteRepo.fetchSatelliteData(farmId, profile.polygonBoundary);
    const soil = await this.soilRepo.fetchSoilData(farmId, profile.latitude, profile.longitude);
    const water = await this.waterRepo.fetchWaterData(farmId, profile.latitude, profile.longitude);

    // 2. Perform Mathematical Engine Calculations
    // A) Soil Score (N, P, K balance & Organic Carbon)
    const idealN = 200, idealP = 30, idealK = 250;
    const nDev = Math.abs(soil.nitrogen - idealN) / idealN;
    const pDev = Math.abs(soil.phosphorus - idealP) / idealP;
    const kDev = Math.abs(soil.potassium - idealK) / idealK;
    const nutrientScore = Math.max(0, 100 - (nDev + pDev + kDev) * 20);
    const phFactor = soil.pH >= 6.0 && soil.pH <= 7.2 ? 100 : 70;
    const soilScore = Math.floor(nutrientScore * 0.7 + phFactor * 0.3);

    // B) Water Score (Moisture & Water stress)
    const moistureFactor = water.waterAvailability;
    const stressFactor = water.waterStress === "Low" ? 100 : water.waterStress === "Moderate" ? 75 : 35;
    const waterScore = Math.floor(moistureFactor * 0.5 + stressFactor * 0.5);

    // C) Satellite Score (NDVI Vegetation vigor)
    const satelliteScore = Math.floor((satellite.ndvi + 1) * 50); // scales -1..1 to 0..100

    // D) Weather Score (Heat index, humidity matching crop)
    let weatherScore = 80;
    if (weather.temp > 38 || weather.temp < 10) weatherScore -= 20;
    if (weather.humidity < 30 || weather.humidity > 85) weatherScore -= 10;

    // E) Composite Health Score
    const healthScore = Math.floor(
      satelliteScore * 0.35 +
      soilScore * 0.25 +
      waterScore * 0.25 +
      weatherScore * 0.15
    );

    // F) Comprehensive Risks Assessment
    const heatRisk = weather.temp > 38 ? 85 : weather.temp > 34 ? 50 : 20;
    const floodRisk = weather.dailyForecast.some(f => f.rainProb > 75) ? 75 : 15;
    const droughtRisk = water.waterStress === "High" ? 80 : water.waterStress === "Moderate" ? 40 : 10;
    
    // Pest and disease risk rises with high heat + humidity
    const humidityF = weather.humidity > 75 ? 40 : 10;
    const tempF = weather.temp > 30 ? 40 : 10;
    const pestRisk = Math.floor(humidityF + tempF + (100 - healthScore) * 0.2);
    const diseaseRisk = Math.floor(humidityF * 1.2 + tempF * 0.8 + (100 - healthScore) * 0.1);

    const stormRisk = weather.wind > 25 ? 70 : 15;
    const waterRisk = Math.floor(100 - waterScore);

    const totalRiskScore = Math.floor(
      (heatRisk + floodRisk + droughtRisk + pestRisk + diseaseRisk + stormRisk + waterRisk) / 7
    );

    const warnings: string[] = [];
    if (heatRisk > 70) warnings.push("High heat stress advisory: Increase morning irrigation.");
    if (floodRisk > 70) warnings.push("Excess rain forecast: Ensure proper channel drainage.");
    if (droughtRisk > 70) warnings.push("Severe moisture deficit: Shift to drip irrigation & mulching.");
    if (pestRisk > 60) warnings.push("Favorable pest outbreak climate: Inspect leaf undersides daily.");
    if (stormRisk > 60) warnings.push("High wind advisory: Hold crop support stakes.");

    // Update profiles with scores
    profile.ndvi = satellite.ndvi;
    profile.moisture = water.waterAvailability;
    profile.temperature = weather.temp;
    profile.humidity = weather.humidity;
    profile.wind = weather.wind;
    profile.cloudCover = weather.uvIndex * 10;
    profile.healthScore = healthScore;
    profile.riskScore = totalRiskScore;

    // Save profile updates
    await this.farmRepo.saveFarmProfile(profile);

    const risks: RiskAnalysis = {
      farmId,
      heatRisk,
      floodRisk,
      droughtRisk,
      pestRisk,
      diseaseRisk,
      waterRisk,
      stormRisk,
      warnings,
      updatedTime: new Date().toISOString()
    };
    await this.saveRiskAnalysis(risks);

    const analysisSummary: FarmAnalysis = {
      farmId,
      soilScore,
      waterScore,
      satelliteScore,
      weatherScore,
      lastUpdated: new Date().toISOString()
    };
    await this.saveFarmAnalysisSummary(analysisSummary);

    // Prepare default recommendations (overridden by Gemini API on demand)
    const recommendations = [
      `Maintain current soil health. Organic carbon is at a moderate ${soil.organicCarbon}%.`,
      `Optimal soil pH detected (${soil.pH}). Well-suited for ${profile.crop}.`,
      warnings.length ? warnings[0] : "All key indicators are stable. Ready for routine fertilization."
    ];

    const health: FarmHealth = {
      farmId,
      healthScore,
      trend: [72, 75, 74, 76, 78, healthScore],
      recommendations,
      lastCheck: new Date().toISOString()
    };
    await this.saveFarmHealth(health);

    const twin: FarmDigitalTwin = {
      farmId,
      profile,
      satellite,
      weather,
      soil,
      water,
      risks,
      health,
      analysisSummary
    };

    return twin;
  }

  // AI Recommendations calling server-side proxy
  async getAIRecommendations(twin: FarmDigitalTwin): Promise<string[]> {
    try {
      const response = await fetch('/api/recommendations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ twin }),
      });

      if (!response.ok) {
        throw new Error('Failed to fetch recommendations from server');
      }

      const data = await response.json();
      if (data && data.recommendations) {
        // Save recommendations to local cache
        const health = await this.getFarmHealth(twin.farmId);
        if (health) {
          health.recommendations = data.recommendations;
          await this.saveFarmHealth(health);
        }
        return data.recommendations;
      }
    } catch (error) {
      console.error('Gemini proxy recommendation failed, using rule-based heuristics:', error);
    }
    // Fallback to rule-based recommendations
    const health = await this.getFarmHealth(twin.farmId);
    return health ? health.recommendations : [
      "Rule-based recommendation: Keep checking leaf health under current weather conditions.",
      "Rule-based recommendation: Monitor moisture level weekly to save water."
    ];
  }

  // --- Subcollection Cache Helpers ---

  async getRiskAnalysis(farmId: string): Promise<RiskAnalysis | null> {
    const cached = LocalStorageHelper.get<RiskAnalysis>(this.riskCollection, farmId);
    if (isFirebaseConfigured) {
      try {
        const docSnap = await getDoc(doc(db, this.riskCollection, farmId));
        if (docSnap.exists()) {
          const data = docSnap.data() as RiskAnalysis;
          LocalStorageHelper.save(this.riskCollection, farmId, data);
          return data;
        }
      } catch (e) {}
    }
    return cached;
  }

  private async saveRiskAnalysis(risks: RiskAnalysis): Promise<void> {
    LocalStorageHelper.save(this.riskCollection, risks.farmId, risks);
    if (isFirebaseConfigured) {
      try {
        await setDoc(doc(db, this.riskCollection, risks.farmId), risks);
      } catch (e) {
        SyncManager.enqueue(this.riskCollection, risks.farmId, risks);
      }
    }
  }

  async getFarmHealth(farmId: string): Promise<FarmHealth | null> {
    const cached = LocalStorageHelper.get<FarmHealth>(this.healthCollection, farmId);
    if (isFirebaseConfigured) {
      try {
        const docSnap = await getDoc(doc(db, this.healthCollection, farmId));
        if (docSnap.exists()) {
          const data = docSnap.data() as FarmHealth;
          LocalStorageHelper.save(this.healthCollection, farmId, data);
          return data;
        }
      } catch (e) {}
    }
    return cached;
  }

  async saveFarmHealth(health: FarmHealth): Promise<void> {
    LocalStorageHelper.save(this.healthCollection, health.farmId, health);
    if (isFirebaseConfigured) {
      try {
        await setDoc(doc(db, this.healthCollection, health.farmId), health);
      } catch (e) {
        SyncManager.enqueue(this.healthCollection, health.farmId, health);
      }
    }
  }

  async getFarmAnalysisSummary(farmId: string): Promise<FarmAnalysis | null> {
    const cached = LocalStorageHelper.get<FarmAnalysis>(this.analysisCollection, farmId);
    if (isFirebaseConfigured) {
      try {
        const docSnap = await getDoc(doc(db, this.analysisCollection, farmId));
        if (docSnap.exists()) {
          const data = docSnap.data() as FarmAnalysis;
          LocalStorageHelper.save(this.analysisCollection, farmId, data);
          return data;
        }
      } catch (e) {}
    }
    return cached;
  }

  private async saveFarmAnalysisSummary(summary: FarmAnalysis): Promise<void> {
    LocalStorageHelper.save(this.analysisCollection, summary.farmId, summary);
    if (isFirebaseConfigured) {
      try {
        await setDoc(doc(db, this.analysisCollection, summary.farmId), summary);
      } catch (e) {
        SyncManager.enqueue(this.analysisCollection, summary.farmId, summary);
      }
    }
  }
}
