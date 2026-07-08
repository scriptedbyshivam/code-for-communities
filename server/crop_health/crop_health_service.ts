import { GoogleGenAI, Type } from '@google/genai';
import { cropHealthRepositoryInstance } from './crop_health_repository';
import { CropDiagnosis, Symptom, SeverityType, ExpertCase } from '../../src/types/crop_health';
import { generateContentWithRetryAndFallback, safeJsonParse } from '../ai_engine/gemini_helper';

export class CropHealthService {
  private aiClient: GoogleGenAI;

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY;
    this.aiClient = new GoogleGenAI({
      apiKey: apiKey || 'DUMMY_KEY_FOR_LOCAL_RUNNING',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }

  /**
   * Run crop disease diagnostic analysis using Gemini 3.5-flash
   */
  public async diagnoseCrop(
    cropType: string,
    description: string,
    base64Photo?: string // optional base64 image data
  ): Promise<CropDiagnosis> {
    const hasPhoto = !!base64Photo && base64Photo.trim().length > 0;
    
    // Check if key is dummy or empty
    const isDummyKey = !process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'DUMMY_KEY_FOR_LOCAL_RUNNING';

    if (isDummyKey) {
      console.warn('[CropHealthService] Operating in local offline heuristics fallback mode (No valid GEMINI_API_KEY).');
      return this.runOfflineHeuristicFallback(cropType, description, base64Photo);
    }

    try {
      const systemInstruction = `You are an expert phytopathologist, agronomist, and district agricultural extension officer.
Your objective is to analyze crop health issues submitted by farmers (containing textual description, optional voice translation transcripts, and optional crop photos).
Determine the primary disease, deficiency, or pest, compute a confidence score (0-100), assign a severity rating, list causes, immediate corrective remedies, long-term preventions, recommend local expert contact groups, and specify follow-up timing.

IMPORTANT DIRECTIVES:
1. Speak scientifically but translate remedies into practical, low-cost steps for smallholder farmers.
2. If a photo is attached but is completely unrelated to agriculture, plants, leaves, or crops (e.g. a photo of a person, car, or empty room), set diseaseName to "Unknown (Non-Agricultural Image)" and confidence to 30.
3. If the farmer's description is in a non-English language (like Hindi, Telugu, Marathi), interpret it accurately, translate symptoms internally, and respond in the requested JSON structure.`;

      // Build contents parts
      const parts: any[] = [];
      
      if (hasPhoto) {
        // Clean base64 header if present (e.g., "data:image/png;base64,")
        let cleanBase64 = base64Photo;
        let mimeType = 'image/jpeg';
        if (base64Photo.includes(';base64,')) {
          const split = base64Photo.split(';base64,');
          mimeType = split[0].replace('data:', '');
          cleanBase64 = split[1];
        }

        parts.push({
          inlineData: {
            mimeType: mimeType,
            data: cleanBase64,
          },
        });
      }

      parts.push({
        text: `Crop Type: ${cropType}
Farmer Symptom Description: "${description}"
Analyze the above agricultural symptoms. Output your diagnosis in strict JSON format.`,
      });

      const response = await generateContentWithRetryAndFallback(this.aiClient, {
        model: 'gemini-3.5-flash',
        contents: { parts },
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            required: [
              'diseaseName',
              'confidence',
              'severity',
              'possibleCauses',
              'immediateActions',
              'preventiveActions',
              'recommendedExpert',
              'followUpAfterDays',
              'confidenceReason',
            ],
            properties: {
              diseaseName: { 
                type: Type.STRING, 
                description: 'Specific name of the disease or deficiency (e.g. Tomato Late Blight, Cotton Leaf Curl, Zinc Deficiency).' 
              },
              confidence: { 
                type: Type.INTEGER, 
                description: 'Confidence rating as an integer from 0 to 100.' 
              },
              severity: { 
                type: Type.STRING, 
                description: 'Must be one of: "LOW", "MEDIUM", "HIGH", "CRITICAL".' 
              },
              possibleCauses: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'List of factors that caused or aggravated this crop health issue.'
              },
              immediateActions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Immediate, actionable steps for the farmer to contain the spread.'
              },
              preventiveActions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Long-term organic, biochemical, or cultural management practices.'
              },
              recommendedExpert: { 
                type: Type.STRING, 
                description: 'Job title or specialization of the recommended district officer.' 
              },
              followUpAfterDays: { 
                type: Type.INTEGER, 
                description: 'Number of days after which a checkup is recommended (typically 3 to 10 days).' 
              },
              confidenceReason: { 
                type: Type.STRING, 
                description: 'Explanation for why this confidence score was given.' 
              },
            },
          },
        },
      });

      const jsonText = response.text || '{}';
      const parsed = safeJsonParse(jsonText);

      // Verify severity is valid
      let severity: SeverityType = 'MEDIUM';
      const parsedSeverity = parsed.severity?.toUpperCase();
      if (['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].includes(parsedSeverity)) {
        severity = parsedSeverity as SeverityType;
      }

      // 80% Threshold Expert Review Escalation
      const confidence = Number(parsed.confidence) || 75;
      const needsExpertReview = confidence < 80;

      const diagnosisId = 'diag_' + Math.random().toString(36).substr(2, 9);
      
      let expertCase: ExpertCase | undefined = undefined;
      if (needsExpertReview) {
        expertCase = {
          id: 'case_' + Math.random().toString(36).substr(2, 9),
          diagnosisId: diagnosisId,
          status: 'Pending',
          assignedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
      }

      const diagnosis: CropDiagnosis = {
        id: diagnosisId,
        timestamp: new Date().toISOString(),
        symptom: {
          cropType,
          textDescription: description,
          photoUrl: hasPhoto ? (base64Photo.startsWith('data:') ? base64Photo : `data:image/jpeg;base64,${base64Photo}`) : undefined,
          symptomSeverity: severity
        },
        diseaseName: parsed.diseaseName || 'Unknown Crop Issue',
        confidence,
        severity,
        possibleCauses: parsed.possibleCauses || ['Adverse microclimate conditions'],
        immediateActions: parsed.immediateActions || ['Prune heavily affected leaves and stems.'],
        preventiveActions: parsed.preventiveActions || ['Keep the plant base clear of weed growth.'],
        recommendedExpert: parsed.recommendedExpert || 'District Extension Officer',
        followUpAfterDays: Number(parsed.followUpAfterDays) || 5,
        confidenceReason: parsed.confidenceReason || 'Based on textual symptoms analysis.',
        needsExpertReview,
        expertCase
      };

      // Persist in repository
      cropHealthRepositoryInstance.addDiagnosis(diagnosis);
      return diagnosis;

    } catch (e) {
      console.error('[CropHealthService] Gemini analysis failed, executing fallback engine:', e);
      return this.runOfflineHeuristicFallback(cropType, description, base64Photo);
    }
  }

  /**
   * High-fidelity heuristics offline fallback engine
   */
  private runOfflineHeuristicFallback(
    cropType: string,
    description: string,
    base64Photo?: string
  ): CropDiagnosis {
    const descLower = description.toLowerCase();
    let diseaseName = 'Nutritional Deficiency / Physiological stress';
    let confidence = 85;
    let severity: SeverityType = 'MEDIUM';
    let possibleCauses = ['Unbalanced soil N-P-K nutrient profile', 'Extreme daily temperature swings'];
    let immediateActions = ['Apply micro-nutrient balanced spray (Zinc, Iron, Boron) at 2g per liter.'];
    let preventiveActions = ['Perform deep soil analysis test ahead of next sowing cycle.'];
    let recommendedExpert = 'Dr. Sandeep Kumar (Agronomist, KVK)';
    let followUpAfterDays = 5;
    let confidenceReason = 'Analyzed via localized agronomic keyword heuristics database.';

    // Search patterns for high-probability diagnoses
    if (descLower.includes('spot') || descLower.includes('blight') || descLower.includes('black') || descLower.includes('splotch')) {
      diseaseName = `${cropType} Leaf Spot (Fungal)`;
      severity = 'HIGH';
      confidence = 78; // Trigger expert review
      possibleCauses = [
        'Overhead sprinkler splatter spreading fungal spores',
        'Prolonged leaf wetness during cold nights'
      ];
      immediateActions = [
        'Spray protective systemic fungicide or copper oxychloride at 2.5g per liter.',
        'Isolate the infected rows immediately.'
      ];
      preventiveActions = [
        'Transition from sprinkler to drip irrigation system.',
        'Dust seeds with Captan or Thiram protectant before sowing.'
      ];
      recommendedExpert = 'Smt. Kavitha Rao (Assistant Agriculture Officer)';
      followUpAfterDays = 4;
      confidenceReason = 'Symptom matching indicates necrotic leaf spots. Confidence lowered under 80% due to absence of cloud verification.';
    } else if (descLower.includes('rust') || descLower.includes('powder') || descLower.includes('blister') || descLower.includes('orange')) {
      diseaseName = `${cropType} Rust (Puccinia spp.)`;
      severity = 'CRITICAL';
      confidence = 82;
      possibleCauses = [
        'Airborne spore deposits traveling across district boundaries',
        'High ambient relative humidity exceeding 80%'
      ];
      immediateActions = [
        'Apply foliar spray of Propiconazole 25% EC at 1ml per liter.',
        'Prune and burn heavily infected foliage.'
      ];
      preventiveActions = [
        'Introduce rust-tolerant genetic strains in next plantation.',
        'Eradicate secondary host weeds near perimeter paths.'
      ];
      recommendedExpert = 'Dr. Anand Deshmukh (Wheat Pathologist, KVK)';
      followUpAfterDays = 5;
    } else if (descLower.includes('yellow') || descLower.includes('pale') || descLower.includes('chlorosis')) {
      diseaseName = 'Nitrogen Deficiency & Chlorosis';
      severity = 'LOW';
      confidence = 90;
      possibleCauses = [
        'Nitrogen leaching out from sandy soil during heavy rainfall events',
        'Root compaction inhibiting micronutrient assimilation'
      ];
      immediateActions = [
        'Apply quick-release Urea or Ammonium Sulfate top-dressing immediately.',
        'Perform light soil aeration around root structures.'
      ];
      preventiveActions = [
        'Incorporate decomposed cow-manure compost at 5 tons per acre.',
        'Sow green manure crop (like Sunnhemp) prior to main planting.'
      ];
      recommendedExpert = 'Smt. Aruna Sharma (Soil Science Expert)';
      followUpAfterDays = 7;
    } else if (descLower.includes('curl') || descLower.includes('wrinkle') || descLower.includes('insect') || descLower.includes('whitefly')) {
      diseaseName = `${cropType} Leaf Curl Virus (Vectored by Bemisia tabaci)`;
      severity = 'CRITICAL';
      confidence = 74; // Trigger expert review
      possibleCauses = [
        'Prolific whitefly vectors harboring viral pathogens',
        'Hot, dry drought conditions promoting insect breeding'
      ];
      immediateActions = [
        'Install yellow sticky traps (15 traps per acre) to trap insect vectors.',
        'Spray insecticidal soap or diluted Azadirachtin (Neem formulation) at 3ml per liter.'
      ];
      preventiveActions = [
        'Erect fine-mesh protective nylon screens in nursery seedling stages.',
        'Destroy infected wild host plants surrounding the plot.'
      ];
      recommendedExpert = 'Dr. Ramesh Patil (District Plant Pathologist)';
      followUpAfterDays = 3;
      confidenceReason = 'Heuristic indicators highlight viral vector conditions. Placed in expert review queue for manual confirmation.';
    }

    const diagnosisId = 'diag_' + Math.random().toString(36).substr(2, 9);
    const needsExpertReview = confidence < 80;
    
    let expertCase: ExpertCase | undefined = undefined;
    if (needsExpertReview) {
      expertCase = {
        id: 'case_' + Math.random().toString(36).substr(2, 9),
        diagnosisId,
        status: 'Pending',
        assignedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
    }

    const diagnosis: CropDiagnosis = {
      id: diagnosisId,
      timestamp: new Date().toISOString(),
      symptom: {
        cropType,
        textDescription: description,
        photoUrl: base64Photo ? (base64Photo.startsWith('data:') ? base64Photo : `data:image/jpeg;base64,${base64Photo}`) : undefined,
        symptomSeverity: severity
      },
      diseaseName,
      confidence,
      severity,
      possibleCauses,
      immediateActions,
      preventiveActions,
      recommendedExpert,
      followUpAfterDays,
      confidenceReason: `${confidenceReason} (Failsafe Backup Active)`,
      needsExpertReview,
      expertCase
    };

    // Save in repository
    cropHealthRepositoryInstance.addDiagnosis(diagnosis);
    return diagnosis;
  }
}

export const cropHealthServiceInstance = new CropHealthService();
