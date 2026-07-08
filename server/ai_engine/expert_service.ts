import { cropHealthRepositoryInstance } from '../crop_health/crop_health_repository';
import { ExpertCase, CropDiagnosis } from '../../src/types/crop_health';

export class ExpertService {
  /**
   * Evaluates if a given AI confidence score requires human agronomist review
   */
  public evaluateEscalation(confidence: number): boolean {
    return confidence < 80; // Grounded 80% threshold requirement
  }

  /**
   * Registers a case in the expert queue
   */
  public async createExpertCase(diagnosisId: string): Promise<ExpertCase | null> {
    const diagnoses = cropHealthRepositoryInstance.getDiagnoses();
    const target = diagnoses.find(d => d.id === diagnosisId);
    
    if (!target) {
      console.error(`[ExpertService] Diagnosis ${diagnosisId} not found, unable to escalate.`);
      return null;
    }

    const expertCase: ExpertCase = {
      id: `case_${Math.random().toString(36).substr(2, 9)}`,
      diagnosisId,
      status: 'Pending',
      assignedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    // Update diagnosis item in repository
    target.needsExpertReview = true;
    target.expertCase = expertCase;
    cropHealthRepositoryInstance.addDiagnosis(target); // Upsert

    console.log(`[ExpertService] Escalated diagnosis ${diagnosisId} to Expert Review Case ${expertCase.id}.`);
    return expertCase;
  }

  /**
   * Submits specialist feedback for an active Expert Case
   */
  public async submitExpertAdvice(
    diagnosisId: string,
    adviceText: string,
    officerName: string
  ): Promise<CropDiagnosis | null> {
    const updated = cropHealthRepositoryInstance.updateExpertCase(
      diagnosisId,
      'Reviewed',
      adviceText,
      officerName
    );
    if (updated) {
      console.log(`[ExpertService] Specialist ${officerName} submitted feedback for case ${diagnosisId}.`);
    }
    return updated;
  }

  /**
   * Retrieves all active expert cases pending officer review
   */
  public getPendingCases(): ExpertCase[] {
    const all = cropHealthRepositoryInstance.getExpertCases();
    return all.filter(c => c.status === 'Pending');
  }
}

export const expertServiceInstance = new ExpertService();
export default expertServiceInstance;
