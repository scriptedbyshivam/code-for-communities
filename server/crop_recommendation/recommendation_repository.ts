import fs from 'fs';
import path from 'path';
import { RecommendationHistory, CropRecommendationResponse } from '../../src/types/crop_recommendation';

export class RecommendationRepository {
  private filePath: string;
  private cache: RecommendationHistory[] = [];

  constructor() {
    this.filePath = path.join(process.cwd(), 'crop_recommendations.json');
    this.loadRecommendations();
  }

  private loadRecommendations(): void {
    try {
      if (fs.existsSync(this.filePath)) {
        const data = fs.readFileSync(this.filePath, 'utf-8');
        this.cache = JSON.parse(data);
      } else {
        this.cache = this.getPreSeededRecommendations();
        this.saveRecommendations();
      }
    } catch (err) {
      console.error('Failed to read crop recommendations from disk, using in-memory cache:', err);
      this.cache = this.getPreSeededRecommendations();
    }
  }

  private saveRecommendations(): void {
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(this.cache, null, 2), 'utf-8');
    } catch (err) {
      console.error('Failed to write crop recommendations to disk:', err);
    }
  }

  public getRecommendations(farmId?: string): RecommendationHistory[] {
    if (farmId) {
      return this.cache.filter(item => item.farmId === farmId);
    }
    return this.cache;
  }

  public addRecommendation(farmId: string, inputCriteria: any, response: CropRecommendationResponse): RecommendationHistory {
    const newRecord: RecommendationHistory = {
      id: `rec_${Date.now()}`,
      farmId,
      timestamp: new Date().toISOString(),
      inputCriteria,
      recommendation: response
    };

    this.cache.unshift(newRecord);
    this.saveRecommendations();
    return newRecord;
  }

  public clearAll(): void {
    this.cache = [];
    this.saveRecommendations();
  }

  private getPreSeededRecommendations(): RecommendationHistory[] {
    const now = new Date();
    return [
      {
        id: 'rec_pre_1',
        farmId: 'farm_active_twin',
        timestamp: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        inputCriteria: {
          soilType: 'Black Clayey Soil',
          pH: 6.8,
          waterSource: 'Borewell Irrigation',
          season: 'Kharif',
          prevCrops: ['Wheat']
        },
        recommendation: {
          bestCrop: 'Cotton',
          summaryReason: 'Cotton is the most compatible crop based on the deep clayey soil, high water holding capacity, and favorable vegetative indexes.',
          farmSuitabilityScore: 89,
          generatedAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString(),
          topRecommendations: [
            {
              cropName: 'Cotton',
              score: 89,
              profitEstimate: '₹85,000 - ₹1,15,000 / Acre',
              waterRequirement: '500-700 mm',
              riskLevel: 'LOW',
              reason: 'Excellent fit for Black Clayey Soil. Cotton exhibits high drought resistance under current summer wind trends and high market profitability indicators.',
              confidence: 89,
              advantages: [
                'Black soil has ideal water retention properties suitable for high fiber yields.',
                'Prevents soil nitrogen depletion when rotated after cereal crops like Wheat.',
                'Current cotton market prices are trending upwards by 12%.'
              ],
              disadvantages: [
                'Vulnerable to pink bollworm infestations if relative humidity spikes above 80%.'
              ],
              scores: {
                waterScore: 22,
                soilScore: 19,
                weatherScore: 18,
                marketScore: 14,
                riskScore: 8,
                historyScore: 8,
                totalScore: 89
              },
              insight: {
                whyThisCrop: 'Cotton matches the physical properties of clay soils perfectly, extracting deep moisture and thriving under 25-35°C ranges.',
                whyNotOtherCrops: 'Water-intensive crops such as Sugarcane should be avoided due to the moderate availability index of your borewell table.',
                contributions: {
                  soil: 21,
                  weather: 20,
                  water: 25,
                  satellite: 15,
                  market: 19
                }
              }
            },
            {
              cropName: 'Soybean',
              score: 78,
              profitEstimate: '₹60,000 - ₹85,000 / Acre',
              waterRequirement: '450-700 mm',
              riskLevel: 'LOW',
              reason: 'A short-duration legume crop that enriches nitrogen in soil. Highly compatible with loamy-clay soil textures.',
              confidence: 78,
              advantages: [
                'Improves biological nitrogen fixation, reducing future urea fertilizer costs.',
                'Low crop cycle duration (90-110 days) allows double-cropping in Rabi.',
                'Stable, reliable government minimum support price (MSP).'
              ],
              disadvantages: [
                'Requires balanced phosphorus applications for root nodulation.'
              ],
              scores: {
                waterScore: 19,
                soilScore: 16,
                weatherScore: 17,
                marketScore: 11,
                riskScore: 8,
                historyScore: 7,
                totalScore: 78
              },
              insight: {
                whyThisCrop: 'Soybean performs extremely well on loamy-clays and matches mild temperatures predicted over the next fortnight.',
                whyNotOtherCrops: 'Cereal crops like Maize yield less profit than legume options under these rotation schedules.',
                contributions: {
                  soil: 21,
                  weather: 22,
                  water: 24,
                  satellite: 15,
                  market: 18
                }
              }
            }
          ]
        }
      }
    ];
  }
}

export const recommendationRepositoryInstance = new RecommendationRepository();
