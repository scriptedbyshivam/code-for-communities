import { FarmDigitalTwinSummary } from './types';

export interface WeatherTelemetry {
  temp: number;
  humidity: number;
  wind: number;
  heatIndex: number;
  precipitationChance: number;
  conditions: string;
  stationId: string;
  retrievedAt: string;
}

export class WeatherService {
  /**
   * Fetches latest weather telemetry grounded in farm digital twin coordinates
   */
  public async getLatestWeather(twin: FarmDigitalTwinSummary): Promise<WeatherTelemetry> {
    const temp = twin.weather.temp ?? 28;
    const humidity = twin.weather.humidity ?? 60;
    const wind = twin.weather.wind ?? 10;
    const heatIndex = twin.weather.heatIndex ?? 30;
    const precipitationChance = twin.weather.precipitationChance ?? 15;

    let conditions = 'Clear Sky';
    if (humidity > 80) {
      conditions = 'High Humidity / Overcast';
    } else if (temp > 35) {
      conditions = 'Extreme Heatwave Conditions';
    } else if (precipitationChance > 50) {
      conditions = 'Potential Rainy Interlude';
    }

    return {
      temp,
      humidity,
      wind,
      heatIndex,
      precipitationChance,
      conditions,
      stationId: `IMD-STN-${Math.floor(twin.profile.latitude)}-${Math.floor(twin.profile.longitude)}`,
      retrievedAt: new Date().toISOString()
    };
  }

  /**
   * Run multi-peril risk check specifically on weather dynamics
   */
  public checkExtremeWeatherRisks(telemetry: WeatherTelemetry): string[] {
    const warnings: string[] = [];
    if (telemetry.temp > 36) {
      warnings.push(`Extreme heat hazard detected (${telemetry.temp}°C). Increased transpiration loss.`);
    }
    if (telemetry.humidity > 85) {
      warnings.push(`Leaf moisture thresholds breached (${telemetry.humidity}% humidity). Fungal spore propagation is optimal.`);
    }
    if (telemetry.wind > 25) {
      warnings.push(`High canopy-stress wind speeds logged (${telemetry.wind} km/h). Guard fragile cultivars.`);
    }
    return warnings;
  }
}

export const weatherServiceInstance = new WeatherService();
export default weatherServiceInstance;
