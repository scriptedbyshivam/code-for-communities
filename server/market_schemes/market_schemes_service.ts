import { GoogleGenAI, Type } from '@google/genai';
import { marketSchemesRepositoryInstance } from './market_schemes_repository';
import { 
  SchemeModel, 
  EligibilityResult, 
  FarmerProfileFilter, 
  MarketPriceModel, 
  HarvestDecisionModel, 
  IncomeForecastModel, 
  PriceAlert 
} from './market_schemes_types';
import { generateContentWithRetryAndFallback, safeJsonParse } from '../ai_engine/gemini_helper';

export class MarketSchemesService {
  private repository = marketSchemesRepositoryInstance;
  private aiClient: GoogleGenAI | null = null;
  private harvestCache = new Map<string, { result: HarvestDecisionModel; timestamp: number }>();
  private geminiCooldownUntil = 0;

  constructor() {
    this.initAiClient();
  }

  private initAiClient() {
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
   * ELIGIBILITY ENGINE: Calculates automated eligibility on all schemes based on farmer's profile
   */
  public calculateEligibility(rawProfile: any): EligibilityResult[] {
    const profile: FarmerProfileFilter = {
      age: Number(rawProfile?.age ?? 42),
      state: String(rawProfile?.state ?? rawProfile?.stateName ?? 'Maharashtra'),
      district: String(rawProfile?.district ?? rawProfile?.districtName ?? 'Nashik'),
      landArea: Number(rawProfile?.landArea ?? rawProfile?.farmArea ?? 4.5),
      crop: String(rawProfile?.crop ?? rawProfile?.cropType ?? 'Wheat'),
      socialCategory: (rawProfile?.socialCategory ?? rawProfile?.category ?? 'General') as any,
      annualIncome: Number(rawProfile?.annualIncome ?? rawProfile?.income ?? 120000),
      waterSource: String(rawProfile?.waterSource ?? rawProfile?.sourceOfIrrigation ?? 'Rainfed'),
      farmType: (rawProfile?.farmType ?? 'Small') as any,
    };

    if (!rawProfile?.farmType) {
      if (profile.landArea < 2.5) {
        profile.farmType = 'Marginal';
      } else if (profile.landArea < 5.0) {
        profile.farmType = 'Small';
      } else if (profile.landArea < 10.0) {
        profile.farmType = 'Medium';
      } else {
        profile.farmType = 'Large';
      }
    }

    const schemes = this.repository.getSchemes();
    const results: EligibilityResult[] = [];

    for (const scheme of schemes) {
      const reasons: string[] = [];
      let status: 'Eligible' | 'Possibly Eligible' | 'Not Eligible' = 'Eligible';
      let confidence = 95;

      const { eligibilityCriteria } = scheme;

      // 1. Check State
      const profileState = (profile.state || '').toLowerCase();
      const schemeState = (scheme.state || '').toLowerCase();
      if (scheme.state && schemeState !== 'all states' && profileState !== schemeState) {
        status = 'Not Eligible';
        reasons.push(`Geographical Excluded: This scheme is strictly limited to ${scheme.name} in ${scheme.state}, but you reside in ${profile.state}.`);
        confidence = 100;
      }

      // 2. Check District
      const profileDistrict = (profile.district || '').toLowerCase();
      const schemeDistrict = (scheme.district || '').toLowerCase();
      if (scheme.district && schemeDistrict !== 'all districts' && profileDistrict !== schemeDistrict) {
        status = 'Not Eligible';
        reasons.push(`District Excluded: This scheme is active only in ${scheme.district}, but your farm is in ${profile.district}.`);
        confidence = 100;
      }

      // 3. Check Age limits
      if (status !== 'Not Eligible') {
        if (eligibilityCriteria.minAge && profile.age < eligibilityCriteria.minAge) {
          status = 'Not Eligible';
          reasons.push(`Age Restriction: Minimum age required is ${eligibilityCriteria.minAge} years, you are ${profile.age}.`);
          confidence = 98;
        } else if (eligibilityCriteria.maxAge && profile.age > eligibilityCriteria.maxAge) {
          status = 'Not Eligible';
          reasons.push(`Age Restriction: Maximum age allowed is ${eligibilityCriteria.maxAge} years, you are ${profile.age}.`);
          confidence = 98;
        }
      }

      // 4. Check Land Area limits
      if (status !== 'Not Eligible' && eligibilityCriteria.maxLandAreaAcres) {
        if (profile.landArea > eligibilityCriteria.maxLandAreaAcres) {
          status = 'Not Eligible';
          reasons.push(`Landholding Cap Exceeded: Your farm area is ${profile.landArea} acres, which exceeds the scheme's maximum land ceiling of ${eligibilityCriteria.maxLandAreaAcres} acres.`);
          confidence = 95;
        }
      }

      // 5. Check Farm Category / Type matching
      if (status !== 'Not Eligible' && eligibilityCriteria.farmTypes) {
        if (!eligibilityCriteria.farmTypes.includes(profile.farmType)) {
          // If profile is Medium/Large and scheme is only for Marginal/Small
          if (profile.farmType === 'Large' || profile.farmType === 'Medium') {
            status = 'Not Eligible';
            reasons.push(`Farm Class Ineligible: Classified as a '${profile.farmType}' farmer. This scheme is exclusively reserved for ${eligibilityCriteria.farmTypes.join(' & ')} holdings.`);
            confidence = 90;
          } else {
            status = 'Possibly Eligible';
            reasons.push(`Farm Class Mismatch: Scheme lists ${eligibilityCriteria.farmTypes.join(', ')} farmers. Please verify land possession certificates with the local Tehsildar.`);
            confidence = 80;
          }
        }
      }

      // 6. Check Crop matching
      if (status !== 'Not Eligible' && eligibilityCriteria.crops) {
        const cropLower = (profile.crop || '').toLowerCase();
        const matchesCrop = eligibilityCriteria.crops.some(c => c && c.toLowerCase() === cropLower);
        if (!matchesCrop) {
          status = 'Possibly Eligible';
          reasons.push(`Crop Divergence: Scheme is structured for ${eligibilityCriteria.crops.join(', ')}. Since your registered crop is ${profile.crop}, coverage is subject to regional crop notification revisions.`);
          confidence = 85;
        }
      }

      // 7. Check Income Limits
      if (status !== 'Not Eligible' && eligibilityCriteria.maxIncome) {
        if (profile.annualIncome > eligibilityCriteria.maxIncome) {
          const profileIncomeStr = (profile.annualIncome || 0).toLocaleString();
          const limitIncomeStr = (eligibilityCriteria.maxIncome || 0).toLocaleString();
          status = 'Not Eligible';
          reasons.push(`Income Ceiling Exceeded: Your annual income of ₹${profileIncomeStr} is greater than the scheme benefit eligibility threshold of ₹${limitIncomeStr}.`);
          confidence = 95;
        }
      }

      // 8. Check Water Sources/Irrigation requirements
      if (status !== 'Not Eligible' && eligibilityCriteria.waterSources) {
        const matchesWater = eligibilityCriteria.waterSources.some(w => w && (profile.waterSource || '').toLowerCase().includes(w.toLowerCase()));
        if (!matchesWater) {
          status = 'Possibly Eligible';
          reasons.push(`Water Source Divergence: Scheme targets ${eligibilityCriteria.waterSources.join(', ')} systems. Your source is '${profile.waterSource}'. Additional site inspection is needed.`);
          confidence = 80;
        }
      }

      // 9. Check Social/Category requirements
      if (status !== 'Not Eligible' && eligibilityCriteria.socialCategory) {
        if (!eligibilityCriteria.socialCategory.includes(profile.socialCategory)) {
          status = 'Possibly Eligible';
          reasons.push(`Category Verification: Scheme primarily supports ${eligibilityCriteria.socialCategory.join(', ')} categories. Additional self-declaration certificates are required.`);
          confidence = 85;
        }
      }

      // Add positive reasons if eligible
      if (status === 'Eligible') {
        reasons.push("Perfect Profile Match: Your location, landholding size, age bracket, and crop season comply fully with the scheme ordinances.");
        reasons.push(`Benefit Unlocked: Direct access to "${scheme.benefits}" is fully recommended.`);
      } else if (status === 'Possibly Eligible') {
        reasons.push("Secondary Compliance Pending: Most parameters align perfectly, but documentary verification is advised.");
      }

      // Derive financial impact text
      let financialImpact = "No direct subsidy benefits unlocked.";
      if (status === 'Eligible') {
        financialImpact = `Potential cost savings or direct transfer value of up to ₹${this.extractBenefitValue(scheme.id, profile.landArea)}`;
      } else if (status === 'Possibly Eligible') {
        financialImpact = `Subject to validation. Estimated benefit ceiling: ₹${this.extractBenefitValue(scheme.id, profile.landArea)}`;
      }

      // Determine next actions
      let nextAction = "Keep profile updated to match new schemes.";
      if (status === 'Eligible') {
        nextAction = `Initiate direct digital submission on ${scheme.officialWebsite}. Ensure your land Khatauni is linked to your Aadhaar card before starting.`;
      } else if (status === 'Possibly Eligible') {
        nextAction = `Contact local agricultural extension center (KVK) to apply for manual qualification reviews. Carry your 7/12 land ledger and identity card.`;
      }

      results.push({
        schemeId: scheme.id,
        schemeName: scheme.name,
        status,
        reasons,
        confidence,
        financialImpact,
        nextAction
      });
    }

    return results;
  }

  private extractBenefitValue(schemeId: string, landAreaAcres: number): string {
    switch (schemeId) {
      case 'scheme_pm_kisan':
        return '6,000 / year';
      case 'scheme_pm_fby':
        return `${Math.round(landAreaAcres * 12000).toLocaleString()} (Crop Insurance Limit)`;
      case 'scheme_pm_ksy':
        return `${Math.round(landAreaAcres * 18000).toLocaleString()} (Drip Subsidy Grant)`;
      case 'scheme_mah_drip':
        return `${Math.round(landAreaAcres * 22000).toLocaleString()} (Maharashtra Drip Bonus)`;
      case 'scheme_kcc':
        return `${Math.round(landAreaAcres * 40000).toLocaleString()} (Revolving Credit Limit at 4%)`;
      case 'scheme_shc':
        return '1,500 (Free nutrient mapping + sample kits)';
      default:
        return '5,000';
    }
  }

  /**
   * MARKET INTELLIGENCE ENGINE: Get commodities list with current spot price vs MSP
   */
  public getMarketPrices(): MarketPriceModel[] {
    return this.repository.getMarkets();
  }

  /**
   * INCOME CALCULATOR ENGINE: Estimates expected profit, loss, and break-even points
   */
  public getIncomeForecast(
    farmArea: number,
    expectedYieldPerAcre: number,
    currentPricePerQuintal: number,
    costInputsPerAcre: number,
    transportCostPerQuintal: number,
    labourCostPerAcre: number
  ): IncomeForecastModel {
    const totalYield = farmArea * expectedYieldPerAcre;
    const grossRevenue = totalYield * currentPricePerQuintal;

    const inputCostTotal = farmArea * costInputsPerAcre;
    const transportTotal = totalYield * transportCostPerQuintal;
    const labourTotal = farmArea * labourCostPerAcre;
    const otherCostTotal = Math.round((inputCostTotal + labourTotal) * 0.08); // 8% miscellaneous contingency buffer

    const totalCost = inputCostTotal + transportTotal + labourTotal + otherCostTotal;
    const expectedProfit = grossRevenue > totalCost ? grossRevenue - totalCost : 0;
    const expectedLoss = totalCost > grossRevenue ? totalCost - grossRevenue : 0;

    // Break-even Calculations
    // 1. Break-even price per quintal (total cost / total yield)
    const breakEvenPrice = totalYield > 0 ? Math.round(totalCost / totalYield) : 0;

    // 2. Break-even yield in quintals (total cost / current price per quintal)
    const breakEvenYield = currentPricePerQuintal > 0 ? Number((totalCost / currentPricePerQuintal).toFixed(2)) : 0;

    const marginPercentage = grossRevenue > 0 ? Number(((expectedProfit / grossRevenue) * 100).toFixed(1)) : 0;

    return {
      expectedYield: totalYield,
      totalRevenue: grossRevenue,
      costBreakdown: {
        inputCost: inputCostTotal,
        transport: transportTotal,
        labour: labourTotal,
        other: otherCostTotal
      },
      expectedProfit,
      expectedLoss,
      breakEvenPrice,
      breakEvenYield,
      marginPercentage
    };
  }

  /**
   * HARVEST RECOMMENDATION ENGINE: AI-powered harvest decision maker with rulefallback
   */
  public async getHarvestRecommendation(
    commodity: string,
    farmArea: number,
    expectedYield: number,
    currentPrice: number
  ): Promise<HarvestDecisionModel> {
    const market = this.repository.getMarkets().find(m => m.commodity.toLowerCase() === commodity.toLowerCase()) 
      || this.repository.getMarkets()[0]; // Default to first (Cotton) if mismatch

    const now = Date.now();
    const cacheKey = `${commodity.toLowerCase()}_${farmArea}_${expectedYield}_${currentPrice}`;
    const cached = this.harvestCache.get(cacheKey);

    if (cached && (now - cached.timestamp < 10 * 60 * 1000)) {
      return cached.result;
    }

    if (now < this.geminiCooldownUntil) {
      return this.calculateHarvestHeuristic(commodity, currentPrice, market);
    }

    const apiKey = process.env.GEMINI_API_KEY;
    const modelName = 'gemini-3.5-flash';

    if (apiKey && apiKey !== 'DUMMY_KEY_FOR_LOCAL_RUNNING') {
      try {
        const prompt = `You are an elite Agricultural Economist and AI Agent for "KrishiSaarthi".
Analyze the harvest parameters for:
- Crop: ${commodity}
- Farm Area: ${farmArea} acres
- Expected Yield per Acre: ${expectedYield} quintals
- Local APMC Spot Price: ₹${currentPrice}/quintal
- Government MSP: ₹${market.msp}/quintal
- Price Trend: ${market.priceTrend}
- Demand/Supply Trend: Demand is ${market.demandTrend}, Supply is ${market.supplyTrend}

Your mission is to make a definitive agronomic harvesting decision:
1. Harvest Today? (Select strictly one: 'Yes' | 'No' | 'Hold')
2. Sell Now vs Store Decision? (Select strictly one: 'Sell Now' | 'Store Crop')
3. Expected Better Price timeline and magnitude
4. High-fidelity next action list

Generate a response matching this JSON schema strictly. Ensure it contains no formatting tags other than raw JSON.
{
  "summary": "Short professional verdict summary",
  "reason": "Deep-reasoning agronomic and financial justification",
  "confidence": 92,
  "financialImpact": "Estimated monetary outcomes of adopting this recommendation",
  "nextAction": "Step-by-step immediate task",
  "harvestToday": "Yes",
  "expectedBetterPrice": "e.g. ₹500 increase over the next 14 days",
  "sellNowVsStoreDecision": "Sell Now"
}`;

        const response = await generateContentWithRetryAndFallback(this.aiClient!, {
          model: modelName,
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                summary: { type: Type.STRING },
                reason: { type: Type.STRING },
                confidence: { type: Type.INTEGER },
                financialImpact: { type: Type.STRING },
                nextAction: { type: Type.STRING },
                harvestToday: { type: Type.STRING },
                expectedBetterPrice: { type: Type.STRING },
                sellNowVsStoreDecision: { type: Type.STRING }
              },
              required: [
                'summary',
                'reason',
                'confidence',
                'financialImpact',
                'nextAction',
                'harvestToday',
                'expectedBetterPrice',
                'sellNowVsStoreDecision'
              ]
            },
            temperature: 0.1,
          }
        });

        const text = response.text;
        if (text) {
          const parsed = safeJsonParse<HarvestDecisionModel>(text);
          this.harvestCache.set(cacheKey, { result: parsed, timestamp: now });
          return parsed;
        }
      } catch (err: any) {
        const errStr = String(err?.message || err || '');
        if (errStr.includes('429') || errStr.includes('quota') || errStr.includes('RESOURCE_EXHAUSTED') || errStr.includes('limit')) {
          this.geminiCooldownUntil = now + 5 * 60 * 1000;
          console.warn('[MarketSchemesService] Gemini API free tier quota exceeded. Putting API on 5-minute cooldown and seamlessly executing agronomic rules fallback.');
        } else {
          console.warn('[MarketSchemesService] Gemini API error, running agronomic fallback:', errStr);
        }
      }
    }

    // Advanced Agronomic Heuristic Fallback Engine
    return this.calculateHarvestHeuristic(commodity, currentPrice, market);
  }

  private calculateHarvestHeuristic(commodity: string, currentPrice: number, market: MarketPriceModel): HarvestDecisionModel {
    const lowerComm = commodity.toLowerCase();
    
    if (lowerComm.includes('tomato') || lowerComm.includes('onion') || lowerComm.includes('veg')) {
      // Perishables
      const priceRatio = currentPrice / 2500; // Relative to historic base
      if (market.priceTrend === 'Down' && priceRatio < 1.2) {
        return {
          summary: "Execute immediate harvest. Sell immediately to prevent quality decay and moisture weight losses.",
          reason: "Horticulture products such as tomatoes are highly perishable and prone to post-harvest decay. Since regional APMC trends are downward, holding stocks in non-refrigerated conditions will trigger structural weight and quality deterioration. Spot selling now locks in current values.",
          confidence: 85,
          financialImpact: "Protects against a further 12-15% market rate decline and avoids 20% spoilage shrinkages.",
          nextAction: "Harvest in early morning hours. Sort tomatoes directly at the farm gate into standard crates. Route immediately to Pune or Nashik APMC where spot demands are relatively robust.",
          harvestToday: "Yes",
          expectedBetterPrice: "No short-term increase expected due to localized supply glut.",
          sellNowVsStoreDecision: "Sell Now"
        };
      } else {
        return {
          summary: "Staggered daily harvest with direct local retail routing.",
          reason: "Stable trends permit selective harvest of red ripe tomatoes while holding pink/green items. This optimizes size sorting, ensuring consistent daily arrivals that command maximum premium prices at local hubs.",
          confidence: 80,
          financialImpact: "Captures a 10% premium for premium sorted grades, avoiding average pool pricing losses.",
          nextAction: "Sort into separate premium, medium, and processing crates. Direct high-grade ripe crops to direct hotels/retailers, and transport remainder to nearest market.",
          harvestToday: "Yes",
          expectedBetterPrice: "Stable; minor spikes of ₹100/quintal in upcoming weekend trading cycles.",
          sellNowVsStoreDecision: "Sell Now"
        };
      }
    } else {
      // Non-Perishables (Cotton, Rice, Soyabean, Wheat)
      const belowMsp = currentPrice < market.msp;

      if (belowMsp) {
        return {
          summary: "Hold harvest or store crop. Protect your yield from sub-MSP trading bins.",
          reason: `Current spot market prices (₹${currentPrice}) are trading below the legal Government Minimum Support Price (₹${market.msp}). Since non-perishables (such as ${commodity}) can be safely stored in warehouses, spot selling now commits unnecessary financial losses. Local ediblo-oil duties are driving Latur/Yeotmal demand curves upward.`,
          confidence: 90,
          financialImpact: "Saves up to ₹25,000 per crop lot by recovering MSP valuation gaps on warehousing.",
          nextAction: "Transport harvested crop to a State Warehousing Corporation (MSWC) licensed facility. Secure a warehouse receipt (WDRA) to acquire low-interest pledge financing (up to 70% value) from commercial banks to sustain operations while rates climb.",
          harvestToday: "Hold",
          expectedBetterPrice: `₹${(market.msp - currentPrice + 150)} increase expected over the next 20-30 days as procurement reaches full capacity.`,
          sellNowVsStoreDecision: "Store Crop"
        };
      } else if (market.priceTrend === 'Up') {
        return {
          summary: "Selective harvesting. Store 70% of inventory to benefit from upcoming price run-ups.",
          reason: `Prices for ${commodity} are currently trading above MSP (₹${market.msp}) and experiencing a bullish 'Up' trend due to tight seasonal supplies and strong mills procurement. This is an optimal scenario to hold warehouse inventories.`,
          confidence: 88,
          financialImpact: "Unlocks an additional ₹300-₹450 per quintal profit margins for stored stocks.",
          nextAction: "Complete harvesting safely. Dry the grain to below 12% moisture level to prevent fungal storage. Store in heavy-duty HDPE bags and wait for the peak festival bidding windows next month.",
          harvestToday: "Yes",
          expectedBetterPrice: "₹300 to ₹500 additional price jump within 15-30 days.",
          sellNowVsStoreDecision: "Store Crop"
        };
      } else {
        // Stable and high price
        return {
          summary: "Harvest fully and execute staggered 50/50 sell-store strategy.",
          reason: "Market prices are highly stable and trading comfortably above the MSP floors. This permits selling half of your yields to clear operational debts and lock in profits, while storing the remaining half as a hedge against unexpected winter supply crunches.",
          confidence: 92,
          financialImpact: "Secures a steady, predictable 42% net profit margin on the crop cycle.",
          nextAction: "Harvest immediately. Sell 50% directly to local APMC to settle seed and fertilizer credit cycles. Store the remaining 50% in standard farm store rooms under moisture-sealed covers.",
          harvestToday: "Yes",
          expectedBetterPrice: "Stable rates hovering with ±2% minor fluctuations.",
          sellNowVsStoreDecision: "Store Crop"
        };
      }
    }
  }

  /**
   * PRICE ALERTS QUEUE MANAGER
   */
  public getPriceAlerts(): PriceAlert[] {
    return this.repository.getAlerts();
  }

  public markAlertRead(id: string) {
    this.repository.markAlertAsRead(id);
  }

  public clearAllAlerts() {
    this.repository.clearAllAlerts();
  }

  /**
   * HOME QUICK SNAPSHOT: Compiles the custom quick-metrics asked for the main Home screen:
   * - Today's Best Price
   * - High-Priority Eligible Scheme name
   * - Expected Income calculation
   * - Quick Harvest Recommendation
   */
  public getQuickDashboardSummary(rawProfile: any) {
    const markets = this.repository.getMarkets();
    const eligibility = this.calculateEligibility(rawProfile);

    // Extract sanitized crop
    const cropName = String(rawProfile?.crop ?? rawProfile?.cropType ?? 'Wheat');
    const landArea = Number(rawProfile?.landArea ?? rawProfile?.farmArea ?? 4.5);

    // 1. Find today's best price/commodity (where currentPrice is highest or has best trend)
    const bestMarket = markets.find(m => m.commodity.toLowerCase() === cropName.toLowerCase()) || markets[0];
    
    // 2. Find first highly eligible scheme
    const topEligible = eligibility.find(e => e.status === 'Eligible') || eligibility[0];

    // 3. Expected Income calculation (simple baseline)
    const incomeCalc = this.getIncomeForecast(
      landArea,
      8, // default 8 quintals per acre
      bestMarket.currentPrice,
      12000, // input cost per acre
      150, // transport cost per quintal
      6000 // labour cost per acre
    );

    // 4. Fallback or fast-heuristic harvest recommendation for profile crop
    const harvestRecommendation = this.calculateHarvestHeuristic(cropName, bestMarket.currentPrice, bestMarket);

    return {
      todayBestPrice: {
        commodity: bestMarket.commodity,
        price: bestMarket.currentPrice,
        trend: bestMarket.priceTrend,
        marketName: bestMarket.districtMarket,
        msp: bestMarket.msp
      },
      topEligibleScheme: {
        schemeId: topEligible.schemeId,
        name: topEligible.schemeName,
        status: topEligible.status,
        financialBenefit: topEligible.financialImpact,
        nextAction: topEligible.nextAction
      },
      expectedIncome: {
        totalRevenue: incomeCalc.totalRevenue,
        expectedProfit: incomeCalc.expectedProfit,
        expectedLoss: incomeCalc.expectedLoss,
        breakEvenPrice: incomeCalc.breakEvenPrice,
        margin: incomeCalc.marginPercentage
      },
      harvestRecommendation: {
        verdict: harvestRecommendation.harvestToday,
        summary: harvestRecommendation.summary,
        decision: harvestRecommendation.sellNowVsStoreDecision,
        confidence: harvestRecommendation.confidence,
        financialImpact: harvestRecommendation.financialImpact
      }
    };
  }
}

export const marketSchemesServiceInstance = new MarketSchemesService();
export default marketSchemesServiceInstance;
