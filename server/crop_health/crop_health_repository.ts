import fs from 'fs';
import path from 'path';
import { CropDiagnosis, ExpertCase, FollowUpReminder } from '../../src/types/crop_health';

export class CropHealthRepository {
  private diagnosesFilePath: string;
  private remindersFilePath: string;
  private diagnoses: CropDiagnosis[] = [];
  private reminders: FollowUpReminder[] = [];

  constructor() {
    this.diagnosesFilePath = path.join(process.cwd(), 'crop_diagnoses.json');
    this.remindersFilePath = path.join(process.cwd(), 'crop_reminders.json');
    this.loadData();
  }

  private loadData(): void {
    try {
      // 1. Diagnoses
      if (fs.existsSync(this.diagnosesFilePath)) {
        const data = fs.readFileSync(this.diagnosesFilePath, 'utf-8');
        this.diagnoses = JSON.parse(data);
      } else {
        this.diagnoses = this.getPreSeededDiagnoses();
        this.saveDiagnoses();
      }

      // 2. Reminders
      if (fs.existsSync(this.remindersFilePath)) {
        const data = fs.readFileSync(this.remindersFilePath, 'utf-8');
        this.reminders = JSON.parse(data);
      } else {
        this.reminders = this.getPreSeededReminders();
        this.saveReminders();
      }
    } catch (e) {
      console.error('Failed to load crop health data, using pre-seeded defaults:', e);
      this.diagnoses = this.getPreSeededDiagnoses();
      this.reminders = this.getPreSeededReminders();
    }
  }

  private saveDiagnoses(): void {
    try {
      fs.writeFileSync(this.diagnosesFilePath, JSON.stringify(this.diagnoses, null, 2), 'utf-8');
    } catch (e) {
      console.error('Failed to save crop diagnoses to disk:', e);
    }
  }

  private saveReminders(): void {
    try {
      fs.writeFileSync(this.remindersFilePath, JSON.stringify(this.reminders, null, 2), 'utf-8');
    } catch (e) {
      console.error('Failed to save crop reminders to disk:', e);
    }
  }

  // --- API Methods ---

  public getDiagnoses(): CropDiagnosis[] {
    return this.diagnoses;
  }

  public getDiagnosisById(id: string): CropDiagnosis | null {
    return this.diagnoses.find((d) => d.id === id) || null;
  }

  public addDiagnosis(diagnosis: CropDiagnosis): void {
    this.diagnoses.unshift(diagnosis);
    this.saveDiagnoses();

    // Auto-create reminder if follow-up days > 0
    if (diagnosis.followUpAfterDays > 0) {
      const targetDate = new Date();
      targetDate.setDate(targetDate.getDate() + diagnosis.followUpAfterDays);
      
      const reminder: FollowUpReminder = {
        id: 'rem_' + Math.random().toString(36).substr(2, 9),
        diagnosisId: diagnosis.id,
        cropType: diagnosis.symptom.cropType,
        diseaseName: diagnosis.diseaseName,
        reminderDate: targetDate.toISOString(),
        completed: false
      };
      
      this.addReminder(reminder);
    }
  }

  public updateDiagnosis(updated: CropDiagnosis): void {
    const idx = this.diagnoses.findIndex((d) => d.id === updated.id);
    if (idx !== -1) {
      this.diagnoses[idx] = updated;
      this.saveDiagnoses();
    }
  }

  public getExpertCases(): ExpertCase[] {
    return this.diagnoses
      .filter((d) => d.needsExpertReview && d.expertCase)
      .map((d) => d.expertCase!);
  }

  public updateExpertCase(diagnosisId: string, status: any, advice?: string, officerName?: string): CropDiagnosis | null {
    const diagnosis = this.getDiagnosisById(diagnosisId);
    if (diagnosis && diagnosis.expertCase) {
      diagnosis.expertCase.status = status;
      diagnosis.expertCase.updatedAt = new Date().toISOString();
      if (advice) {
        diagnosis.expertCase.expertAdvice = advice;
      }
      if (officerName) {
        diagnosis.expertCase.officerName = officerName;
      }
      this.updateDiagnosis(diagnosis);
      return diagnosis;
    }
    return null;
  }

  public getReminders(): FollowUpReminder[] {
    return this.reminders;
  }

  public addReminder(reminder: FollowUpReminder): void {
    this.reminders.unshift(reminder);
    this.saveReminders();
  }

  public markReminderCompleted(reminderId: string): void {
    const idx = this.reminders.findIndex((r) => r.id === reminderId);
    if (idx !== -1) {
      this.reminders[idx].completed = true;
      this.saveReminders();
    }
  }

  public clearAll(): void {
    this.diagnoses = [];
    this.reminders = [];
    this.saveDiagnoses();
    this.saveReminders();
  }

  // --- Pre-seeded mock data ---

  private getPreSeededDiagnoses(): CropDiagnosis[] {
    const d1: CropDiagnosis = {
      id: 'diag_1',
      timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(), // 5 days ago
      symptom: {
        textDescription: 'My tomato leaves have water-soaked dark patches that are spreading rapidly.',
        photoUrl: 'https://images.unsplash.com/photo-1592417817098-8f3d6eb19675?auto=format&fit=crop&q=80&w=400',
        cropType: 'Tomato',
        symptomSeverity: 'HIGH'
      },
      diseaseName: 'Tomato Late Blight',
      confidence: 94,
      severity: 'HIGH',
      possibleCauses: [
        'Prolonged leaf wetness due to overnight mist or rain',
        'Excessive humidity (above 85%) combined with warm days (18-24°C)',
        'Spore migration from neighboring infected solanaceous fields'
      ],
      immediateActions: [
        'Remove infected lower foliage and stems immediately; burn or bury them deep.',
        'Apply diluted Neem Oil solution or organic copper hydroxide foliar spray.',
        'Avoid overhead sprinkler irrigation to reduce leaf moisture.'
      ],
      preventiveActions: [
        'Prune bottom foliage to promote vertical air circulation.',
        'Maintain a wider crop spacing in subsequent seedings.',
        'Apply Trichoderma bio-fungicide to roots during transplantation.'
      ],
      recommendedExpert: 'Dr. Ramesh Patil (District Plant Pathologist)',
      followUpAfterDays: 5,
      confidenceReason: 'Multispectral analysis confirms high density of necrotic margins paired with powdery fungal borders matching late blight patterns.',
      needsExpertReview: false
    };

    const d2: CropDiagnosis = {
      id: 'diag_2',
      timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), // 2 days ago
      symptom: {
        textDescription: 'Paddy blades showing white spindle-like spots with brown outlines.',
        photoUrl: 'https://images.unsplash.com/photo-1530595467537-0b5996c41f2d?auto=format&fit=crop&q=80&w=400',
        cropType: 'Rice',
        symptomSeverity: 'MEDIUM'
      },
      diseaseName: 'Rice Leaf Blast',
      confidence: 88,
      severity: 'MEDIUM',
      possibleCauses: [
        'Excess nitrogenous fertilizer application fueling tender vegetative growth',
        'High humidity (>90%) with cool night temperatures (20-24°C)',
        'Susceptible crop cultivar'
      ],
      immediateActions: [
        'Suspend immediate nitrogen top-dressings (urea) temporarily.',
        'Spray bio-control agent Pseudomonas fluorescens at 10g per liter.'
      ],
      preventiveActions: [
        'Use balanced N-P-K nutrient distribution schemas.',
        'Sow blast-resistant varieties like Swarna Sub-1.',
        'Burn stubble after harvest to eliminate overwintering mycelia.'
      ],
      recommendedExpert: 'Smt. Kavitha Rao (Assistant Agriculture Officer)',
      followUpAfterDays: 7,
      confidenceReason: 'Biconical leaf lesion outlines and light ash centers match classical Magnaporthe oryzae patterns under 88% confidence threshold.',
      needsExpertReview: false
    };

    const d3: CropDiagnosis = {
      id: 'diag_3',
      timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(), // 1 day ago
      symptom: {
        textDescription: 'Wheat leaf blades are covered in orange-red powdery blisters. It wipes off easily onto my fingers.',
        photoUrl: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&q=80&w=400',
        cropType: 'Wheat',
        symptomSeverity: 'CRITICAL'
      },
      diseaseName: 'Wheat Leaf Rust (Puccinia recondita)',
      confidence: 72, // Confidence < 80, triggers expert escalation
      severity: 'CRITICAL',
      possibleCauses: [
        'High humidity coupled with mild temperatures (15-22°C)',
        'Presence of alternative hosts near the plot boundaries',
        'Airborne spore deposition from Southern wheat corridors'
      ],
      immediateActions: [
        'Apply protective copper dust or micronized sulfur powder immediately.',
        'Limit movement across infected rows to prevent mechanical spore dispersal.'
      ],
      preventiveActions: [
        'Sow rust-resistant wheat varieties (e.g., HD 3086).',
        'Eradicate alternative barberry hosts from field bounds.'
      ],
      recommendedExpert: 'Dr. Anand Deshmukh (Wheat Pathologist, KVK)',
      followUpAfterDays: 3,
      confidenceReason: 'Pustule structure exhibits characteristics of leaf rust, but overlap with stripe rust species lowers automated confidence to 72%.',
      needsExpertReview: true,
      expertCase: {
        id: 'case_3',
        diagnosisId: 'diag_3',
        status: 'Under Review',
        officerName: 'Dr. Anand Deshmukh',
        assignedAt: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString()
      }
    };

    return [d3, d2, d1];
  }

  private getPreSeededReminders(): FollowUpReminder[] {
    return [
      {
        id: 'rem_1',
        diagnosisId: 'diag_1',
        cropType: 'Tomato',
        diseaseName: 'Tomato Late Blight',
        reminderDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString(), // Tomorrow
        completed: false
      },
      {
        id: 'rem_2',
        diagnosisId: 'diag_2',
        cropType: 'Rice',
        diseaseName: 'Rice Leaf Blast',
        reminderDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(), // in 5 days
        completed: false
      }
    ];
  }
}

export const cropHealthRepositoryInstance = new CropHealthRepository();
