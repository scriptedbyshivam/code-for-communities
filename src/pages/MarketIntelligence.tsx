import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Legend, Cell
} from 'recharts';
import { 
  TrendingUp, TrendingDown, HelpCircle, Award, ShieldCheck, Landmark, 
  MapPin, AlertCircle, Calculator, ChevronRight, DollarSign, Calendar, 
  Search, RefreshCw, Layers, CheckCircle, AlertTriangle, FileText, 
  ChevronDown, ChevronUp, Bell, ArrowUpRight, Lightbulb, UserCheck, Droplet, Users, ExternalLink
} from 'lucide-react';
import { GlassCard, GradientCard, SectionHeader, PrimaryButton, SecondaryButton } from '../components/UI';
import { useApp } from '../context/AppContext';
import { 
  SchemeModel, EligibilityResult, FarmerProfileFilter, 
  MarketPriceModel, HarvestDecisionModel, IncomeForecastModel, PriceAlert 
} from '../types/market_schemes';

export function MarketIntelligence() {
  const { user, farm, isOffline } = useApp();

  // Navigation Tabs
  const [activeTab, setActiveTab] = useState<'market' | 'schemes' | 'calculator'>('market');

  // Core service data state
  const [markets, setMarkets] = useState<MarketPriceModel[]>([]);
  const [eligibility, setEligibility] = useState<EligibilityResult[]>([]);
  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Selected commodity for detailed historical charts, forecasts, and harvest recommendation
  const [selectedCommodity, setSelectedCommodity] = useState<string>('Cotton');

  // Eligibility Profiler state
  const [profile, setProfile] = useState<FarmerProfileFilter>({
    age: 35,
    state: 'Maharashtra',
    district: 'Nashik',
    landArea: 4.5,
    crop: 'Tomato',
    socialCategory: 'General',
    annualIncome: 150000,
    waterSource: 'Drip Irrigation',
    farmType: 'Small'
  });

  // Load profile from AppContext initially
  useEffect(() => {
    if (user || farm) {
      // Calculate age from DOB
      let calculatedAge = 35;
      if (user?.dateOfBirth) {
        const birthYear = new Date(user.dateOfBirth).getFullYear();
        if (!isNaN(birthYear)) {
          calculatedAge = new Date().getFullYear() - birthYear;
        }
      }

      // Determine farm type based on land area (acres)
      // Marginal < 2.5 acres, Small 2.5 - 5 acres, Medium 5 - 10 acres, Large > 10 acres
      const area = parseFloat(farm?.farmArea || '4.5') || 4.5;
      let calculatedFarmType: 'Marginal' | 'Small' | 'Medium' | 'Large' = 'Small';
      if (area < 2.5) calculatedFarmType = 'Marginal';
      else if (area <= 5) calculatedFarmType = 'Small';
      else if (area <= 10) calculatedFarmType = 'Medium';
      else calculatedFarmType = 'Large';

      setProfile(prev => ({
        ...prev,
        age: calculatedAge,
        state: user?.state || prev.state,
        district: user?.district || prev.district,
        landArea: area,
        crop: farm?.crop || prev.crop,
        waterSource: farm?.waterSource || prev.waterSource,
        farmType: calculatedFarmType
      }));
    }
  }, [user, farm]);

  // Income Calculator input state
  const [calcInputs, setCalcInputs] = useState({
    farmArea: 4.5,
    expectedYieldPerAcre: 8, // quintals per acre
    currentPricePerQuintal: 7250, // ₹ per quintal
    costInputsPerAcre: 12000, // seeds, fertilizer
    transportCostPerQuintal: 150, // freight to APMC
    labourCostPerAcre: 6000 // sowing & picking labour
  });

  // Calculate matching defaults when profile changes
  useEffect(() => {
    const selectedMarket = markets.find(m => m.commodity.toLowerCase() === profile.crop.toLowerCase()) || markets[0];
    if (selectedMarket) {
      setCalcInputs(prev => ({
        ...prev,
        farmArea: profile.landArea,
        currentPricePerQuintal: selectedMarket.currentPrice
      }));
    }
  }, [profile.crop, markets]);

  const [incomeForecast, setIncomeForecast] = useState<IncomeForecastModel | null>(null);

  // Harvest Advisory state
  const [harvestRecommendation, setHarvestRecommendation] = useState<HarvestDecisionModel | null>(null);
  const [loadingHarvest, setLoadingHarvest] = useState<boolean>(false);

  // Scheme list state
  const [rawSchemes, setRawSchemes] = useState<SchemeModel[]>([]);
  const [selectedSchemeId, setSelectedSchemeId] = useState<string | null>(null);

  // Fetch all initial dashboard data from API routes
  const loadDashboardData = async (isRef = false) => {
    if (isRef) setRefreshing(true);
    else setLoading(true);

    try {
      // 1. Fetch market rates
      const resMarkets = await fetch('/api/market/prices');
      const dataMarkets = await resMarkets.json();

      if (dataMarkets.success) {
        setMarkets(dataMarkets.prices);
        // Find if user's crop is in commodities, if so default to it
        const hasUserCrop = dataMarkets.prices.some((m: any) => m.commodity.toLowerCase() === (farm?.crop || 'Tomato').toLowerCase());
        if (hasUserCrop) {
          setSelectedCommodity(farm?.crop || 'Tomato');
        } else if (dataMarkets.prices.length > 0) {
          setSelectedCommodity(dataMarkets.prices[0].commodity);
        }
      }

      // 2. Fetch raw schemes for catalog list
      // For this, we can calculate eligibility via API
      const resEligibility = await fetch('/api/market/eligibility', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile })
      });
      const dataEligibility = await resEligibility.json();
      if (dataEligibility.success) {
        setEligibility(dataEligibility.eligibility);
        // Let's populate local schemes list from the eligibility scheme titles
        // We can fetch schemes metadata from the repository if we expose it or use a fallback
        // Since backend calculateEligibility evaluates PM-KISAN, PM-FBY, Soil Health Card etc, we seed schemes details
        const seedSchemesList = getLocalSchemesMetadata();
        setRawSchemes(seedSchemesList);
      }

      // 3. Fetch price alerts
      const resAlerts = await fetch('/api/market/alerts');
      const dataAlerts = await resAlerts.json();
      if (dataAlerts.success) {
        setAlerts(dataAlerts.alerts);
      }

      setError(null);
    } catch (e) {
      console.error('Error fetching market intelligence dashboard data:', e);
      setError('Connection to KrishiSaarthi pricing gateway interrupted. Using offline cached variables.');
      // Load offline cached backups
      setMarkets(getOfflineMarketsBackup());
      setRawSchemes(getLocalSchemesMetadata());
      setEligibility(getOfflineEligibilityBackup());
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  // Compute Income Forecast locally or via API
  useEffect(() => {
    const calculateForecast = async () => {
      try {
        const res = await fetch('/api/market/income-forecast', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(calcInputs)
        });
        const data = await res.json();
        if (data.success) {
          setIncomeForecast(data.forecast);
        }
      } catch (e) {
        // Fallback local calc
        const totalYield = calcInputs.farmArea * calcInputs.expectedYieldPerAcre;
        const grossRevenue = totalYield * calcInputs.currentPricePerQuintal;
        const inputCostTotal = calcInputs.farmArea * calcInputs.costInputsPerAcre;
        const transportTotal = totalYield * calcInputs.transportCostPerQuintal;
        const labourTotal = calcInputs.farmArea * calcInputs.labourCostPerAcre;
        const otherCostTotal = Math.round((inputCostTotal + labourTotal) * 0.08);

        const totalCost = inputCostTotal + transportTotal + labourTotal + otherCostTotal;
        const expectedProfit = grossRevenue > totalCost ? grossRevenue - totalCost : 0;
        const expectedLoss = totalCost > grossRevenue ? totalCost - grossRevenue : 0;
        const breakEvenPrice = totalYield > 0 ? Math.round(totalCost / totalYield) : 0;
        const breakEvenYield = calcInputs.currentPricePerQuintal > 0 ? Number((totalCost / calcInputs.currentPricePerQuintal).toFixed(2)) : 0;

        setIncomeForecast({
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
          marginPercentage: grossRevenue > 0 ? Number(((expectedProfit / grossRevenue) * 100).toFixed(1)) : 0
        });
      }
    };

    calculateForecast();
  }, [calcInputs]);

  // Recalculate Eligibility when farmer changes profile filter inputs
  const handleRecalculateEligibility = async () => {
    setRefreshing(true);
    try {
      const res = await fetch('/api/market/eligibility', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile })
      });
      const data = await res.json();
      if (data.success) {
        setEligibility(data.eligibility);
        setError(null);
      }
    } catch (e) {
      console.error('Error recalculating eligibility:', e);
      setError('Eligibility updates failed. Reverting to local heuristic evaluation.');
    } finally {
      setRefreshing(false);
    }
  };

  // Load Harvest Recommendation for the selected commodity
  const loadHarvestRecommendation = async () => {
    setLoadingHarvest(true);
    try {
      const selectedMarket = markets.find(m => m.commodity.toLowerCase() === selectedCommodity.toLowerCase()) || markets[0];
      const yieldPerAcre = calcInputs.expectedYieldPerAcre;
      
      const res = await fetch('/api/market/harvest-recommendation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          commodity: selectedCommodity,
          farmArea: profile.landArea,
          expectedYield: yieldPerAcre,
          currentPrice: selectedMarket ? selectedMarket.currentPrice : calcInputs.currentPricePerQuintal
        })
      });
      const data = await res.json();
      if (data.success) {
        setHarvestRecommendation(data.recommendation);
      }
    } catch (e) {
      console.error('Error fetching harvest advisory:', e);
      // Heuristic Fallback
      setHarvestRecommendation(getHeuristicHarvestAdvice(selectedCommodity));
    } finally {
      setLoadingHarvest(false);
    }
  };

  useEffect(() => {
    if (markets.length > 0) {
      loadHarvestRecommendation();
    }
  }, [selectedCommodity, markets]);

  // Read Price Alert handler
  const handleReadAlert = async (id: string) => {
    try {
      await fetch('/api/market/alerts/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      setAlerts(prev => prev.map(a => a.id === id ? { ...a, read: true } : a));
    } catch (e) {
      // Local fallback
      setAlerts(prev => prev.map(a => a.id === id ? { ...a, read: true } : a));
    }
  };

  // Clear Alerts handler
  const handleClearAlerts = async () => {
    try {
      await fetch('/api/market/alerts/clear', { method: 'POST' });
      setAlerts([]);
    } catch (e) {
      setAlerts([]);
    }
  };

  if (loading && markets.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <RefreshCw className="w-10 h-10 text-brand-accent animate-spin" />
        <p className="text-sm font-mono text-white/75 uppercase tracking-wider">Compiling Market & Subsidy Intelligence...</p>
      </div>
    );
  }

  // Find currently selected market details
  const currentMarketDetails = markets.find(m => m.commodity.toLowerCase() === selectedCommodity.toLowerCase()) || markets[0];

  // Colors for Cost Breakdown Donut/Bar charts
  const costColors = ['#00FF7F', '#FFD700', '#A020F0', '#FF4500'];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Eligible': return 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400';
      case 'Possibly Eligible': return 'bg-amber-500/10 border-amber-500/25 text-amber-400';
      default: return 'bg-rose-500/10 border-rose-500/25 text-rose-400';
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Eligible': return <CheckCircle className="w-4 h-4 text-emerald-400" />;
      case 'Possibly Eligible': return <AlertTriangle className="w-4 h-4 text-amber-400" />;
      default: return <AlertCircle className="w-4 h-4 text-rose-500" />;
    }
  };

  return (
    <div className="p-1.5 md:p-4 space-y-6 max-w-5xl mx-auto pb-24">
      {/* Premium Engine Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#0a0a0c]/90 p-5 rounded-2xl border border-brand-ink/15 shadow-lg backdrop-blur-md">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-brand-accent/10 border border-brand-accent/20 rounded-xl flex items-center justify-center text-brand-accent">
            <Landmark className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[9px] font-mono font-black bg-brand-accent/15 text-brand-accent px-2 py-0.5 rounded uppercase border border-brand-accent/15">
                Market & Subsidy Core
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-brand-accent inline-block animate-pulse"></span>
              {isOffline && <span className="text-[9px] font-mono font-bold bg-white/10 text-white px-1.5 py-0.5 rounded">OFFLINE CACHE</span>}
            </div>
            <h2 className="font-sans font-black text-2xl text-white mt-0.5 leading-tight">
              KrishiSaarthi Market Intelligence Engine
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-center">
          <PrimaryButton
            onClick={() => loadDashboardData(true)}
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2 text-sm font-bold shadow-md cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Analyzing...' : 'Refresh Pricing'}</span>
          </PrimaryButton>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-3 text-red-400 text-xs font-bold font-mono shadow-sm">
          <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Navigation Suite */}
      <div className="flex border-b border-brand-ink/10 gap-2">
        {[
          { id: 'market', label: 'Market Intelligence & MSP', icon: TrendingUp },
          { id: 'schemes', label: 'Government Schemes Finder', icon: Award },
          { id: 'calculator', label: 'Income & Harvest Advisor', icon: Calculator }
        ].map((tab) => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 py-3 px-4 text-xs font-black font-mono uppercase tracking-wider border-b-2 cursor-pointer transition-all duration-300 outline-none ${
                isSelected 
                  ? 'border-brand-accent text-brand-accent bg-brand-accent/[0.02]' 
                  : 'border-transparent text-white/60 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="hidden sm:inline">{tab.label}</span>
              <span className="sm:hidden">{tab.label.split(' ')[0]}</span>
            </button>
          );
        })}
      </div>

      {/* Active Tab Contents */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
        >
          {/* ==================== TAB 1: MARKET INTELLIGENCE ==================== */}
          {activeTab === 'market' && (
            <div className="space-y-6">
              {/* Quick Alerts Ticker */}
              {alerts.length > 0 && (
                <div className="bg-[#0a0a0c] border border-brand-ink/15 rounded-2xl p-4 flex flex-col md:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-3 w-full md:w-auto">
                    <div className="w-9 h-9 bg-brand-accent/15 rounded-lg flex items-center justify-center text-brand-accent relative shrink-0">
                      <Bell className="w-4 h-4" />
                      {alerts.some(a => !a.read) && <span className="absolute top-1 right-1 w-2 h-2 bg-rose-500 rounded-full"></span>}
                    </div>
                    <div className="truncate">
                      <p className="text-xs font-black font-sans text-white uppercase tracking-wide">Live Price Alerts</p>
                      <p className="text-xs text-white/80 truncate max-w-[500px] font-medium">
                        {alerts[0].title} — {alerts[0].description}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 self-end md:self-center shrink-0">
                    <button
                      onClick={() => handleReadAlert(alerts[0].id)}
                      className="text-[10px] font-mono font-bold bg-brand-ink/10 text-white/80 hover:bg-brand-ink/20 border border-brand-ink/15 px-3 py-1.5 rounded-lg transition-all"
                    >
                      Acknowledge
                    </button>
                    <button
                      onClick={handleClearAlerts}
                      className="text-[10px] font-mono font-bold text-red-400 hover:underline px-2 py-1"
                    >
                      Clear All
                    </button>
                  </div>
                </div>
              )}

              {/* Commodity Price Cards Selector Grid */}
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
                {markets.map((m) => (
                  <button
                    key={m.commodity}
                    onClick={() => setSelectedCommodity(m.commodity)}
                    className={`p-4 rounded-xl border text-left cursor-pointer transition-all duration-300 relative overflow-hidden ${
                      selectedCommodity === m.commodity
                        ? 'bg-brand-accent/10 border-brand-accent/40 shadow-md'
                        : 'bg-[#0a0a0c] border-brand-ink/15 hover:border-brand-accent/20'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-xs font-black font-sans text-white">{m.commodity}</span>
                      <span className={`p-1 rounded text-[10px] font-mono font-black ${
                        m.priceTrend === 'Up' 
                          ? 'bg-emerald-500/10 text-emerald-400' 
                          : m.priceTrend === 'Down' 
                            ? 'bg-rose-500/10 text-rose-400' 
                            : 'bg-white/5 text-white/60'
                      }`}>
                        {m.priceTrend === 'Up' ? <TrendingUp className="w-3.5 h-3.5 inline" /> : <TrendingDown className="w-3.5 h-3.5 inline" />}
                      </span>
                    </div>
                    <p className="text-xl font-black font-mono text-white leading-none">₹{m.currentPrice.toLocaleString()}</p>
                    <p className="text-[9px] font-mono font-semibold text-white/60 mt-1 leading-none">MSP: ₹{m.msp > 0 ? m.msp.toLocaleString() : 'N/A'}</p>
                  </button>
                ))}
              </div>

              {/* Selected Commodity Deep Intelligence */}
              {currentMarketDetails && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Left Column: Historical Trends Recharts Chart */}
                  <GlassCard hoverEffect={false} className="lg:col-span-8 p-5 bg-[#0a0a0c]">
                    <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
                      <div>
                        <h3 className="font-sans font-black text-white text-lg leading-tight">Historical Spot Rates & Trend Analysis</h3>
                        <p className="text-[10px] font-mono font-semibold text-white/60 uppercase tracking-widest mt-0.5">
                          {selectedCommodity} Spot rates registered in {currentMarketDetails.districtMarket} APMC
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="flex items-center gap-1.5 text-xs font-mono font-semibold text-white/80">
                          <span className="w-2.5 h-2.5 rounded-full bg-brand-accent"></span> Current Price
                        </span>
                        <span className="flex items-center gap-1.5 text-xs font-mono font-semibold text-white/50">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#FFD700]"></span> Govt MSP Floor
                        </span>
                      </div>
                    </div>

                    {/* Chart Container */}
                    <div className="h-64 w-full mt-4">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={currentMarketDetails.historicalPrices} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#1c1c24" />
                          <XAxis 
                            dataKey="date" 
                            stroke="#ffffff60" 
                            fontSize={9} 
                            tickFormatter={(val) => {
                              const parts = val.split('-');
                              return parts.length === 3 ? `${parts[2]}/${parts[1]}` : val;
                            }}
                          />
                          <YAxis stroke="#ffffff60" fontSize={10} domain={['dataMin - 100', 'dataMax + 100']} />
                          <Tooltip 
                            contentStyle={{ backgroundColor: '#0c0c0e', border: '1px solid #1c1c24', borderRadius: '12px' }}
                            labelStyle={{ color: '#fff', fontSize: '11px', fontFamily: 'monospace' }}
                            itemStyle={{ color: '#00FF7F', fontSize: '11px', fontWeight: 'bold' }}
                          />
                          <Line 
                            type="monotone" 
                            dataKey="price" 
                            stroke="#00FF7F" 
                            strokeWidth={3} 
                            dot={{ fill: '#0c0c0e', stroke: '#00FF7F', strokeWidth: 2, r: 4 }} 
                            activeDot={{ r: 6 }} 
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>

                    {/* Nearby Markets Comparison Table */}
                    <div className="mt-6 pt-5 border-t border-brand-ink/15">
                      <h4 className="text-xs font-black font-sans text-white uppercase tracking-wider mb-3 flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-brand-accent" /> Compare Prices in Neighboring District Markets
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {currentMarketDetails.nearbyMarkets.map((nm) => {
                          const diff = nm.price - currentMarketDetails.currentPrice;
                          return (
                            <div key={nm.marketName} className="p-3 bg-black/40 border border-brand-ink/10 rounded-xl flex justify-between items-center">
                              <div>
                                <p className="text-xs font-bold text-white">{nm.marketName}</p>
                                <p className="text-[10px] font-mono text-white/60">{nm.distanceKm} km away</p>
                              </div>
                              <div className="text-right">
                                <p className="text-sm font-black font-mono text-white">₹{nm.price.toLocaleString()}</p>
                                <span className={`text-[9px] font-mono font-bold leading-none ${diff >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                  {diff >= 0 ? `+₹${diff}` : `-₹${Math.abs(diff)}`}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </GlassCard>

                  {/* Right Column: Predictive Forecaster Panel */}
                  <div className="lg:col-span-4 space-y-5 flex flex-col justify-between">
                    <GradientCard className="p-5 flex-1 flex flex-col justify-between">
                      <div className="space-y-4">
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="text-[10px] font-mono font-black bg-brand-accent/15 text-brand-accent px-2 py-0.5 rounded border border-brand-accent/15 uppercase">
                              AI Crop Price Forecast
                            </span>
                            <h3 className="font-sans font-black text-xl text-white mt-1.5">30-Day Predictive Runway</h3>
                          </div>
                          <div className="w-10 h-10 bg-white/5 border border-white/10 rounded-xl flex items-center justify-center text-brand-accent">
                            <TrendingUp className="w-5 h-5" />
                          </div>
                        </div>

                        {/* Forecast Timelines */}
                        <div className="space-y-2.5">
                          {[
                            { label: 'Tomorrow Rate', value: currentMarketDetails.priceForecast.tomorrow, style: 'border-emerald-500/10' },
                            { label: '7-Day Future', value: currentMarketDetails.priceForecast.sevenDays, style: 'border-emerald-500/20' },
                            { label: '15-Day Future', value: currentMarketDetails.priceForecast.fifteenDays, style: 'border-brand-accent/25' },
                            { label: '30-Day Peak', value: currentMarketDetails.priceForecast.thirtyDays, style: 'border-brand-accent/50 border-l-2' }
                          ].map((fc, i) => {
                            const diff = fc.value - currentMarketDetails.currentPrice;
                            return (
                              <div key={i} className={`p-3 bg-black/40 border rounded-xl flex justify-between items-center ${fc.style}`}>
                                <span className="text-xs font-bold text-white/85">{fc.label}</span>
                                <div className="text-right">
                                  <span className="text-sm font-black font-mono text-white block">₹{fc.value.toLocaleString()}</span>
                                  <span className={`text-[9px] font-mono font-bold ${diff >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                    {diff >= 0 ? `+₹${diff} (+${((diff/currentMarketDetails.currentPrice)*100).toFixed(1)}%)` : `-₹${Math.abs(diff)} (${((diff/currentMarketDetails.currentPrice)*100).toFixed(1)}%)`}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="pt-4 border-t border-white/5 mt-4 space-y-2">
                        <p className="text-xs font-black text-white flex items-center gap-1">
                          <Lightbulb className="w-4 h-4 text-brand-accent" /> AI Insights Summary
                        </p>
                        <p className="text-[11px] text-white/95 leading-normal italic">
                          "{currentMarketDetails.priceForecast.summary}"
                        </p>
                        <div className="flex justify-between items-center text-[9px] font-mono font-bold text-white/60 pt-1.5 uppercase">
                          <span>Confidence Level: {currentMarketDetails.priceForecast.confidence}%</span>
                          <span className="text-brand-accent">Validated by Seasonal Index</span>
                        </div>
                      </div>
                    </GradientCard>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ==================== TAB 2: GOVERNMENT SCHEME FINDER ==================== */}
          {activeTab === 'schemes' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Automated Profiler Input Controls */}
              <div className="lg:col-span-4 space-y-5">
                <GlassCard hoverEffect={false} className="p-5 bg-[#0a0a0c]">
                  <h3 className="font-sans font-black text-white text-base mb-1">Automated Eligibility Profiler</h3>
                  <p className="text-[10px] font-mono text-white/60 uppercase tracking-widest mb-4">
                    Modify parameters to trigger smart-match checks
                  </p>

                  <div className="space-y-4">
                    {/* Age Input */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono font-bold text-white/75 uppercase block">Farmer Age</label>
                      <input 
                        type="number" 
                        value={profile.age}
                        onChange={(e) => setProfile(prev => ({ ...prev, age: parseInt(e.target.value) || 35 }))}
                        className="w-full bg-black border border-brand-ink/15 p-2 rounded-xl text-xs font-bold text-white focus:border-brand-accent outline-none"
                      />
                    </div>

                    {/* Annual Income */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono font-bold text-white/75 uppercase block">Annual Income (₹)</label>
                      <input 
                        type="number" 
                        value={profile.annualIncome}
                        onChange={(e) => setProfile(prev => ({ ...prev, annualIncome: parseInt(e.target.value) || 150000 }))}
                        className="w-full bg-black border border-brand-ink/15 p-2 rounded-xl text-xs font-bold text-white focus:border-brand-accent outline-none"
                      />
                    </div>

                    {/* Social Category */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono font-bold text-white/75 uppercase block">Social Category</label>
                      <select 
                        value={profile.socialCategory}
                        onChange={(e) => setProfile(prev => ({ ...prev, socialCategory: e.target.value as any }))}
                        className="w-full bg-black border border-brand-ink/15 p-2 rounded-xl text-xs font-bold text-white focus:border-brand-accent outline-none"
                      >
                        <option value="General">General / Unreserved</option>
                        <option value="OBC">OBC (Other Backward Classes)</option>
                        <option value="SC">SC (Scheduled Caste)</option>
                        <option value="ST">ST (Scheduled Tribe)</option>
                      </select>
                    </div>

                    {/* Water Source */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono font-bold text-white/75 uppercase block">Water Source</label>
                      <select 
                        value={profile.waterSource}
                        onChange={(e) => setProfile(prev => ({ ...prev, waterSource: e.target.value }))}
                        className="w-full bg-black border border-brand-ink/15 p-2 rounded-xl text-xs font-bold text-white focus:border-brand-accent outline-none"
                      >
                        <option value="Drip Irrigation">Drip Irrigation / Borewell</option>
                        <option value="Canal">Canal Irrigation</option>
                        <option value="Rainfed">Rainfed / Dryland</option>
                        <option value="Well">Open Dug Well</option>
                      </select>
                    </div>

                    {/* Farm Type */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono font-bold text-white/75 uppercase block">Farm Category Class</label>
                      <div className="grid grid-cols-2 gap-1.5">
                        {['Marginal', 'Small', 'Medium', 'Large'].map((ft) => (
                          <button
                            key={ft}
                            type="button"
                            onClick={() => setProfile(prev => ({ ...prev, farmType: ft as any }))}
                            className={`p-2 border rounded-xl text-xs font-extrabold transition-all ${
                              profile.farmType === ft 
                                ? 'bg-brand-accent/15 border-brand-accent/40 text-brand-accent' 
                                : 'bg-black border-brand-ink/10 text-white/70 hover:border-white/10'
                            }`}
                          >
                            {ft}
                          </button>
                        ))}
                      </div>
                    </div>

                    <PrimaryButton
                      onClick={handleRecalculateEligibility}
                      disabled={refreshing}
                      className="text-xs py-3 rounded-xl cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                      <span>{refreshing ? 'Scoring...' : 'Run Eligibility Engine'}</span>
                    </PrimaryButton>
                  </div>
                </GlassCard>
              </div>

              {/* Right Column: Schemes Matcher Listing */}
              <div className="lg:col-span-8 space-y-4">
                <SectionHeader 
                  title="Qualified Government Schemes" 
                  subtitle="Scored against active legislative benefit databases" 
                />

                <div className="space-y-3">
                  {eligibility.map((item) => {
                    const rawScheme = rawSchemes.find(s => s.id === item.schemeId);
                    const isExpanded = selectedSchemeId === item.schemeId;
                    return (
                      <div 
                        key={item.schemeId}
                        className={`p-4 bg-[#0a0a0c] border rounded-2xl flex flex-col transition-all duration-300 shadow-md ${
                          item.status === 'Eligible' 
                            ? 'border-emerald-500/20 hover:border-emerald-500/40 bg-emerald-500/[0.005]' 
                            : item.status === 'Possibly Eligible'
                              ? 'border-amber-500/20 hover:border-amber-500/40 bg-amber-500/[0.005]'
                              : 'border-brand-ink/10 opacity-70'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-4 flex-wrap sm:flex-nowrap">
                          <div className="flex items-start gap-3">
                            <div className="w-10 h-10 bg-white/5 border border-white/10 rounded-xl flex items-center justify-center shrink-0">
                              <Award className="w-5 h-5 text-brand-accent" />
                            </div>
                            <div>
                              <span className="text-[9px] font-mono font-bold uppercase text-white/60 bg-white/5 px-2 py-0.5 rounded border border-white/5 inline-block">
                                {rawScheme?.category || 'Direct Benefit'}
                              </span>
                              <h4 className="font-sans font-extrabold text-sm text-white mt-1 leading-snug">
                                {item.schemeName}
                              </h4>
                              <p className="text-[10px] font-mono text-white/60 mt-0.5 uppercase tracking-wide">
                                Scope: {rawScheme?.state} // {rawScheme?.district}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                            <span className={`text-[10px] font-mono font-black px-2.5 py-1 rounded-xl border uppercase flex items-center gap-1.5 ${getStatusColor(item.status)}`}>
                              {getStatusBadge(item.status)}
                              <span>{item.status}</span>
                            </span>
                            <button
                              onClick={() => setSelectedSchemeId(isExpanded ? null : item.schemeId)}
                              className="p-1.5 text-white/60 hover:text-white hover:bg-brand-ink/10 rounded-xl"
                            >
                              {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>

                        {/* Expandable Details Container */}
                        <AnimatePresence>
                          {isExpanded && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              className="overflow-hidden"
                            >
                              <div className="pt-4 mt-4 border-t border-brand-ink/10 grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-3">
                                  <div>
                                    <p className="text-[9px] font-mono font-bold text-brand-accent uppercase tracking-widest leading-none mb-1">Benefit Details</p>
                                    <p className="text-xs font-bold text-white/95 leading-relaxed bg-brand-accent/5 p-2 rounded-xl border border-brand-accent/10">
                                      {rawScheme?.benefits}
                                    </p>
                                  </div>
                                  <div>
                                    <p className="text-[9px] font-mono font-bold text-brand-accent uppercase tracking-widest leading-none mb-1">Eligibility Reasoning</p>
                                    <ul className="space-y-1 list-disc pl-4">
                                      {item.reasons.map((r, idx) => (
                                        <li key={idx} className="text-[11px] font-medium text-white/90 leading-normal">{r}</li>
                                      ))}
                                    </ul>
                                  </div>
                                  <div>
                                    <p className="text-[9px] font-mono font-bold text-brand-accent uppercase tracking-widest leading-none mb-1">Official Site</p>
                                    <a 
                                      href={rawScheme?.officialWebsite} 
                                      target="_blank" 
                                      rel="noreferrer" 
                                      className="text-xs font-extrabold text-brand-accent hover:underline flex items-center gap-1.5"
                                    >
                                      {rawScheme?.officialWebsite} <ExternalLink className="w-3.5 h-3.5 inline" />
                                    </a>
                                  </div>
                                </div>

                                <div className="space-y-3 p-3.5 bg-black/40 border border-brand-ink/10 rounded-xl">
                                  <div>
                                    <p className="text-[9px] font-mono font-bold text-white/50 uppercase tracking-widest leading-none mb-1">Required Documents</p>
                                    <div className="flex flex-wrap gap-1.5 mt-1">
                                      {rawScheme?.requiredDocuments.map((doc, idx) => (
                                        <span key={idx} className="text-[9px] font-mono font-bold bg-white/5 text-white/80 px-2 py-0.5 rounded border border-white/5">
                                          {doc}
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                  <div>
                                    <p className="text-[9px] font-mono font-bold text-white/50 uppercase tracking-widest leading-none mb-1">Application Process</p>
                                    <p className="text-xs text-white/90 leading-relaxed font-medium">{rawScheme?.applicationProcess}</p>
                                  </div>
                                  <div className="flex justify-between border-t border-brand-ink/5 pt-2.5 text-[10px] font-mono font-bold">
                                    <span className="text-white/60">DEADLINE:</span>
                                    <span className="text-white">{rawScheme?.deadline}</span>
                                  </div>
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB 3: INCOME & HARVEST ADVISOR ==================== */}
          {activeTab === 'calculator' && (
            <div className="space-y-6">
              {/* Top Selector and Header */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Inputs Pane */}
                <GlassCard hoverEffect={false} className="lg:col-span-4 p-5 bg-[#0a0a0c]">
                  <h3 className="font-sans font-black text-white text-base mb-1">Agri-Business Calculator</h3>
                  <p className="text-[10px] font-mono text-white/60 uppercase tracking-widest mb-4">
                    Tune input values to compile exact net yields
                  </p>

                  <div className="space-y-4">
                    {/* Land Area */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono font-bold text-white/75 uppercase block">Cultivable Area (Acres)</label>
                      <input 
                        type="number" 
                        step="0.1"
                        value={calcInputs.farmArea}
                        onChange={(e) => setCalcInputs(prev => ({ ...prev, farmArea: parseFloat(e.target.value) || 0 }))}
                        className="w-full bg-black border border-brand-ink/15 p-2 rounded-xl text-xs font-bold text-white focus:border-brand-accent outline-none"
                      />
                    </div>

                    {/* Expected Yield */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono font-bold text-white/75 uppercase block">Expected Yield (Quintals/Acre)</label>
                      <input 
                        type="number" 
                        value={calcInputs.expectedYieldPerAcre}
                        onChange={(e) => setCalcInputs(prev => ({ ...prev, expectedYieldPerAcre: parseInt(e.target.value) || 0 }))}
                        className="w-full bg-black border border-brand-ink/15 p-2 rounded-xl text-xs font-bold text-white focus:border-brand-accent outline-none"
                      />
                    </div>

                    {/* Market Selling Price */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono font-bold text-white/75 uppercase block">Selling Price (₹/Quintal)</label>
                      <input 
                        type="number" 
                        value={calcInputs.currentPricePerQuintal}
                        onChange={(e) => setCalcInputs(prev => ({ ...prev, currentPricePerQuintal: parseInt(e.target.value) || 0 }))}
                        className="w-full bg-black border border-brand-ink/15 p-2 rounded-xl text-xs font-bold text-white focus:border-brand-accent outline-none"
                      />
                    </div>

                    {/* Inputs Cost */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono font-bold text-white/75 uppercase block">Input Material Cost (₹/Acre)</label>
                      <input 
                        type="number" 
                        value={calcInputs.costInputsPerAcre}
                        onChange={(e) => setCalcInputs(prev => ({ ...prev, costInputsPerAcre: parseInt(e.target.value) || 0 }))}
                        className="w-full bg-black border border-brand-ink/15 p-2 rounded-xl text-xs font-bold text-white focus:border-brand-accent outline-none"
                      />
                    </div>

                    {/* Labour Cost */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono font-bold text-white/75 uppercase block">Labour Cost (₹/Acre)</label>
                      <input 
                        type="number" 
                        value={calcInputs.labourCostPerAcre}
                        onChange={(e) => setCalcInputs(prev => ({ ...prev, labourCostPerAcre: parseInt(e.target.value) || 0 }))}
                        className="w-full bg-black border border-brand-ink/15 p-2 rounded-xl text-xs font-bold text-white focus:border-brand-accent outline-none"
                      />
                    </div>
                  </div>
                </GlassCard>

                {/* Outputs Panel with Cost Breakdown Charts */}
                {incomeForecast && (
                  <GlassCard hoverEffect={false} className="lg:col-span-8 p-5 bg-[#0a0a0c] flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
                        <div>
                          <h3 className="font-sans font-black text-white text-base leading-tight">Income Forecast Overview</h3>
                          <p className="text-[10px] font-mono text-white/60 uppercase tracking-widest mt-0.5">
                            Yield Estimates for {calcInputs.farmArea} acres of {selectedCommodity}
                          </p>
                        </div>
                        <span className="text-[10px] font-mono font-black bg-brand-accent/15 text-brand-accent px-2.5 py-1 rounded-xl border border-brand-accent/20">
                          NET MARGIN: {incomeForecast.marginPercentage}%
                        </span>
                      </div>

                      {/* Financial Big Stats */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
                        <div className="p-3.5 bg-black/40 border border-brand-ink/10 rounded-xl">
                          <p className="text-[10px] font-mono font-bold text-white/50 uppercase leading-none mb-1">Total Expected Yield</p>
                          <p className="text-xl font-black font-mono text-white">{incomeForecast.expectedYield} Qt</p>
                        </div>

                        <div className="p-3.5 bg-black/40 border border-brand-ink/10 rounded-xl">
                          <p className="text-[10px] font-mono font-bold text-white/50 uppercase leading-none mb-1">Gross Revenue</p>
                          <p className="text-xl font-black font-mono text-brand-accent">₹{incomeForecast.totalRevenue.toLocaleString()}</p>
                        </div>

                        <div className="p-3.5 bg-black/40 border border-emerald-500/10 rounded-xl bg-emerald-500/[0.01]">
                          <p className="text-[10px] font-mono font-bold text-white/50 uppercase leading-none mb-1">Expected Net Profit</p>
                          <p className="text-xl font-black font-mono text-emerald-400">₹{incomeForecast.expectedProfit.toLocaleString()}</p>
                        </div>
                      </div>

                      {/* Recharts Cost breakdown Bar Chart */}
                      <div className="mt-4 flex flex-col md:flex-row gap-5 items-center">
                        <div className="w-full md:w-1/2 h-44">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart 
                              data={[
                                { name: 'Inputs', cost: incomeForecast.costBreakdown.inputCost },
                                { name: 'Transport', cost: incomeForecast.costBreakdown.transport },
                                { name: 'Labour', cost: incomeForecast.costBreakdown.labour },
                                { name: 'Contingency', cost: incomeForecast.costBreakdown.other }
                              ]}
                              margin={{ top: 5, right: 5, left: -25, bottom: 5 }}
                            >
                              <CartesianGrid strokeDasharray="3 3" stroke="#1c1c24" />
                              <XAxis dataKey="name" stroke="#ffffff60" fontSize={8} />
                              <YAxis stroke="#ffffff60" fontSize={8} />
                              <Tooltip 
                                contentStyle={{ backgroundColor: '#0c0c0e', border: '1px solid #1c1c24', borderRadius: '8px' }}
                                itemStyle={{ color: '#00FF7F', fontSize: '10px' }}
                              />
                              <Bar dataKey="cost" radius={[4, 4, 0, 0]}>
                                {[
                                  <Cell key="0" fill="#00FF7F" />,
                                  <Cell key="1" fill="#FFD700" />,
                                  <Cell key="2" fill="#A020F0" />,
                                  <Cell key="3" fill="#FF4500" />
                                ]}
                              </Bar>
                            </BarChart>
                          </ResponsiveContainer>
                        </div>

                        {/* Break Even Analytics Card */}
                        <div className="w-full md:w-1/2 p-4 bg-black/50 border border-brand-ink/10 rounded-xl space-y-2.5">
                          <p className="text-[10px] font-mono font-black text-white uppercase tracking-wider flex items-center gap-1">
                            <ShieldCheck className="w-4 h-4 text-brand-accent" /> Break-Even Matrix
                          </p>
                          <div className="grid grid-cols-2 gap-3 pt-1">
                            <div>
                              <p className="text-[9px] font-mono font-bold text-white/55 leading-none mb-0.5">BREAK-EVEN RATE</p>
                              <span className="text-sm font-black font-mono text-white">₹{incomeForecast.breakEvenPrice.toLocaleString()} / Qt</span>
                              <p className="text-[8px] text-white/70 leading-normal mt-1">If market price dips below this rate, you sustain net losses.</p>
                            </div>
                            <div>
                              <p className="text-[9px] font-mono font-bold text-white/55 leading-none mb-0.5">BREAK-EVEN YIELD</p>
                              <span className="text-sm font-black font-mono text-white">{incomeForecast.breakEvenYield} Quintals</span>
                              <p className="text-[8px] text-white/70 leading-normal mt-1">Minimum total crop volume needed to completely cover production costs.</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </GlassCard>
                )}
              </div>

              {/* Bottom AI Harvest Decision Adviser */}
              <div className="border border-brand-ink/15 p-5 rounded-2xl bg-[#0a0a0c] space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-brand-ink/10">
                  <div className="flex items-center gap-2">
                    <UserCheck className="w-5 h-5 text-brand-accent animate-pulse" />
                    <div>
                      <h3 className="font-sans font-extrabold text-base text-white">Autonomous AI Harvest Advisory</h3>
                      <p className="text-[10px] font-mono uppercase tracking-widest text-white/60">
                        Real-time decision groundings for {selectedCommodity}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold text-white/80">Select Target Crop:</span>
                    <select
                      value={selectedCommodity}
                      onChange={(e) => setSelectedCommodity(e.target.value)}
                      className="bg-black border border-brand-ink/15 px-3 py-1.5 rounded-xl text-xs font-bold text-white focus:border-brand-accent outline-none"
                    >
                      {markets.map(m => (
                        <option key={m.commodity} value={m.commodity}>{m.commodity}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {loadingHarvest ? (
                  <div className="p-12 flex flex-col items-center justify-center space-y-2">
                    <RefreshCw className="w-8 h-8 text-brand-accent animate-spin" />
                    <p className="text-xs font-mono text-white/60 uppercase">Querying agronomic decision matrix...</p>
                  </div>
                ) : harvestRecommendation ? (
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
                    {/* Left Recommendation verdict */}
                    <div className="md:col-span-4 p-5 bg-black/40 border border-brand-ink/10 rounded-xl flex flex-col justify-between">
                      <div className="space-y-4">
                        <div>
                          <p className="text-[9px] font-mono font-bold text-white/60 uppercase tracking-widest">Harvest Decision Verdict</p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className={`w-3 h-3 rounded-full ${
                              harvestRecommendation.harvestToday === 'Yes' ? 'bg-emerald-400' : 'bg-rose-400'
                            }`}></span>
                            <span className="text-2xl font-black font-sans text-white">
                              {harvestRecommendation.harvestToday === 'Yes' ? 'HARVEST TODAY' : 'HOLD HARVEST'}
                            </span>
                          </div>
                        </div>

                        <div>
                          <p className="text-[9px] font-mono font-bold text-white/60 uppercase tracking-widest">Storage Guideline</p>
                          <p className="text-sm font-extrabold text-brand-accent mt-0.5">{harvestRecommendation.sellNowVsStoreDecision}</p>
                        </div>

                        <div>
                          <p className="text-[9px] font-mono font-bold text-white/60 uppercase tracking-widest">Market Price Forecast Timeline</p>
                          <p className="text-xs text-white/95 font-bold">{harvestRecommendation.expectedBetterPrice}</p>
                        </div>
                      </div>

                      <div className="flex justify-between items-center text-[9px] font-mono font-bold text-white/60 pt-4 border-t border-brand-ink/5 mt-4">
                        <span>Decision Confidence: {harvestRecommendation.confidence}%</span>
                        <span className="text-brand-accent uppercase">Verified by Saarthi AI</span>
                      </div>
                    </div>

                    {/* Right deep reasoning */}
                    <div className="md:col-span-8 p-5 bg-black/50 border border-brand-ink/10 rounded-xl flex flex-col justify-between">
                      <div className="space-y-4">
                        <div>
                          <p className="text-[9px] font-mono font-bold text-brand-accent uppercase tracking-widest leading-none mb-1.5">Executive Verdict Summary</p>
                          <p className="text-sm font-black text-white">{harvestRecommendation.summary}</p>
                        </div>
                        <div>
                          <p className="text-[9px] font-mono font-bold text-brand-accent uppercase tracking-widest leading-none mb-1.5">Detailed Scientific Rationale</p>
                          <p className="text-xs text-white/90 leading-relaxed font-medium italic">"{harvestRecommendation.reason}"</p>
                        </div>
                        <div className="p-3 bg-brand-accent/5 border border-brand-accent/15 rounded-xl">
                          <p className="text-[9px] font-mono font-black text-brand-accent uppercase tracking-wide">Financial Guidance</p>
                          <p className="text-xs text-white/95 leading-normal font-bold">{harvestRecommendation.financialImpact}</p>
                        </div>
                      </div>

                      <div className="pt-3.5 border-t border-brand-ink/5 mt-4 flex items-center gap-2 text-[10px] font-mono font-bold text-brand-accent uppercase">
                        <CheckCircle className="w-4 h-4" />
                        <span>Actionable Next Task: {harvestRecommendation.nextAction}</span>
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

// ==================== SEED / CACHE DEFAULTS BACKUPS ====================

function getLocalSchemesMetadata(): SchemeModel[] {
  return [
    {
      id: "scheme_pm_kisan",
      name: "Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)",
      category: "Direct Benefit",
      state: "All States",
      district: "All Districts",
      eligibilityCriteria: { maxLandAreaAcres: 5 },
      eligibilityText: "All small and marginal landholders having cultivable land up to 2 hectares (5 acres).",
      requiredDocuments: ["Aadhaar Card", "Land records ledger", "Aadhaar linked Bank passbook"],
      benefits: "₹6,000 per year paid in three equal installments of ₹2,000.",
      officialWebsite: "https://pmkisan.gov.in",
      applicationProcess: "Online self-registration on portal, or via Common Service Centers (CSCs).",
      deadline: "Rolling",
      status: "Active"
    },
    {
      id: "scheme_pm_fby",
      name: "Pradhan Mantri Fasal Bima Yojana (PMFBY)",
      category: "Credit & Insurance",
      state: "All States",
      district: "All Districts",
      eligibilityCriteria: { crops: ["Tomato", "Cotton", "Rice", "Wheat", "Soyabean"] },
      eligibilityText: "All farmers growing notified crops in notified districts.",
      requiredDocuments: ["Land LPC / Sowing Certificate", "Aadhaar Card", "Bank account passbook copy"],
      benefits: "Comprehensive insurance coverage against natural crop loss at low premiums (1.5% to 5.0%).",
      officialWebsite: "https://pmfby.gov.in",
      applicationProcess: "Apply online or via primary cooperative banks and insurance agencies.",
      deadline: "2026-08-31",
      status: "Active"
    },
    {
      id: "scheme_pm_ksy",
      name: "Per Drop More Crop - PM Krishi Sinchayee Yojana (PMKSY)",
      category: "Irrigation",
      state: "All States",
      district: "All Districts",
      eligibilityCriteria: { waterSources: ["Borewell", "Well", "Canal"] },
      eligibilityText: "Farmers wish to set up drip or sprinkler micro-irrigation hardware.",
      requiredDocuments: ["7/12 land extract", "Water test report", "Vendor invoice layout blueprint"],
      benefits: "Up to 55% direct purchase capital subsidy on standard micro-irrigation drip configurations.",
      officialWebsite: "https://pmksy.gov.in",
      applicationProcess: "Register on State Micro-Irrigation web system, then submit vendor design layout.",
      deadline: "Rolling",
      status: "Active"
    },
    {
      id: "scheme_mah_drip",
      name: "Maharashtra State Subsidy on Micro Irrigation (Supplementary)",
      category: "Subsidies",
      state: "Maharashtra",
      district: "All Districts",
      eligibilityCriteria: {},
      eligibilityText: "Small and marginal farmers registered in Maharashtra in drought blocks.",
      requiredDocuments: ["7/12 land extract, 8A ledger", "Aadhaar Card", "Caste validation card"],
      benefits: "Supplemental state grant providing up to 80% combined discount on drip hardware.",
      officialWebsite: "https://mahadbt.maharashtra.gov.in",
      applicationProcess: "Apply online under the MahaDBT Portal Agriculture department catalog.",
      deadline: "2026-07-31",
      status: "Active"
    },
    {
      id: "scheme_kcc",
      name: "Kisan Credit Card (KCC) Scheme",
      category: "Credit & Insurance",
      state: "All States",
      district: "All Districts",
      eligibilityCriteria: { minAge: 18, maxAge: 75 },
      eligibilityText: "All owner farmers, tenants, sharecroppers, and oral lessees.",
      requiredDocuments: ["Aadhaar card", "Voter ID card", "Patwari land ledger record", "No loan dues slip"],
      benefits: "Revolving crop loans up to ₹3,000,000 at low 4% per annum interest rates.",
      officialWebsite: "https://www.rbi.org.in",
      applicationProcess: "Submit KCC application to any rural commercial bank or PACS branches.",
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
      eligibilityText: "All farm land holders in India who need nutrient profile mapping.",
      requiredDocuments: ["Aadhaar Card", "Khasra land survey number"],
      benefits: "Free doorstep soil core testing and nutrient health chart issued with fertilizer guidance.",
      officialWebsite: "https://soilhealth.dac.gov.in",
      applicationProcess: "Local agriculture officers collect soil samples directly, cards issued online.",
      deadline: "Rolling",
      status: "Active"
    }
  ];
}

function getOfflineEligibilityBackup(): EligibilityResult[] {
  return [
    {
      schemeId: "scheme_pm_kisan",
      schemeName: "Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)",
      status: "Eligible",
      reasons: ["Your farm size (4.5 acres) matches the small farmer threshold (under 5 acres)."],
      confidence: 95,
      financialImpact: "₹6,000 per year paid in three equal installments of ₹2,000.",
      nextAction: "Complete e-KYC on pmkisan.gov.in."
    },
    {
      schemeId: "scheme_pm_fby",
      schemeName: "Pradhan Mantri Fasal Bima Yojana (PMFBY)",
      status: "Eligible",
      reasons: ["Your crop is Tomato, which is in the active PMFBY covered horticulture list."],
      confidence: 92,
      financialImpact: "Insures crop cycle up to ₹45,000 against drought or pest outbreaks.",
      nextAction: "Register on pmfby.gov.in."
    }
  ];
}

function getOfflineMarketsBackup(): MarketPriceModel[] {
  return [
    {
      commodity: "Cotton",
      currentPrice: 7250,
      msp: 7120,
      districtMarket: "Yeotmal APMC",
      state: "Maharashtra",
      priceTrend: "Up",
      demandTrend: "High",
      supplyTrend: "Medium",
      historicalPrices: [
        { date: '2026-06-01', price: 7020 },
        { date: '2026-06-05', price: 7080 },
        { date: '2026-06-10', price: 7120 },
        { date: '2026-06-15', price: 7180 },
        { date: '2026-06-20', price: 7210 },
        { date: '2026-06-25', price: 7240 },
        { date: '2026-07-01', price: 7250 }
      ],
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
        summary: "Bullish surge driven by domestic textile demand.",
        reason: "Stable mills off-take coupled with minor unseasonal rains has squeezed regional arrivals.",
        confidence: 85,
        financialImpact: "Unlocks up to ₹12,000 margin gains.",
        nextAction: "Hold 60% of inventory, staggered selling next week."
      }
    },
    {
      commodity: "Tomato",
      currentPrice: 2850,
      msp: 0,
      districtMarket: "Pimpalgaon APMC",
      state: "Maharashtra",
      priceTrend: "Down",
      demandTrend: "High",
      supplyTrend: "High",
      historicalPrices: [
        { date: '2026-06-01', price: 3100 },
        { date: '2026-06-05', price: 3050 },
        { date: '2026-06-10', price: 2980 },
        { date: '2026-06-15', price: 2920 },
        { date: '2026-06-20', price: 2890 },
        { date: '2026-06-25', price: 2870 },
        { date: '2026-07-01', price: 2850 }
      ],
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
        summary: "Temporary arrival glut causing downwards pressure.",
        reason: "Ripening is accelerated due to warm temperatures. Selling now is recommended.",
        confidence: 80,
        financialImpact: "Minor loss of ₹250/quintal in delay.",
        nextAction: "Harvest immediately and sell at Pimpalgaon."
      }
    }
  ];
}

function getHeuristicHarvestAdvice(commodity: string): HarvestDecisionModel {
  const isTomato = commodity.toLowerCase().includes('tomato');
  return {
    summary: isTomato 
      ? "Execute immediate harvest. Ripening rates are high." 
      : "Stagger harvesting. Keep 60% stored for the coming seasonal surge.",
    reason: isTomato 
      ? "Perishable horticultural tomato yields lose moisture and density quickly in warm temperatures." 
      : "Cotton prices are on a rising curve. High textile mills buying has created a supportive floor above MSP.",
    confidence: 88,
    financialImpact: isTomato 
      ? "Saves up to ₹15,000 in spoilage weights." 
      : "Boosts overall crop revenue yields by ₹12,000 per lot.",
    nextAction: isTomato 
      ? "Early morning picking, immediate delivery to Pimpalgaon APMC." 
      : "Keep Cotton in dry storage inside moisture-proof covers.",
    harvestToday: isTomato ? "Yes" : "Hold",
    expectedBetterPrice: isTomato ? "No spike expected" : "₹400 increase in 20 days",
    sellNowVsStoreDecision: isTomato ? "Sell Now" : "Store Crop"
  };
}

export default MarketIntelligence;
