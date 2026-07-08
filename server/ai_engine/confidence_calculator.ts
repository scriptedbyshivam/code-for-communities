import { FarmDigitalTwinSummary } from './types';

export class ConfidenceCalculator {
  /**
   * Calculates a unified agronomic confidence score (0-100)
   * by combining physical digital twin sensor signals with AI self-confidence.
   */
  public static calculate(
    twin: FarmDigitalTwinSummary,
    aiSelfConfidence: number,
    historyCount: number
  ): {
    score: number;
    breakdown: {
      aiConfidence: number;
      soilCompleteness: number;
      weatherStability: number;
      satelliteQuality: number;
      historyStrength: number;
    };
  } {
    // 1. AI self-reported confidence (default to 85 if missing/invalid)
    const aiConf = Math.min(100, Math.max(0, aiSelfConfidence || 85));

    // 2. Soil Data Completeness Score (0-100)
    // Assess if soil pH is normal (5.5 - 8.5) and NPK values are validly measured
    let soilScore = 50;
    if (twin.soil.pH >= 6.0 && twin.soil.pH <= 7.5) {
      soilScore += 25; // Optimal pH
    } else if (twin.soil.pH >= 5.0 && twin.soil.pH <= 8.5) {
      soilScore += 15; // Acceptable pH
    }
    const hasNPK = twin.soil.nitrogen > 0 && twin.soil.phosphorus > 0 && twin.soil.potassium > 0;
    if (hasNPK) {
      soilScore += 25; // Chemical sensors are fully functioning
    }

    // 3. Weather Stability Score (0-100)
    // Extreme heat/cold or high moisture fluctuation reduces predictability slightly
    let weatherScore = 80;
    const temp = twin.weather.temp;
    if (temp >= 18 && temp <= 35) {
      weatherScore += 20; // Perfect temperature range for high crop predictability
    } else if (temp < 10 || temp > 42) {
      weatherScore -= 30; // High risk extremes, lower predictability
    }

    // 4. Satellite Quality Score (0-100)
    // High NDVI signal means strong photosynthetic reflection, giving higher fidelity
    let satelliteScore = 60;
    if (twin.satellite.ndvi > 0.4) {
      satelliteScore += 40; // High vegetation health, easy to remote-sense
    } else if (twin.satellite.ndvi > 0.1) {
      satelliteScore += 20; // Moderate vegetation or soil baseline
    }

    // 5. History Strength Score (0-100)
    // Having historical journal entries increases localized accuracy baselines
    let historyScore = 40;
    if (historyCount >= 3) {
      historyScore = 100; // Fully baselined historical journal
    } else if (historyCount > 0) {
      historyScore = 70; // Partially baselined
    }

    // Weighted Unified Formula
    // 50% AI Model reasoning, 15% Satellite, 15% Weather, 10% Soil, 10% History
    const finalScore = Math.round(
      0.50 * aiConf +
      0.15 * satelliteScore +
      0.15 * weatherScore +
      0.10 * soilScore +
      0.10 * historyScore
    );

    return {
      score: Math.min(100, Math.max(20, finalScore)),
      breakdown: {
        aiConfidence: aiConf,
        soilCompleteness: soilScore,
        weatherStability: weatherScore,
        satelliteQuality: satelliteScore,
        historyStrength: historyScore,
      },
    };
  }
}
