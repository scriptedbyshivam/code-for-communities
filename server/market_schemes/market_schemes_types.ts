export interface SchemeModel {
  id: string;
  name: string;
  category: 'Irrigation' | 'Direct Benefit' | 'Farming Input' | 'Social Security' | 'Subsidies' | 'Credit & Insurance';
  state: string; // 'All States' or specific state name
  district: string; // 'All Districts' or specific district name
  eligibilityCriteria: {
    minAge?: number;
    maxAge?: number;
    maxLandAreaAcres?: number;
    crops?: string[];
    waterSources?: string[];
    farmTypes?: ('Marginal' | 'Small' | 'Medium' | 'Large')[];
    maxIncome?: number;
    socialCategory?: string[]; // e.g. ['General', 'OBC', 'SC', 'ST']
  };
  eligibilityText: string;
  requiredDocuments: string[];
  benefits: string; // e.g., "₹6,000 per year paid in three equal installments"
  officialWebsite: string;
  applicationProcess: string;
  deadline: string; // YYYY-MM-DD or 'Rolling'
  status: 'Active' | 'Closed' | 'Upcoming';
}

export interface EligibilityResult {
  schemeId: string;
  schemeName: string;
  status: 'Eligible' | 'Possibly Eligible' | 'Not Eligible';
  reasons: string[];
  confidence: number; // 0-100
  financialImpact: string;
  nextAction: string;
}

export interface FarmerProfileFilter {
  age: number;
  state: string;
  district: string;
  landArea: number; // in acres
  crop: string;
  socialCategory: 'General' | 'OBC' | 'SC' | 'ST';
  annualIncome: number;
  waterSource: string;
  farmType: 'Marginal' | 'Small' | 'Medium' | 'Large';
}

export interface MarketPriceModel {
  commodity: string;
  currentPrice: number; // in ₹/quintal
  msp: number; // in ₹/quintal
  districtMarket: string;
  state: string;
  priceTrend: 'Up' | 'Down' | 'Stable';
  demandTrend: 'High' | 'Medium' | 'Low';
  supplyTrend: 'High' | 'Medium' | 'Low';
  historicalPrices: { date: string; price: number }[]; // past 6 months/weeks
  nearbyMarkets: { marketName: string; price: number; distanceKm: number }[];
  priceForecast: {
    tomorrow: number;
    sevenDays: number;
    fifteenDays: number;
    thirtyDays: number;
    summary: string;
    reason: string;
    confidence: number; // 0-100
    financialImpact: string;
    nextAction: string;
  };
}

export interface HarvestDecisionModel {
  summary: string;
  reason: string;
  confidence: number; // 0-100
  financialImpact: string;
  nextAction: string;
  harvestToday: 'Yes' | 'No' | 'Hold';
  expectedBetterPrice: string;
  sellNowVsStoreDecision: 'Sell Now' | 'Store Crop';
}

export interface IncomeForecastModel {
  expectedYield: number; // in quintals
  totalRevenue: number; // ₹
  costBreakdown: {
    inputCost: number; // seed, fert, etc
    transport: number;
    labour: number;
    other: number;
  };
  expectedProfit: number;
  expectedLoss: number;
  breakEvenPrice: number; // ₹/quintal
  breakEvenYield: number; // quintals
  marginPercentage: number;
}

export interface PriceAlert {
  id: string;
  commodity: string;
  type: 'Price Increased' | 'Price Decreased' | 'MSP Available' | 'Procurement Started';
  title: string;
  description: string;
  timestamp: string;
  read: boolean;
}
