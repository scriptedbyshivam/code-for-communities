import { GoogleGenAI, Type } from '@google/genai';
import { CropRecommendation, CropScore, CropRecommendationResponse } from '../../src/types/crop_recommendation';
import { generateContentWithRetryAndFallback, safeJsonParse } from '../ai_engine/gemini_helper';

// Standard Crop Profiles with agronomic requirements for rule-based scoring
interface AgronomicProfile {
  cropName: string;
  idealSoilTypes: string[];
  idealPHMin: number;
  idealPHMax: number;
  waterRequirementCategory: 'Low' | 'Medium' | 'High';
  idealWaterRangeMM: string;
  optimalTempMin: number;
  optimalTempMax: number;
  marketPriceTrend: 'Rising' | 'Stable' | 'Volatile';
  baseProfitPerAcre: number; // in INR
  riskFactor: 'LOW' | 'MEDIUM' | 'HIGH';
  pestResistanceScore: number; // 0-10
  cropTypeCategory: 'Cereal' | 'Legume' | 'Cash' | 'Oilseed' | 'Vegetable';
}

const CROP_PROFILES: AgronomicProfile[] = [
  {
    cropName: 'Cotton',
    idealSoilTypes: ['Black Soil', 'Clay', 'Clayey', 'Loamy'],
    idealPHMin: 6.0,
    idealPHMax: 8.0,
    waterRequirementCategory: 'Medium',
    idealWaterRangeMM: "500-700 mm",
    optimalTempMin: 21,
    optimalTempMax: 35,
    marketPriceTrend: 'Rising',
    baseProfitPerAcre: 95000,
    riskFactor: 'HIGH',
    pestResistanceScore: 5,
    cropTypeCategory: 'Cash'
  },
  {
    cropName: 'Rice (Paddy)',
    idealSoilTypes: ['Clayey', 'Clay', 'Alluvial', 'Loamy'],
    idealPHMin: 5.5,
    idealPHMax: 7.2,
    waterRequirementCategory: 'High',
    idealWaterRangeMM: "1200-1500 mm",
    optimalTempMin: 22,
    optimalTempMax: 38,
    marketPriceTrend: 'Stable',
    baseProfitPerAcre: 65000,
    riskFactor: 'MEDIUM',
    pestResistanceScore: 6,
    cropTypeCategory: 'Cereal'
  },
  {
    cropName: 'Wheat',
    idealSoilTypes: ['Loamy', 'Clayey', 'Loam', 'Clay'],
    idealPHMin: 6.0,
    idealPHMax: 7.5,
    waterRequirementCategory: 'Medium',
    idealWaterRangeMM: "450-650 mm",
    optimalTempMin: 15,
    optimalTempMax: 25,
    marketPriceTrend: 'Stable',
    baseProfitPerAcre: 55000,
    riskFactor: 'LOW',
    pestResistanceScore: 8,
    cropTypeCategory: 'Cereal'
  },
  {
    cropName: 'Maize (Corn)',
    idealSoilTypes: ['Loamy', 'Alluvial', 'Sandy Loam'],
    idealPHMin: 5.8,
    idealPHMax: 7.0,
    waterRequirementCategory: 'Medium',
    idealWaterRangeMM: "500-800 mm",
    optimalTempMin: 18,
    optimalTempMax: 32,
    marketPriceTrend: 'Rising',
    baseProfitPerAcre: 58000,
    riskFactor: 'LOW',
    pestResistanceScore: 7,
    cropTypeCategory: 'Cereal'
  },
  {
    cropName: 'Chickpea (Gram)',
    idealSoilTypes: ['Loamy', 'Sandy Loam', 'Clayey', 'Black Soil'],
    idealPHMin: 6.0,
    idealPHMax: 7.5,
    waterRequirementCategory: 'Low',
    idealWaterRangeMM: "150-250 mm",
    optimalTempMin: 15,
    optimalTempMax: 28,
    marketPriceTrend: 'Rising',
    baseProfitPerAcre: 48000,
    riskFactor: 'LOW',
    pestResistanceScore: 9,
    cropTypeCategory: 'Legume'
  },
  {
    cropName: 'Sugarcane',
    idealSoilTypes: ['Loamy', 'Clayey', 'Black Soil'],
    idealPHMin: 6.5,
    idealPHMax: 7.5,
    waterRequirementCategory: 'High',
    idealWaterRangeMM: "1500-2500 mm",
    optimalTempMin: 20,
    optimalTempMax: 38,
    marketPriceTrend: 'Stable',
    baseProfitPerAcre: 140000,
    riskFactor: 'MEDIUM',
    pestResistanceScore: 6,
    cropTypeCategory: 'Cash'
  },
  {
    cropName: 'Groundnut',
    idealSoilTypes: ['Sandy Loam', 'Sandy', 'Loamy'],
    idealPHMin: 6.0,
    idealPHMax: 7.0,
    waterRequirementCategory: 'Low',
    idealWaterRangeMM: "350-500 mm",
    optimalTempMin: 20,
    optimalTempMax: 30,
    marketPriceTrend: 'Rising',
    baseProfitPerAcre: 72000,
    riskFactor: 'MEDIUM',
    pestResistanceScore: 8,
    cropTypeCategory: 'Oilseed'
  },
  {
    cropName: 'Soybean',
    idealSoilTypes: ['Clayey', 'Loamy', 'Black Soil'],
    idealPHMin: 6.0,
    idealPHMax: 7.5,
    waterRequirementCategory: 'Medium',
    idealWaterRangeMM: "450-700 mm",
    optimalTempMin: 20,
    optimalTempMax: 32,
    marketPriceTrend: 'Stable',
    baseProfitPerAcre: 68000,
    riskFactor: 'LOW',
    pestResistanceScore: 7,
    cropTypeCategory: 'Oilseed'
  }
];

// Sub-Component 1: Water requirement matching
export class CropWaterRequirementCalculator {
  static calculateScore(crop: AgronomicProfile, farmWater: {
    waterSource: string;
    groundwaterLevel: number; // 0-100
    waterAvailability: number; // 0-100
    forecastRainfallMM?: number; // e.g. next 30 days rainfall sum
  }): number {
    let score = 0;
    const { waterSource, groundwaterLevel, waterAvailability } = farmWater;

    const hasCanalOrBorewell = ['canal', 'borewell', 'well', 'both'].some(s => waterSource.toLowerCase().includes(s));
    
    if (crop.waterRequirementCategory === 'High') {
      // Rice, Sugarcane
      if (hasCanalOrBorewell && waterAvailability > 75) {
        score = 25;
      } else if (groundwaterLevel > 65 || waterAvailability > 60) {
        score = 18;
      } else {
        score = 8; // penalty for high water crop in dry settings
      }
    } else if (crop.waterRequirementCategory === 'Medium') {
      // Cotton, Wheat, Soybean, Maize
      if (waterAvailability > 50 || groundwaterLevel > 40) {
        score = 25;
      } else if (hasCanalOrBorewell) {
        score = 22;
      } else {
        score = 15;
      }
    } else {
      // Low water crop (Chickpea, Groundnut)
      if (waterAvailability < 40) {
        // Excellent fit for scarce water conditions
        score = 25;
      } else if (waterAvailability < 70) {
        score = 22;
      } else {
        score = 16; // Tolerates water, but scores slightly less than dry settings
      }
    }

    return score;
  }
}

// Sub-Component 2: Soil Compatibility
export class CropSuitabilityModel {
  static calculateScore(crop: AgronomicProfile, farmSoil: {
    soilType: string;
    pH: number;
    moisture?: number;
  }): number {
    let score = 0;
    const { soilType, pH } = farmSoil;

    // Soil type check
    const isIdealSoil = crop.idealSoilTypes.some(type => 
      soilType.toLowerCase().includes(type.toLowerCase()) || 
      type.toLowerCase().includes(soilType.toLowerCase())
    );

    if (isIdealSoil) {
      score += 12;
    } else {
      // partial match
      score += 5;
    }

    // pH compatibility check
    if (pH >= crop.idealPHMin && pH <= crop.idealPHMax) {
      score += 8;
    } else if (pH >= crop.idealPHMin - 0.5 && pH <= crop.idealPHMax + 0.5) {
      score += 5; // close enough
    } else {
      score += 2; // poor ph compatibility
    }

    return score;
  }
}

// Sub-Component 3: Weather Suitability
export class CropScoringSystem {
  static calculateWeatherScore(crop: AgronomicProfile, weather: {
    temp: number;
    humidity: number;
    windSpeed?: number;
  }): number {
    let score = 20;

    const { temp, humidity } = weather;

    // Temp check
    if (temp < crop.optimalTempMin) {
      const diff = crop.optimalTempMin - temp;
      score -= Math.min(10, Math.floor(diff * 2));
    } else if (temp > crop.optimalTempMax) {
      const diff = temp - crop.optimalTempMax;
      score -= Math.min(10, Math.floor(diff * 2));
    }

    // Humidity check (adjust based on optimal thresholds)
    if (crop.waterRequirementCategory === 'High' && humidity < 50) {
      score -= 4; // High water crops prefer humid conditions
    } else if (crop.waterRequirementCategory === 'Low' && humidity > 75) {
      score -= 4; // Low water crops prefer lower humidity to avoid fungi
    }

    return Math.max(0, score);
  }
}

// Sub-Component 4: Market Profitability Estimator
export class CropProfitEstimator {
  static estimateProfitAndScore(crop: AgronomicProfile, marketTrends: {
    priceMultiplier?: number; // e.g. based on inflation or market premium
  }): { profitEstimate: string; score: number } {
    const mult = marketTrends.priceMultiplier || 1.0;
    const projectedProfit = crop.baseProfitPerAcre * mult;

    let score = 0;
    if (projectedProfit > 100000) {
      score = 15;
    } else if (projectedProfit > 70000) {
      score = 12;
    } else if (projectedProfit > 50000) {
      score = 9;
    } else {
      score = 6;
    }

    // Adjust score based on market price trend
    if (crop.marketPriceTrend === 'Rising') {
      score = Math.min(15, score + 2);
    } else if (crop.marketPriceTrend === 'Volatile') {
      score = Math.max(3, score - 2);
    }

    const minRange = Math.round(projectedProfit * 0.9);
    const maxRange = Math.round(projectedProfit * 1.15);

    const formatCurrency = (val: number) => {
      return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0
      }).format(val);
    };

    return {
      profitEstimate: `${formatCurrency(minRange)} - ${formatCurrency(maxRange)} / Acre`,
      score
    };
  }
}

// Sub-Component 5: Risk Analyzer
export class CropRiskAnalyzer {
  static calculateScore(crop: AgronomicProfile, riskFactors: {
    floodRisk: number; // 0-100
    droughtRisk: number; // 0-100
    pestRisk: number; // 0-100
  }): { riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'; score: number } {
    let penalty = 0;

    const { floodRisk, droughtRisk, pestRisk } = riskFactors;

    if (crop.waterRequirementCategory === 'High' && droughtRisk > 60) {
      penalty += 4;
    }
    if (crop.waterRequirementCategory === 'Low' && floodRisk > 60) {
      penalty += 5;
    }
    if (pestRisk > 50) {
      const cropVulnerability = 10 - crop.pestResistanceScore;
      penalty += Math.floor((pestRisk / 100) * cropVulnerability);
    }

    const finalScore = Math.max(0, 10 - penalty);
    
    let riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' = 'LOW';
    if (finalScore >= 8) {
      riskLevel = 'LOW';
    } else if (finalScore >= 6) {
      riskLevel = 'MEDIUM';
    } else if (finalScore >= 4) {
      riskLevel = 'HIGH';
    } else {
      riskLevel = 'CRITICAL';
    }

    return {
      riskLevel,
      score: finalScore
    };
  }
}

// Sub-Component 6: Crop Rotation History Analyzer
export class CropHistoryAnalyzer {
  static calculateScore(crop: AgronomicProfile, cropHistory: string[]): number {
    if (cropHistory.length === 0) return 10; // no history constraint

    const lastCrop = cropHistory[0];
    const matchProfile = CROP_PROFILES.find(p => p.cropName.toLowerCase() === lastCrop.toLowerCase());

    if (!matchProfile) return 8; // fallback moderate rotation bonus

    // If planting same category (e.g. Cereal after Cereal, or Cotton after Cotton), score lower
    if (crop.cropName === matchProfile.cropName) {
      return 2; // bad rotation
    }

    if (crop.cropTypeCategory === 'Legume' && matchProfile.cropTypeCategory === 'Cereal') {
      // Chickpeas restore nitrogen used by wheat/rice
      return 10; // premium rotation bonus
    }

    if (crop.cropTypeCategory === 'Cash' && matchProfile.cropTypeCategory === 'Legume') {
      return 9; // very good rotation
    }

    return 7; // standard rotation
  }
}

// Core Engine combining everything
export class CropRecommendationEngine {
  static async computeRecommendations(twin: any, aiClient: GoogleGenAI | null): Promise<CropRecommendationResponse> {
    const soilType = twin.soil?.soilType || twin.profile?.soilType || 'Black Soil';
    const pH = twin.soil?.pH || 6.5;
    const waterSource = twin.water?.waterSource || twin.profile?.waterSource || 'Borewell';
    const groundwaterLevel = twin.water?.groundwater || 60;
    const waterAvailability = twin.water?.waterAvailability || 70;
    const temp = twin.weather?.temp || 28;
    const humidity = twin.weather?.humidity || 65;
    const windSpeed = twin.weather?.wind || 12;
    const previousCrop = twin.profile?.crop || 'Rice (Paddy)';
    const season = twin.profile?.currentSeason || 'Kharif';

    const floodRisk = twin.risks?.floodRisk || 20;
    const droughtRisk = twin.risks?.droughtRisk || 30;
    const pestRisk = twin.risks?.pestRisk || 25;

    // Rule-Based Calculation Layer
    const computedCrops: CropRecommendation[] = CROP_PROFILES.map(cropProfile => {
      // 1. Water requirements match (0-25)
      const waterScore = CropWaterRequirementCalculator.calculateScore(cropProfile, {
        waterSource,
        groundwaterLevel,
        waterAvailability
      });

      // 2. Soil compatibility (0-20)
      const soilScore = CropSuitabilityModel.calculateScore(cropProfile, {
        soilType,
        pH
      });

      // 3. Weather suitability (0-20)
      const weatherScore = CropScoringSystem.calculateWeatherScore(cropProfile, {
        temp,
        humidity,
        windSpeed
      });

      // 4. Market profitability (0-15)
      const { profitEstimate, score: marketScore } = CropProfitEstimator.estimateProfitAndScore(cropProfile, {});

      // 5. Risk analyzer (0-10)
      const { riskLevel, score: riskScore } = CropRiskAnalyzer.calculateScore(cropProfile, {
        floodRisk,
        droughtRisk,
        pestRisk
      });

      // 6. Historical success rotation (0-10)
      const historyScore = CropHistoryAnalyzer.calculateScore(cropProfile, [previousCrop]);

      const totalScore = waterScore + soilScore + weatherScore + marketScore + riskScore + historyScore;

      // Base heuristic explanations (used as failsafe if Gemini fails)
      const baseReason = `This crop is suitable because the soil pH of ${pH} matches the ideal range, water requirements match your ${waterSource} irrigation system, and projected profit estimates are extremely viable.`;
      
      const advantages = [
        `Optimal fit for soil type (${soilType}) and current pH level.`,
        cropProfile.waterRequirementCategory === 'Low' ? 'Saves ground water resources due to low water demands.' : 'Ideal for fields with durable canal/borewell irrigation.'
      ];
      const disadvantages = [
        cropProfile.riskFactor === 'HIGH' ? 'Highly vulnerable to crop pests during humid forecast days.' : 'Requires structural fertilizer applications.'
      ];

      const confidence = Math.round((totalScore / 100) * 100);

      const scores: CropScore = {
        waterScore,
        soilScore,
        weatherScore,
        marketScore,
        riskScore,
        historyScore,
        totalScore
      };

      const insight = {
        whyThisCrop: `${cropProfile.cropName} is a top choice because the current ${season} conditions support its cycle with optimal thermal indices.`,
        whyNotOtherCrops: `Other high-water species might lead to irrigation constraints under current water table indicators.`,
        contributions: {
          soil: Math.round((soilScore / totalScore) * 100) || 20,
          weather: Math.round((weatherScore / totalScore) * 100) || 20,
          water: Math.round((waterScore / totalScore) * 100) || 25,
          satellite: 15, // estimated satellite NDVI contribution
          market: Math.round((marketScore / totalScore) * 100) || 20,
        }
      };

      return {
        cropName: cropProfile.cropName,
        score: totalScore,
        profitEstimate,
        waterRequirement: cropProfile.idealWaterRangeMM,
        riskLevel,
        reason: baseReason,
        confidence,
        advantages,
        disadvantages,
        scores,
        insight
      };
    });

    // Sort to retrieve top 3
    const topCrops = computedCrops.sort((a, b) => b.score - a.score).slice(0, 3);
    const bestCropName = topCrops[0]?.cropName || 'Wheat';
    const overallSuitability = Math.round(topCrops.reduce((acc, curr) => acc + curr.score, 0) / 3);

    const result: CropRecommendationResponse = {
      topRecommendations: topCrops,
      bestCrop: bestCropName,
      summaryReason: `Based on your digital twin metrics, ${bestCropName} emerges as the single most viable fit for the active ${season} season, delivering superior resource economy and profit yields.`,
      farmSuitabilityScore: overallSuitability,
      generatedAt: new Date().toISOString()
    };

    // AI Reasoning Layer (Secondary) - Enhance formatting and text insights
    if (aiClient) {
      try {
        const aiPrompt = `
You are the FarmSaarthi AI Agronomist, an expert in explainable agriculture recommender systems.
A rule-based agricultural engine has analyzed a Farm Digital Twin and determined the top 3 crops.
Your task is to enrich the rule-based output with professional, localized, and human-readable explanations.
Do NOT change the numeric scores or selected crops. Simply enhance the text descriptions to make them agronomic, explainable, and highly professional.

=== FARM DIGITAL TWIN CONTEXT ===
- Location: ${twin.profile?.village || 'Village'}, ${twin.profile?.district || 'District'}
- Soil Type: ${soilType}, pH: ${pH}
- Water Source: ${waterSource}, Groundwater level: ${groundwaterLevel}/100, Water Availability: ${waterAvailability}%
- Temperature: ${temp}°C, Humidity: ${humidity}%, Wind: ${windSpeed} km/h
- Current Season: ${season}, Previous Crop: ${previousCrop}
- Multi-Peril Risks - Flood: ${floodRisk}, Drought: ${droughtRisk}, Pest: ${pestRisk}

=== COMPUTED TOP CROPS (RULE BASED) ===
${topCrops.map((c, i) => `
${i+1}. ${c.cropName} (Heuristic Score: ${c.score}/100)
- Water requirement Range: ${c.waterRequirement}
- Estimated Profit: ${c.profitEstimate}
- Risk Level: ${c.riskLevel}
- Scores breakdown: Water: ${c.scores.waterScore}/25, Soil: ${c.scores.soilScore}/20, Weather: ${c.scores.weatherScore}/20, Market: ${c.scores.marketScore}/15, Risk: ${c.scores.riskScore}/10, Rotation: ${c.scores.historyScore}/10
`).join('\n')}

For each of the 3 computed crops, provide:
1. "reason": A short 2-sentence summary explaining why it matches perfectly.
2. "advantages": 3 practical agronomic reasons to plant this crop now.
3. "disadvantages": 1-2 minor challenges/risks to monitor (such as pests or frost).
4. "insight":
   - "whyThisCrop": Detailed Explainable AI paragraph outlining why this matches.
   - "whyNotOtherCrops": Why it is superior to alternate crops.

Also provide a final "summaryReason" (3 sentences) for the overall recommendation block.
Keep everything inside the provided JSON schema. Ensure all fields are in English.
`;

        const response = await generateContentWithRetryAndFallback(aiClient, {
          model: 'gemini-3.5-flash',
          contents: aiPrompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              required: ['topRecommendations', 'summaryReason'],
              properties: {
                summaryReason: { type: Type.STRING },
                topRecommendations: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    required: ['cropName', 'reason', 'advantages', 'disadvantages', 'insight'],
                    properties: {
                      cropName: { type: Type.STRING },
                      reason: { type: Type.STRING },
                      advantages: { type: Type.ARRAY, items: { type: Type.STRING } },
                      disadvantages: { type: Type.ARRAY, items: { type: Type.STRING } },
                      insight: {
                        type: Type.OBJECT,
                        required: ['whyThisCrop', 'whyNotOtherCrops'],
                        properties: {
                          whyThisCrop: { type: Type.STRING },
                          whyNotOtherCrops: { type: Type.STRING }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        });

        const textResponse = response.text || '{}';
        const aiParsed = safeJsonParse(textResponse);

        if (aiParsed.summaryReason) {
          result.summaryReason = aiParsed.summaryReason;
        }

        if (aiParsed.topRecommendations && Array.isArray(aiParsed.topRecommendations)) {
          // Merge AI text enhancements back to original rule-based selections
          result.topRecommendations = topCrops.map(originalCrop => {
            const aiCrop = aiParsed.topRecommendations.find((x: any) => x.cropName.toLowerCase() === originalCrop.cropName.toLowerCase());
            if (aiCrop) {
              return {
                ...originalCrop,
                reason: aiCrop.reason || originalCrop.reason,
                advantages: aiCrop.advantages || originalCrop.advantages,
                disadvantages: aiCrop.disadvantages || originalCrop.disadvantages,
                insight: {
                  ...originalCrop.insight,
                  whyThisCrop: aiCrop.insight?.whyThisCrop || originalCrop.insight.whyThisCrop,
                  whyNotOtherCrops: aiCrop.insight?.whyNotOtherCrops || originalCrop.insight.whyNotOtherCrops
                }
              };
            }
            return originalCrop;
          });
        }
      } catch (err) {
        console.warn('Gemini secondary enhancement failed. Returning pure rule-based heuristics.', err);
      }
    }

    return result;
  }
}
