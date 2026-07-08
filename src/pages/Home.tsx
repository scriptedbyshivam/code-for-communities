import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { GlassCard, GradientCard, SectionHeader, SecondaryButton } from '../components/UI';
import { 
  CloudRain, ScanLine, Bot, Droplets, ThermometerSun, 
  Leaf, Wind, Languages, WifiOff, Sprout, ArrowRight, 
  TrendingUp, Compass, HelpCircle, ShieldAlert, CheckCircle2, Mic, Sparkles,
  Globe, RefreshCw, Calendar, Eye, Network, DollarSign, Landmark, Award, TrendingDown
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { useTranslation } from '../context/LocalizationContext';
import { SUPPORTED_LANGUAGES } from '../types';
import { FarmTwinRepository } from '../repositories/farmIntelligenceRepositories';
import { FarmDigitalTwin } from '../models/farmIntelligence';

export function Home() {
  const navigate = useNavigate();
  const { user, farm, isOffline, setOfflineState, currentLanguage } = useApp();
  const { t } = useTranslation();
  const [greeting, setGreeting] = useState('Welcome');
  const [isFabHovered, setIsFabHovered] = useState(false);
  const [activeTab, setActiveTab] = useState<'schemes' | 'alerts'>('schemes');
  const [twin, setTwin] = useState<FarmDigitalTwin | null>(null);
  const [latestDecision, setLatestDecision] = useState<any | null>(null);

  const [marketInsights, setMarketInsights] = useState<{
    bestPrice: { commodity: string; price: number; unit: string; msp?: number; trend?: 'UP' | 'DOWN' | 'STABLE' } | null;
    eligibleScheme: { name: string; benefit: string; matchScore: number; code: string } | null;
    expectedIncome: { gross: number; net: number; breakEvenPrice: number } | null;
    harvestRecommendation: { action: string; confidence: number; financialImpact: string; reason: string } | null;
    loading: boolean;
  }>({
    bestPrice: null,
    eligibleScheme: null,
    expectedIncome: null,
    harvestRecommendation: null,
    loading: true,
  });

  useEffect(() => {
    async function fetchMarketInsights() {
      if (!farm) {
        setMarketInsights(prev => ({ ...prev, loading: false }));
        return;
      }
      try {
        setMarketInsights(prev => ({ ...prev, loading: true }));
        const crop = farm.crop || 'Wheat';
        
        // 1. Fetch latest prices
        const pricesRes = await fetch('/api/market/prices');
        const pricesData = await pricesRes.json();
        let foundPrice = 2150; 
        let msp = 2015;
        let trend: 'UP' | 'DOWN' | 'STABLE' = 'UP';
        
        if (pricesData.success && pricesData.prices) {
          const matched = pricesData.prices.find((p: any) => p.commodity.toLowerCase() === crop.toLowerCase());
          if (matched) {
            foundPrice = matched.currentPrice;
            msp = matched.mspPrice || (matched.currentPrice * 0.9);
            trend = matched.trend;
          } else if (pricesData.prices.length > 0) {
            const first = pricesData.prices[0];
            foundPrice = first.currentPrice;
            msp = first.mspPrice || (first.currentPrice * 0.9);
            trend = first.trend;
          }
        }
        
        // 2. Fetch eligibility
        const eligibilityRes = await fetch('/api/market/eligibility', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            profile: {
              age: user?.age || 42,
              landArea: parseFloat(farm.farmArea || '4.5'),
              crop: crop,
              state: user?.state || 'Maharashtra',
              district: user?.district || 'Nashik',
              socialCategory: user?.category || 'General',
              annualIncome: user?.annualIncome || 120000,
              waterSource: farm?.waterSource || 'Rainfed',
              farmType: 'Small'
            }
          })
        });
        const eligibilityData = await eligibilityRes.json();
        let eligibleScheme = null;
        if (eligibilityData.success && eligibilityData.eligibility && eligibilityData.eligibility.length > 0) {
          const sorted = [...eligibilityData.eligibility].sort((a: any, b: any) => {
            if (a.status === 'Eligible' && b.status !== 'Eligible') return -1;
            if (a.status !== 'Eligible' && b.status === 'Eligible') return 1;
            return b.confidence - a.confidence;
          });
          const top = sorted[0];
          eligibleScheme = {
            name: top.schemeName,
            benefit: top.financialImpact,
            matchScore: top.confidence,
            code: top.schemeId
          };
        } else {
          eligibleScheme = {
            name: 'PM Kisan Samman Nidhi',
            benefit: '₹6,000 yearly direct income benefit for small farmers',
            matchScore: 95,
            code: 'SCH-PM-KISAN'
          };
        }

        // 3. Fetch Income Projection
        const area = parseFloat(farm.farmArea || '4.5');
        const incomeRes = await fetch('/api/market/income-forecast', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            farmArea: area,
            expectedYieldPerAcre: 15,
            currentPricePerQuintal: foundPrice,
            costInputsPerAcre: 12000,
            transportCostPerQuintal: 150,
            labourCostPerAcre: 6000
          })
        });
        const incomeData = await incomeRes.json();
        let expectedIncome = null;
        if (incomeData.success && incomeData.forecast) {
          expectedIncome = {
            gross: incomeData.forecast.totalRevenue,
            net: incomeData.forecast.expectedProfit,
            breakEvenPrice: incomeData.forecast.breakEvenPrice
          };
        } else {
          expectedIncome = {
            gross: foundPrice * 15 * area,
            net: (foundPrice * 15 * area) - (18000 * area),
            breakEvenPrice: 1200
          };
        }

        // 4. Fetch Harvest Recommendation
        const harvestRes = await fetch('/api/market/harvest-recommendation', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            commodity: crop,
            farmArea: area,
            expectedYield: 15 * area,
            currentPrice: foundPrice
          })
        });
        const harvestData = await harvestRes.json();
        let harvestRecommendation = null;
        if (harvestData.success && harvestData.recommendation) {
          const r = harvestData.recommendation;
          const actionWord = r.harvestToday === 'Yes' ? 'HARVEST_NOW' : r.harvestToday === 'Hold' ? 'HOLD_HARVEST' : 'DO_NOT_HARVEST';
          const decisionWord = r.sellNowVsStoreDecision === 'Sell Now' ? 'SELL_NOW' : 'STORE_CROP';
          harvestRecommendation = {
            action: `${actionWord}_${decisionWord}`,
            confidence: r.confidence,
            financialImpact: r.financialImpact,
            reason: r.summary || r.reason
          };
        } else {
          harvestRecommendation = {
            action: 'SELL_PARTIAL',
            confidence: 85,
            financialImpact: 'Save ₹12,500 by holding 30% crop',
            reason: 'Prices are projected to increase by 8% next month. Sell 70% to cover costs, hold the rest.'
          };
        }

        setMarketInsights({
          bestPrice: { commodity: crop, price: foundPrice, unit: 'Quintal', msp, trend },
          eligibleScheme,
          expectedIncome,
          harvestRecommendation,
          loading: false,
        });

      } catch (e) {
        console.error("Failed to load market insights:", e);
        const area = parseFloat(farm?.farmArea || '4.5');
        setMarketInsights({
          bestPrice: { commodity: farm?.crop || 'Wheat', price: 2150, unit: 'Quintal', msp: 2015, trend: 'UP' },
          eligibleScheme: {
            name: 'PM Kisan Samman Nidhi',
            benefit: '₹6,000 yearly direct income benefit for small farmers',
            matchScore: 95,
            code: 'SCH-PM-KISAN'
          },
          expectedIncome: {
            gross: 2150 * 15 * area,
            net: (2150 * 15 * area) - (18000 * area),
            breakEvenPrice: 1200
          },
          harvestRecommendation: {
            action: 'SELL_PARTIAL',
            confidence: 85,
            financialImpact: 'Save ₹12,500 by holding 30% crop',
            reason: 'Prices are projected to increase by 8% next month. Sell 70% to cover costs, hold the rest.'
          },
          loading: false,
        });
      }
    }
    fetchMarketInsights();
  }, [farm, user]);

  useEffect(() => {
    async function loadLatestDecision() {
      try {
        const res = await fetch('/api/decisions');
        const data = await res.json();
        if (data.success && data.decisions.length > 0) {
          setLatestDecision(data.decisions[0]);
        }
      } catch (e) {
        console.error("Failed to load latest decision in Home:", e);
      }
    }
    loadLatestDecision();
  }, []);

  useEffect(() => {
    const hrs = new Date().getHours();
    if (hrs < 12) setGreeting('Good Morning');
    else if (hrs < 17) setGreeting('Good Afternoon');
    else setGreeting('Good Evening');
  }, []);

  useEffect(() => {
    async function loadTwin() {
      if (!farm) return;
      try {
        const twinRepo = new FarmTwinRepository();
        let activeTwin = await twinRepo.getDigitalTwin(farm.farmId);
        if (!activeTwin) {
          activeTwin = await twinRepo.createDigitalTwin(farm.farmId, {
            ownerId: user?.uid || 'farmer_1',
            latitude: farm.latitude,
            longitude: farm.longitude,
            area: parseFloat(farm.farmArea) || 4.5,
            soilType: farm.soilType,
            waterSource: farm.waterSource,
            crop: farm.crop,
            currentSeason: farm.cropSeason,
          });
        }
        setTwin(activeTwin);
      } catch (e) {
        console.error("Failed to load digital twin in Home dashboard:", e);
      }
    }
    loadTwin();
  }, [farm]);

  const selectedLangObj = SUPPORTED_LANGUAGES.find(l => l.code === currentLanguage);

  return (
    <div className="p-1.5 md:p-4 space-y-8 animate-in fade-in slide-in-from-bottom-3 duration-500 max-w-4xl mx-auto">
      
      {/* Top Premium Greeting Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#000000] p-5 rounded-2xl border border-brand-accent/20 hover:border-brand-accent/40 shadow-[0_24px_60px_rgba(0,0,0,0.8),_inset_0_1px_0_rgba(255,255,255,0.03)] backdrop-blur-md relative overflow-hidden transition-all duration-300">
        {/* Premium subtle glow details inside the card */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(0,255,127,0.015)_1px,transparent_1px),linear-gradient(90deg,rgba(0,255,127,0.015)_1px,transparent_1px)] bg-[size:20px_20px] opacity-30 pointer-events-none"></div>
        <div className="absolute top-0 right-0 p-16 w-48 h-48 bg-brand-accent/5 rounded-full blur-3xl -translate-y-8 translate-x-8 pointer-events-none animate-pulse" style={{ animationDuration: '6s' }}></div>
        <div className="absolute -bottom-12 -left-12 p-16 w-44 h-44 bg-brand-accent/3 rounded-full blur-3xl translate-y-6 -translate-x-6 pointer-events-none"></div>

        <div className="flex items-center gap-4 relative z-10">
          <div className="relative">
            <motion.img 
              whileHover={{ scale: 1.08, rotate: 5 }}
              src={user?.photo || 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=120'} 
              alt="Profile" 
              className="w-14 h-14 rounded-2xl object-cover ring-2 ring-brand-accent/20 shadow-md"
            />
            <span className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-brand-accent rounded-full border-2 border-[#0c0c0e] flex items-center justify-center">
              <span className="animate-ping absolute inline-flex h-2.5 w-2.5 rounded-full bg-brand-accent/75 opacity-75"></span>
            </span>
          </div>
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <p className="text-xs text-white font-black tracking-wider uppercase font-mono">{greeting}</p>
              <span className="text-white/80">•</span>
              <span className="text-xs font-mono font-black text-brand-accent mr-1">ONLINE</span>
              {farm && (
                <span className="text-[11px] bg-brand-accent/15 text-brand-accent px-2 py-0.5 rounded-full font-mono font-extrabold flex items-center gap-1 animate-pulse border border-brand-accent/10">
                  <Sparkles className="w-2.5 h-2.5" /> AI READY TWIN ACTIVE
                </span>
              )}
            </div>
            <h2 className="font-sans font-black text-2xl text-white leading-tight">
              {user?.fullName || 'Saarthi Farmer'}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-end sm:self-center relative z-10">
          {/* Language Selection Badge */}
          <motion.button 
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => navigate('/complete-profile')}
            className="flex items-center gap-2 bg-black border border-brand-ink/15 px-4 py-2 rounded-xl text-sm font-bold text-white shadow-md cursor-pointer hover:border-brand-accent/40 transition-colors"
          >
            <Languages className="w-4 h-4 text-brand-accent" />
            <span>{selectedLangObj?.nativeName || 'English'}</span>
          </motion.button>

          {/* Network Connection Simulator Toggle */}
          <motion.button 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setOfflineState(!isOffline)}
            className={`p-2.5 rounded-full border transition-all duration-300 shadow-sm cursor-pointer ${
              isOffline 
                ? 'bg-rose-50 border-rose-200 text-rose-600' 
                : 'bg-brand-bg border-brand-ink/10 text-white'
            }`}
            title="Toggle Simulator Offline Mode"
          >
            <WifiOff className="w-4 h-4" />
          </motion.button>
        </div>
      </div>

      {/* Offline Dynamic Warning Banner */}
      <AnimatePresence>
        {isOffline && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl flex items-center gap-3 text-amber-800 dark:text-amber-400 text-sm font-bold font-mono shadow-sm"
          >
            <WifiOff className="w-4 h-4 text-amber-600 shrink-0 animate-bounce" />
            <span>Simulating Smart Offline Mode. All edits are preserved locally and will sync instantly upon internet restoration.</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* High-Fidelity Glass/Gradient Weather and Rain Card */}
      <section className="relative">
        <SectionHeader 
          title="Today's Climate Insights" 
          subtitle="Real-time micrometeorology customized for your village" 
          action={
            <span 
              onClick={() => navigate('/app/weather')} 
              className="flex items-center gap-1 cursor-pointer font-bold text-sm hover:gap-1.5 transition-all text-brand-accent hover:text-brand-accent/80"
            >
              Open Weather Engine <ArrowRight className="w-3.5 h-3.5" />
            </span>
          }
        />
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Main Weather Overview */}
          <GradientCard 
            onClick={() => navigate('/app/weather')}
            className="lg:col-span-7 flex flex-col justify-between relative overflow-hidden group min-h-[220px] cursor-pointer hover:shadow-md transition-all duration-300"
          >
            <div className="flex justify-between items-start z-10">
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-white font-bold flex items-center gap-2 text-sm tracking-wider font-mono">
                    <span className="w-2 h-2 rounded-full bg-brand-accent inline-block animate-ping"></span>
                    {user?.village ? `${user.village}, ${user.district}` : 'Nashik, Maharashtra'}
                  </p>
                  <span className="text-[11px] bg-red-500/20 text-red-100 border border-red-500/30 px-2 py-0.5 rounded-md font-bold font-mono animate-pulse">
                    2 CRITICAL ALERTS
                  </span>
                </div>
                <h3 className="font-sans text-6xl font-black mt-3 text-white tracking-tight flex items-baseline">
                  {twin ? twin.weather.temp : 31.4}°<span className="text-3xl text-brand-accent/80 font-medium">C</span>
                </h3>
                <p className="text-white/95 text-sm font-medium mt-1 font-sans">
                  {twin ? `Microclimate Active • Humidity ${twin.weather.humidity}%` : 'Tropical Showers • Heavy Rain Impending'}
                </p>
              </div>
              <div className="w-20 h-20 bg-white/5 backdrop-blur-xl rounded-2xl flex items-center justify-center border border-white/10 shadow-lg relative overflow-hidden text-brand-accent">
                <CloudRain className="w-10 h-10 animate-bounce" style={{ animationDuration: '3s' }} />
              </div>
            </div>
            
            {/* Weather Metrics Row */}
            <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-white/5 z-10 text-center">
              <div className="p-2 rounded-xl bg-white/5 border border-white/5">
                <Wind className="w-4 h-4 text-brand-accent mx-auto mb-1" />
                <span className="text-xs text-white/90 uppercase font-bold tracking-wider font-mono block">Wind</span>
                <span className="font-extrabold text-sm text-white">{twin ? `${twin.weather.wind} km/h` : '14.5 km/h'}</span>
              </div>
              <div className="p-2 rounded-xl bg-white/5 border border-white/5">
                <Droplets className="w-4 h-4 text-brand-accent mx-auto mb-1" />
                <span className="text-xs text-white/90 uppercase font-bold tracking-wider font-mono block">Humidity</span>
                <span className="font-extrabold text-sm text-white">{twin ? `${twin.weather.humidity}%` : '78%'}</span>
              </div>
              <div className="p-2 rounded-xl bg-white/5 border border-white/5">
                <ThermometerSun className="w-4 h-4 text-brand-accent mx-auto mb-1" />
                <span className="text-xs text-white/90 uppercase font-bold tracking-wider font-mono block">UV index</span>
                <span className="font-extrabold text-sm text-white">8.5 Extreme</span>
              </div>
            </div>
          </GradientCard>

          {/* Upcoming Precipitation Forecast Visualizer */}
          <GlassCard hoverEffect={false} className="lg:col-span-5 flex flex-col justify-between min-h-[220px]">
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-sm font-bold uppercase tracking-wider text-white/75 font-mono">Precipitation Chart</h4>
                <span className="text-xs bg-brand-accent/10 text-brand-accent font-bold px-2.5 py-1 rounded-md font-mono">NEXT 5 HOURS</span>
              </div>
              <p className="text-base font-extrabold text-white">Light showers likely starting around 4 PM</p>
            </div>

            {/* Custom Interactive Rain Bar Graph */}
            <div className="h-20 flex items-end gap-3 px-2 pt-4 relative">
              <div className="absolute inset-x-0 bottom-0 h-[1px] bg-brand-ink/10"></div>
              {[
                { hr: '12 PM', chance: 15 },
                { hr: '1 PM', chance: 15 },
                { hr: '2 PM', chance: 25 },
                { hr: '3 PM', chance: 45 },
                { hr: '4 PM', chance: 80 },
                { hr: '5 PM', chance: 65 },
              ].map((item, i) => (
                <div key={i} className="flex-1 flex flex-col items-center justify-end h-full group/bar cursor-pointer">
                  <span className="text-[11px] font-bold text-brand-accent opacity-0 group-hover/bar:opacity-100 transition-opacity mb-1 font-mono">{item.chance}%</span>
                  <motion.div 
                    initial={{ height: 0 }}
                    animate={{ height: `${item.chance}%` }}
                    transition={{ delay: i * 0.1, duration: 0.8, type: "spring" }}
                    className={`w-full rounded-t-md transition-colors ${
                      item.chance > 50 
                        ? 'bg-brand-accent' 
                        : 'bg-brand-ink/15 group-hover/bar:bg-brand-accent/40'
                    }`}
                  ></motion.div>
                  <span className="text-[10px] font-bold text-white/75 mt-1 font-mono">{item.hr}</span>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>
      </section>

      {/* Premium Market & Scheme Intelligence Insights (Bento Layout) */}
      <section>
        <SectionHeader 
          title="Market & Scheme Advisor" 
          subtitle="Dynamic income-maximization, automated MSP monitoring, and eligibility scouting" 
          action={
            <span 
              onClick={() => navigate('/app/market-intelligence')} 
              className="flex items-center gap-1 cursor-pointer font-bold text-sm hover:gap-1.5 transition-all text-brand-accent hover:text-brand-accent/80"
            >
              Open Market Hub <ArrowRight className="w-3.5 h-3.5" />
            </span>
          }
        />

        {marketInsights.loading ? (
          <div className="bg-[#0a0a0c] border border-brand-ink/10 rounded-2xl p-8 flex flex-col items-center justify-center text-center">
            <RefreshCw className="w-8 h-8 text-brand-accent animate-spin mb-3" />
            <p className="font-mono text-xs text-white/60 uppercase tracking-widest">Compiling Agricultural Market Intelligence...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            
            {/* Card 1: Today's Best Price */}
            <motion.div 
              whileHover={{ y: -4, borderColor: 'rgba(0, 255, 127, 0.25)' }}
              onClick={() => navigate('/app/market-intelligence')}
              className="group relative bg-[#0a0a0c] border border-brand-ink/10 rounded-2xl p-5 shadow-lg hover:border-brand-accent/20 transition-all duration-300 cursor-pointer overflow-hidden flex flex-col justify-between"
            >
              <div className="absolute top-0 right-0 p-6 w-16 h-16 bg-brand-accent/5 rounded-full blur-xl group-hover:bg-brand-accent/10 transition-colors"></div>
              <div className="z-10">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-brand-accent bg-brand-accent/10 px-2 py-0.5 rounded-md border border-brand-accent/10">TODAY'S BEST PRICE</span>
                  {marketInsights.bestPrice?.trend === 'UP' ? (
                    <TrendingUp className="w-4 h-4 text-brand-accent" />
                  ) : marketInsights.bestPrice?.trend === 'DOWN' ? (
                    <TrendingDown className="w-4 h-4 text-rose-500" />
                  ) : (
                    <RefreshCw className="w-4 h-4 text-brand-accent/60" />
                  )}
                </div>
                <h4 className="font-sans font-black text-2xl text-white mt-1">
                  ₹{marketInsights.bestPrice?.price}
                  <span className="text-xs text-white/50 font-normal font-mono ml-1">/ {marketInsights.bestPrice?.unit}</span>
                </h4>
                <p className="text-xs font-bold text-white/80 mt-1 font-mono uppercase tracking-wider">
                  Commodity: <span className="text-brand-accent font-extrabold">{marketInsights.bestPrice?.commodity}</span>
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-[11px] font-bold text-white/60 z-10 font-mono">
                <span>Govt MSP Support:</span>
                <span className="text-white">₹{marketInsights.bestPrice?.msp?.toFixed(0)}</span>
              </div>
            </motion.div>

            {/* Card 2: Eligible Government Scheme */}
            <motion.div 
              whileHover={{ y: -4, borderColor: 'rgba(0, 255, 127, 0.25)' }}
              onClick={() => navigate('/app/market-intelligence')}
              className="group relative bg-[#0a0a0c] border border-brand-ink/10 rounded-2xl p-5 shadow-lg hover:border-brand-accent/20 transition-all duration-300 cursor-pointer overflow-hidden flex flex-col justify-between"
            >
              <div className="absolute top-0 right-0 p-6 w-16 h-16 bg-blue-500/5 rounded-full blur-xl group-hover:bg-blue-500/10 transition-colors"></div>
              <div className="z-10">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-md border border-blue-500/10">TOP SCOUTED SCHEME</span>
                  <Award className="w-4 h-4 text-blue-400" />
                </div>
                <h4 className="font-sans font-black text-base text-white line-clamp-1 mt-1">
                  {marketInsights.eligibleScheme?.name}
                </h4>
                <p className="text-xs text-white/75 line-clamp-2 mt-1.5 font-sans leading-relaxed">
                  {marketInsights.eligibleScheme?.benefit}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-[11px] font-bold text-white/60 z-10 font-mono">
                <span>Eligibility Score:</span>
                <span className="text-brand-accent font-extrabold">{marketInsights.eligibleScheme?.matchScore}% Match</span>
              </div>
            </motion.div>

            {/* Card 3: Expected Profit Projection */}
            <motion.div 
              whileHover={{ y: -4, borderColor: 'rgba(0, 255, 127, 0.25)' }}
              onClick={() => navigate('/app/market-intelligence')}
              className="group relative bg-[#0a0a0c] border border-brand-ink/10 rounded-2xl p-5 shadow-lg hover:border-brand-accent/20 transition-all duration-300 cursor-pointer overflow-hidden flex flex-col justify-between"
            >
              <div className="absolute top-0 right-0 p-6 w-16 h-16 bg-amber-500/5 rounded-full blur-xl group-hover:bg-amber-500/10 transition-colors"></div>
              <div className="z-10">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-500/10">NET INCOME FORECAST</span>
                  <DollarSign className="w-4 h-4 text-amber-400" />
                </div>
                <h4 className="font-sans font-black text-2xl text-white mt-1">
                  ₹{(marketInsights.expectedIncome?.net ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                </h4>
                <p className="text-xs font-mono text-white/60 mt-1 uppercase tracking-wider">
                  Gross: <span className="text-white font-extrabold">₹{(marketInsights.expectedIncome?.gross ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-[11px] font-bold text-white/60 z-10 font-mono">
                <span>Break-Even Price:</span>
                <span className="text-amber-300 font-extrabold">₹{marketInsights.expectedIncome?.breakEvenPrice}/Qtl</span>
              </div>
            </motion.div>

            {/* Card 4: Harvest Recommendation */}
            <motion.div 
              whileHover={{ y: -4, borderColor: 'rgba(0, 255, 127, 0.25)' }}
              onClick={() => navigate('/app/market-intelligence')}
              className="group relative bg-[#0a0a0c] border border-brand-ink/10 rounded-2xl p-5 shadow-lg hover:border-brand-accent/20 transition-all duration-300 cursor-pointer overflow-hidden flex flex-col justify-between"
            >
              <div className="absolute top-0 right-0 p-6 w-16 h-16 bg-purple-500/5 rounded-full blur-xl group-hover:bg-purple-500/10 transition-colors"></div>
              <div className="z-10">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded-md border border-purple-500/10">AI HARVEST ADVICE</span>
                  <Sparkles className="w-3.5 h-3.5 text-purple-400 animate-pulse" />
                </div>
                <span className="inline-block text-[11px] font-mono font-black text-black bg-brand-accent px-2 py-0.5 rounded-md mb-2">
                  {marketInsights.harvestRecommendation?.action.replace('_', ' ')}
                </span>
                <p className="text-xs text-white/80 line-clamp-2 font-sans leading-relaxed">
                  {marketInsights.harvestRecommendation?.reason}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-[11px] font-bold text-white/60 z-10 font-mono">
                <span>Confidence:</span>
                <span className="text-brand-accent font-extrabold">{marketInsights.harvestRecommendation?.confidence}%</span>
              </div>
            </motion.div>

          </div>
        )}
      </section>

      {/* AI Advisory Panel (Glassmorphism & Glowing Elements) */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <SectionHeader 
            title="FarmSaarthi AI Advice" 
            subtitle="Intelligent insights powered by deep Gemini agriculture models" 
            action={
              <span 
                onClick={() => navigate('/app/ai')} 
                className="flex items-center gap-1 cursor-pointer font-bold text-sm hover:gap-1.5 transition-all text-brand-accent hover:text-brand-accent/80"
              >
                Open Decision Engine <ArrowRight className="w-3.5 h-3.5" />
              </span>
            }
          />
        </div>
        <GlassCard 
          onClick={() => navigate('/app/ai')}
          className="relative overflow-hidden border border-brand-accent/20 bg-[#0a0a0c] hover:border-brand-accent/40 cursor-pointer transition-all duration-300 shadow-[0_0_24px_rgba(0,255,127,0.04)]"
        >
          <div className="absolute top-0 right-0 p-8 w-24 h-24 bg-brand-accent/5 rounded-full blur-2xl"></div>
          <div className="flex flex-col md:flex-row items-start gap-5">
            <div className="p-3 bg-brand-accent/10 text-brand-accent border border-brand-accent/20 rounded-xl shadow-md shrink-0">
              <Bot className="w-6 h-6 animate-pulse" />
            </div>
            <div className="space-y-3.5 flex-1">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-extrabold text-brand-accent font-mono uppercase">Today's AI Recommendation</span>
                  <span className="text-xs bg-brand-accent/15 text-brand-accent font-mono px-2.5 py-0.5 rounded-md font-bold border border-brand-accent/20">
                    {latestDecision ? latestDecision.type.replace('_', ' ') : 'ACTIVE ADVISORY'}
                  </span>
                </div>
                {latestDecision && (
                  <span className="text-xs font-mono font-black text-black bg-brand-accent px-2.5 py-0.5 rounded-md shadow-sm">
                    {latestDecision.confidence}% CONFIDENCE
                  </span>
                )}
              </div>
              
              <div>
                <h4 className="text-lg md:text-xl font-extrabold text-white leading-snug">
                  {latestDecision ? latestDecision.recommendation : 'Postpone urea fertilizer applications'}
                </h4>
                <p className="text-xs font-bold text-brand-accent/80 mt-2.5 font-mono uppercase tracking-wider">
                  Reason Preview:
                </p>
                <div className="text-sm font-medium text-white/90 leading-relaxed mt-1.5 p-3.5 bg-black/40 border-l-4 border-brand-accent rounded-r-xl italic">
                  "{latestDecision ? latestDecision.reason : 'Based on the high humidity forecast (68%) and incoming precipitation, avoid applying urea fertilizer today to prevent nutrient leaching.'}"
                </div>
              </div>

              <div className="flex flex-wrap gap-4 pt-1.5 border-t border-brand-ink/5">
                <div className="flex items-center gap-1.5 text-sm font-bold text-white/90">
                  <CheckCircle2 className="w-3.5 h-3.5 text-brand-accent" />
                  <span>Twin Health: {twin ? `${twin.health.healthScore}/100` : 'Optimal'}</span>
                </div>
                <div className="flex items-center gap-1.5 text-sm font-bold text-white/90">
                  <CheckCircle2 className="w-3.5 h-3.5 text-brand-accent" />
                  <span>Soil Quality: {twin ? twin.soil.pH : '6.5'} pH</span>
                </div>
              </div>
            </div>
          </div>
        </GlassCard>
      </section>

      {/* Quick Actions Bento Grid (Dribbble Quality Animations) */}
      <section>
        <SectionHeader title="Premium Agronomy Suite" subtitle="Harness modern technologies to augment field yields" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <motion.div 
            whileHover={{ y: -4, borderColor: 'rgba(0, 255, 127, 0.2)' }}
            onClick={() => navigate('/app/disease-scanner')}
            className="group relative bg-[#0a0a0c] border border-brand-ink/10 rounded-2xl p-6 shadow-lg hover:border-brand-accent/30 transition-all duration-300 cursor-pointer overflow-hidden flex items-center justify-between"
          >
            <div className="absolute top-0 right-0 p-8 w-24 h-24 bg-brand-accent/5 rounded-full blur-2xl group-hover:bg-brand-accent/10 transition-colors"></div>
            <div className="flex items-center gap-4 z-10">
              <div className="w-14 h-14 bg-black border border-brand-ink/10 rounded-xl flex items-center justify-center text-white group-hover:text-brand-accent group-hover:bg-brand-accent/5 group-hover:scale-105 transition-all duration-300">
                <ScanLine className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-extrabold text-white group-hover:text-brand-accent transition-colors font-sans text-base">AI Scan Crop</h4>
                <p className="text-sm text-white/75 mt-1 font-medium">Detect crop disease in milliseconds</p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-white/80 group-hover:text-brand-accent group-hover:translate-x-1.5 transition-all duration-300" />
          </motion.div>

          <motion.div 
            whileHover={{ y: -4, borderColor: 'rgba(0, 255, 127, 0.2)' }}
            onClick={() => navigate('/app/recommendations')}
            className="group relative bg-[#0a0a0c] border border-brand-ink/10 rounded-2xl p-6 shadow-lg hover:border-brand-accent/30 transition-all duration-300 cursor-pointer overflow-hidden flex items-center justify-between"
          >
            <div className="absolute top-0 right-0 p-8 w-24 h-24 bg-brand-accent/5 rounded-full blur-2xl group-hover:bg-brand-accent/10 transition-colors"></div>
            <div className="flex items-center gap-4 z-10">
              <div className="w-14 h-14 bg-black border border-brand-ink/10 rounded-xl flex items-center justify-center text-white group-hover:text-brand-accent group-hover:bg-brand-accent/5 group-hover:scale-105 transition-all duration-300">
                <Compass className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-extrabold text-white group-hover:text-brand-accent transition-colors font-sans text-base">Crop Fit</h4>
                <p className="text-sm text-white/75 mt-1 font-medium">Seasonal crop suggestions</p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-white/80 group-hover:text-brand-accent group-hover:translate-x-1.5 transition-all duration-300" />
          </motion.div>

          <motion.div 
            whileHover={{ y: -4, borderColor: 'rgba(0, 255, 127, 0.2)' }}
            onClick={() => navigate('/app/ai-agent')}
            className="group relative bg-[#0a0a0c] border border-brand-accent/20 rounded-2xl p-6 shadow-lg hover:border-brand-accent/40 transition-all duration-300 cursor-pointer overflow-hidden flex items-center justify-between border-l-2"
          >
            <div className="absolute top-0 right-0 p-8 w-24 h-24 bg-brand-accent/10 rounded-full blur-2xl group-hover:bg-brand-accent/20 transition-colors"></div>
            <div className="flex items-center gap-4 z-10">
              <div className="w-14 h-14 bg-black border border-brand-accent/20 rounded-xl flex items-center justify-center text-white group-hover:text-brand-accent group-hover:bg-brand-accent/10 group-hover:scale-105 transition-all duration-300">
                <Sparkles className="w-6 h-6 text-brand-accent animate-pulse" />
              </div>
              <div>
                <h4 className="font-extrabold text-brand-accent group-hover:text-brand-accent transition-colors font-sans text-base">Autonomous Agent</h4>
                <p className="text-sm text-white/85 mt-1 font-medium">Real-time proactive farm monitoring</p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-white/80 group-hover:text-brand-accent group-hover:translate-x-1.5 transition-all duration-300" />
          </motion.div>
          
          <motion.div 
            whileHover={{ y: -4, borderColor: 'rgba(0, 255, 127, 0.2)' }}
            onClick={() => navigate('/app/ai')}
            className="group relative bg-[#0a0a0c] border border-brand-ink/10 rounded-2xl p-6 shadow-lg hover:border-brand-accent/30 transition-all duration-300 cursor-pointer overflow-hidden flex items-center justify-between"
          >
            <div className="absolute top-0 right-0 p-8 w-24 h-24 bg-brand-accent/5 rounded-full blur-2xl group-hover:bg-brand-accent/10 transition-colors"></div>
            <div className="flex items-center gap-4 z-10">
              <div className="w-14 h-14 bg-black border border-brand-ink/10 rounded-xl flex items-center justify-center text-white group-hover:text-brand-accent group-hover:bg-brand-accent/5 group-hover:scale-105 transition-all duration-300">
                <Bot className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-extrabold text-white group-hover:text-brand-accent transition-colors font-sans text-base">AI Voice</h4>
                <p className="text-sm text-white/75 mt-1 font-medium">Agri voice answers</p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-white/80 group-hover:text-brand-accent group-hover:translate-x-1.5 transition-all duration-300" />
          </motion.div>

          <motion.div 
            whileHover={{ y: -4, borderColor: 'rgba(0, 255, 127, 0.2)' }}
            onClick={() => navigate('/app/memory-hub')}
            className="group relative bg-[#0a0a0c] border border-brand-ink/10 rounded-2xl p-6 shadow-lg hover:border-brand-accent/30 transition-all duration-300 cursor-pointer overflow-hidden flex items-center justify-between"
          >
            <div className="absolute top-0 right-0 p-8 w-24 h-24 bg-brand-accent/5 rounded-full blur-2xl group-hover:bg-brand-accent/10 transition-colors"></div>
            <div className="flex items-center gap-4 z-10">
              <div className="w-14 h-14 bg-black border border-brand-ink/10 rounded-xl flex items-center justify-center text-white group-hover:text-brand-accent group-hover:bg-brand-accent/5 group-hover:scale-105 transition-all duration-300">
                <Network className="w-6 h-6 animate-pulse" />
              </div>
              <div>
                <h4 className="font-extrabold text-white group-hover:text-brand-accent transition-colors font-sans text-base">Memory Hub</h4>
                <p className="text-sm text-white/75 mt-1 font-medium">Knowledge Graphs</p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-white/80 group-hover:text-brand-accent group-hover:translate-x-1.5 transition-all duration-300" />
          </motion.div>
        </div>
      </section>

      {/* Active Farm Profile & Health Gauge */}
      <section>
        <SectionHeader 
          title="Active Farm Profile" 
          action={
            <span onClick={() => navigate('/app/farm')} className="flex items-center gap-1 cursor-pointer font-bold hover:gap-1.5 transition-all">
              Manage Field <ArrowRight className="w-3.5 h-3.5" />
            </span>
          } 
        />
        
        {farm ? (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            {/* Visual Crop Health Circular Gauge */}
            <GlassCard hoverEffect={false} className="md:col-span-4 flex flex-col items-center justify-center text-center p-6 bg-[#0a0a0c]">
              <span className="text-xs font-mono font-bold text-white uppercase tracking-widest mb-4 font-mono">TWIN HEALTH SCORE</span>
              
              <div className="relative w-28 h-28 flex items-center justify-center">
                {/* SVG Gauge */}
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="40" className="stroke-brand-ink/5" strokeWidth="8" fill="none" />
                  <circle 
                    cx="50" 
                    cy="50" 
                    r="40" 
                    className="stroke-brand-accent" 
                    strokeWidth="8" 
                    fill="none" 
                    strokeDasharray="251.2" 
                    strokeDashoffset={251.2 - (251.2 * (twin ? twin.health.healthScore : 88)) / 100} 
                    strokeLinecap="round" 
                  />
                </svg>
                <div className="absolute flex flex-col items-center">
                  <span className="text-3xl font-black font-sans text-white">
                    {twin ? `${twin.health.healthScore}%` : '88%'}
                  </span>
                  <span className="text-[10px] font-mono font-bold text-brand-accent tracking-wider uppercase mt-0.5">
                    {twin && twin.health.healthScore >= 80 ? 'EXCELLENT' : 'OPTIMAL'}
                  </span>
                </div>
              </div>

              <p className="text-sm font-bold text-white/90 mt-4">
                Risk Factor: <span className="text-brand-accent">{twin ? `${twin.profile.riskScore}/100` : '15/100'}</span>
              </p>
            </GlassCard>

            {/* Farm Specification details */}
            <GlassCard hoverEffect={false} className="md:col-span-8 flex flex-col justify-between p-6">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-brand-ink/10">
                <div className="flex items-center gap-3">
                  <div className="bg-black p-2.5 rounded-xl border border-brand-ink/10 text-brand-accent">
                    <Sprout className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-white font-sans text-base">{farm.farmName}</h4>
                    <p className="text-xs text-white/90 font-mono font-bold uppercase tracking-wider mt-0.5">Registered Land Plot</p>
                  </div>
                </div>
                <span className="bg-brand-accent/10 border border-brand-accent/20 text-brand-accent text-sm font-mono font-bold px-4 py-1.5 rounded-xl">
                  {farm.farmArea} ACRES
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="bg-black p-3.5 rounded-xl border border-brand-ink/10 hover:border-brand-accent/20 transition-colors">
                  <span className="block text-[11px] uppercase tracking-wider text-white/90 font-mono font-bold">Soil Type</span>
                  <span className="font-extrabold text-white mt-1 block">{farm.soilType}</span>
                </div>
                <div className="bg-black p-3.5 rounded-xl border border-brand-ink/10 hover:border-brand-accent/20 transition-colors">
                  <span className="block text-[11px] uppercase tracking-wider text-white/90 font-mono font-bold">Water Source</span>
                  <span className="font-extrabold text-white mt-1 block">{farm.waterSource}</span>
                </div>
                <div className="bg-black p-3.5 rounded-xl border border-brand-ink/10 hover:border-brand-accent/20 transition-colors">
                  <span className="block text-[11px] uppercase tracking-wider text-white/90 font-mono font-bold">Active Crop</span>
                  <span className="font-extrabold text-brand-accent mt-1 block">{farm.crop} <span className="text-xs text-white/90">({farm.cropSeason})</span></span>
                </div>
                <div className="bg-black p-3.5 rounded-xl border border-brand-ink/10 hover:border-brand-accent/20 transition-colors">
                  <span className="block text-[11px] uppercase tracking-wider text-white/90 font-mono font-bold">Irrigation Mode</span>
                  <span className="font-extrabold text-white mt-1 block">{farm.irrigationMethod}</span>
                </div>
              </div>
            </GlassCard>
          </div>
        ) : (
          <GlassCard className="text-center p-8 space-y-4">
             <div className="w-12 h-12 bg-brand-bg rounded-full flex items-center justify-center mx-auto text-brand-accent">
               <Leaf className="w-6 h-6" />
             </div>
             <div>
               <p className="text-sm font-bold text-white/90">No active farm profile configured.</p>
               <p className="text-sm text-white/90 mt-1">Configure your farm profile to unlock hyper-localized advisory metrics.</p>
             </div>
             <SecondaryButton 
               onClick={() => navigate('/complete-profile')}
               className="max-w-xs mx-auto text-sm py-2 px-4 rounded-xl border border-brand-ink/20"
             >
               Configure Farm Profile
             </SecondaryButton>
          </GlassCard>
        )}
      </section>

      {/* Google Earth Engine Satellite Intelligence Panel */}
      <section className="bg-[#0a0a0c]/95 border border-brand-ink/10 p-5 md:p-6 rounded-2xl shadow-lg space-y-6">
        <SectionHeader 
          title="Copernicus Satellite Intelligence" 
          subtitle="Real-time multi-spectral vegetation indices processed by Google Earth Engine"
          action={
            <span 
              onClick={() => navigate('/app/earth-engine')} 
              className="flex items-center gap-1 cursor-pointer font-bold text-sm hover:gap-1.5 transition-all text-brand-accent hover:text-brand-accent/80"
            >
              Interactive GEE Suite <ArrowRight className="w-3.5 h-3.5" />
            </span>
          }
        />

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* GEE Satellite Status Card (md:col-span-4) */}
          <GlassCard hoverEffect={false} className="md:col-span-4 p-5 bg-black border border-brand-ink/10 rounded-xl flex flex-col justify-between min-h-[200px]">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono font-extrabold px-2 py-0.5 rounded-md">
                  GEE ONLINE
                </span>
                <Globe className="w-4 h-4 text-brand-accent animate-spin" style={{ animationDuration: '6s' }} />
              </div>
              <div>
                <h4 className="font-sans font-extrabold text-sm text-white">Sentinel-2 MSI</h4>
                <p className="text-xs text-white/90 font-mono font-medium mt-0.5">Asset ID: COPERNICUS/S2_SR</p>
              </div>
            </div>

            <div className="space-y-1.5 pt-3 border-t border-brand-ink/10">
              <div className="flex items-center justify-between text-xs font-mono font-bold text-white/90">
                <span>Acquired:</span>
                <span className="text-white">July 3, 2026</span>
              </div>
              <div className="flex items-center justify-between text-xs font-mono font-bold text-white/90">
                <span>Cloud Cover:</span>
                <span className="text-emerald-400 font-mono">2.4% (Clear)</span>
              </div>
            </div>
          </GlassCard>

          {/* GEE NDVI Preview (md:col-span-4) */}
          <GlassCard hoverEffect={false} className="md:col-span-4 p-5 bg-black border border-brand-ink/10 rounded-xl flex flex-col justify-between min-h-[200px]">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono font-extrabold text-white/90 uppercase">Vegetation Index</span>
                <Leaf className="w-4 h-4 text-brand-accent" />
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-black text-white font-mono">0.74</span>
                <span className="text-sm bg-emerald-500/10 text-emerald-400 px-2 py-0.5 border border-emerald-500/20 rounded-md font-bold">Excellent</span>
              </div>
              <p className="text-xs text-white leading-relaxed font-semibold">
                High canopy density indicating vigorous photosynthesis and active vegetative growth.
              </p>
            </div>

            <div className="space-y-1.5 pt-3 border-t border-brand-ink/10">
              <span className="text-[11px] uppercase tracking-wider text-white/90 font-mono font-bold block">NDVI Scale Range</span>
              <div className="h-2 w-full bg-gradient-to-r from-amber-800 via-yellow-200 via-emerald-300 to-emerald-700 rounded-full"></div>
              <div className="flex justify-between text-[10px] font-mono font-bold text-white uppercase">
                <span>Soil (0.1)</span>
                <span>Max (1.0)</span>
              </div>
            </div>
          </GlassCard>

          {/* Farm Vegetation Preview (md:col-span-4) */}
          <GlassCard hoverEffect={false} className="md:col-span-4 p-5 bg-black border border-brand-ink/10 rounded-xl flex flex-col justify-between min-h-[200px]">
            <div className="space-y-2">
              <span className="text-[11px] font-mono font-extrabold text-white/90 uppercase block">Fractional Land Cover</span>
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-white">Canopy Profile</span>
                <span className="text-xs font-mono font-bold text-brand-accent">74% LUSH</span>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-bold text-white">
                  <span>Lush Crop Cover</span>
                  <span>74%</span>
                </div>
                <div className="h-1.5 w-full bg-[#0a0a0c] overflow-hidden rounded-full">
                  <div className="h-full bg-brand-accent rounded-full" style={{ width: '74%' }} />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-bold text-white">
                  <span>Dry Biomass Cover</span>
                  <span>12%</span>
                </div>
                <div className="h-1.5 w-full bg-[#0a0a0c] overflow-hidden rounded-full">
                  <div className="h-full bg-amber-500 rounded-full" style={{ width: '12%' }} />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-bold text-white">
                  <span>Bare Soil Cover</span>
                  <span>14%</span>
                </div>
                <div className="h-1.5 w-full bg-[#0a0a0c] overflow-hidden rounded-full">
                  <div className="h-full bg-yellow-700 rounded-full" style={{ width: '14%' }} />
                </div>
              </div>
            </div>
          </GlassCard>
        </div>
      </section>

      {/* Tabs segment: Government Schemes & Alerts */}
      <section className="pb-10">
        <div className="flex border-b border-brand-ink/10 mb-5">
          <button 
            onClick={() => setActiveTab('schemes')}
            className={`pb-3 text-sm font-bold font-sans px-4 relative transition-all cursor-pointer ${activeTab === 'schemes' ? 'text-white' : 'text-white/90'}`}
          >
            Government Schemes
            {activeTab === 'schemes' && (
              <motion.div layoutId="tab-underline" className="absolute bottom-0 inset-x-0 h-[2px] bg-brand-accent" />
            )}
          </button>
          <button 
            onClick={() => setActiveTab('alerts')}
            className={`pb-3 text-sm font-bold font-sans px-4 relative transition-all cursor-pointer ${activeTab === 'alerts' ? 'text-white' : 'text-white/90'}`}
          >
            Advisory Alerts
            {activeTab === 'alerts' && (
              <motion.div layoutId="tab-underline" className="absolute bottom-0 inset-x-0 h-[2px] bg-brand-accent" />
            )}
          </button>
        </div>

        <AnimatePresence mode="wait">
          {activeTab === 'schemes' ? (
            <motion.div 
              key="schemes"
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              className="space-y-3"
            >
              {[
                { title: 'PM Kisan Samman Nidhi', desc: 'Financial benefit of ₹6,000 per year in three equal installments to small farmers.', agency: 'Ministry of Agriculture', status: 'ACTIVE' },
                { title: 'Pradhan Mantri Fasal Bima Yojana', desc: 'Premium crop insurance offering maximum support for weather damages and failures.', agency: 'Govt of India', status: 'CLAIMABLE' },
              ].map((sch, i) => (
                <div key={i} className="p-4 bg-[#0a0a0c] border border-brand-ink/10 rounded-2xl flex items-start justify-between gap-3 shadow-md hover:border-brand-accent/30 transition-all duration-300">
                  <div>
                    <span className="text-[10px] font-mono font-bold bg-brand-accent/10 border border-brand-accent/20 text-brand-accent px-2 py-0.5 rounded-md uppercase">{sch.agency}</span>
                    <h5 className="font-bold text-sm text-white mt-1.5">{sch.title}</h5>
                    <p className="text-sm text-white/75 mt-1">{sch.desc}</p>
                  </div>
                  <span className="text-[11px] font-mono font-bold text-brand-accent bg-brand-accent/10 px-2.5 py-1 rounded-md shrink-0 border border-brand-accent/20">{sch.status}</span>
                </div>
              ))}
            </motion.div>
          ) : (
            <motion.div 
              key="alerts"
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              className="space-y-3"
            >
              {[
                { title: 'Fall Armyworm Infestation Spotted', desc: 'Spotted in neighboring blocks. Inspect maize stalks closely for circular leaf lesions.', severity: 'HIGH ALERT' },
                { title: 'Subsidy on Drip Irrigation', desc: 'Get 80% subsidy for small fields. Registration portals are open till 15th July.', severity: 'INFO' },
              ].map((alt, i) => (
                <div key={i} className="p-4 bg-[#0a0a0c] border border-brand-ink/10 rounded-2xl flex items-start justify-between gap-3 shadow-md hover:border-brand-accent/30 transition-all duration-300">
                  <div>
                    <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md uppercase ${alt.severity === 'HIGH ALERT' ? 'bg-red-500/10 border border-red-500/20 text-red-400' : 'bg-brand-ink/10 text-white/65'}`}>{alt.severity}</span>
                    <h5 className="font-bold text-sm text-white mt-1.5">{alt.title}</h5>
                    <p className="text-sm text-white/75 mt-1">{alt.desc}</p>
                  </div>
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* Floating Micro-Interactive Voice FAB (Apple style pulse and glow waves) */}
      <div className="fixed bottom-24 right-6 z-40 md:bottom-10 md:right-10 flex flex-col items-end gap-2.5">
        <AnimatePresence>
          {isFabHovered && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.8, x: 20 }}
              animate={{ opacity: 1, scale: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.8, x: 20 }}
              className="bg-brand-accent text-[#0c0c0e] text-xs font-extrabold py-2 px-3.5 rounded-xl shadow-lg border border-brand-accent/20 select-none backdrop-blur-md pointer-events-none font-mono tracking-wide"
            >
              TAP TO SPEAK WITH SAARTHI AI
            </motion.div>
          )}
        </AnimatePresence>

        <motion.button 
          onHoverStart={() => setIsFabHovered(true)}
          onHoverEnd={() => setIsFabHovered(false)}
          onClick={() => navigate('/app/ai')}
          className="relative w-14 h-14 rounded-full bg-[#0a0a0c] text-brand-accent flex items-center justify-center shadow-xl border border-brand-accent/30 cursor-pointer outline-none focus:ring-4 focus:ring-brand-accent/20"
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
        >
          {/* Wave ring pulses */}
          <span className="absolute inset-0 rounded-full bg-brand-accent opacity-15 animate-ping" style={{ animationDuration: '3s' }}></span>
          <span className="absolute -inset-1.5 rounded-full border border-brand-accent/10 opacity-30 animate-pulse"></span>
          <Mic className="w-6 h-6 z-10 text-brand-accent" />
        </motion.button>
      </div>

    </div>
  );
}
