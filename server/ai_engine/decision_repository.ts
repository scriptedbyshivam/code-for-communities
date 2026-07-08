import fs from 'fs';
import path from 'path';
import { DecisionObject } from './types';

export class DecisionRepository {
  private filePath: string;
  private memoryCache: DecisionObject[] = [];

  constructor() {
    this.filePath = path.join(process.cwd(), 'decisions.json');
    this.loadDecisions();
  }

  /**
   * Load decisions from disk or pre-seed defaults if empty
   */
  private loadDecisions(): void {
    try {
      if (fs.existsSync(this.filePath)) {
        const data = fs.readFileSync(this.filePath, 'utf-8');
        this.memoryCache = JSON.parse(data);
      } else {
        // Pre-seed mock decisions to populate the recommendation timeline right away
        this.memoryCache = this.getPreSeededDecisions();
        this.saveDecisions();
      }
    } catch (e) {
      console.error('Failed to load decisions from file, using in-memory cache:', e);
      this.memoryCache = this.getPreSeededDecisions();
    }
  }

  /**
   * Save current cache to disk
   */
  private saveDecisions(): void {
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(this.memoryCache, null, 2), 'utf-8');
    } catch (e) {
      console.error('Failed to save decisions to disk:', e);
    }
  }

  /**
   * Add a new decision object to AI Memory
   */
  public addDecision(decision: DecisionObject): void {
    // Put newest at the top
    this.memoryCache.unshift(decision);
    this.saveDecisions();
  }

  /**
   * Get all decisions, optionally filtered by type
   */
  public getDecisions(type?: string): DecisionObject[] {
    if (type) {
      return this.memoryCache.filter((d) => d.type === type);
    }
    return this.memoryCache;
  }

  /**
   * Get the most recent decision
   */
  public getLatestDecision(type?: string): DecisionObject | null {
    const list = this.getDecisions(type);
    return list.length > 0 ? list[0] : null;
  }

  /**
   * Clear all stored decisions
   */
  public clearAll(): void {
    this.memoryCache = [];
    this.saveDecisions();
  }

  /**
   * Sample high-quality explainable decisions for pre-seeding
   */
  private getPreSeededDecisions(): DecisionObject[] {
    const now = new Date();
    
    const d1: DecisionObject = {
      id: 'dec_1',
      type: 'IRRIGATION_DECISION',
      recommendation: 'Initiate a 120-minute pulse drip watering sequence at 6:00 AM.',
      reason: 'Low surface soil hydration is detected via NDWI sentinel sensing under a high ambient heat wave forecast of 32°C.',
      confidence: 94,
      evidence: [
        'NDWI water index at 0.18 (Sub-optimal plants hydration)',
        'Ambient Heat Index at 34.5°C',
        'Available water capacity rating is Moderate (60%)'
      ],
      priority: 'HIGH',
      risk: 'Over-irrigation in lower topography pockets if soil permeability is saturated.',
      impact: 'Avoids flower drop during pollination and increases crop yield by up to 18%.',
      alternatives: [
        'Run micro-sprinklers for 45 minutes instead of ground drip if wind drops below 5 km/h.',
        'Postpone to evening 5:00 PM if cloud cover increases above 60%.'
      ],
      generatedTime: new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString(), // 1 day ago
      why: 'Delivering water directly to root zones at dawn minimizes evapotranspirative loss under high midday LST conditions, sustaining leaf turgidity.',
      whyNot: 'Sprinkler watering at midday was rejected because 30% of moisture volatilizes before entering the crop root system under high land surface temp.',
      evidenceUsed: ['Copernicus Sentinel-2 NDWI', 'Localized Soil Moisture Probes', 'Grid Weather Forecast'],
      contributions: {
        weather: 85,
        satellite: 90,
        soil: 60,
        water: 95,
        history: 40
      },
      aiSelfConfidence: 92
    };

    const d2: DecisionObject = {
      id: 'dec_2',
      type: 'FERTILIZER_DECISION',
      recommendation: 'Incorporate 15 kg/acre Potassium Sulfate during active vegetative tillering.',
      reason: 'Localized soil analysis indicates potassium depletion (185 kg/ha) compared to tomato-optimal 250 kg/ha baseline, affecting fruit cell-wall strength.',
      confidence: 88,
      evidence: [
        'Soil Potassium (K): 185 kg/ha (Slightly low)',
        'Crop lifecycle: Day 38 (Active vegetative tillering)',
        'NDVI green cover at 0.74 (Vigorous plant metabolism)'
      ],
      priority: 'MEDIUM',
      risk: 'Temporary soil salinity spikes if applied during midday dry spells without immediate watering.',
      impact: 'Increases average tomato caliber and cell walls, leading to better post-harvest transportation resistance.',
      alternatives: [
        'Foliar spray of 1% Potassium Nitrate (N-P-K 13-0-45) if granular sulfates are unavailable.',
        'Incorporate organic wood ash (rich in potassium oxide) at 50 kg/acre.'
      ],
      generatedTime: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString(), // 3 days ago
      why: 'Potassium activates over 60 enzymes controlling stomatal opening and protein synthesis, critical during rapid leaf expansion stage on Day 38.',
      whyNot: 'Applying heavy Nitrogen was rejected. Excess nitrogen now would cause overly lush vegetative growth at the expense of blossom sets.',
      evidenceUsed: ['Localized NPK Chemical Assay', 'Copernicus Sentinel-2 NDVI', 'Crop Lifecycle Day State'],
      contributions: {
        weather: 40,
        satellite: 70,
        soil: 95,
        water: 50,
        history: 80
      },
      aiSelfConfidence: 85
    };

    const d3: DecisionObject = {
      id: 'dec_3',
      type: 'DISEASE_RISK',
      recommendation: 'Apply preventive bio-control foliar spray of Trichoderma viride.',
      reason: 'Atmospheric conditions show high relative humidity (78%) matching early blight pathogen incubation threshold alongside minor yellow lesions observed in neighboring blocks.',
      confidence: 91,
      evidence: [
        'Atmospheric Relative Humidity: 78% (Incubation hotspot)',
        'Regional alert: Yellow spot blight reported in adjacent village blocks',
        'NDVI anomalies in bottom coordinates indicating initial canopy thinning'
      ],
      priority: 'CRITICAL',
      risk: 'Heavy downpour inside 4 hours may wash off the preventive bio-fungicide layer before colonization.',
      impact: 'Pre-emptively suppresses fungal early blight spores, saving up to 35% of leaf canopy.',
      alternatives: [
        'Spray standard Bordeaux Mixture (1% concentration) if biological agents are not in stock.',
        'Apply systemic copper oxychloride 50 WP at 2.5g per liter of water.'
      ],
      generatedTime: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days ago
      why: 'Trichoderma acts as a hyperparasite against soil-borne and foliar blight phytopathogens, colonizing leaf nodes to block pathogen entry points.',
      whyNot: 'Synthetics like systemic Mancozeb were withheld because the canopy health (NDVI 0.74) is highly resilient, making preventive bio-agents safer and more ecological.',
      evidenceUsed: ['Regional Disease Grid Alerts', 'Micrometeorology Relative Humidity sensor', 'Copernicus NDVI Canopy Analysis'],
      contributions: {
        weather: 90,
        satellite: 65,
        soil: 30,
        water: 75,
        history: 90
      },
      aiSelfConfidence: 90
    };

    return [d1, d2, d3];
  }
}
