export interface SchemeModel {
  id: string;
  name: string;
  category: 'Irrigation' | 'Direct Benefit' | 'Farming Input' | 'Social Security' | 'Subsidies' | 'Credit & Insurance';
  state: string;
  district: string;
  eligibilityCriteria: {
    minAge?: number;
    maxAge?: number;
    maxLandAreaAcres?: number;
    crops?: string[];
    waterSources?: string[];
    farmTypes?: ('Marginal' | 'Small' | 'Medium' | 'Large')[];
    maxIncome?: number;
    socialCategory?: string[];
  };
  eligibilityText: string;
  requiredDocuments: string[];
  benefits: string;
  officialWebsite: string;
  applicationProcess: string;
  deadline: string;
  status: 'Active' | 'Closed' | 'Upcoming';
}

export interface EligibilityResult {
  schemeId: string;
  schemeName: string;
  status: 'Eligible' | 'Possibly Eligible' | 'Not Eligible';
  reasons: string[];
  confidence: number;
  financialImpact: string;
  nextAction: string;
}

export interface FarmerProfileFilter {
  age: number;
  state: string;
  district: string;
  landArea: number;
  crop: string;
  socialCategory: 'General' | 'OBC' | 'SC' | 'ST';
  annualIncome: number;
  waterSource: string;
  farmType: 'Marginal' | 'Small' | 'Medium' | 'Large';
}

export interface MarketPriceModel {
  commodity: string;
  currentPrice: number;
  msp: number;
  districtMarket: string;
  state: string;
  priceTrend: 'Up' | 'Down' | 'Stable';
  demandTrend: 'High' | 'Medium' | 'Low';
  supplyTrend: 'High' | 'Medium' | 'Low';
  historicalPrices: { date: string; price: number }[];
  nearbyMarkets: { marketName: string; price: number; distanceKm: number }[];
  priceForecast: {
    tomorrow: number;
    sevenDays: number;
    fifteenDays: number;
    thirtyDays: number;
    summary: string;
    reason: string;
    confidence: number;
    financialImpact: string;
    nextAction: string;
  };
}

export interface HarvestDecisionModel {
  summary: string;
  reason: string;
  confidence: number;
  financialImpact: string;
  nextAction: string;
  harvestToday: 'Yes' | 'No' | 'Hold';
  expectedBetterPrice: string;
  sellNowVsStoreDecision: 'Sell Now' | 'Store Crop';
}

export interface IncomeForecastModel {
  expectedYield: number;
  totalRevenue: number;
  costBreakdown: {
    inputCost: number;
    transport: number;
    labour: number;
    other: number;
  };
  expectedProfit: number;
  expectedLoss: number;
  breakEvenPrice: number;
  breakEvenYield: number;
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
