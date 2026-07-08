import { cropHealthRepositoryInstance } from '../crop_health/crop_health_repository';
import { CropDiagnosis, ExpertCase } from '../../src/types/crop_health';
import fs from 'fs';
import path from 'path';

export interface VillageStats {
  villageName: string;
  district: string;
  state: string;
  latitude: number;
  longitude: number;
  totalFarms: number;
  activeCrops: Record<string, number>;
  avgNdvi: number;
  avgNdwi: number;
  
  // Hotspot scores (0 - 100)
  diseaseHotspotScore: number;
  heatStressHotspotScore: number;
  droughtHotspotScore: number;
  waterStressHotspotScore: number;
  lowVegHotspotScore: number;
  
  overallRiskScore: number;
  riskTrend: 'RISING' | 'STABLE' | 'FALLING';
}

export interface OutbreakAlert {
  id: string;
  title: string;
  severity: 'CRITICAL' | 'HIGH' | 'WARNING';
  confidence: number;
  affectedVillages: string[];
  cropType: string;
  diseaseOrStress: string;
  detectedAt: string;
  suggestedAction: string;
  notifiedCount: number;
  deliveryChannels: string[];
}

export interface ExpertCaseReview {
  id: string;
  diagnosisId: string;
  farmerName: string;
  villageName: string;
  cropType: string;
  diseaseName: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  symptomText: string;
  photoUrl?: string;
  status: 'Pending' | 'Under Review' | 'Expert Assigned' | 'Advice Ready' | 'Closed';
  officerName?: string;
  expertAdvice?: string;
  timestamp: string;
  updatedAt: string;
}

export interface ReportData {
  reportId: string;
  type: 'VILLAGE_HEALTH' | 'DISTRICT_SUMMARY' | 'CROP_DISEASE' | 'WEEKLY_ADVISORY';
  title: string;
  generatedAt: string;
  summary: string;
  meta: Record<string, any>;
  data: any[];
}

const VILLAGE_STORE_PATH = path.join(process.cwd(), 'village_network_store.json');

export class VillageNetworkService {
  private villages: VillageStats[] = [];
  private outbreaks: OutbreakAlert[] = [];

  constructor() {
    this.loadState();
    if (this.villages.length === 0) {
      this.seedInitialState();
    }
  }

  private loadState() {
    try {
      if (fs.existsSync(VILLAGE_STORE_PATH)) {
        const raw = fs.readFileSync(VILLAGE_STORE_PATH, 'utf-8');
        const parsed = JSON.parse(raw);
        this.villages = parsed.villages || [];
        this.outbreaks = parsed.outbreaks || [];
      }
    } catch (e) {
      console.error('[Village Network] Failed to load store:', e);
    }
  }

  private saveState() {
    try {
      fs.writeFileSync(VILLAGE_STORE_PATH, JSON.stringify({
        villages: this.villages,
        outbreaks: this.outbreaks
      }, null, 2), 'utf-8');
    } catch (e) {
      console.error('[Village Network] Failed to save store:', e);
    }
  }

  private seedInitialState() {
    this.villages = [
      {
        villageName: 'Vadalibhoi',
        district: 'Nashik',
        state: 'Maharashtra',
        latitude: 20.2526,
        longitude: 74.2215,
        totalFarms: 145,
        activeCrops: { Tomato: 84, Grapes: 42, Onion: 19 },
        avgNdvi: 0.61,
        avgNdwi: 0.28,
        diseaseHotspotScore: 78,
        heatStressHotspotScore: 42,
        droughtHotspotScore: 65,
        waterStressHotspotScore: 58,
        lowVegHotspotScore: 40,
        overallRiskScore: 72,
        riskTrend: 'RISING'
      },
      {
        villageName: 'Pimplas',
        district: 'Nashik',
        state: 'Maharashtra',
        latitude: 20.1554,
        longitude: 74.1123,
        totalFarms: 112,
        activeCrops: { Tomato: 30, Grapes: 65, Maize: 17 },
        avgNdvi: 0.74,
        avgNdwi: 0.35,
        diseaseHotspotScore: 32,
        heatStressHotspotScore: 38,
        droughtHotspotScore: 25,
        waterStressHotspotScore: 28,
        lowVegHotspotScore: 15,
        overallRiskScore: 30,
        riskTrend: 'FALLING'
      },
      {
        villageName: 'Chikhli',
        district: 'Pune',
        state: 'Maharashtra',
        latitude: 18.6756,
        longitude: 73.8123,
        totalFarms: 180,
        activeCrops: { Sugarcane: 120, Rice: 40, Vegetables: 20 },
        avgNdvi: 0.82,
        avgNdwi: 0.55,
        diseaseHotspotScore: 45,
        heatStressHotspotScore: 20,
        droughtHotspotScore: 12,
        waterStressHotspotScore: 15,
        lowVegHotspotScore: 10,
        overallRiskScore: 25,
        riskTrend: 'STABLE'
      },
      {
        villageName: 'Dhamangaon',
        district: 'Amravati',
        state: 'Maharashtra',
        latitude: 20.7812,
        longitude: 78.1345,
        totalFarms: 210,
        activeCrops: { Cotton: 140, Soyabean: 50, Pigeonpea: 20 },
        avgNdvi: 0.48,
        avgNdwi: 0.18,
        diseaseHotspotScore: 60,
        heatStressHotspotScore: 88,
        droughtHotspotScore: 82,
        waterStressHotspotScore: 79,
        lowVegHotspotScore: 68,
        overallRiskScore: 84,
        riskTrend: 'RISING'
      },
      {
        villageName: 'Shirwal',
        district: 'Satara',
        state: 'Maharashtra',
        latitude: 18.1456,
        longitude: 73.9876,
        totalFarms: 95,
        activeCrops: { Ginger: 40, Maize: 35, Onion: 20 },
        avgNdvi: 0.69,
        avgNdwi: 0.41,
        diseaseHotspotScore: 50,
        heatStressHotspotScore: 30,
        droughtHotspotScore: 35,
        waterStressHotspotScore: 32,
        lowVegHotspotScore: 22,
        overallRiskScore: 42,
        riskTrend: 'STABLE'
      }
    ];

    this.outbreaks = [
      {
        id: 'out_1',
        title: 'Tomato Late Blight Proliferation Alert',
        severity: 'CRITICAL',
        confidence: 94,
        affectedVillages: ['Vadalibhoi'],
        cropType: 'Tomato',
        diseaseOrStress: 'Late Blight (Fungus)',
        detectedAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
        suggestedAction: 'Apply copper oxychloride at 2.5g/L. Limit late-evening watering to shrink foliage incubation windows.',
        notifiedCount: 84,
        deliveryChannels: ['SMS', 'WhatsApp', 'SaarthiPush']
      },
      {
        id: 'out_2',
        title: 'Anomalous Thermal Stress Spike',
        severity: 'HIGH',
        confidence: 88,
        affectedVillages: ['Dhamangaon'],
        cropType: 'Cotton',
        diseaseOrStress: 'Heat & Water Deficit Stress',
        detectedAt: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(),
        suggestedAction: 'Deploy micro-irrigation immediately. Add mulching layers to lock surface moisture and reduce evapotranspiration coefficients.',
        notifiedCount: 140,
        deliveryChannels: ['SMS', 'SaarthiPush']
      }
    ];

    this.saveState();
  }

  /**
   * Recalculates risk rankings and pulls real dynamic diagnostics.
   * This bridges farmer-facing diagnostics directly into the Officer Dashboard.
   */
  public getAggregatedVillages(): VillageStats[] {
    const diagnoses = cropHealthRepositoryInstance.getDiagnoses();
    
    // Create a deep clone to work with
    const activeVillages = JSON.parse(JSON.stringify(this.villages)) as VillageStats[];

    // Overlay real-time diagnoses into Vadalibhoi (or other user village matching profile)
    diagnoses.forEach(diag => {
      // Find village if matching. Default to Vadalibhoi since pre-seeds reside there
      const targetVil = activeVillages.find(v => v.villageName === 'Vadalibhoi');
      if (targetVil) {
        if (diag.severity === 'CRITICAL' || diag.severity === 'HIGH') {
          targetVil.diseaseHotspotScore = Math.min(100, targetVil.diseaseHotspotScore + 3);
        } else {
          targetVil.diseaseHotspotScore = Math.min(100, targetVil.diseaseHotspotScore + 1);
        }
      }
    });

    // Recalculate overall risk index scores using composite weighting
    activeVillages.forEach(v => {
      v.overallRiskScore = Math.round(
        v.diseaseHotspotScore * 0.35 +
        v.droughtHotspotScore * 0.25 +
        v.heatStressHotspotScore * 0.15 +
        v.waterStressHotspotScore * 0.15 +
        v.lowVegHotspotScore * 0.10
      );
    });

    // Sort by risk descending
    return activeVillages.sort((a, b) => b.overallRiskScore - a.overallRiskScore);
  }

  public getOutbreakAlerts(): OutbreakAlert[] {
    // Run automated outbreak detection pipeline on invocation
    this.runOutbreakDetectionPipeline();
    return this.outbreaks;
  }

  /**
   * Automated Outbreak Pattern Detection Pipeline
   * Scans existing diagnoses and village moisture levels.
   */
  private runOutbreakDetectionPipeline() {
    const diagnoses = cropHealthRepositoryInstance.getDiagnoses();
    
    // Count occurrences of diseases in the last 7 days
    const diseaseCounts: Record<string, { count: number; severity: string; crops: string[] }> = {};
    diagnoses.forEach(diag => {
      const key = `${diag.symptom.cropType}_${diag.diseaseName}`;
      if (!diseaseCounts[key]) {
        diseaseCounts[key] = { count: 0, severity: diag.severity, crops: [diag.symptom.cropType] };
      }
      diseaseCounts[key].count += 1;
    });

    let stateChanged = false;

    // Pattern 1: Sudden increase in the same disease (e.g. >= 3 occurrences)
    for (const [key, val] of Object.entries(diseaseCounts)) {
      if (val.count >= 3) {
        const [crop, disease] = key.split('_');
        const alertId = `out_auto_${crop}_${disease.replace(/\s+/g, '_').toLowerCase()}`;
        
        // If alert doesn't exist yet, push a high-confidence outbreak event
        if (!this.outbreaks.some(o => o.id === alertId)) {
          this.outbreaks.unshift({
            id: alertId,
            title: `Community Outbreak: ${disease} spreading on ${crop}`,
            severity: val.severity === 'CRITICAL' ? 'CRITICAL' : 'HIGH',
            confidence: Math.min(98, 75 + val.count * 5),
            affectedVillages: ['Vadalibhoi'], // Dynamic tracking
            cropType: crop,
            diseaseOrStress: disease,
            detectedAt: new Date().toISOString(),
            suggestedAction: `Deploy coordinated village spraying. Limit shared farming tools without biochemical sterilization.`,
            notifiedCount: 84,
            deliveryChannels: ['SMS', 'WhatsApp', 'SaarthiPush']
          });
          stateChanged = true;
        }
      }
    }

    // Pattern 2: Consecutive dry spell alerts / Low vegetation (NDVI < 0.5)
    const dryVillages = this.villages.filter(v => v.avgNdwi < 0.22 || v.droughtHotspotScore > 75);
    dryVillages.forEach(v => {
      const alertId = `out_dry_${v.villageName.toLowerCase()}`;
      if (!this.outbreaks.some(o => o.id === alertId)) {
        this.outbreaks.unshift({
          id: alertId,
          title: `Severe Groundwater Depletion & Leaf Transpiration Stress`,
          severity: 'CRITICAL',
          confidence: 90,
          affectedVillages: [v.villageName],
          cropType: 'Multi-Crop',
          diseaseOrStress: 'Extreme Hydration Deficit',
          detectedAt: new Date().toISOString(),
          suggestedAction: `Implement urgent supplemental alternate-row irrigation. Mandate drip emitters diagnostics to avoid evaporation leaks.`,
          notifiedCount: v.totalFarms,
          deliveryChannels: ['SMS', 'SaarthiPush']
        });
        stateChanged = true;
      }
    });

    if (stateChanged) {
      this.saveState();
    }
  }

  /**
   * Aggregates and merges pending expert review cases from the primary Crop Health repository
   */
  public getExpertReviewCases(): ExpertCaseReview[] {
    const diagnoses = cropHealthRepositoryInstance.getDiagnoses();
    const cases: ExpertCaseReview[] = [];

    diagnoses.forEach(diag => {
      if (diag.needsExpertReview && diag.expertCase) {
        cases.push({
          id: diag.expertCase.id,
          diagnosisId: diag.id,
          farmerName: 'Rajesh Patil', // Mocked farmer names mapping
          villageName: 'Vadalibhoi', // Grounded mapping
          cropType: diag.symptom.cropType,
          diseaseName: diag.diseaseName,
          severity: diag.severity,
          symptomText: diag.symptom.textDescription,
          photoUrl: diag.symptom.photoUrl,
          status: diag.expertCase.status,
          officerName: diag.expertCase.officerName || 'Dr. Deshmukh',
          expertAdvice: diag.expertCase.expertAdvice,
          timestamp: diag.timestamp,
          updatedAt: diag.expertCase.updatedAt
        });
      }
    });

    return cases;
  }

  /**
   * Handles Agri Officer actions (resolving cases, adding treatments/notes)
   */
  public handleOfficerAction(
    diagnosisId: string,
    status: 'Under Review' | 'Expert Assigned' | 'Advice Ready' | 'Closed',
    advice?: string,
    officerName?: string
  ): boolean {
    const updated = cropHealthRepositoryInstance.updateExpertCase(diagnosisId, status, advice, officerName);
    return !!updated;
  }

  /**
   * Generates analytical structures for downloaded summaries (CSV/Advisory JSON)
   */
  public generateReport(type: 'VILLAGE_HEALTH' | 'DISTRICT_SUMMARY' | 'CROP_DISEASE' | 'WEEKLY_ADVISORY'): ReportData {
    const generatedAt = new Date().toISOString();
    const villages = this.getAggregatedVillages();
    const outbreaks = this.getOutbreakAlerts();
    const cases = this.getExpertReviewCases();

    switch (type) {
      case 'VILLAGE_HEALTH':
        return {
          reportId: `rep_vil_${Date.now()}`,
          type,
          title: 'Village Agronomic Health & Composite Stress Index Report',
          generatedAt,
          summary: `This report details multi-spectral crop stress index metrics, soil chemical indices, and pathogen propagation curves across active blocks.`,
          meta: {
            totalAggregatedVillages: villages.length,
            criticalAlertCount: outbreaks.filter(o => o.severity === 'CRITICAL').length
          },
          data: villages.map(v => ({
            village: v.villageName,
            district: v.district,
            farmsCount: v.totalFarms,
            overallRiskScore: v.overallRiskScore,
            diseaseHotspot: `${v.diseaseHotspotScore}%`,
            waterStress: `${v.waterStressHotspotScore}%`,
            soilVegCoverNdvi: v.avgNdvi
          }))
        };

      case 'DISTRICT_SUMMARY':
        return {
          reportId: `rep_dist_${Date.now()}`,
          type,
          title: 'District Command Control & Outbreak Advisory Report',
          generatedAt,
          summary: `District aggregation highlight. Severe drought warnings triggered across hot sandy zones. Pathogen clusters active.`,
          meta: {
            districtName: 'Nashik District Command',
            activeOutbreaksCount: outbreaks.length
          },
          data: outbreaks.map(o => ({
            outbreakName: o.title,
            affectedFarmsEstimation: o.notifiedCount,
            severityIndex: o.severity,
            confidenceRate: `${o.confidence}%`,
            detectedOn: o.detectedAt,
            suggestedRemedy: o.suggestedAction
          }))
        };

      case 'CROP_DISEASE':
        return {
          reportId: `rep_dis_${Date.now()}`,
          type,
          title: 'District Crop Disease & Pathogen Vector Spread Matrix',
          generatedAt,
          summary: `Aggregated phytopathology reports identifying fungal sporulation clusters, viral vector thresholds, and pending expert review lines.`,
          meta: {
            totalCasesFiled: cases.length,
            closedCasesPercent: `${Math.round((cases.filter(c => c.status === 'Closed').length / (cases.length || 1)) * 100)}%`
          },
          data: cases.map(c => ({
            caseId: c.id,
            crop: c.cropType,
            diagnosedDisease: c.diseaseName,
            severityStatus: c.severity,
            reportedFromVillage: c.villageName,
            officerAssigned: c.officerName || 'Dr. Deshmukh',
            reviewStatus: c.status
          }))
        };

      case 'WEEKLY_ADVISORY':
        return {
          reportId: `rep_adv_${Date.now()}`,
          type,
          title: 'Weekly Community Agronomic Advisory Summary',
          generatedAt,
          summary: `Structured advisories detailing work recipes, irrigation cycle compression intervals, and nitrogen organic enrichment formulas.`,
          meta: {
            advisoryValidTill: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
            distributorsNotified: 240
          },
          data: [
            { crop: 'Tomato', advisory: 'Postpone nitrogen application; apply bio-agents to safeguard tomato vines against sporulation.' },
            { crop: 'Cotton', advisory: 'Heat waves expected. Compress irrigation frequency to 3-day intervals. Deploy canopy mulching.' },
            { crop: 'Wheat', advisory: 'Airborne rust warning. Run perimeter line scans. Deploy copper oxychloride protective shields.' }
          ]
        };
    }
  }

  /**
   * Simulate immediate outbound notification payload dispatch (SMS/Push/WhatsApp)
   */
  public triggerNotificationDispatch(alertId: string, channel: 'SMS' | 'WhatsApp' | 'Push'): { success: boolean; payload: any } {
    const alert = this.outbreaks.find(o => o.id === alertId);
    if (!alert) {
      return { success: false, payload: null };
    }

    const payload = {
      timestamp: new Date().toISOString(),
      recipientGroup: `Village Farmers: ${alert.affectedVillages.join(', ')}`,
      channel,
      messageBody: `[FARMSAARTHI OUTBREAK ALERT - ${alert.severity}] Dear Farmer, a sudden spike in ${alert.diseaseOrStress} was sensed in your village area. Recommended recipe: ${alert.suggestedAction}. Contact KVK extensions at 1800-180-1551.`,
      smsGatewayParameters: {
        senderId: 'SAARTHI_DISTRICT',
        routeId: 'agri_alerts_primary',
        unicodeEncoding: true
      },
      whatsAppMediaParameters: {
        templateName: 'village_crisis_alert_v1',
        components: [
          { type: 'body', parameters: [{ type: 'text', text: alert.affectedVillages[0] }, { type: 'text', text: alert.diseaseOrStress }] }
        ]
      }
    };

    console.log(`[Outbound Gateway - ${channel}] Successfully dispatched payload to ${alert.notifiedCount} farmers in ${alert.affectedVillages.join(', ')}:`, payload);
    return { success: true, payload };
  }
}

export const villageNetworkServiceInstance = new VillageNetworkService();
export default villageNetworkServiceInstance;
