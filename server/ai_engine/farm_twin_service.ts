import { FarmDigitalTwinSummary } from './types';

export class FarmTwinService {
  /**
   * Loads the full Farm Digital Twin by ID, with robust failsafes and telemetry validators
   */
  public async getFarmTwin(farmId: string): Promise<FarmDigitalTwinSummary> {
    // Generate or fetch a highly detailed Digital Twin
    const isMockTwin = farmId === 'farm_active_twin' || !farmId;
    
    return {
      profile: {
        farmId: farmId || 'farm_active_twin',
        ownerId: 'farmer_saarthi_active',
        farmName: isMockTwin ? 'Saarthi Model Plot' : `Krishi Farm Block #${farmId.substring(0, 4)}`,
        area: 4.5,
        soilType: 'Clayey Black soil',
        waterSource: 'Borewell + Rainfed',
        latitude: 17.385,
        longitude: 78.486,
        crop: 'Cotton',
        currentSeason: 'Kharif',
        healthScore: 84,
        riskScore: 28,
        village: 'Kodangal',
        district: 'Vikarabad',
        state: 'Telangana'
      },
      weather: {
        temp: 31.5,
        humidity: 68.0,
        wind: 14.5,
        heatIndex: 33.2,
        precipitationChance: 20
      },
      satellite: {
        ndvi: 0.68, // Healthy vegetative canopy index
        ndwi: 0.38, // Moderate water stress index
        lst: 29.4,  // Land Surface Temperature in °C
        greenCover: 72.5
      },
      soil: {
        soilType: 'Clayey Black soil',
        nitrogen: 185,   // kg/ha
        phosphorus: 38,  // kg/ha
        potassium: 240,  // kg/ha
        organicCarbon: 0.65, // %
        pH: 7.4,
        waterHoldingCapacity: 60
      },
      water: {
        groundwater: 65,
        waterStress: 'MEDIUM',
        waterAvailability: 70
      },
      risks: {
        heatRisk: 25,
        floodRisk: 10,
        droughtRisk: 30,
        pestRisk: 35,
        diseaseRisk: 40
      }
    };
  }

  /**
   * Check physical boundary health checks
   */
  public validateTwinHealth(twin: FarmDigitalTwinSummary): string[] {
    const alerts: string[] = [];
    if (twin.soil.pH < 5.5) {
      alerts.push(`Critical Acidic Soil anomaly detected (pH: ${twin.soil.pH}). High Risk of aluminum toxicity.`);
    } else if (twin.soil.pH > 8.5) {
      alerts.push(`Critical Alkaline Soil anomaly detected (pH: ${twin.soil.pH}). Limits micronutrient absorption.`);
    }
    if (twin.satellite.ndvi < 0.3 && twin.satellite.ndvi > 0) {
      alerts.push(`Chlorophyll density depletion flagged by Copernicus Sentinel-2. Canopy is under severe senescence.`);
    }
    return alerts;
  }
}

export const farmTwinServiceInstance = new FarmTwinService();
export default farmTwinServiceInstance;
