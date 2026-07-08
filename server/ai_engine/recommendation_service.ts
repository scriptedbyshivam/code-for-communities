import { CropRecommendationEngine } from '../crop_recommendation/recommendation_engine';
import { recommendationRepositoryInstance } from '../crop_recommendation/recommendation_repository';
import { FarmDigitalTwinSummary } from './types';
import { CropRecommendationResponse, RecommendationHistory } from '../../src/types/crop_recommendation';
import { GoogleGenAI } from '@google/genai';

export class RecommendationService {
  /**
   * Generates dynamic high-fidelity crop recommendations grounded in the Farm Twin
   */
  public async generateRecommendations(
    twin: FarmDigitalTwinSummary,
    aiClient: GoogleGenAI | null
  ): Promise<CropRecommendationResponse> {
    return CropRecommendationEngine.computeRecommendations(twin, aiClient);
  }

  /**
   * Retrieves previous recommendation history for a farm block
   */
  public getHistory(farmId: string): RecommendationHistory[] {
    return recommendationRepositoryInstance.getRecommendations(farmId);
  }

  /**
   * Saves recommendations to the durable storage registry
   */
  public saveToRegistry(
    farmId: string,
    inputCriteria: any,
    recommendations: CropRecommendationResponse
  ): RecommendationHistory {
    return recommendationRepositoryInstance.addRecommendation(farmId, inputCriteria, recommendations);
  }
}

export const recommendationServiceInstance = new RecommendationService();
export default recommendationServiceInstance;
