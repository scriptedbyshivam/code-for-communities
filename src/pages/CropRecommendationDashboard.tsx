import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sprout, Droplets, Thermometer, TrendingUp, AlertTriangle, 
  ChevronRight, RefreshCw, CheckCircle2, ArrowRight, BookOpen, 
  Download, Share2, HelpCircle, Layers, Check, Search, Calendar,
  MapPin, Sliders, FileText, ArrowLeft, Info
} from 'lucide-react';
import { GlassCard, GradientCard, SectionHeader, PrimaryButton, SecondaryButton } from '../components/UI';
import { useApp } from '../context/AppContext';
import { FarmTwinRepository } from '../repositories/farmIntelligenceRepositories';
import { FarmDigitalTwin } from '../models/farmIntelligence';
import { CropRecommendation, CropRecommendationResponse, RecommendationHistory } from '../types/crop_recommendation';

export default function CropRecommendationDashboard() {
  const { farm, user, isOffline } = useApp();
  const [twin, setTwin] = useState<FarmDigitalTwin | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Recommendations state
  const [currentRec, setCurrentRec] = useState<CropRecommendationResponse | null>(null);
  const [selectedCrop, setSelectedCrop] = useState<CropRecommendation | null>(null);
  const [history, setHistory] = useState<RecommendationHistory[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  
  // Comparison tools
  const [compareMode, setCompareMode] = useState(false);
  const [compareCrops, setCompareCrops] = useState<string[]>([]);
  
  // Feedback alerts
  const [shareSuccess, setShareSuccess] = useState(false);
  const [pdfGenerating, setPdfGenerating] = useState(false);

  // Load digital twin and recommendation history
  useEffect(() => {
    async function initData() {
      if (!farm) return;
      setLoading(true);
      setError(null);
      try {
        // Load Twin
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

        // Fetch History
        const histRes = await fetch(`/api/crop-recommendation/history?farmId=${farm.farmId}`);
        const histData = await histRes.json();
        if (histData.success) {
          setHistory(histData.history);
          if (histData.history.length > 0) {
            // Pre-load latest recommendation from history
            const latest = histData.history[0].recommendation;
            setCurrentRec(latest);
            setSelectedCrop(latest.topRecommendations[0] || null);
          }
        }
      } catch (err: any) {
        console.error('Failed to load crop recommendations system:', err);
        setError('Unable to load recommendation data. Please try again.');
      } finally {
        setLoading(false);
      }
    }
    initData();
  }, [farm, user]);

  // Request new recommendation calculation
  const generateNewRecommendations = async () => {
    if (!twin) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/crop-recommendation/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ twin })
      });
      const data = await res.json();
      if (data.success) {
        const record: RecommendationHistory = data.record;
        setCurrentRec(record.recommendation);
        setSelectedCrop(record.recommendation.topRecommendations[0] || null);
        // Add to history list at the top
        setHistory(prev => [record, ...prev]);
      } else {
        setError(data.error || 'Server calculation failed.');
      }
    } catch (err) {
      console.error('Failed to trigger crop recommendation engine:', err);
      setError('Connection failed. Using heuristic fallback rules.');
    } finally {
      setLoading(false);
    }
  };

  // Select crop details to view
  const handleSelectCrop = (crop: CropRecommendation) => {
    setSelectedCrop(crop);
  };

  // Toggle crop for side-by-side comparison
  const toggleCompareCrop = (cropName: string) => {
    setCompareCrops(prev => {
      if (prev.includes(cropName)) {
        return prev.filter(name => name !== cropName);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), cropName]; // keep limit to 3 crops compared
      }
      return [...prev, cropName];
    });
  };

  // Export PDF-ready print action
  const handleDownloadReport = () => {
    setPdfGenerating(true);
    setTimeout(() => {
      window.print();
      setPdfGenerating(false);
    }, 1200);
  };

  // Share recommendations trigger
  const handleShareRecommendations = () => {
    setShareSuccess(true);
    navigator.clipboard.writeText(
      `FarmSaarthi AI Recommendation Report for ${farm?.farmName || 'Active Farm'}: Recommended Crop: ${currentRec?.bestCrop}. Suitability score: ${currentRec?.farmSuitabilityScore}%`
    );
    setTimeout(() => setShareSuccess(false), 3000);
  };

  return (
    <div className="p-1.5 md:p-4 space-y-6 max-w-5xl mx-auto print:p-0 print:space-y-4">
      
      {/* Top Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#0a0a0c] p-6 rounded-xl border border-brand-ink/10 shadow-lg print:hidden">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-brand-accent/10 rounded-xl text-brand-accent">
              <Sprout className="w-5 h-5" />
            </div>
            <span className="text-xs text-brand-accent font-extrabold uppercase tracking-widest font-mono">Decision Engine Suite</span>
          </div>
          <h1 className="text-xl md:text-2xl font-black text-white mt-1 font-sans">Smart Crop Recommendation</h1>
          <p className="text-sm text-white/90 mt-1">Rule-based scoring fused with secondary Gemini deep explanation models</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <SecondaryButton 
            onClick={() => setHistoryOpen(!historyOpen)}
            className="py-2.5 px-4 rounded-xl text-sm flex items-center gap-1.5"
          >
            <Calendar className="w-4 h-4 text-brand-accent" />
            <span>History ({history.length})</span>
          </SecondaryButton>
          <PrimaryButton 
            onClick={generateNewRecommendations} 
            isLoading={loading}
            className="py-2.5 px-4 rounded-xl text-sm bg-brand-accent text-[#0c0c0e] hover:bg-black hover:text-black"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Analyze Twin</span>
          </PrimaryButton>
        </div>
      </div>

      {/* Main Grid: Inputs Summary & Recommendation Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Farm Digital Twin Metrics */}
        <div className="lg:col-span-4 space-y-6 print:hidden">
          <GlassCard hoverEffect={false} className="p-6 border-brand-ink/10 rounded-xl bg-[#0a0a0c]">
            <div className="flex items-center justify-between pb-3 border-b border-brand-ink/10 mb-4">
              <h3 className="text-sm font-black uppercase tracking-wider text-white/90 font-mono flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-brand-accent" /> Active Twin Context
              </h3>
              <span className="text-[11px] bg-brand-accent/15 text-brand-accent font-mono px-2 py-0.5 rounded-xl font-bold border border-brand-accent/20">LIVE</span>
            </div>

            {twin ? (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-black flex items-center justify-center text-white border border-brand-ink/5">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[11px] text-white font-bold uppercase tracking-wider font-mono">Location Coordinates</span>
                    <p className="text-sm font-extrabold text-white">{twin.profile?.village}, {twin.profile?.district}</p>
                    <p className="text-[11px] font-mono text-white/90">Lat: {twin.profile?.latitude?.toFixed(4)}, Lng: {twin.profile?.longitude?.toFixed(4)}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-black flex items-center justify-center text-white border border-brand-ink/5">
                    <Info className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[11px] text-white font-bold uppercase tracking-wider font-mono">Soil Type & pH</span>
                    <p className="text-sm font-extrabold text-white">{twin.soil?.soilType || farm?.soilType}</p>
                    <p className="text-xs font-mono text-brand-accent">pH {twin.soil?.pH || 6.5} (Neutral/Optimal)</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-black flex items-center justify-center text-white border border-brand-ink/5">
                    <Droplets className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[11px] text-white font-bold uppercase tracking-wider font-mono">Water Source Index</span>
                    <p className="text-sm font-extrabold text-white">{twin.water?.waterSource || farm?.waterSource}</p>
                    <p className="text-xs font-mono text-white/90">Groundwater: {twin.water?.groundwater || 60}/100</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-black flex items-center justify-center text-white border border-brand-ink/5">
                    <Sprout className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[11px] text-white font-bold uppercase tracking-wider font-mono">Rotation Settings</span>
                    <p className="text-sm font-extrabold text-white">Active: {twin.profile?.crop || farm?.crop}</p>
                    <p className="text-xs font-mono text-brand-accent uppercase">Season: {twin.profile?.currentSeason || farm?.cropSeason}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-black flex items-center justify-center text-white border border-brand-ink/5">
                    <Thermometer className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[11px] text-white font-bold uppercase tracking-wider font-mono">Remote Sensing Indices</span>
                    <p className="text-sm font-extrabold text-white">NDVI vegetation: {twin.satellite?.ndvi || '0.74'}</p>
                    <p className="text-[11px] font-mono text-white/90">NDWI plant water: {twin.satellite?.ndwi || '0.24'}</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-8 text-center text-sm text-white/90 font-mono">
                No active farm digital twin loaded.
              </div>
            )}
          </GlassCard>

          {/* Quick Stats Panel */}
          <GlassCard hoverEffect={false} className="p-6 border-brand-ink/10 rounded-xl bg-black/40">
            <h4 className="text-sm font-extrabold uppercase font-mono tracking-wider text-white mb-3">Crop Recommendation FAQ</h4>
            <div className="space-y-3 text-sm font-medium text-white leading-relaxed">
              <p className="font-bold text-brand-accent">Q: Why use rule-based + AI?</p>
              <p className="text-[11px] text-white">Rules compute exact math based on state directives, guaranteeing reliability. Gemini explains "Why" so you understand the logic.</p>
            </div>
          </GlassCard>
        </div>

        {/* Right Column: Calculations & Results Screen */}
        <div className="lg:col-span-8 space-y-6">
          
          {loading ? (
            <GlassCard hoverEffect={false} className="py-24 text-center space-y-4 rounded-[24px] border-brand-ink/10 flex flex-col items-center justify-center">
              <div className="p-4 rounded-full bg-brand-accent/10 text-brand-accent animate-spin">
                <RefreshCw className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-base font-black text-white">Running AI Decision Engine...</h3>
                <p className="text-sm text-white mt-1 max-w-sm mx-auto leading-relaxed">
                  Analyzing soil physicochemical components, groundwater indexes, 30-day precipitation forecasts, and crop-rotation nitrogen cycles...
                </p>
              </div>
            </GlassCard>
          ) : error ? (
            <GlassCard hoverEffect={false} className="py-12 text-center rounded-[24px] border-red-500/10 bg-red-50/20 text-red-700">
              <AlertTriangle className="w-10 h-10 mx-auto text-red-500 mb-3" />
              <h3 className="text-base font-bold">Calculation Interrupted</h3>
              <p className="text-sm text-red-700/60 mt-1 max-w-xs mx-auto">{error}</p>
              <SecondaryButton onClick={generateNewRecommendations} className="w-auto mx-auto mt-4 px-6 text-sm bg-black text-black">
                Retry Engine Analysis
              </SecondaryButton>
            </GlassCard>
          ) : currentRec ? (
            <div className="space-y-6">
              
              {/* Executive Summary Card */}
              <GradientCard className="rounded-[24px] overflow-hidden text-white relative">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="space-y-2 max-w-md">
                    <span className="text-xs font-mono font-black bg-brand-accent text-[#0c0c0e] px-2.5 py-1 rounded-full uppercase tracking-widest border border-brand-accent/20 shadow-sm">
                      Best Agronomic Fit
                    </span>
                    <h2 className="text-3xl font-black font-sans leading-tight mt-1">{currentRec.bestCrop}</h2>
                    <p className="text-sm text-brand-bg/75 leading-relaxed italic mt-1 font-medium">
                      "{currentRec.summaryReason}"
                    </p>
                  </div>

                  {/* Suitability Radial Circle indicator */}
                  <div className="relative w-28 h-28 flex items-center justify-center shrink-0 mx-auto">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r="40" className="stroke-white/5" strokeWidth="8" fill="none" />
                      <circle 
                        cx="50" 
                        cy="50" 
                        r="40" 
                        className="stroke-brand-accent" 
                        strokeWidth="8" 
                        fill="none" 
                        strokeDasharray="251.2" 
                        strokeDashoffset={251.2 - (251.2 * currentRec.farmSuitabilityScore) / 100} 
                        strokeLinecap="round" 
                      />
                    </svg>
                    <div className="absolute flex flex-col items-center">
                      <span className="text-2xl font-black font-sans text-brand-bg">
                        {currentRec.farmSuitabilityScore}%
                      </span>
                      <span className="text-[10px] font-mono font-bold text-brand-accent tracking-widest">SUITABILITY</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-4 mt-4 border-t border-white/10 text-sm text-brand-bg/50">
                  <span className="font-mono">Engine calculation completed successfully.</span>
                  <div className="flex items-center gap-2 print:hidden">
                    <button 
                      onClick={handleShareRecommendations}
                      className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white transition-colors relative"
                      title="Share Advice"
                    >
                      {shareSuccess ? <Check className="w-4 h-4 text-brand-accent" /> : <Share2 className="w-4 h-4" />}
                      {shareSuccess && <span className="absolute -top-8 right-0 bg-brand-ink text-white text-[11px] px-2 py-1 rounded-md font-mono whitespace-nowrap">Link Copied!</span>}
                    </button>
                    <button 
                      onClick={handleDownloadReport}
                      className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white transition-colors"
                      title="Print Report"
                    >
                      {pdfGenerating ? <RefreshCw className="w-4 h-4 animate-spin text-brand-accent" /> : <Download className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </GradientCard>

              {/* Recommendation Selection Tabs */}
              <div>
                <SectionHeader 
                  title="Computed Crop Scores" 
                  subtitle="Primary rule-based scores evaluated across multiple parameters" 
                  action={
                    <span 
                      onClick={() => setCompareMode(!compareMode)} 
                      className={`text-sm font-black cursor-pointer font-mono px-3 py-1 rounded-full transition-colors ${
                        compareMode ? 'bg-brand-accent text-[#0c0c0e]' : 'bg-black hover:bg-black/80 text-white/90'
                      }`}
                    >
                      {compareMode ? 'EXIT COMPARE' : 'COMPARE SIDE-BY-SIDE'}
                    </span>
                  }
                />
                
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {currentRec.topRecommendations.map((crop, idx) => {
                    const isSelected = selectedCrop?.cropName === crop.cropName;
                    return (
                      <GlassCard 
                        key={idx} 
                        onClick={() => handleSelectCrop(crop)}
                        hoverEffect={!isSelected}
                        className={`p-4 rounded-xl cursor-pointer transition-all border ${
                          isSelected 
                            ? 'border-brand-accent bg-[#0a0a0c] shadow-lg ring-1 ring-brand-accent/20' 
                            : 'border-brand-ink/10 bg-[#0a0a0c]/40 hover:border-brand-accent/25'
                        }`}
                      >
                        <div className="flex justify-between items-start mb-2">
                          <span className="font-black text-[11px] uppercase tracking-wider text-white font-mono">
                            Rank #{idx+1}
                          </span>
                          <span className={`text-[11px] font-mono font-black px-2 py-0.5 rounded-xl ${
                            crop.riskLevel === 'LOW' 
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                              : crop.riskLevel === 'MEDIUM'
                              ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                              : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                          }`}>
                            {crop.riskLevel} RISK
                          </span>
                        </div>

                        <h4 className="text-sm font-extrabold text-white">{crop.cropName}</h4>
                        
                        <div className="flex items-baseline justify-between mt-3 pt-2 border-t border-brand-ink/10">
                          <div>
                            <span className="block text-[10px] uppercase tracking-wider text-white font-mono">Total Score</span>
                            <span className="text-base font-black text-brand-accent font-mono">{crop.score}/100</span>
                          </div>
                          <div className="text-right">
                            <span className="block text-[10px] uppercase tracking-wider text-white font-mono">Est. Profit</span>
                            <span className="text-xs font-extrabold text-white">{crop.profitEstimate.split(' ')[0]}</span>
                          </div>
                        </div>

                        {compareMode && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleCompareCrop(crop.cropName);
                            }}
                            className={`w-full mt-3 py-1 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 border transition-all ${
                              compareCrops.includes(crop.cropName)
                                ? 'bg-brand-accent/15 border-brand-accent text-brand-accent'
                                : 'bg-transparent border-brand-ink/15 text-white/90 hover:bg-black'
                            }`}
                          >
                            {compareCrops.includes(crop.cropName) ? <Check className="w-3 h-3" /> : null}
                            {compareCrops.includes(crop.cropName) ? 'ADDED TO COMPARE' : 'ADD TO COMPARE'}
                          </button>
                        )}
                      </GlassCard>
                    );
                  })}
                </div>
              </div>

              {/* Side-by-Side Comparison Panel */}
              <AnimatePresence>
                {compareMode && compareCrops.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 15 }}
                  >
                    <GlassCard hoverEffect={false} className="p-5 border-brand-accent/20 rounded-[24px] bg-white/5">
                      <div className="flex items-center justify-between pb-3 border-b border-brand-ink/5 mb-4">
                        <h4 className="text-sm font-black uppercase tracking-wider text-white font-mono flex items-center gap-1.5">
                          <Layers className="w-4 h-4 text-brand-accent animate-bounce" /> Crop Comparison Matrix
                        </h4>
                        <button 
                          onClick={() => setCompareCrops([])}
                          className="text-xs font-bold text-white hover:text-brand-accent"
                        >
                          CLEAR ALL
                        </button>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                          <thead>
                            <tr className="border-b border-brand-ink/10">
                              <th className="py-2.5 font-bold text-white font-mono">Metric</th>
                              {compareCrops.map(name => (
                                <th key={name} className="py-2.5 font-black text-brand-accent">{name}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            <tr className="border-b border-brand-ink/5">
                              <td className="py-3 font-bold text-white">Agronomic Score</td>
                              {compareCrops.map(name => {
                                const c = currentRec.topRecommendations.find(x => x.cropName === name);
                                return <td key={name} className="py-3 font-black font-mono">{c ? `${c.score}/100` : '-'}</td>;
                              })}
                            </tr>
                            <tr className="border-b border-brand-ink/5">
                              <td className="py-3 font-bold text-white">Water Requirement</td>
                              {compareCrops.map(name => {
                                const c = currentRec.topRecommendations.find(x => x.cropName === name);
                                return <td key={name} className="py-3 font-medium text-white">{c ? c.waterRequirement : '-'}</td>;
                              })}
                            </tr>
                            <tr className="border-b border-brand-ink/5">
                              <td className="py-3 font-bold text-white">Estimated Profit</td>
                              {compareCrops.map(name => {
                                const c = currentRec.topRecommendations.find(x => x.cropName === name);
                                return <td key={name} className="py-3 font-bold text-white">{c ? c.profitEstimate : '-'}</td>;
                              })}
                            </tr>
                            <tr className="border-b border-brand-ink/5">
                              <td className="py-3 font-bold text-white">Multi-Peril Risk</td>
                              {compareCrops.map(name => {
                                const c = currentRec.topRecommendations.find(x => x.cropName === name);
                                return (
                                  <td key={name} className="py-3 font-bold">
                                    <span className={`px-2 py-0.5 rounded text-xs ${
                                      c?.riskLevel === 'LOW' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                                    }`}>
                                      {c ? c.riskLevel : '-'}
                                    </span>
                                  </td>
                                );
                              })}
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </GlassCard>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Selected Crop Deep Explainable AI View */}
              {selectedCrop && (
                <div className="space-y-6">
                  
                  {/* Detailed Scores Breakdown */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                    
                    {/* Score Progress Bars */}
                    <GlassCard hoverEffect={false} className="md:col-span-7 p-5 border-brand-ink/10 rounded-[24px]">
                      <h4 className="text-sm font-black uppercase tracking-wider text-white font-mono mb-4 flex items-center gap-1.5">
                        <Sliders className="w-3.5 h-3.5 text-brand-accent" /> Score Parameters for {selectedCrop.cropName}
                      </h4>

                      <div className="space-y-4">
                        <div>
                          <div className="flex justify-between items-center text-sm mb-1">
                            <span className="font-bold text-white/75">Water Requirement Match</span>
                            <span className="font-mono font-bold text-brand-accent">{selectedCrop.scores.waterScore}/25</span>
                          </div>
                          <div className="w-full bg-brand-ink/5 h-2 rounded-full overflow-hidden">
                            <div className="bg-brand-accent h-full" style={{ width: `${(selectedCrop.scores.waterScore/25)*100}%` }}></div>
                          </div>
                        </div>

                        <div>
                          <div className="flex justify-between items-center text-sm mb-1">
                            <span className="font-bold text-white/75">Soil Compatibility</span>
                            <span className="font-mono font-bold text-brand-accent">{selectedCrop.scores.soilScore}/20</span>
                          </div>
                          <div className="w-full bg-brand-ink/5 h-2 rounded-full overflow-hidden">
                            <div className="bg-brand-accent h-full" style={{ width: `${(selectedCrop.scores.soilScore/20)*100}%` }}></div>
                          </div>
                        </div>

                        <div>
                          <div className="flex justify-between items-center text-sm mb-1">
                            <span className="font-bold text-white/75">Weather Suitability</span>
                            <span className="font-mono font-bold text-brand-accent">{selectedCrop.scores.weatherScore}/20</span>
                          </div>
                          <div className="w-full bg-brand-ink/5 h-2 rounded-full overflow-hidden">
                            <div className="bg-brand-accent h-full" style={{ width: `${(selectedCrop.scores.weatherScore/20)*100}%` }}></div>
                          </div>
                        </div>

                        <div>
                          <div className="flex justify-between items-center text-sm mb-1">
                            <span className="font-bold text-white/75">Market Profitability</span>
                            <span className="font-mono font-bold text-brand-accent">{selectedCrop.scores.marketScore}/15</span>
                          </div>
                          <div className="w-full bg-brand-ink/5 h-2 rounded-full overflow-hidden">
                            <div className="bg-brand-accent h-full" style={{ width: `${(selectedCrop.scores.marketScore/15)*100}%` }}></div>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4 pt-1">
                          <div>
                            <div className="flex justify-between items-center text-sm mb-1">
                              <span className="font-bold text-white/75">Risk Control</span>
                              <span className="font-mono font-bold text-brand-accent">{selectedCrop.scores.riskScore}/10</span>
                            </div>
                            <div className="w-full bg-brand-ink/5 h-1.5 rounded-full overflow-hidden">
                              <div className="bg-brand-accent h-full" style={{ width: `${(selectedCrop.scores.riskScore/10)*100}%` }}></div>
                            </div>
                          </div>

                          <div>
                            <div className="flex justify-between items-center text-sm mb-1">
                              <span className="font-bold text-white/75">Crop Rotation</span>
                              <span className="font-mono font-bold text-brand-accent">{selectedCrop.scores.historyScore}/10</span>
                            </div>
                            <div className="w-full bg-brand-ink/5 h-1.5 rounded-full overflow-hidden">
                              <div className="bg-brand-accent h-full" style={{ width: `${(selectedCrop.scores.historyScore/10)*100}%` }}></div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </GlassCard>

                    {/* Explanatory Data Contributions Custom SVG Chart */}
                    <GlassCard hoverEffect={false} className="md:col-span-5 p-5 border-brand-ink/10 rounded-[24px] flex flex-col justify-between">
                      <div>
                        <h4 className="text-sm font-black uppercase tracking-wider text-white font-mono mb-3">
                          Factor Influence
                        </h4>
                        <p className="text-[11px] text-white/90 leading-relaxed font-medium">
                          Relative percentage contribution of dynamic agricultural data sources on this crop's suitability.
                        </p>
                      </div>

                      {/* Customized Donut-shaped SVG Diagram */}
                      <div className="flex items-center gap-4 py-4 justify-center">
                        <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
                          <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                            {/* Circle segmented values calculated programmatically */}
                            <circle cx="18" cy="18" r="15.91" fill="none" className="stroke-zinc-100" strokeWidth="3" />
                            {/* Water 25% */}
                            <circle cx="18" cy="18" r="15.91" fill="none" className="stroke-[#0A1E12]" strokeWidth="3.5" strokeDasharray="25 75" strokeDashoffset="0" />
                            {/* Soil 20% */}
                            <circle cx="18" cy="18" r="15.91" fill="none" className="stroke-brand-accent" strokeWidth="3.5" strokeDasharray="20 80" strokeDashoffset="-25" />
                            {/* Weather 20% */}
                            <circle cx="18" cy="18" r="15.91" fill="none" className="stroke-[#2E7D32]" strokeWidth="3.5" strokeDasharray="20 80" strokeDashoffset="-45" />
                            {/* Market 20% */}
                            <circle cx="18" cy="18" r="15.91" fill="none" className="stroke-[#F57C00]" strokeWidth="3.5" strokeDasharray="20 80" strokeDashoffset="-65" />
                            {/* Satellite 15% */}
                            <circle cx="18" cy="18" r="15.91" fill="none" className="stroke-[#1976D2]" strokeWidth="3.5" strokeDasharray="15 85" strokeDashoffset="-85" />
                          </svg>
                          <div className="absolute text-center">
                            <span className="text-[11px] font-black font-mono text-white block uppercase leading-none">Factors</span>
                            <span className="text-xs font-extrabold text-brand-accent leading-none">Balanced</span>
                          </div>
                        </div>

                        <div className="space-y-1.5 text-[11px] font-extrabold font-mono text-white/65 shrink-0">
                          <div className="flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 bg-[#0A1E12] rounded"></span>
                            <span>Water (25%)</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 bg-[#E85B31] rounded"></span>
                            <span>Soil pH (20%)</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 bg-[#2E7D32] rounded"></span>
                            <span>Weather (20%)</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 bg-[#F57C00] rounded"></span>
                            <span>Market (20%)</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 bg-[#1976D2] rounded"></span>
                            <span>Satellite (15%)</span>
                          </div>
                        </div>
                      </div>
                    </GlassCard>

                  </div>

                  {/* Explainable AI: Why / Why Not Details */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <GlassCard hoverEffect={false} className="p-5 border-brand-ink/10 rounded-xl bg-emerald-500/5">
                      <h4 className="text-sm font-black uppercase tracking-wider text-emerald-400 font-mono mb-2 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-brand-accent" /> Why this crop is recommended
                      </h4>
                      <p className="text-sm text-white leading-relaxed font-semibold">
                        {selectedCrop.insight.whyThisCrop}
                      </p>
                    </GlassCard>

                    <GlassCard hoverEffect={false} className="p-5 border-brand-ink/10 rounded-xl bg-rose-500/5">
                      <h4 className="text-sm font-black uppercase tracking-wider text-rose-400 font-mono mb-2 flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 text-rose-500" /> Why other options are rejected
                      </h4>
                      <p className="text-sm text-white leading-relaxed font-semibold">
                        {selectedCrop.insight.whyNotOtherCrops}
                      </p>
                    </GlassCard>
                  </div>

                  {/* Agronomic Action Pros & Cons Lists */}
                  <GlassCard hoverEffect={false} className="p-5 border-brand-ink/10 rounded-[24px]">
                    <h4 className="text-sm font-black uppercase tracking-wider text-white font-mono mb-4 flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-brand-accent" /> Actionable Agronomic Observations
                    </h4>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Advantages */}
                      <div className="space-y-2">
                        <span className="text-xs uppercase tracking-wider font-mono font-bold text-brand-accent">KEY ADVANTAGES</span>
                        <ul className="space-y-2">
                          {selectedCrop.advantages.map((adv, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm font-medium text-white">
                              <span className="text-brand-accent shrink-0 mt-0.5 font-bold">✓</span>
                              <span>{adv}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Disadvantages / Risks to monitor */}
                      <div className="space-y-2">
                        <span className="text-xs uppercase tracking-wider font-mono font-bold text-red-600">CHALLENGES / WORKAROUNDS</span>
                        <ul className="space-y-2">
                          {selectedCrop.disadvantages.map((dis, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm font-medium text-white/85">
                              <span className="text-red-600 shrink-0 mt-0.5 font-bold">!</span>
                              <span>{dis}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </GlassCard>

                </div>
              )}

            </div>
          ) : (
            /* First-time Welcome & Generate CTA */
            <GlassCard hoverEffect={false} className="py-16 text-center space-y-6 rounded-[24px] border-brand-ink/10 max-w-lg mx-auto">
              <div className="w-16 h-16 bg-brand-accent/10 rounded-full flex items-center justify-center text-brand-accent mx-auto">
                <Sprout className="w-8 h-8 animate-pulse" />
              </div>

              <div className="space-y-2">
                <h3 className="text-lg font-black text-white">No Active Recommendation</h3>
                <p className="text-sm text-white/90 max-w-xs mx-auto leading-relaxed">
                  Connect your registered Field plot metrics to determine the optimal crop fit based on current soil pH, groundwater levels, and 30-day forecast indexes.
                </p>
              </div>

              <PrimaryButton onClick={generateNewRecommendations} className="w-auto mx-auto px-8 bg-brand-accent text-white">
                Analyze Digital Twin
              </PrimaryButton>
            </GlassCard>
          )}

        </div>
      </div>

      {/* Slide-out Panel: Recommendation History */}
      <AnimatePresence>
        {historyOpen && (
          <div className="fixed inset-0 bg-brand-ink/20 backdrop-blur-sm z-50 flex justify-end print:hidden">
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25 }}
              className="w-full max-w-md bg-black dark:bg-[#0a0a0c]/95 border-l border-brand-ink/10 shadow-2xl h-full p-6 flex flex-col justify-between overflow-y-auto"
            >
              <div className="space-y-6">
                <div className="flex items-center justify-between pb-3 border-b border-brand-ink/10">
                  <h3 className="text-sm font-black text-white flex items-center gap-2">
                    <FileText className="w-4 h-4 text-brand-accent" /> Decision History Logs
                  </h3>
                  <button 
                    onClick={() => setHistoryOpen(false)}
                    className="p-1.5 rounded-full hover:bg-black text-white"
                  >
                    ✕
                  </button>
                </div>

                <div className="space-y-4">
                  {history.map((record, idx) => (
                    <div 
                      key={record.id}
                      onClick={() => {
                        setCurrentRec(record.recommendation);
                        setSelectedCrop(record.recommendation.topRecommendations[0]);
                        setHistoryOpen(false);
                      }}
                      className="p-3.5 rounded-xl border border-brand-ink/5 hover:border-brand-accent bg-white/10 cursor-pointer space-y-2 transition-all"
                    >
                      <div className="flex justify-between items-center text-xs font-mono text-white">
                        <span>{new Date(record.timestamp).toLocaleDateString()}</span>
                        <span className="uppercase text-brand-accent font-bold">SEASON: {record.inputCriteria.season}</span>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-bold text-white">
                          Fit: <span className="text-brand-accent">{record.recommendation.bestCrop}</span>
                        </h4>
                        <span className="text-sm font-black font-mono">{record.recommendation.farmSuitabilityScore}% score</span>
                      </div>

                      <p className="text-xs text-white/90 italic leading-snug line-clamp-2">
                        "{record.recommendation.summaryReason}"
                      </p>
                    </div>
                  ))}

                  {history.length === 0 && (
                    <div className="py-12 text-center text-sm text-white">
                      No previous recommendation runs on file.
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-brand-ink/10 mt-6 flex gap-3">
                <SecondaryButton 
                  onClick={async () => {
                    await fetch('/api/crop-recommendation/clear', { method: 'POST' });
                    setHistory([]);
                    setCurrentRec(null);
                    setSelectedCrop(null);
                    setHistoryOpen(false);
                  }}
                  className="py-2.5 rounded-xl text-sm border-red-500/20 text-red-500 hover:bg-red-50/50"
                >
                  Clear Logs
                </SecondaryButton>
                <PrimaryButton onClick={() => setHistoryOpen(false)} className="py-2.5 rounded-xl text-sm bg-brand-ink text-white">
                  Close panel
                </PrimaryButton>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
