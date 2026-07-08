import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../context/AppContext';
import { useNavigate } from 'react-router-dom';
import { 
  Compass, Map as MapIcon, Layers, Trash2, CheckCircle2, 
  Plus, Play, Info, Sparkles, Navigation, Globe, RefreshCw,
  Activity, ShieldAlert, Droplets, Thermometer, Wind, CloudRain,
  Sprout, BrainCircuit, Sliders, ChevronRight, ArrowRight, Server, CloudSun
} from 'lucide-react';
import { GlassCard, SectionHeader, PrimaryButton, SecondaryButton } from '../components/UI';
import { FarmMap } from '../components/FarmMap';
import { FarmTwinRepository, SyncManager } from '../repositories/farmIntelligenceRepositories';
import { FarmDigitalTwin, LatLng } from '../models/farmIntelligence';

export function Farm() {
  const { farm, user, updateFarm, isOffline } = useApp();
  const navigate = useNavigate();
  
  const [twin, setTwin] = useState<FarmDigitalTwin | null>(null);
  const [loading, setLoading] = useState(false);
  const [recommending, setRecommending] = useState(false);
  const [activeTab, setActiveTab] = useState<'satellite' | 'weather' | 'soil' | 'water'>('satellite');
  const [syncQueueCount, setSyncQueueCount] = useState(0);

  const twinRepo = new FarmTwinRepository();

  // Load Digital Twin on mount
  useEffect(() => {
    async function loadTwin() {
      if (!farm) return;
      setLoading(true);
      try {
        let activeTwin = await twinRepo.getDigitalTwin(farm.farmId);
        if (!activeTwin) {
          // Initialize/Synthesize initial Digital Twin using the physical coordinates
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
        setSyncQueueCount(SyncManager.getQueue().length);
      } catch (e) {
        console.error("Failed to load farm twin:", e);
      } finally {
        setLoading(false);
      }
    }
    loadTwin();
  }, [farm]);

  // Handle GPS Boundary Update
  const handleSaveBoundary = async (boundary: { lat: number, lng: number }[]) => {
    if (!farm) return;
    setLoading(true);
    try {
      let calcArea = 4.5;
      if (boundary.length >= 3) {
         let area = 0;
         for (let i = 0, j = boundary.length - 1; i < boundary.length; j = i++) {
           const p1 = boundary[i];
           const p2 = boundary[j];
           area += (p2.lng * 111000 + p1.lng * 111000) * (p1.lat * 111000 - p2.lat * 111000);
         }
         calcArea = parseFloat((Math.abs(area / 2) / 4046.86).toFixed(2));
      }

      // Regenerate digital twin based on new spatial boundaries
      const updatedTwin = await twinRepo.createDigitalTwin(farm.farmId, {
        ownerId: user?.uid || 'farmer_1',
        latitude: boundary[0]?.lat || farm.latitude,
        longitude: boundary[0]?.lng || farm.longitude,
        polygonBoundary: boundary,
        area: calcArea,
        soilType: farm.soilType,
        waterSource: farm.waterSource,
        crop: farm.crop,
        currentSeason: farm.cropSeason,
      });

      // Update parent AppContext farm record
      await updateFarm({
        latitude: boundary[0]?.lat || farm.latitude,
        longitude: boundary[0]?.lng || farm.longitude,
        farmArea: calcArea.toString(),
      });

      setTwin(updatedTwin);
      setSyncQueueCount(SyncManager.getQueue().length);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // Trigger Gemini AI Recommendations Proxy
  const handleAIEvaluation = async () => {
    if (!twin) return;
    setRecommending(true);
    try {
      const recommendations = await twinRepo.getAIRecommendations(twin);
      setTwin(prev => {
        if (!prev) return null;
        return {
          ...prev,
          health: {
            ...prev.health,
            recommendations
          }
        };
      });
    } catch (e) {
      console.error(e);
    } finally {
      setRecommending(false);
    }
  };

  // Run Manual Offline Queue Sync
  const handleManualSync = async () => {
    if (isOffline) return;
    const count = await SyncManager.processSync();
    setSyncQueueCount(SyncManager.getQueue().length);
  };

  if (!farm) {
    return (
      <div className="p-4 max-w-4xl mx-auto space-y-6">
        <GlassCard className="text-center p-12 space-y-4 border border-brand-ink/10 rounded-[32px] bg-black">
          <Sprout className="w-14 h-14 text-white/70 mx-auto" />
          <h3 className="font-sans font-extrabold text-xl text-brand-ink">No Farm Profile Configured</h3>
          <p className="text-xs text-white/70 max-w-sm mx-auto leading-relaxed">
            Please complete the primary onboarding profile step to register your crop variety, land coordinates, and water systems.
          </p>
          <PrimaryButton onClick={() => navigate('/complete-profile')} className="max-w-xs mx-auto py-3.5 px-8 rounded-full">
            Configure Profile
          </PrimaryButton>
        </GlassCard>
      </div>
    );
  }

  return (
    <div className="p-1.5 md:p-4 space-y-8 animate-in fade-in slide-in-from-bottom-3 duration-500 max-w-7xl mx-auto">
      
      {/* 1. Header Section */}
      <header className="border-b border-brand-ink/10 pb-6 flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <div className="text-[10px] font-mono font-bold tracking-widest text-brand-accent uppercase mb-1.5">[01] ACTIVE TWIN MODEL</div>
          <h1 className="font-display text-4xl md:text-5xl font-extrabold tracking-tight uppercase leading-none">Digital Twin</h1>
        </div>
        <div className="flex items-center gap-4">
          {syncQueueCount > 0 && (
            <div className="flex items-center gap-2.5 bg-amber-500/10 border border-amber-500/20 px-4 py-2 rounded-none">
              <div className="text-[10px] font-mono font-extrabold text-amber-500">
                {syncQueueCount} PENDING SYNCS
              </div>
              <button 
                disabled={isOffline}
                onClick={handleManualSync}
                className={`p-1 rounded-none ${isOffline ? 'text-amber-500/40 cursor-not-allowed' : 'text-amber-500 cursor-pointer hover:scale-105'} transition-transform`}
                title={isOffline ? "You are offline. Cannot sync." : "Sync database now"}
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          <div className="text-[10px] font-mono tracking-widest text-white/70 font-bold uppercase">FARMSAARTHI // INTEL ENGINE // 2026</div>
        </div>
      </header>

      {/* 2. Interactive Boundary Mapper */}
      {/* 2. Boundary Sandbox Map */}
      <section className="space-y-4">
        <div className="flex flex-col gap-1.5">
          <h2 className="text-[10px] font-mono font-bold uppercase tracking-widest text-brand-accent">Boundary Sandbox</h2>
          <p className="text-xs text-white/70 font-medium">Define crop block bounds on satellite images to calculate acreage and initialize local soil telemetry.</p>
        </div>

        <div className="border border-brand-ink/10 bg-[#0a0a0c] p-1 relative overflow-hidden rounded-none">
          <FarmMap 
            initialBoundary={twin?.profile.polygonBoundary || []}
            onSaveBoundary={handleSaveBoundary}
            defaultLat={farm.latitude}
            defaultLng={farm.longitude}
          />
        </div>
      </section>

      {/* Loading Overlay */}
      {loading && (
        <div className="bg-[#0a0a0c] border border-brand-ink/10 p-6 rounded-none text-center flex items-center justify-center gap-3 font-mono text-xs font-bold animate-pulse">
          <RefreshCw className="w-4 h-4 animate-spin text-brand-accent" />
          <span>Synchronizing Farm Intelligence Models...</span>
        </div>
      )}

      {twin && !loading && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column - Sandbox & Interactive Insights (7/12) */}
          <div className="lg:col-span-7 space-y-8">
            
            {/* Stat Cards Under Sandbox */}
            <div className="grid grid-cols-3 gap-4 border-t border-brand-ink/10 pt-6">
              <div className="border-t border-brand-ink/10 pt-3 text-left">
                <div className="text-[9px] font-mono font-bold tracking-widest text-white/70 uppercase">Veg Vigor (NDVI)</div>
                <div className="font-mono text-2xl font-bold text-white mt-1">{(twin.satellite?.ndvi || 0.29).toFixed(2)}</div>
                <div className="text-[10px] font-mono text-white/70 uppercase tracking-wider mt-0.5">Chlorophyll density</div>
              </div>
              <div className="border-t border-brand-ink/10 pt-3 text-left">
                <div className="text-[9px] font-mono font-bold tracking-widest text-white/70 uppercase">Moisture (NDWI)</div>
                <div className="font-mono text-2xl font-bold text-white mt-1">{(twin.satellite?.ndwi || 0.20).toFixed(2)}</div>
                <div className="text-[10px] font-mono text-white/70 uppercase tracking-wider mt-0.5">Cellular turgidity</div>
              </div>
              <div className="border-t border-brand-ink/10 pt-3 text-left">
                <div className="text-[9px] font-mono font-bold tracking-widest text-white/70 uppercase">Surface Temp</div>
                <div className="font-mono text-2xl font-bold text-white mt-1">{twin.weather?.temp || '33.2'}°C</div>
                <div className="text-[10px] font-mono text-white/70 uppercase tracking-wider mt-0.5">LST transpiration</div>
              </div>
            </div>

            {/* Google Maps Secrets Alert Banner */}
            <div className="flex items-center gap-4 bg-[#0a0a0c] p-4 border border-brand-ink/10 text-left">
              <div className="bg-brand-accent text-black p-2.5 font-bold text-xs select-none">⚙️</div>
              <div className="text-[10px] font-mono text-white/70 uppercase tracking-wide leading-relaxed">
                Add <code className="text-white">GOOGLE_MAPS_PLATFORM_KEY</code> in Secrets to activate live Copernicus satellite feeds.
              </div>
            </div>

            {/* 3. Detailed Remote Sensing & Soil Tabs */}
            <section className="bg-[#0a0a0c] border border-brand-ink/10 p-5 md:p-6 rounded-none space-y-6">
              <div className="flex flex-wrap border-b border-brand-ink/10 pb-1 gap-2">
                {[
                  { id: 'satellite', name: '🛰️ Satellite Insights', desc: 'Remote sensing indicators' },
                  { id: 'weather', name: '🌤️ Weather Microclimate', desc: 'Precipitation & wind patterns' },
                  { id: 'soil', name: '🌱 Soil Physical Chemistry', desc: 'N-P-K & salinity balances' },
                  { id: 'water', name: '💧 Water Resources Index', desc: 'Groundwater & moisture' },
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`pb-3 text-[11px] font-bold px-3 relative transition-all cursor-pointer flex flex-col text-left ${
                      activeTab === tab.id ? 'text-brand-ink' : 'text-white/70 hover:text-white/70'
                    }`}
                  >
                    <span>{tab.name}</span>
                    <span className="text-[10px] font-normal font-mono block opacity-80 mt-0.5">{tab.desc}</span>
                    {activeTab === tab.id && (
                      <motion.div layoutId="twin-tab-underline" className="absolute bottom-0 inset-x-0 h-[2px] bg-brand-accent" />
                    )}
                  </button>
                ))}
              </div>

              <AnimatePresence mode="wait">
                {activeTab === 'satellite' && (
                  <motion.div 
                    key="satellite"
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    className="space-y-4"
                  >
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-black border border-brand-ink/5 p-4 rounded-none">
                        <span className="text-[9px] font-mono font-bold text-white/70 uppercase block mb-1">Normalized Difference Veg Index (NDVI)</span>
                        <div className="font-mono text-2xl font-bold text-white">{(twin.satellite?.ndvi || 0.29).toFixed(2)}</div>
                        <span className="text-[9px] text-brand-accent font-mono block mt-1">OPTIMAL CANOPY LEAF DENSITY</span>
                      </div>
                      <div className="bg-black border border-brand-ink/5 p-4 rounded-none">
                        <span className="text-[9px] font-mono font-bold text-white/70 uppercase block mb-1">Normalized Difference Water Index (NDWI)</span>
                        <div className="font-mono text-2xl font-bold text-white">{(twin.satellite?.ndwi || 0.20).toFixed(2)}</div>
                        <span className="text-[9px] text-white/70 font-mono block mt-1">STABLE PLANT CELL HYDRATION</span>
                      </div>
                    </div>
                  </motion.div>
                )}

                {activeTab === 'weather' && (
                  <motion.div 
                    key="weather"
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    className="space-y-4"
                  >
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-black border border-brand-ink/5 p-4 rounded-none flex justify-between items-center">
                        <span className="text-[9px] font-mono font-bold text-white/70 uppercase">Precipitation Accumulation</span>
                        <span className="font-extrabold text-brand-ink font-mono">{twin.weather.precipitation} mm</span>
                      </div>
                      <div className="bg-black border border-brand-ink/5 p-4 rounded-none flex justify-between items-center">
                        <span className="text-[9px] font-mono font-bold text-white/70 uppercase">Localized Heat Index</span>
                        <span className="font-extrabold text-brand-ink font-mono">{twin.weather.heatIndex}°C</span>
                      </div>
                    </div>

                    {/* Hourly Forecast */}
                    <div className="bg-black border border-brand-ink/5 p-4 rounded-none">
                      <span className="text-[9px] font-mono font-bold text-white/70 uppercase mb-3 block">Hourly Microclimate Trend</span>
                      <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-none">
                        {twin.weather.hourlyForecast.map((hr, idx) => (
                          <div key={idx} className="flex-none text-center bg-[#0a0a0c] border border-brand-ink/5 p-3 rounded-none w-20">
                            <span className="block text-[10px] text-white/70 font-mono font-bold">{hr.time}</span>
                            <CloudSun className="w-4 h-4 text-brand-accent mx-auto my-1.5" />
                            <span className="block text-xs font-black text-brand-ink">{hr.temp}°C</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}

                {activeTab === 'soil' && (
                  <motion.div 
                    key="soil"
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    className="grid grid-cols-1 sm:grid-cols-2 gap-5"
                  >
                    {/* NPK bars */}
                    <div className="bg-black border border-brand-ink/5 p-5 rounded-none space-y-4">
                      <span className="text-[9px] font-mono font-bold text-white/70 uppercase block">Macro-Nutrients Balance (N-P-K)</span>
                      
                      <div className="space-y-3">
                        <div>
                          <div className="flex justify-between text-[11px] font-bold text-brand-ink mb-1">
                            <span>Nitrogen (N)</span>
                            <span className="font-mono text-white/70">{twin.soil.nitrogen} kg/ha</span>
                          </div>
                          <div className="h-1.5 w-full bg-[#0a0a0c] rounded-none overflow-hidden">
                            <div className="h-full bg-brand-accent" style={{ width: `${Math.min(100, (twin.soil.nitrogen / 220) * 100)}%` }} />
                          </div>
                        </div>

                        <div>
                          <div className="flex justify-between text-[11px] font-bold text-brand-ink mb-1">
                            <span>Phosphorus (P)</span>
                            <span className="font-mono text-white/70">{twin.soil.phosphorus} kg/ha</span>
                          </div>
                          <div className="h-1.5 w-full bg-[#0a0a0c] rounded-none overflow-hidden">
                            <div className="h-full bg-brand-accent" style={{ width: `${Math.min(100, (twin.soil.phosphorus / 35) * 100)}%` }} />
                          </div>
                        </div>

                        <div>
                          <div className="flex justify-between text-[11px] font-bold text-brand-ink mb-1">
                            <span>Potassium (K)</span>
                            <span className="font-mono text-white/70">{twin.soil.potassium} kg/ha</span>
                          </div>
                          <div className="h-1.5 w-full bg-[#0a0a0c] rounded-none overflow-hidden">
                            <div className="h-full bg-brand-accent" style={{ width: `${Math.min(100, (twin.soil.potassium / 280) * 100)}%` }} />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Physicochemical parameters */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-black border border-brand-ink/5 p-4 rounded-none flex flex-col justify-between">
                        <span className="text-[9px] font-mono font-bold text-white/70 uppercase">Soil Acidity</span>
                        <div>
                          <div className="text-2xl font-black text-brand-ink font-mono">{twin.soil.pH} pH</div>
                          <span className="text-[9px] text-brand-accent font-mono font-bold uppercase">Optimal Neutral</span>
                        </div>
                      </div>

                      <div className="bg-black border border-brand-ink/5 p-4 rounded-none flex flex-col justify-between">
                        <span className="text-[9px] font-mono font-bold text-white/70 uppercase">Organic Carbon</span>
                        <div>
                          <div className="text-2xl font-black text-brand-ink font-mono">{twin.soil.organicCarbon}%</div>
                          <span className="text-[9px] text-white/70 font-mono font-bold uppercase">Moderate (0.73%)</span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}

                {activeTab === 'water' && (
                  <motion.div 
                    key="water"
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    className="grid grid-cols-1 sm:grid-cols-2 gap-5"
                  >
                    <div className="bg-black border border-brand-ink/5 p-5 rounded-none space-y-4">
                      <span className="text-[9px] font-mono font-bold text-white/70 uppercase block">Moisture Budget & Stress</span>
                      <div className="space-y-3 text-xs">
                        <div className="flex justify-between border-b border-brand-ink/5 pb-2">
                          <span className="font-bold text-white/70">Water Stress Status:</span>
                          <span className="font-extrabold text-brand-accent">{twin.water.waterStress}</span>
                        </div>
                        <div className="flex justify-between border-b border-brand-ink/5 pb-2">
                          <span className="font-bold text-white/70">Relative Water Availability:</span>
                          <span className="font-extrabold text-brand-ink">{twin.water.waterAvailability}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="font-bold text-white/70">Primary Irrigation Source:</span>
                          <span className="font-extrabold text-brand-ink truncate max-w-[140px]">{twin.water.sourceType}</span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-black border border-brand-ink/5 p-5 rounded-none flex flex-col justify-between">
                      <span className="text-[9px] font-mono font-bold text-white/70 uppercase block">Aquifer Reserve level</span>
                      <div className="relative pt-2">
                        <div className="flex justify-between text-xs font-bold text-brand-ink mb-1">
                          <span>Groundwater Depth Status:</span>
                          <span className="font-mono">{twin.water.groundwater}/100</span>
                        </div>
                        <div className="h-2 w-full bg-[#0a0a0c] rounded-none overflow-hidden">
                          <div className="h-full bg-brand-accent" style={{ width: `${twin.water.groundwater}%` }} />
                        </div>
                        <p className="text-[9px] text-white/70 font-mono leading-relaxed mt-2.5">
                          RESERVES VIA SPATIAL INTERPOLATION OF VILLAGE WELLS.
                        </p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </section>
          </div>

          {/* Right Column - Sidebar-Right Analytics & Advisor Output (5/12) */}
          <div className="lg:col-span-5 space-y-8">
            
            {/* AI Farm Health Score */}
            <div className="border border-brand-ink/10 bg-[#0a0a0c] p-6 text-center space-y-4 rounded-none">
              <div className="w-full flex items-center justify-between border-b border-brand-ink/10 pb-2">
                <span className="text-[10px] font-mono font-bold text-white/70 uppercase tracking-widest">
                  AI Farm Health Index
                </span>
                <span className="text-[9px] bg-brand-accent/10 text-brand-accent font-mono font-bold px-2.5 py-0.5 border border-brand-accent/20">
                  STABLE CONTROL
                </span>
              </div>

              <div className="relative w-36 h-36 flex items-center justify-center mx-auto my-4">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="40" className="stroke-brand-ink/5" strokeWidth="6.5" fill="none" />
                  <circle 
                    cx="50" 
                    cy="50" 
                    r="40" 
                    className="stroke-brand-accent" 
                    strokeWidth="6.5" 
                    fill="none" 
                    strokeDasharray="251.2" 
                    strokeDashoffset={251.2 - (251.2 * twin.health.healthScore) / 100} 
                    strokeLinecap="round" 
                  />
                </svg>
                <div className="absolute flex flex-col items-center">
                  <span className="text-5xl font-extrabold font-display text-white leading-none tracking-tighter">
                    {twin.health.healthScore}
                  </span>
                  <span className="text-[9px] font-mono font-bold text-brand-accent mt-1.5 uppercase tracking-widest">
                    {twin.health.healthScore >= 80 ? 'EXCELLENT' : twin.health.healthScore >= 60 ? 'OPTIMAL' : 'ATTENTION'}
                  </span>
                </div>
              </div>

              <p className="text-[11px] text-white/70 font-medium leading-relaxed">
                Composite calculation based on canopy vigor ({Math.round(twin.satellite.greenCover)}% cover), soil pH ({twin.soil.pH}), and microclimatic heat.
              </p>
            </div>

            {/* Risk Assessment Matrix */}
            <div className="border border-brand-ink/10 bg-[#0a0a0c] p-6 space-y-4 rounded-none">
              <div className="w-full flex items-center justify-between border-b border-brand-ink/10 pb-2">
                <span className="text-[10px] font-mono font-bold text-white/70 uppercase tracking-widest">
                  Multi-Peril Risk Matrix
                </span>
                <span className={`text-[9px] font-mono font-bold px-2 py-0.5 border ${
                  twin.profile.riskScore > 50 
                    ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' 
                    : 'bg-brand-bg text-white/70 border-brand-ink/10'
                }`}>
                  RISK INDEX: {twin.profile.riskScore}/100
                </span>
              </div>

              <div className="space-y-3.5">
                {[
                  { name: 'Flood Hazard', val: twin.risks.floodRisk },
                  { name: 'Heat Stress Level', val: twin.risks.heatRisk },
                  { name: 'Pest Infestation Risk', val: twin.risks.pestRisk },
                ].map((risk, idx) => (
                  <div key={idx} className="space-y-1.5">
                    <div className="flex justify-between text-[10px] font-mono font-bold text-white/70 uppercase">
                      <span>{risk.name}</span>
                      <span className={risk.val > 60 ? 'text-brand-accent' : 'text-white/70'}>
                        {risk.val}%
                      </span>
                    </div>
                    <div className="h-1 w-full bg-black overflow-hidden">
                      <div 
                        className={`h-full ${risk.val > 60 ? 'bg-brand-accent' : 'bg-brand-ink/20'}`}
                        style={{ width: `${risk.val}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-black border border-brand-ink/5 p-3 text-[10px] font-mono font-semibold text-white/70 text-center uppercase tracking-wide">
                {twin.risks.warnings.length > 0 ? `Advisory: ${twin.risks.warnings[0]}` : 'Environmental and disease risks are within safe limits.'}
              </div>
            </div>

            {/* Advisor Output - Deep Accent High Contrast Styling */}
            <div className="bg-brand-accent text-black p-6 md:p-8 flex flex-col justify-between gap-6 relative overflow-hidden select-none">
              <div className="space-y-4 relative z-10">
                <div className="flex items-center gap-2">
                  <BrainCircuit className="w-5 h-5 shrink-0" />
                  <span className="text-[10px] font-mono font-black uppercase tracking-widest">Advisor Output</span>
                </div>

                <div className="space-y-3 pt-1">
                  {twin.health.recommendations.map((rec, idx) => (
                    <div key={idx} className="flex items-start gap-3 bg-white/5 p-4 border border-black/10">
                      <span className="font-mono font-bold text-xs shrink-0 mt-0.5">
                        0{idx + 1}.
                      </span>
                      <p className="text-[11px] font-mono uppercase tracking-wide leading-relaxed font-bold text-black/90">
                        {rec}
                      </p>
                    </div>
                  ))}
                  {twin.health.recommendations.length === 0 && (
                    <>
                      <div className="flex items-start gap-3 bg-[#00ff7f]/10 p-4 border border-black/10">
                        <span className="font-mono font-bold text-xs shrink-0 mt-0.5">01.</span>
                        <p className="text-[11px] font-mono uppercase tracking-wide leading-relaxed font-bold text-black/90">
                          Maintain current soil health. Organic carbon is moderate at {twin.soil.organicCarbon}%.
                        </p>
                      </div>
                      <div className="flex items-start gap-3 bg-[#00ff7f]/10 p-4 border border-black/10">
                        <span className="font-mono font-bold text-xs shrink-0 mt-0.5">02.</span>
                        <p className="text-[11px] font-mono uppercase tracking-wide leading-relaxed font-bold text-black/90">
                          Optimal soil acidity detected ({twin.soil.pH} pH). Well suited for {farm.crop}.
                        </p>
                      </div>
                      <div className="flex items-start gap-3 bg-[#00ff7f]/10 p-4 border border-black/10">
                        <span className="font-mono font-bold text-xs shrink-0 mt-0.5">03.</span>
                        <p className="text-[11px] font-mono uppercase tracking-wide leading-relaxed font-bold text-black/90">
                          Excess rain forecast: Ensure proper sub-surface channel drainage.
                        </p>
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className="pt-2 relative z-10">
                <button 
                  onClick={handleAIEvaluation}
                  disabled={recommending}
                  className="w-full bg-black hover:bg-black text-brand-accent hover:text-black font-mono font-black text-[11px] uppercase tracking-widest py-4 px-6 transition-all duration-300 flex items-center justify-center gap-2"
                >
                  <Sparkles className={`w-3.5 h-3.5 ${recommending ? 'animate-spin' : ''}`} />
                  {recommending ? 'Running Twin Diagnostic...' : 'Run Twin AI Diagnostic'}
                </button>
              </div>
            </div>

          </div>

        </div>
      )}

    </div>
  );
}
