import fs from 'fs';
import path from 'path';
import { SchemeModel, MarketPriceModel, PriceAlert } from './market_schemes_types';

const SCHEME_STORE_FILE = path.join(process.cwd(), 'schemes_store.json');
const MARKET_STORE_FILE = path.join(process.cwd(), 'market_store.json');
const ALERTS_STORE_FILE = path.join(process.cwd(), 'price_alerts_store.json');

export class MarketSchemesRepository {
  private schemes: SchemeModel[] = [];
  private markets: MarketPriceModel[] = [];
  private alerts: PriceAlert[] = [];

  constructor() {
    this.loadAll();
  }

  private loadAll() {
    this.loadSchemes();
    this.loadMarkets();
    this.loadAlerts();
  }

  private loadSchemes() {
    try {
      if (fs.existsSync(SCHEME_STORE_FILE)) {
        this.schemes = JSON.parse(fs.readFileSync(SCHEME_STORE_FILE, 'utf-8'));
      } else {
        this.schemes = this.getSeedSchemes();
        this.saveSchemes();
      }
    } catch (e) {
      console.error('[MarketSchemesRepository] Failed to load schemes, using defaults:', e);
      this.schemes = this.getSeedSchemes();
    }
  }

  private loadMarkets() {
    try {
      if (fs.existsSync(MARKET_STORE_FILE)) {
        this.markets = JSON.parse(fs.readFileSync(MARKET_STORE_FILE, 'utf-8'));
      } else {
        this.markets = this.getSeedMarkets();
        this.saveMarkets();
      }
    } catch (e) {
      console.error('[MarketSchemesRepository] Failed to load markets, using defaults:', e);
      this.markets = this.getSeedMarkets();
    }
  }

  private loadAlerts() {
    try {
      if (fs.existsSync(ALERTS_STORE_FILE)) {
        this.alerts = JSON.parse(fs.readFileSync(ALERTS_STORE_FILE, 'utf-8'));
      } else {
        this.alerts = this.getSeedAlerts();
        this.saveAlerts();
      }
    } catch (e) {
      console.error('[MarketSchemesRepository] Failed to load alerts, using defaults:', e);
      this.alerts = this.getSeedAlerts();
    }
  }

  public saveSchemes() {
    try {
      fs.writeFileSync(SCHEME_STORE_FILE, JSON.stringify(this.schemes, null, 2), 'utf-8');
    } catch (e) {
      console.error('[MarketSchemesRepository] Failed to save schemes:', e);
    }
  }

  public saveMarkets() {
    try {
      fs.writeFileSync(MARKET_STORE_FILE, JSON.stringify(this.markets, null, 2), 'utf-8');
    } catch (e) {
      console.error('[MarketSchemesRepository] Failed to save markets:', e);
    }
  }

  public saveAlerts() {
    try {
      fs.writeFileSync(ALERTS_STORE_FILE, JSON.stringify(this.alerts, null, 2), 'utf-8');
    } catch (e) {
      console.error('[MarketSchemesRepository] Failed to save alerts:', e);
    }
  }

  public getSchemes(): SchemeModel[] {
    return this.schemes;
  }

  public getMarkets(): MarketPriceModel[] {
    return this.markets;
  }

  public getAlerts(): PriceAlert[] {
    return this.alerts;
  }

  public addAlert(alert: Omit<PriceAlert, 'id' | 'timestamp' | 'read'>): PriceAlert {
    const newAlert: PriceAlert = {
      id: `alert_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      timestamp: new Date().toISOString(),
      read: false,
      ...alert
    };
    this.alerts.unshift(newAlert);
    this.saveAlerts();
    return newAlert;
  }

  public markAlertAsRead(alertId: string) {
    const alert = this.alerts.find(a => a.id === alertId);
    if (alert) {
      alert.read = true;
      this.saveAlerts();
    }
  }

  public clearAllAlerts() {
    this.alerts = [];
    this.saveAlerts();
  }

  private getSeedSchemes(): SchemeModel[] {
    return [
      {
        id: "scheme_pm_kisan",
        name: "Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)",
        category: "Direct Benefit",
        state: "All States",
        district: "All Districts",
        eligibilityCriteria: {
          maxLandAreaAcres: 5, // Up to 2 hectares (approx 5 acres)
          farmTypes: ["Marginal", "Small"]
        },
        eligibilityText: "All small and marginal landholder farmer families having cultivable landholding up to 2 hectares (5 acres) across the country.",
        requiredDocuments: [
          "Aadhaar Card",
          "Land Ownership Documents (Khatauni/7-12 Extract)",
          "Active Bank Account Linked with Aadhaar",
          "Mobile Number registered with Aadhaar"
        ],
        benefits: "An assured direct income support of ₹6,000 per year, paid in three equal installments of ₹2,000 directly into the bank accounts of registered farmers.",
        officialWebsite: "https://pmkisan.gov.in",
        applicationProcess: "Online self-registration on PM-KISAN Portal, Common Service Centers (CSCs), or physical submission through local Agricultural Extension Officers.",
        deadline: "Rolling",
        status: "Active"
      },
      {
        id: "scheme_pm_fby",
        name: "Pradhan Mantri Fasal Bima Yojana (PMFBY)",
        category: "Credit & Insurance",
        state: "All States",
        district: "All Districts",
        eligibilityCriteria: {
          crops: ["Tomato", "Cotton", "Rice", "Wheat", "Soyabean", "Onion"]
        },
        eligibilityText: "All farmers growing notified crops in notified areas, including tenant farmers and sharecroppers are eligible.",
        requiredDocuments: [
          "Land Possession Certificate / Sowing Certificate",
          "Aadhaar Card",
          "Bank Passbook copy",
          "Tenant agreement (if applicable)"
        ],
        benefits: "Comprehensive crop insurance coverage against non-preventable natural risks (drought, flood, pests, storms) from pre-sowing to post-harvest with extremely low premium: 1.5% for Rabi, 2.0% for Kharif, 5% for commercial/horticultural crops.",
        officialWebsite: "https://pmfby.gov.in",
        applicationProcess: "Apply online via PMFBY portal, through primary agricultural credit societies (PACS), commercial banks, insurance agents, or CSC counters.",
        deadline: "2026-08-31",
        status: "Active"
      },
      {
        id: "scheme_pm_ksy",
        name: "Per Drop More Crop - PM Krishi Sinchayee Yojana (PMKSY)",
        category: "Irrigation",
        state: "All States",
        district: "All Districts",
        eligibilityCriteria: {
          waterSources: ["Borewell", "Canal", "Well", "Rainfed"],
          farmTypes: ["Marginal", "Small", "Medium"]
        },
        eligibilityText: "Farmers possessing cultivable land and wishing to implement micro-irrigation systems (drip or sprinkler setups). Marginal & small farmers receive higher subsidy support.",
        requiredDocuments: [
          "Land holding records (7/12 extract)",
          "Soil & Water Testing Report",
          "Quotation for Drip/Sprinkler Setup from Certified Vendor",
          "Aadhaar Card"
        ],
        benefits: "Up to 55% financial assistance/subsidy for small and marginal farmers, and 45% for other farmers, to set up water-saving micro-irrigation technologies (Drip or Sprinkler systems).",
        officialWebsite: "https://pmksy.gov.in",
        applicationProcess: "Submit application to the District Horticulture/Agriculture Department with local system design blueprint and quotation, or through the state micro-irrigation portal.",
        deadline: "Rolling",
        status: "Active"
      },
      {
        id: "scheme_mah_drip",
        name: "Maharashtra State Subsidy on Micro Irrigation (Supplementary)",
        category: "Subsidies",
        state: "Maharashtra",
        district: "All Districts",
        eligibilityCriteria: {
          farmTypes: ["Marginal", "Small"]
        },
        eligibilityText: "Registered farmers of Maharashtra belonging to Marginal or Small category, owning land in drought-prone blocks.",
        requiredDocuments: [
          "7/12 land record, 8A record",
          "Aadhaar card",
          "Caste certificate (if applicable)",
          "Electricity bill of pump set"
        ],
        benefits: "Supplementary state subsidy offering up to an additional 25% on top of the Central PMKSY grant, enabling small farmers in Maharashtra to acquire drip irrigation systems at up to 80% effective discount.",
        officialWebsite: "https://mahadbt.maharashtra.gov.in",
        applicationProcess: "Online application via MahaDBT portal under Agriculture Schemes. Selection is made through dynamic state lottery system.",
        deadline: "2026-07-31",
        status: "Active"
      },
      {
        id: "scheme_kcc",
        name: "Kisan Credit Card (KCC) Scheme",
        category: "Credit & Insurance",
        state: "All States",
        district: "All Districts",
        eligibilityCriteria: {
          minAge: 18,
          maxAge: 75
        },
        eligibilityText: "All farmers, owner-cultivators, tenant farmers, oral lessees, and sharecroppers are eligible. Minimum age of 18 is required.",
        requiredDocuments: [
          "Aadhaar Card / Voter ID",
          "Land revenue records signed by Patwari",
          "Passport sized photograph",
          "No dues certificate from nearby banks"
        ],
        benefits: "Revolving short-term credit cards offering crop cultivation loans up to ₹3 Lakh at an effective interest rate of just 4% per annum (after 3% prompt repayment interest subvention). Includes personal accident insurance coverage up to ₹50,000.",
        officialWebsite: "https://www.rbi.org.in",
        applicationProcess: "Visit any commercial bank, cooperative bank, or regional rural bank branch. Complete KCC simple application form or apply online via PM Kisan mobile app.",
        deadline: "Rolling",
        status: "Active"
      },
      {
        id: "scheme_shc",
        name: "Soil Health Card Scheme",
        category: "Farming Input",
        state: "All States",
        district: "All Districts",
        eligibilityCriteria: {},
        eligibilityText: "All agricultural land holders in India who need customized macro & micro nutrient soil recommendations.",
        requiredDocuments: [
          "Land Survey Number / Khasra details",
          "Aadhaar Card"
        ],
        benefits: "Free door-step soil testing and issuance of Soil Health Card listing concentrations of 12 nutrients (N, P, K, S, Zn, Fe, Cu, Mn, B, pH, EC, OC) with precise chemical/organic compost recommendations tailored to their chosen crop.",
        officialWebsite: "https://soilhealth.dac.gov.in",
        applicationProcess: "Agricultural department officers collect soil samples directly from the farm coordinates twice a year. Cards are issued physically or downloadable online.",
        deadline: "Rolling",
        status: "Active"
      }
    ];
  }

  private getSeedMarkets(): MarketPriceModel[] {
    const todayStr = new Date().toISOString().split('T')[0];
    
    // Generate simulated historical dates
    const makeHistory = (basePrice: number, volatility: number) => {
      const history = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(Date.now() - i * 5 * 24 * 60 * 60 * 1000);
        const dateStr = d.toISOString().split('T')[0];
        // add deterministic wave
        const change = Math.sin(i * 1.2) * volatility + (Math.random() - 0.5) * (volatility / 2);
        history.push({
          date: dateStr,
          price: Math.round(basePrice + change)
        });
      }
      return history;
    };

    return [
      {
        commodity: "Cotton",
        currentPrice: 7250, // per quintal
        msp: 7120, // 2024-25 MSP for Medium Staple Cotton
        districtMarket: "Yeotmal APMC",
        state: "Maharashtra",
        priceTrend: "Up",
        demandTrend: "High",
        supplyTrend: "Medium",
        historicalPrices: makeHistory(7100, 180),
        nearbyMarkets: [
          { marketName: "Amravati APMC", price: 7310, distanceKm: 45 },
          { marketName: "Wardha APMC", price: 7180, distanceKm: 58 },
          { marketName: "Nagpur APMC", price: 7280, distanceKm: 92 }
        ],
        priceForecast: {
          tomorrow: 7270,
          sevenDays: 7350,
          fifteenDays: 7420,
          thirtyDays: 7550,
          summary: "Bullish surge driven by domestic textile demand and reduced crop yield estimates in major international markets.",
          reason: "Unseasonal weather in Gujarat and localized pest reports in Central India have restricted available supply. Combined with stable textile mills off-take, current spot cotton rates are expected to experience a 3-4% expansion over the coming month.",
          confidence: 88,
          financialImpact: "Estimated profit increase of ₹12,000-₹15,000 per hectare for farmers holding quality long-staple stocks.",
          nextAction: "Consider staggered selling. Sell 40% of cotton inventory immediately to capture current robust rates, and hold 60% in dry storage for the anticipated spike in 15-30 days."
        }
      },
      {
        commodity: "Tomato",
        currentPrice: 2850,
        msp: 0, // No MSP for perishable horticulture crops under normal regime
        districtMarket: "Pimpalgaon APMC",
        state: "Maharashtra",
        priceTrend: "Down",
        demandTrend: "High",
        supplyTrend: "High",
        historicalPrices: makeHistory(3100, 250),
        nearbyMarkets: [
          { marketName: "Nashik APMC", price: 2900, distanceKm: 18 },
          { marketName: "Lasalgaon APMC", price: 2800, distanceKm: 32 },
          { marketName: "Pune APMC", price: 3050, distanceKm: 145 }
        ],
        priceForecast: {
          tomorrow: 2810,
          sevenDays: 2650,
          fifteenDays: 2500,
          thirtyDays: 2780,
          summary: "Temporary glut due to concurrent crop arrivals from adjoining districts, followed by a slight rebound.",
          reason: "Favorable weather has accelerated tomato ripening, causing high incoming supply loads at Nashik division APMCs. This short-term supply overabundance will depress prices, but strong consumer demand will lead to price stabilization and correction by late month.",
          confidence: 82,
          financialImpact: "A temporary revenue compression of ₹15-₹20 per crate. Total profit margin may tighten by 12%.",
          nextAction: "Delay harvesting of mature green tomatoes by 3-5 days. If tomatoes are fully ripe, sell immediately at the nearby Nashik APMC to capitalize on slightly better spot rates, bypassing lower local rates."
        }
      },
      {
        commodity: "Rice",
        currentPrice: 2680,
        msp: 2300, // 2024-25 MSP for Common Paddy
        districtMarket: "Gondia APMC",
        state: "Maharashtra",
        priceTrend: "Stable",
        demandTrend: "Medium",
        supplyTrend: "High",
        historicalPrices: makeHistory(2650, 40),
        nearbyMarkets: [
          { marketName: "Bhandara APMC", price: 2660, distanceKm: 36 },
          { marketName: "Chandrapur APMC", price: 2710, distanceKm: 110 },
          { marketName: "Nagpur Grain APMC", price: 2750, distanceKm: 130 }
        ],
        priceForecast: {
          tomorrow: 2680,
          sevenDays: 2690,
          fifteenDays: 2700,
          thirtyDays: 2720,
          summary: "Price stability guaranteed by robust Food Corporation of India (FCI) procurement and buffer storage targets.",
          reason: "Paddy arrivals are smoothly progressing. Since government procurement centers are active, the market floor is strongly supported by the MSP, protecting crop rates from dipping below ₹2,300. Demand from local rice millers remains steady.",
          confidence: 94,
          financialImpact: "Minimal market volatility risks. Yield-based profit margins are perfectly secured around 35%.",
          nextAction: "Register immediately on the Maharashtra State Government Procurement Portal. Direct sale to authorized state MSP procurement depots will guarantee a premium return compared to local middleman bids."
        }
      },
      {
        commodity: "Soyabean",
        currentPrice: 4620,
        msp: 4892, // 2024-25 Soyabean MSP
        districtMarket: "Latur APMC",
        state: "Maharashtra",
        priceTrend: "Up",
        demandTrend: "Medium",
        supplyTrend: "Low",
        historicalPrices: makeHistory(4450, 100),
        nearbyMarkets: [
          { marketName: "Nanded APMC", price: 4680, distanceKm: 65 },
          { marketName: "Beed APMC", price: 4580, distanceKm: 88 },
          { marketName: "Osmanabad APMC", price: 4640, distanceKm: 72 }
        ],
        priceForecast: {
          tomorrow: 4650,
          sevenDays: 4780,
          fifteenDays: 4910,
          thirtyDays: 5050,
          summary: "Steadily climbing towards MSP levels due to custom duty hikes on crude oil imports.",
          reason: "The Central Government has increased import tariffs on refined and crude edible oils, boosting local soyabean crushing mills demand. Since farmers held onto stocks earlier, available warehouse supplies are very tight, forcing oil millers to bid higher.",
          confidence: 90,
          financialImpact: "Unlocks an additional ₹350 per quintal profit margin, recovering earlier input costs completely.",
          nextAction: "Do NOT sell right now. Spot prices are below MSP but rising fast. Store your soyabeans in certified warehouses. Wait 15-20 days until rates cross ₹4,900/quintal to lock in an optimal profitable trade."
        }
      },
      {
        commodity: "Wheat",
        currentPrice: 2580,
        msp: 2425, // 2025-26 Wheat MSP
        districtMarket: "Kalyan Grain Market",
        state: "Maharashtra",
        priceTrend: "Stable",
        demandTrend: "High",
        supplyTrend: "Medium",
        historicalPrices: makeHistory(2550, 60),
        nearbyMarkets: [
          { marketName: "Pune Grain APMC", price: 2640, distanceKm: 120 },
          { marketName: "Ahmednagar APMC", price: 2560, distanceKm: 190 },
          { marketName: "Mumbai Vashi Market", price: 2710, distanceKm: 35 }
        ],
        priceForecast: {
          tomorrow: 2580,
          sevenDays: 2600,
          fifteenDays: 2620,
          thirtyDays: 2660,
          summary: "Gradual positive consolidation fueled by continuous retail wheat flour consumption demand.",
          reason: "Flour mills are buying consistently. Public distribution off-take and domestic demand have kept supplies well-balanced. There is zero risk of sharp drops, with prices comfortably remaining 6-10% above MSP.",
          confidence: 92,
          financialImpact: "Continuous safe profit margin of ₹1,100 per quintal above nominal production costs.",
          nextAction: "Stagger sales. Sell 50% of the wheat harvest now to cover operational expenses, and store the other 50% for high seasonal demand during the upcoming festival quarter."
        }
      }
    ];
  }

  private getSeedAlerts(): PriceAlert[] {
    return [
      {
        id: "alert_seed_1",
        commodity: "Soyabean",
        type: "Price Increased",
        title: "Soyabean Rates surge at Latur Market",
        description: "Soyabean spot rates jumped by ₹120/quintal today, reaching ₹4,620 following the central tariff hike on imported palm oil.",
        timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
        read: false
      },
      {
        id: "alert_seed_2",
        commodity: "Rice",
        type: "Procurement Started",
        title: "State Government Kharif Paddy Procurement Live",
        description: "Official government paddy procurement centers are now active across Gondia district. Eligible farmers can secure the guaranteed MSP rate of ₹2,300.",
        timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
        read: false
      },
      {
        id: "alert_seed_3",
        commodity: "Cotton",
        type: "Price Increased",
        title: "Cotton MSP Available & Trading Active",
        description: "Yeotmal market cotton rates are trading at ₹7,250/quintal, which is ₹130 above the government MSP floor of ₹7,120.",
        timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        read: true
      }
    ];
  }
}

export const marketSchemesRepositoryInstance = new MarketSchemesRepository();
export default marketSchemesRepositoryInstance;
