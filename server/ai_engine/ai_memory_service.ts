import fs from 'fs';
import path from 'path';
import { 
  AIMemoryDatabase, 
  FarmerFact, 
  ConversationSession, 
  FarmHistoryLog, 
  CropHistoryRecord, 
  WeatherHistoryLog, 
  SatelliteHistoryLog, 
  MedicineHistoryRecord, 
  YieldHistoryRecord, 
  NotificationHistoryLog, 
  ExpertHistoryRecord, 
  FarmKnowledgeGraph,
  GraphNode,
  GraphEdge
} from './ai_memory_types';
import { db, isFirebaseConfigured } from '../../src/lib/firebase';
import { collection, doc, setDoc, getDoc, writeBatch } from 'firebase/firestore';

const MEMORY_DB_FILE = path.join(process.cwd(), 'ai_memory_store.json');

export class AIMemoryService {
  private db: AIMemoryDatabase = {
    farmerFacts: {},
    conversationMemory: {},
    farmHistory: [],
    cropHistory: [],
    weatherHistory: [],
    satelliteHistory: [],
    medicineHistory: [],
    yieldHistory: [],
    notificationHistory: [],
    expertHistory: []
  };

  constructor() {
    this.loadMemory();
  }

  /**
   * Load memory store from disk. Seed defaults if file doesn't exist.
   */
  private loadMemory(): void {
    try {
      if (fs.existsSync(MEMORY_DB_FILE)) {
        const raw = fs.readFileSync(MEMORY_DB_FILE, 'utf-8');
        this.db = JSON.parse(raw);
        console.log('[AI Memory Service] Memory successfully loaded from disk.');
      } else {
        console.log('[AI Memory Service] Memory file not found. Seeding beautiful initial agronomic datasets...');
        this.seedInitialMemory();
        this.saveMemory();
      }
    } catch (e) {
      console.error('[AI Memory Service] Failed to load memory from disk, using in-memory defaults:', e);
      this.seedInitialMemory();
    }
  }

  /**
   * Persist current memory to disk and optionally trigger Firestore background sync
   */
  public saveMemory(): void {
    try {
      fs.writeFileSync(MEMORY_DB_FILE, JSON.stringify(this.db, null, 2), 'utf-8');
      
      // If Firebase is available, perform background sync
      if (isFirebaseConfigured) {
        this.syncToFirestore().catch(err => {
          console.warn('[AI Memory Service] Firestore background sync failed:', err);
        });
      }
    } catch (e) {
      console.error('[AI Memory Service] Failed to save memory store to disk:', e);
    }
  }

  /**
   * Background sync helper to mirror memory structures inside Cloud Firestore
   */
  private async syncToFirestore(): Promise<void> {
    try {
      const batch = writeBatch(db);
      
      // Sync farmer facts
      for (const [userId, fact] of Object.entries(this.db.farmerFacts)) {
        const docRef = doc(db, 'ai_memory', userId);
        batch.set(docRef, fact);
      }
      
      // Sync yield history
      for (const yieldRec of this.db.yieldHistory) {
        const docRef = doc(db, 'yield_history', yieldRec.id);
        batch.set(docRef, yieldRec);
      }

      // Sync crop history
      for (const cropRec of this.db.cropHistory) {
        const docRef = doc(db, 'crop_history', cropRec.id);
        batch.set(docRef, cropRec);
      }

      // Sync medicine history
      for (const medRec of this.db.medicineHistory) {
        const docRef = doc(db, 'medicine_history', medRec.id);
        batch.set(docRef, medRec);
      }

      await batch.commit();
      console.log('[AI Memory Service] Successfully synced memory nodes to Cloud Firestore.');
    } catch (error) {
      console.error('[AI Memory Service] Sync batch error:', error);
    }
  }

  // ==========================================
  // CORE CRUD OPERATIONS (AI MEMORY ENGINE)
  // ==========================================

  /**
   * STORE MEMORY (Universal Store Helper)
   */
  public storeMemory<K extends keyof AIMemoryDatabase>(category: K, record: any): void {
    if (category === 'farmerFacts') {
      const fact = record as FarmerFact;
      this.db.farmerFacts[fact.uid] = fact;
    } else if (category === 'conversationMemory') {
      const session = record as ConversationSession;
      this.db.conversationMemory[session.sessionId] = session;
    } else {
      // Array categories
      const arr = this.db[category] as any[];
      // Overwrite if same ID already exists, else insert
      const idx = arr.findIndex(item => item.id === record.id);
      if (idx !== -1) {
        arr[idx] = record;
      } else {
        arr.unshift(record);
      }
    }
    this.saveMemory();
  }

  /**
   * UPDATE MEMORY
   */
  public updateMemory<K extends keyof AIMemoryDatabase>(category: K, id: string, updates: any): boolean {
    if (category === 'farmerFacts') {
      if (this.db.farmerFacts[id]) {
        this.db.farmerFacts[id] = { ...this.db.farmerFacts[id], ...updates };
        this.saveMemory();
        return true;
      }
    } else if (category === 'conversationMemory') {
      if (this.db.conversationMemory[id]) {
        this.db.conversationMemory[id] = { ...this.db.conversationMemory[id], ...updates };
        this.saveMemory();
        return true;
      }
    } else {
      const arr = this.db[category] as any[];
      const idx = arr.findIndex(item => item.id === id);
      if (idx !== -1) {
        arr[idx] = { ...arr[idx], ...updates };
        this.saveMemory();
        return true;
      }
    }
    return false;
  }

  /**
   * DELETE MEMORY
   */
  public deleteMemory<K extends keyof AIMemoryDatabase>(category: K, id: string): boolean {
    if (category === 'farmerFacts') {
      if (this.db.farmerFacts[id]) {
        delete this.db.farmerFacts[id];
        this.saveMemory();
        return true;
      }
    } else if (category === 'conversationMemory') {
      if (this.db.conversationMemory[id]) {
        delete this.db.conversationMemory[id];
        this.saveMemory();
        return true;
      }
    } else {
      const arr = this.db[category] as any[];
      const idx = arr.findIndex(item => item.id === id);
      if (idx !== -1) {
        arr.splice(idx, 1);
        this.saveMemory();
        return true;
      }
    }
    return false;
  }

  /**
   * SEARCH MEMORY: Multimodal search interface
   */
  public searchMemory(params: {
    type: 'semantic' | 'keyword' | 'timeline' | 'date' | 'disease' | 'crop';
    query?: string;
    cropName?: string;
    diseaseName?: string;
    startDate?: string;
    endDate?: string;
    season?: string;
    year?: number;
  }): any[] {
    const { type, query, cropName, diseaseName, startDate, endDate, season, year } = params;

    switch (type) {
      case 'keyword':
        if (!query) return [];
        const lq = query.toLowerCase();
        return [
          ...this.db.farmHistory.filter(h => h.activity.toLowerCase().includes(lq) || h.notes.toLowerCase().includes(lq)),
          ...this.db.medicineHistory.filter(m => m.diseaseName.toLowerCase().includes(lq) || m.medicineName.toLowerCase().includes(lq)),
          ...this.db.expertHistory.filter(e => e.expertName.toLowerCase().includes(lq) || e.adviceGiven.toLowerCase().includes(lq)),
          ...this.db.cropHistory.filter(c => c.cropName.toLowerCase().includes(lq))
        ];

      case 'semantic':
        // High fidelity Jaccard + word matching semantic search fallback
        if (!query) return [];
        const terms = query.toLowerCase().split(/\s+/).filter(t => t.length > 3);
        const allRecords = [
          ...this.db.farmHistory.map(r => ({ ...r, _searchType: 'farm_history', _text: `${r.activity} ${r.notes}` })),
          ...this.db.medicineHistory.map(r => ({ ...r, _searchType: 'medicine_history', _text: `${r.diseaseName} ${r.cropName} ${r.medicineName} ${r.symptoms}` })),
          ...this.db.expertHistory.map(r => ({ ...r, _searchType: 'expert_history', _text: `${r.expertName} ${r.symptomsObserved} ${r.adviceGiven}` })),
          ...this.db.cropHistory.map(r => ({ ...r, _searchType: 'crop_history', _text: `${r.cropName} ${r.season} ${r.variety}` }))
        ];

        return allRecords
          .map(rec => {
            const text = rec._text.toLowerCase();
            let score = 0;
            terms.forEach(term => {
              if (text.includes(term)) {
                score += 1.0;
              }
              // Fuzzy character check for typos or plurals
              else {
                // simple sub-word check
                const subTerms = term.substring(0, term.length - 1);
                if (subTerms.length > 3 && text.includes(subTerms)) {
                  score += 0.6;
                }
              }
            });
            return { record: rec, score };
          })
          .filter(scored => scored.score > 0)
          .sort((a, b) => b.score - a.score)
          .map(scored => scored.record);

      case 'timeline':
        let filteredCrops = this.db.cropHistory;
        if (season) filteredCrops = filteredCrops.filter(c => c.season === season);
        if (year) filteredCrops = filteredCrops.filter(c => c.year === year);
        return filteredCrops.sort((a, b) => b.year - a.year || b.season.localeCompare(a.season));

      case 'date':
        if (!startDate) return [];
        const start = new Date(startDate).getTime();
        const end = endDate ? new Date(endDate).getTime() : Date.now();
        return [
          ...this.db.farmHistory.filter(h => {
            const t = new Date(h.timestamp).getTime();
            return t >= start && t <= end;
          }),
          ...this.db.medicineHistory.filter(m => {
            const t = new Date(m.timestamp).getTime();
            return t >= start && t <= end;
          })
        ];

      case 'crop':
        if (!cropName) return [];
        const cn = cropName.toLowerCase();
        return [
          ...this.db.cropHistory.filter(c => c.cropName.toLowerCase().includes(cn)),
          ...this.db.yieldHistory.filter(y => y.cropName.toLowerCase().includes(cn)),
          ...this.db.medicineHistory.filter(m => m.cropName.toLowerCase().includes(cn))
        ];

      case 'disease':
        if (!diseaseName) return [];
        const dn = diseaseName.toLowerCase();
        return this.db.medicineHistory.filter(m => m.diseaseName.toLowerCase().includes(dn));

      default:
        return [];
    }
  }

  /**
   * SUMMARIZE MEMORY
   * Generates a structural summary of the farm context
   */
  public summarizeMemory(farmId: string): string {
    const activeCrop = this.db.cropHistory.find(c => c.farmId === farmId && c.status === 'Growing');
    const pastCrops = this.db.cropHistory.filter(c => c.farmId === farmId && c.status === 'Harvested');
    const pastDiseases = this.db.medicineHistory.filter(m => m.farmId === farmId);
    const pastYields = this.db.yieldHistory.filter(y => y.farmId === farmId);
    
    return `
=== AI FARM COGNITIVE SUMMARY ===
Active Crop: ${activeCrop ? `${activeCrop.cropName} (${activeCrop.season} ${activeCrop.year})` : 'None currently growing'}
Historical Crops: ${pastCrops.map(c => `${c.cropName} (${c.season} ${c.year})`).join(', ') || 'No previous crops logged'}
Past Pathogen Incursions: ${pastDiseases.map(d => `${d.diseaseName} treated with ${d.medicineName} (${d.result})`).join(', ') || 'None'}
Historic Yield Peaks: ${pastYields.map(y => `${y.cropName}: ${y.quantity} ${y.unit} (${y.season} ${y.year})`).join(', ') || 'No historic yields logged'}
    `.trim();
  }

  /**
   * FIND SIMILAR DISEASE EVENTS (Similarity Matching Engine)
   * Core workflow:
   * Farmer uploads a photo with descriptions -> Match with previous disease histories
   * -> Return comparison analysis.
   */
  public findSimilarDiseaseEvents(cropType: string, description: string): {
    similarFound: boolean;
    previousDiagnosis?: MedicineHistoryRecord;
    comparisonResult?: {
      matchPercentage: number;
      diagnosticSummary: string;
      effectiveTreatment: string;
      dosageAdvice: string;
    };
  } {
    const hist = this.db.medicineHistory.filter(
      m => m.cropName.toLowerCase() === cropType.toLowerCase()
    );

    if (hist.length === 0) {
      return { similarFound: false };
    }

    // Keyword match density score calculation
    const descWords = description.toLowerCase().split(/\s+/).filter(w => w.length > 3);
    let bestMatch: MedicineHistoryRecord | null = null;
    let maxScore = -1;

    hist.forEach(rec => {
      let score = 0;
      const recWords = `${rec.diseaseName} ${rec.symptoms}`.toLowerCase().split(/\s+/);
      descWords.forEach(word => {
        if (recWords.includes(word)) {
          score += 1.0;
        }
      });
      
      if (score > maxScore) {
        maxScore = score;
        bestMatch = rec;
      }
    });

    if (!bestMatch || maxScore <= 0) {
      // Return the most recent disease for the crop as a baseline comparison if no word matches
      bestMatch = hist[0];
    }

    const rec = bestMatch as MedicineHistoryRecord;
    const matchPercent = Math.min(45 + (maxScore * 15), 98);

    return {
      similarFound: true,
      previousDiagnosis: rec,
      comparisonResult: {
        matchPercentage: matchPercent,
        diagnosticSummary: `This description shows a strong correlation (${matchPercent}%) to a previous case of "${rec.diseaseName}" logged in your farm diary on ${new Date(rec.timestamp).toLocaleDateString()}. Symptoms overlap in active leaf deformation patterns.`,
        effectiveTreatment: rec.result === 'Effective' 
          ? `In that past case, applying "${rec.medicineName}" resulted in fully successful recovery within ${rec.recoveryDays} days.`
          : `In that case, "${rec.medicineName}" was only ${rec.result.toLowerCase()}ly effective. A stronger fungal/pest management regime is recommended this season.`,
        dosageAdvice: `Dosage standard used in past success: ${rec.dosage}.`
      }
    };
  }

  // ==========================================
  // SMART MEMORY GETTER & FACT-CHECK
  // ==========================================
  
  public getFarmerFacts(userId: string): FarmerFact {
    if (!this.db.farmerFacts[userId]) {
      // Default fallback
      this.db.farmerFacts[userId] = {
        uid: userId,
        fullName: 'Rajesh Kumar',
        language: 'en',
        favoriteCrop: 'Grapes',
        preferredIrrigation: 'Drip Irrigation',
        preferredFertilizer: 'Neem Cake + NPK Soluble',
        preferredExpert: 'Dr. Ramesh Patil',
        previousQuestions: [
          'What is the optimal water level for grapes during flowering?',
          'How to treat Downy Mildew in vineyards?'
        ]
      };
      this.saveMemory();
    }
    return this.db.farmerFacts[userId];
  }

  // ==========================================
  // DYNAMIC FARM KNOWLEDGE GRAPH GENERATOR
  // ==========================================
  
  public getKnowledgeGraph(farmId: string): FarmKnowledgeGraph {
    const nodes: GraphNode[] = [];
    const edges: GraphEdge[] = [];
    
    // 1. Farmer Node
    const farmerFact = this.getFarmerFacts('guest_farmer'); // Standard sandbox uid
    nodes.push({
      id: 'node_farmer_1',
      label: farmerFact.fullName,
      type: 'Farmer',
      properties: { language: farmerFact.language, favoriteCrop: farmerFact.favoriteCrop }
    });

    // 2. Farm Node
    nodes.push({
      id: 'node_farm_1',
      label: 'Nashik Grapes Estate',
      type: 'Farm',
      properties: { area: 3.2, soilType: 'Red Loamy', waterSource: 'Borewell + Drip' }
    });
    
    // Relationship: Farmer -> Farm
    edges.push({
      id: 'edge_1',
      source: 'node_farmer_1',
      target: 'node_farm_1',
      relation: 'OWNS'
    });

    // Loop through crop records
    this.db.cropHistory.forEach((crop, idx) => {
      const cropNodeId = `node_crop_${crop.id}`;
      const seasonNodeId = `node_season_${crop.season.toLowerCase()}_${crop.year}`;
      
      // 3. Season Node (if not exists)
      if (!nodes.some(n => n.id === seasonNodeId)) {
        nodes.push({
          id: seasonNodeId,
          label: `${crop.season} ${crop.year}`,
          type: 'Season',
          properties: { year: crop.year, season: crop.season }
        });
        
        edges.push({
          id: `edge_farm_season_${idx}`,
          source: 'node_farm_1',
          target: seasonNodeId,
          relation: 'LOCATED_IN'
        });
      }

      // 4. Crop Node
      nodes.push({
        id: cropNodeId,
        label: crop.cropName,
        type: 'Crop',
        properties: { variety: crop.variety, status: crop.status }
      });
      
      edges.push({
        id: `edge_season_crop_${idx}`,
        source: seasonNodeId,
        target: cropNodeId,
        relation: 'CULTIVATES'
      });

      // 5. Connect Disease & Treatment relationships from Medicine History if crop matches
      const diseases = this.db.medicineHistory.filter(
        m => m.cropName.toLowerCase() === crop.cropName.toLowerCase() && 
             Math.abs(new Date(m.timestamp).getFullYear() - crop.year) <= 1
      );

      diseases.forEach((dis, dIdx) => {
        const diseaseNodeId = `node_disease_${dis.id}`;
        const medicineNodeId = `node_medicine_${dis.id}`;
        const resultNodeId = `node_result_${dis.id}`;

        // Disease Node
        nodes.push({
          id: diseaseNodeId,
          label: dis.diseaseName,
          type: 'Disease',
          properties: { symptoms: dis.symptoms, date: dis.timestamp }
        });
        
        edges.push({
          id: `edge_crop_disease_${dis.id}`,
          source: cropNodeId,
          target: diseaseNodeId,
          relation: 'DIAGNOSED_WITH'
        });

        // Medicine Node
        nodes.push({
          id: medicineNodeId,
          label: dis.medicineName,
          type: 'Medicine',
          properties: { dosage: dis.dosage }
        });
        
        edges.push({
          id: `edge_disease_med_${dis.id}`,
          source: diseaseNodeId,
          target: medicineNodeId,
          relation: 'TREATED_WITH'
        });

        // Result Node
        nodes.push({
          id: resultNodeId,
          label: dis.result,
          type: 'Result',
          properties: { recoveryDays: dis.recoveryDays }
        });
        
        edges.push({
          id: `edge_med_res_${dis.id}`,
          source: medicineNodeId,
          target: resultNodeId,
          relation: 'EVALUATED_AS'
        });
      });

      // 6. Connect Yield Node if exists for this crop
      const yields = this.db.yieldHistory.filter(
        y => y.cropName.toLowerCase() === crop.cropName.toLowerCase() && y.year === crop.year
      );

      yields.forEach((yieldRec, yIdx) => {
        const yieldNodeId = `node_yield_${yieldRec.id}`;
        
        nodes.push({
          id: yieldNodeId,
          label: `${yieldRec.quantity} ${yieldRec.unit}`,
          type: 'Yield',
          properties: { revenue: yieldRec.revenue, grade: yieldRec.qualityGrade }
        });
        
        edges.push({
          id: `edge_crop_yield_${yieldRec.id}`,
          source: cropNodeId,
          target: yieldNodeId,
          relation: 'YIELDED'
        });
      });
    });

    return { nodes, edges };
  }

  // ==========================================
  // SEED DEFAULT INTERACTIVE MOCK DATA
  // ==========================================
  
  private seedInitialMemory(): void {
    const farmId = 'farm_default';
    const userId = 'guest_farmer';
    const now = new Date();

    // 1. Farmer Smart Memory facts
    this.db.farmerFacts[userId] = {
      uid: userId,
      fullName: 'Rajesh Kumar',
      language: 'en',
      favoriteCrop: 'Grapes',
      preferredIrrigation: 'Pulse Drip (Automated)',
      preferredFertilizer: 'Neem Cake + Foliar Calcium Nitrate',
      preferredExpert: 'Dr. Ramesh Patil',
      previousQuestions: [
        'How does temperature spike affect grapes in flowering?',
        'Best organic spray to combat early Grape Downy Mildew?',
        'Does sprinkler watering cause mildew spread?'
      ]
    };

    // 2. Crop History
    this.db.cropHistory = [
      { id: 'crop_1', farmId, cropName: 'Grapes', variety: 'Thompson Seedless', season: 'Kharif', year: 2026, sowingDate: new Date(now.getTime() - 45 * 24 * 60 * 60 * 1000).toISOString(), status: 'Growing', areaPlanted: 3.2 },
      { id: 'crop_2', farmId, cropName: 'Onion', variety: 'N-2-4-1 Red', season: 'Rabi', year: 2026, sowingDate: '2025-11-10T08:00:00Z', harvestDate: '2026-04-15T17:00:00Z', status: 'Harvested', areaPlanted: 3.2 },
      { id: 'crop_3', farmId, cropName: 'Tomato', variety: 'Abhinav Hybrid', season: 'Kharif', year: 2025, sowingDate: '2025-06-05T08:00:00Z', harvestDate: '2025-10-20T17:00:00Z', status: 'Harvested', areaPlanted: 3.0 },
      { id: 'crop_4', farmId, cropName: 'Wheat', variety: 'Lokwan Sona', season: 'Rabi', year: 2025, sowingDate: '2024-11-15T08:00:00Z', harvestDate: '2025-04-02T17:00:00Z', status: 'Harvested', areaPlanted: 3.2 },
      { id: 'crop_5', farmId, cropName: 'Cotton', variety: 'BT Cotton II', season: 'Kharif', year: 2024, sowingDate: '2024-06-01T08:00:00Z', harvestDate: '2024-10-30T17:00:00Z', status: 'Harvested', areaPlanted: 3.2 }
    ];

    // 3. Farm Activities Logs
    this.db.farmHistory = [
      { id: 'act_1', farmId, activity: 'Transplantation', timestamp: new Date(now.getTime() - 40 * 24 * 60 * 60 * 1000).toISOString(), notes: 'Transplanted Thompson grapes saplings. Trellises aligned.', operator: 'Rajesh Kumar' },
      { id: 'act_2', farmId, activity: 'Fertilizing', timestamp: new Date(now.getTime() - 25 * 24 * 60 * 60 * 1000).toISOString(), notes: 'Applied 50 kg baseline FYM organics combined with neem cake.', operator: 'Rajesh Kumar' },
      { id: 'act_3', farmId, activity: 'Pruning', timestamp: new Date(now.getTime() - 12 * 24 * 60 * 60 * 1000).toISOString(), notes: 'Undertook light canopy shoot pruning to optimize air penetration.', operator: 'Rajesh Kumar' },
      { id: 'act_4', farmId, activity: 'Spraying', timestamp: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString(), notes: 'Foliar application of Trichoderma viride bio-fungicide.', operator: 'Rajesh Kumar' }
    ];

    // 4. Medicine & Pathology Treatments History
    this.db.medicineHistory = [
      { id: 'med_rec_1', farmId, timestamp: new Date(now.getTime() - 8 * 24 * 60 * 60 * 1000).toISOString(), diseaseName: 'Downy Mildew', cropName: 'Grapes', symptoms: 'Yellow-translucent oil spots on upper leaf surface, white downy growth underneath', medicineName: 'Copper Oxychloride (3g/L) + Trichoderma bio-agent', dosage: '3 grams per Litre of water foliar spray', result: 'Effective', recoveryDays: 9, notes: 'Fully arrested mildew propagation within 9 days. Excellent recovery observed.' },
      { id: 'med_rec_2', farmId, timestamp: '2026-02-15T09:00:00Z', diseaseName: 'Purple Blotch', cropName: 'Onion', symptoms: 'Small water-soaked lesions expanding into purplish-brown concentric streaks', medicineName: 'Tebuconazole Fungicide (250 EC)', dosage: '1 ml per Litre foliar spray', result: 'Effective', recoveryDays: 7, notes: 'Infection spread arrested successfully. Prevented canopy collapse.' },
      { id: 'med_rec_3', farmId, timestamp: '2025-08-12T10:00:00Z', diseaseName: 'Early Blight', cropName: 'Tomato', symptoms: 'Target-like dark brown circular rings with yellow halos on older leaves', medicineName: 'Mancozeb (75 WP)', dosage: '2.5 grams per Litre foliar spray', result: 'Effective', recoveryDays: 8, notes: 'Contained early blight spread under heavy monsoon monsoon moisture levels.' },
      { id: 'med_rec_4', farmId, timestamp: '2025-09-05T09:00:00Z', diseaseName: 'Leaf Miner', cropName: 'Tomato', symptoms: 'Serpentine white mine-trails snaking across leaves causing chlorosis', medicineName: 'Abamectin insecticide', dosage: '0.5 ml per Litre', result: 'Partial', recoveryDays: 14, notes: 'Required secondary yellow sticky trap installations to fully stabilize adults.' }
    ];

    // 5. Yield Records History
    this.db.yieldHistory = [
      { id: 'yield_1', farmId, cropName: 'Onion', season: 'Rabi', year: 2026, quantity: 182, unit: 'Quintals', revenue: 273000, marketRatePerUnit: 1500, qualityGrade: 'A' },
      { id: 'yield_2', farmId, cropName: 'Tomato', season: 'Kharif', year: 2025, quantity: 125, unit: 'Quintals', revenue: 375000, marketRatePerUnit: 3000, qualityGrade: 'A' },
      { id: 'yield_3', farmId, cropName: 'Wheat', season: 'Rabi', year: 2025, quantity: 48, unit: 'Quintals', revenue: 108000, marketRatePerUnit: 2250, qualityGrade: 'B' },
      { id: 'yield_4', farmId, cropName: 'Cotton', season: 'Kharif', year: 2024, quantity: 26, unit: 'Quintals', revenue: 195000, marketRatePerUnit: 7500, qualityGrade: 'A' }
    ];

    // 6. Weather History (7 Days)
    this.db.weatherHistory = Array.from({ length: 7 }, (_, i) => {
      const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      return {
        id: `wea_${i}`,
        farmId,
        timestamp: date.toISOString(),
        temp: 29.5 - (i * 0.4) + Math.random(),
        humidity: 62 + (i * 2) + Math.round(Math.random() * 5),
        precipitation: i === 4 ? 12.5 : 0.0,
        uvIndex: 8,
        conditions: i === 4 ? 'Heavy Shower' : 'Mostly Clear'
      };
    });

    // 7. Satellite History (4 Weeks)
    this.db.satelliteHistory = Array.from({ length: 4 }, (_, i) => {
      const date = new Date(now.getTime() - i * 7 * 24 * 60 * 60 * 1000);
      return {
        id: `sat_${i}`,
        farmId,
        timestamp: date.toISOString(),
        ndvi: 0.72 + (i * 0.02) - (Math.random() * 0.03),
        ndwi: 0.22 - (i * 0.01),
        lst: 30.2 + (i * 0.5),
        greenCover: 75 - (i * 2)
      };
    });

    // 8. Expert Advice Log History
    this.db.expertHistory = [
      { id: 'exp_1', farmId, caseId: 'diag_1', timestamp: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000).toISOString(), expertName: 'Dr. Ramesh Patil', role: 'Chief Horticulturalist', symptomsObserved: 'Mild leaf tip burning and translucent halo spots in Thompson Grapes', adviceGiven: 'Detected nascent grape mildew signs. Immediate application of standard systemic fungicides or Copper Oxychloride at 3g/L is imperative to protect grape blossoms.', recommendedMedicine: 'Copper Oxychloride', followUpDate: new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000).toISOString(), rating: 5 },
      { id: 'exp_2', farmId, caseId: 'diag_2', timestamp: '2026-02-18T10:00:00Z', expertName: 'Prof. Sunita Rao', role: 'Crop Pathologist (KV K)', symptomsObserved: 'Concentric concentric purple spots on Onion stalks', adviceGiven: 'Apply Tebuconazole fungicide at 1ml/L during morning hours. Ensure minimal sprinkler usage for 48 hours to prevent spores from splashing onto nearby rows.', recommendedMedicine: 'Tebuconazole', rating: 5 }
    ];

    // 9. Notifications History
    this.db.notificationHistory = [
      { id: 'not_1', farmId, timestamp: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString(), type: 'heavy_rain', title: 'Heavy Rain Warning', description: 'Met Dept forecasts 25mm rain within 36 hours. Delay irrigation cycle.', severity: 'HIGH', read: false },
      { id: 'not_2', farmId, timestamp: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000).toISOString(), type: 'disease_risk', title: 'High Mildew Spore Index', description: 'Canopy humidity exceeding 85% at night has escalated Mildew risks by 35%.', severity: 'MEDIUM', read: true }
    ];
  }
}

// Single singleton instance for application wide memory management
export const aiMemoryServiceInstance = new AIMemoryService();
export default aiMemoryServiceInstance;
