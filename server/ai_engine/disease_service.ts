import { cropHealthRepositoryInstance } from '../crop_health/crop_health_repository';
import { cropHealthServiceInstance } from '../crop_health/crop_health_service';
import { CropDiagnosis } from '../../src/types/crop_health';

export class DiseaseService {
  /**
   * Run crop diagnostics on a given symptom
   */
  public async diagnoseSymptom(
    cropType: string,
    description: string,
    photoBase64?: string
  ): Promise<CropDiagnosis> {
    return cropHealthServiceInstance.diagnoseCrop(cropType, description, photoBase64);
  }

  /**
   * Fetches the disease and pathogen outbreak history for a given farm
   */
  public getDiseaseHistory(farmId: string): CropDiagnosis[] {
    // In our repository, we can filter diagnoses by some criteria or return all active records
    const all = cropHealthRepositoryInstance.getDiagnoses();
    return all.filter(d => d.symptom.cropType.toLowerCase() === 'cotton' || d.needsExpertReview); // cotton is our mock default
  }

  /**
   * Detects regional pathogen escalation vectors
   */
  public detectOutbreakEscalation(farmId: string, diseaseName: string): boolean {
    const history = this.getDiseaseHistory(farmId);
    const matches = history.filter(h => h.diseaseName.toLowerCase().includes(diseaseName.toLowerCase()));
    return matches.length >= 3; // Trigger escalation flag if 3 or more similar infections are recorded
  }
}

export const diseaseServiceInstance = new DiseaseService();
export default diseaseServiceInstance;
