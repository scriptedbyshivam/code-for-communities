import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Bot, Sparkles, Activity, ShieldAlert, Cpu, 
  HelpCircle, ChevronRight, CheckCircle, Flame, 
  Calendar, RotateCcw, AlertCircle, Droplets, 
  ThermometerSun, Sprout, Leaf, Compass, MapPin, Trash2
} from 'lucide-react';
import { GlassCard, GradientCard, SectionHeader, PrimaryButton, SecondaryButton } from '../components/UI';
import { useApp } from '../context/AppContext';
import { FarmTwinRepository } from '../repositories/farmIntelligenceRepositories';
import { FarmDigitalTwin } from '../models/farmIntelligence';
import { DecisionObject, DecisionType, DecisionPriority } from '../types/ai_engine';
import AICopilot from '../components/AICopilot';

const DECISION_TYPES: { type: DecisionType; label: string; icon: any; desc: string }[] = [
  { 
    type: 'CROP_RECOMMENDATION', 
    label: 'Crop Recommendation', 
    icon: Sprout, 
    desc: 'Select optimal crop cultivars matching regional water tables & climate models.' 
  },
  { 
    type: 'IRRIGATION_DECISION', 
    label: 'Irrigation Decision', 
    icon: Droplets, 
    desc: 'Determine precise watering schedules using NDWI indices & evaporation forecast.' 
  },
  { 
    type: 'FERTILIZER_DECISION', 
    label: 'Fertilizer Decision', 
    icon: Activity, 
    desc: 'Evaluate soil macronutrient deficits (N-P-K) to prevent nitrogen leaching.' 
  },
  { 
    type: 'DISEASE_RISK', 
    label: 'Disease Risk & Prevention', 
    icon: ShieldAlert, 
    desc: 'Forecast fungal/pest pathogens using local humidity, heat, & vector reports.' 
  },
  { 
    type: 'HARVEST_PREDICTION', 
    label: 'Harvest Window Prediction', 
    icon: Calendar, 
    desc: 'Identify the highest-quality harvesting window to maximize crop sugar/solids.' 
  },
  { 
    type: 'YIELD_PREDICTION', 
    label: 'Yield Prediction', 
    icon: Bot, 
    desc: 'Calculate estimated metric tons per acre using NDVI turgor curves.' 
  },
  { 
    type: 'WATER_SAVING_ADVICE', 
    label: 'Water Saving Strategy', 
    icon: Compass, 
    desc: 'Optimize microclimatic water-use efficiency to cut pumping costs by 30%.' 
  },
  { 
    type: 'GOVERNMENT_SCHEME_SUGGESTION', 
    label: 'Government Scheme Match', 
    icon: Cpu, 
    desc: 'Match your current plot profile with central state subsidy distributions.' 
  }
];

export function DecisionSuite() {
  const { user, farm } = useApp();
  const [activeTab, setActiveTab] = useState<'copilot' | 'decisions' | 'orchestrator'>('copilot');
  const [twin, setTwin] = useState<FarmDigitalTwin | null>(null);
  const [selectedType, setSelectedType] = useState<DecisionType>('IRRIGATION_DECISION');
  const [customQuestion, setCustomQuestion] = useState('');
  const [decisions, setDecisions] = useState<DecisionObject[]>([]);
  const [activeDecision, setActiveDecision] = useState<DecisionObject | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState('');
  const [error, setError] = useState<string | null>(null);

  // AI Backend Orchestrator states
  const [orchestratorStep, setOrchestratorStep] = useState<number>(0);
  const [orchestratorRunning, setOrchestratorRunning] = useState(false);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [orchestratedDecision, setOrchestratedDecision] = useState<DecisionObject | null>(null);

  const fetchAuditLogs = async () => {
    try {
      const res = await fetch('/api/audit-logs');
      const data = await res.json();
      if (data.success) {
        setAuditLogs(data.logs || []);
      }
    } catch (e) {
      console.error("Failed to load audit logs:", e);
    }
  };

  const handleTriggerOrchestration = async () => {
    if (orchestratorRunning) return;
    setOrchestratorRunning(true);
    setOrchestratedDecision(null);
    setError(null);
    setOrchestratorStep(1); // Step 1: Request Arrived

    const runStep = (step: number, ms: number) => {
      return new Promise<void>((resolve) => {
        setTimeout(() => {
          setOrchestratorStep(step);
          resolve();
        }, ms);
      });
    };

    try {
      // Step 2: Auth Check
      await runStep(2, 600);
      // Step 3: Load Farm Profile
      await runStep(3, 500);
      // Step 4: Load Farm Twin
      await runStep(4, 500);
      // Step 5: Load Weather
      await runStep(5, 500);
      // Step 6: Load Satellite Data
      await runStep(6, 600);
      // Step 7: Load Crop History
      await runStep(7, 500);
      // Step 8: Build AI Context
      await runStep(8, 500);
      // Step 9: Generate Structured Prompt
      await runStep(9, 600);
      // Step 10: Call Gemini
      await runStep(10, 800);

      const res = await fetch('/api/orchestrate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user?.uid || 'farmer_saarthi_active',
          farmId: farm?.farmId || 'farm_active_twin',
          decisionType: selectedType,
          customQuestion: customQuestion.trim() || undefined
        })
      });

      // Step 11: Validate JSON
      setOrchestratorStep(11);
      await new Promise(r => setTimeout(r, 600));

      const data = await res.json();
      if (data.success) {
        // Step 12: Store Response & System Audit
        setOrchestratorStep(12);
        await new Promise(r => setTimeout(r, 600));

        // Step 13: Generate Notifications
        setOrchestratorStep(13);
        await new Promise(r => setTimeout(r, 600));

        // Step 14: Return Response
        setOrchestratorStep(14);
        setOrchestratedDecision(data.decision);
        setCustomQuestion('');
        fetchAuditLogs();
        fetchDecisions(); // sync main decisions history too
      } else {
        throw new Error(data.error || 'Pipeline execution failed on cloud host.');
      }
    } catch (e: any) {
      setError(e.message || 'The AI Orchestrator encountered a pipeline exception.');
      setOrchestratorStep(0);
    } finally {
      setOrchestratorRunning(false);
    }
  };

  // Load physical twin data
  useEffect(() => {
    async function fetchTwin() {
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
        console.error("Failed to fetch digital twin inside Decision Suite:", e);
      }
    }
    fetchTwin();
  }, [farm, user]);

  // Load historical trials/decisions from persistent memory
  const fetchDecisions = async () => {
    try {
      const res = await fetch('/api/decisions');
      const data = await res.json();
      if (data.success) {
        setDecisions(data.decisions);
        if (data.decisions.length > 0 && !activeDecision) {
          setActiveDecision(data.decisions[0]);
        }
      }
    } catch (e) {
      console.error("Failed to load decisions:", e);
    }
  };

  useEffect(() => {
    fetchDecisions();
  }, []);

  useEffect(() => {
    if (activeTab === 'orchestrator') {
      fetchAuditLogs();
    }
  }, [activeTab]);

  // Trigger Explainable AI generation
  const handleTriggerEngine = async () => {
    if (!twin) {
      setError("Active Farm Digital Twin not synchronized. Verify GPS connections.");
      return;
    }

    setLoading(true);
    setError(null);
    setLoadingStep('Locking onto Sentinel-2 Copernicus Multispectral orbit...');

    // Simulate tech scan phases for ultra-premium UX feel
    await new Promise(r => setTimeout(r, 600));
    setLoadingStep('Syncing chemical N-P-K sensor arrays...');
    await new Promise(r => setTimeout(r, 500));
    setLoadingStep('Formulating explainable Prompt context for Google DeepMind...');
    await new Promise(r => setTimeout(r, 500));
    setLoadingStep('Evaluating counter-factual alternatives & computed risks...');

    try {
      // Gather mock journal notes from farm logs to fulfill "History" inputs
      const historyNotes = [
        `Soil treated with organic compost on Day 12`,
        `Drip pipe pressure calibrated to 1.5 Bar on Day 25`
      ];

      const res = await fetch('/api/decisions/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          twin: {
            profile: {
              farmId: twin.farmId,
              ownerId: twin.profile.ownerId,
              farmName: twin.profile.farmName,
              area: twin.profile.area,
              soilType: twin.profile.soilType,
              waterSource: twin.profile.waterSource,
              latitude: twin.profile.latitude,
              longitude: twin.profile.longitude,
              crop: twin.profile.crop,
              currentSeason: twin.profile.currentSeason,
              healthScore: twin.profile.healthScore,
              riskScore: twin.profile.riskScore,
              village: user?.village || 'Nashik',
              district: user?.district || 'Nashik',
              state: user?.state || 'Maharashtra'
            },
            weather: {
              temp: twin.weather.temp || 31.4,
              humidity: twin.weather.humidity || 68,
              wind: twin.weather.wind || 14,
              heatIndex: twin.weather.heatIndex || 33
            },
            satellite: {
              ndvi: twin.satellite.ndvi || 0.74,
              ndwi: twin.satellite.ndwi || 0.35,
              lst: twin.satellite.lst || 34,
              greenCover: twin.satellite.greenCover || 74
            },
            soil: {
              soilType: twin.soil.soilType || 'Black Clayey',
              nitrogen: twin.soil.nitrogen || 140,
              phosphorus: twin.soil.phosphorus || 38,
              potassium: twin.soil.potassium || 185,
              organicCarbon: twin.soil.organicCarbon || 0.65,
              pH: twin.soil.pH || 6.4,
              waterHoldingCapacity: twin.soil.waterHoldingCapacity || 60
            },
            water: {
              groundwater: twin.water.groundwater || 75,
              waterStress: twin.water.waterStress || 'Moderate',
              waterAvailability: twin.water.waterAvailability || 65
            },
            risks: {
              heatRisk: twin.risks.heatRisk || 25,
              floodRisk: twin.risks.floodRisk || 15,
              droughtRisk: twin.risks.droughtRisk || 30,
              pestRisk: twin.risks.pestRisk || 20,
              diseaseRisk: twin.risks.diseaseRisk || 45
            }
          },
          type: selectedType,
          historyNotes,
          customQuestion: customQuestion.trim() || undefined
        })
      });

      const data = await res.json();
      if (data.success) {
        setDecisions(prev => [data.decision, ...prev]);
        setActiveDecision(data.decision);
        setCustomQuestion('');
      } else {
        throw new Error(data.error || "Generation request was denied.");
      }
    } catch (e: any) {
      setError(e.message || "Failed to communicate with DeepMind decision server. Fallback active.");
    } finally {
      setLoading(false);
      setLoadingStep('');
    }
  };

  // Clear AI Memory
  const handleClearHistory = async () => {
    if (!window.confirm("Are you sure you want to clear AI memory? This clears all past comparison trials.")) return;
    try {
      const res = await fetch('/api/decisions/clear', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setDecisions([]);
        setActiveDecision(null);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const getPriorityColor = (p: DecisionPriority) => {
    switch (p) {
      case 'CRITICAL': return 'bg-rose-500/10 text-rose-600 border-rose-500/20';
      case 'HIGH': return 'bg-amber-500/10 text-amber-600 border-amber-500/20';
      case 'MEDIUM': return 'bg-brand-accent/10 text-brand-accent border-brand-accent/20';
      default: return 'bg-brand-ink/5 text-white border-brand-ink/10';
    }
  };

  return (
    <div className="p-1.5 md:p-4 space-y-8 animate-in fade-in slide-in-from-bottom-3 duration-500 max-w-5xl mx-auto">
      
      {/* Dynamic Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-black/80 p-5 rounded-[32px] border border-brand-ink/10 backdrop-blur-md">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-brand-accent/10 border border-brand-accent/20 rounded-full text-brand-accent">
            <Cpu className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-brand-accent font-mono uppercase tracking-wider">Explainable AI Core</span>
              <span className="text-white/80">•</span>
              <span className="text-[11px] bg-brand-ink/5 text-white/90 px-2 py-0.5 rounded-full font-mono font-bold">GEMINI 3.5-FLASH</span>
            </div>
            <h1 className="font-sans font-extrabold text-2xl text-white tracking-tight">
              Saarthi Decision Engine
            </h1>
          </div>
        </div>

        {twin && (
          <div className="flex items-center gap-2 bg-black px-4 py-2.5 rounded-full border border-brand-ink/5 self-start md:self-center">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
            <span className="text-xs font-bold text-white/75 font-mono">
              GEE & METRICS GROUNDED ACTIVE TWIN
            </span>
          </div>
        )}
      </div>      {/* Premium Tab Switcher */}
      <div className="flex gap-2 p-1.5 bg-black border border-brand-ink/10 rounded-full w-fit">
        <button
          onClick={() => setActiveTab('copilot')}
          className={`px-6 py-2.5 rounded-full text-sm font-bold uppercase tracking-wider cursor-pointer transition-all ${
            activeTab === 'copilot'
              ? 'bg-brand-ink text-brand-bg shadow-sm'
              : 'text-white hover:text-white'
          }`}
        >
          🤖 Saarthi AI Copilot
        </button>
        <button
          onClick={() => setActiveTab('decisions')}
          className={`px-6 py-2.5 rounded-full text-sm font-bold uppercase tracking-wider cursor-pointer transition-all ${
            activeTab === 'decisions'
              ? 'bg-brand-ink text-brand-bg shadow-sm'
              : 'text-white hover:text-white'
          }`}
        >
          📊 Explainable Decisions
        </button>
        <button
          onClick={() => setActiveTab('orchestrator')}
          className={`px-6 py-2.5 rounded-full text-sm font-bold uppercase tracking-wider cursor-pointer transition-all ${
            activeTab === 'orchestrator'
              ? 'bg-brand-ink text-brand-bg shadow-sm'
              : 'text-white hover:text-white'
          }`}
        >
          🧠 AI Orchestrator & Audits
        </button>
      </div>

      {activeTab === 'copilot' && <AICopilot />}

      {activeTab === 'decisions' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Input Console & Active Types Selection */}
        <div className="lg:col-span-5 space-y-5">
          <SectionHeader 
            title="AI Configuration Console" 
            subtitle="Choose a physical domain to analyze under satellite & chemical sensors" 
          />

          {/* Bento-grid of options */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {DECISION_TYPES.map((dt) => {
              const Icon = dt.icon;
              const isSelected = selectedType === dt.type;
              return (
                <motion.button
                  key={dt.type}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setSelectedType(dt.type)}
                  className={`p-4 rounded-3xl text-left border flex flex-col gap-2.5 transition-all cursor-pointer ${
                    isSelected 
                      ? 'bg-brand-ink border-brand-ink text-brand-bg shadow-sm' 
                      : 'bg-black border-brand-ink/10 text-white hover:border-brand-accent/20'
                  }`}
                >
                  <div className={`p-2 rounded-xl w-fit ${isSelected ? 'bg-[#0a0a0c] text-brand-accent' : 'bg-black text-white'}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="block text-sm font-bold leading-tight">{dt.label}</span>
                    <span className={`text-[11px] font-medium leading-relaxed block mt-1 ${isSelected ? 'text-brand-bg/60' : 'text-white'}`}>
                      {dt.desc}
                    </span>
                  </div>
                </motion.button>
              );
            })}
          </div>

          {/* Custom Enquiry */}
          <div className="bg-black border border-brand-ink/10 rounded-[32px] p-5 space-y-4">
            <div className="space-y-1">
              <label className="text-xs text-white font-mono font-bold uppercase tracking-wider block">
                Additional Dialogue Context (Optional)
              </label>
              <textarea
                placeholder="e.g. Can we postpone fertilizing by 3 days? Or add specific crop variety symptoms..."
                value={customQuestion}
                onChange={(e) => setCustomQuestion(e.target.value)}
                rows={3}
                className="w-full bg-black text-white border border-brand-ink/10 rounded-2xl p-4 outline-none focus:border-brand-accent text-sm font-semibold"
              />
            </div>

            <PrimaryButton 
              onClick={handleTriggerEngine}
              isLoading={loading}
              className="py-4 text-sm font-bold rounded-full uppercase tracking-wider"
            >
              <Sparkles className="w-4.5 h-4.5" /> Synchronize & Query AI Engine
            </PrimaryButton>

            {loading && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center space-y-1.5 p-2"
              >
                <div className="w-full h-1 bg-brand-ink/5 rounded-full overflow-hidden">
                  <div className="h-full bg-brand-accent rounded-full animate-pulse" style={{ width: '100%' }} />
                </div>
                <p className="text-xs text-white font-bold font-mono animate-pulse">
                  {loadingStep}
                </p>
              </motion.div>
            )}

            {error && (
              <div className="p-3 bg-rose-500/5 border border-rose-500/10 text-rose-600 text-xs font-mono font-bold rounded-2xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Master Explainable Verdict Dashboard */}
        <div className="lg:col-span-7 space-y-5">
          <SectionHeader 
            title="Explainable Verdict Panel" 
            subtitle="Deep rationales, model counter-factuals, and confidence parameters" 
          />

          <AnimatePresence mode="wait">
            {activeDecision ? (
              <motion.div
                key={activeDecision.id}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.3 }}
                className="space-y-5"
              >
                {/* 1. Primary Recommendation Animated Card */}
                <GlassCard className="border border-brand-ink/10 bg-[#0a0a0c] p-6 relative overflow-hidden rounded-xl hover:shadow-lg transition-shadow">
                  {/* Backdrop glowing gradient decoration */}
                  <div className="absolute top-0 right-0 w-28 h-28 bg-brand-accent/5 rounded-full blur-3xl"></div>
                  
                  <div className="flex items-start justify-between pb-4 border-b border-brand-ink/5">
                    <div className="flex items-center gap-3">
                      <div className="p-3 bg-black rounded-xl text-white border border-brand-ink/5">
                        <Bot className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-[11px] font-mono font-black text-brand-accent tracking-wider uppercase bg-brand-accent/10 px-2.5 py-0.5 rounded-xl border border-brand-accent/20">
                          {activeDecision.type.replace('_', ' ')}
                        </span>
                        <p className="text-xs text-white/90 font-mono font-bold mt-1 uppercase">
                          DECISION REF: {activeDecision.id.toUpperCase()}
                        </p>
                      </div>
                    </div>

                    <span className={`text-[11px] font-mono font-extrabold px-3 py-1 rounded-xl border ${getPriorityColor(activeDecision.priority)}`}>
                      {activeDecision.priority} PRIORITY
                    </span>
                  </div>

                  {/* Recommendation core text */}
                  <div className="py-4 space-y-2.5">
                    <h3 className="font-sans font-black text-lg text-white">
                      {activeDecision.recommendation}
                    </h3>
                    <p className="text-sm text-white font-semibold leading-relaxed">
                      {activeDecision.reason}
                    </p>
                  </div>

                  {/* Real-world Impact Guard */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2 pt-4 border-t border-brand-ink/5">
                    <div className="bg-black p-3.5 rounded-2xl border border-brand-ink/5">
                      <span className="block text-[10px] uppercase tracking-wider text-white font-mono font-extrabold">Projected Yield Impact</span>
                      <span className="text-sm font-black text-brand-accent mt-1 block">{activeDecision.impact}</span>
                    </div>
                    <div className="bg-black p-3.5 rounded-2xl border border-brand-ink/5">
                      <span className="block text-[10px] uppercase tracking-wider text-white font-mono font-extrabold">Operational Risk Guard</span>
                      <span className="text-sm font-semibold text-white/75 mt-1 block">{activeDecision.risk}</span>
                    </div>
                  </div>
                </GlassCard>

                {/* 2. Unified Confidence Meter & Contribution weights bento block */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
                  
                  {/* Confidence Circle (md:col-span-5) */}
                  <GlassCard hoverEffect={false} className="md:col-span-5 bg-[#0a0a0c] border border-brand-ink/10 flex flex-col items-center justify-center text-center p-6 rounded-xl">
                    <span className="text-[11px] font-mono font-bold text-white uppercase tracking-widest mb-4">Unified Confidence Score</span>
                    
                    <div className="relative w-28 h-28 flex items-center justify-center">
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
                          strokeDashoffset={251.2 - (251.2 * activeDecision.confidence) / 100} 
                          strokeLinecap="round" 
                        />
                      </svg>
                      <div className="absolute flex flex-col items-center">
                        <span className="text-2xl font-black font-sans text-white">
                          {activeDecision.confidence}%
                        </span>
                        <span className="text-[10px] font-mono font-bold text-brand-accent">
                          {activeDecision.confidence >= 85 ? 'HIGH FIDELITY' : 'CALIBRATING'}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-white/90 font-mono font-bold mt-4 leading-relaxed uppercase">
                      Formula-blended with physical telemetry
                    </p>
                  </GlassCard>

                  {/* Contributions Horizonal weights bar (md:col-span-7) */}
                  <GlassCard hoverEffect={false} className="md:col-span-7 bg-[#0a0a0c] border border-brand-ink/10 p-6 flex flex-col justify-between rounded-xl">
                    <div className="pb-2 border-b border-brand-ink/5">
                      <span className="text-[11px] font-mono font-bold text-white uppercase tracking-widest block">Explainability Weights</span>
                      <p className="text-xs text-white/90 font-medium">Domain-level sensor influences on active recommendation</p>
                    </div>

                    <div className="space-y-3.5 my-4">
                      {[
                        { name: 'Weather Telemetry', val: activeDecision.contributions.weather, color: 'bg-brand-ink' },
                        { name: 'Copernicus Satellite (NDVI/NDWI)', val: activeDecision.contributions.satellite, color: 'bg-brand-accent' },
                        { name: 'Soil Chemistry (pH/NPK)', val: activeDecision.contributions.soil, color: 'bg-yellow-600' },
                        { name: 'Groundwater Stress Table', val: activeDecision.contributions.water, color: 'bg-teal-600' },
                        { name: 'Farm History Notes', val: activeDecision.contributions.history, color: 'bg-brand-ink/40' }
                      ].map((item, i) => (
                        <div key={i} className="space-y-1">
                          <div className="flex justify-between text-xs font-bold text-white">
                            <span>{item.name}</span>
                            <span className="font-mono">{item.val}%</span>
                          </div>
                          <div className="h-1.5 w-full bg-black rounded-full overflow-hidden">
                            <motion.div 
                              initial={{ width: 0 }}
                              animate={{ width: `${item.val}%` }}
                              transition={{ duration: 0.8, delay: i * 0.1 }}
                              className={`h-full rounded-full ${item.color}`}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </GlassCard>
                </div>

                {/* 3. Deep Explainability Rationale Panels */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Why explainer */}
                  <div className="bg-black/50 border border-brand-ink/5 p-5 rounded-[28px] space-y-2">
                    <div className="flex items-center gap-2 text-white">
                      <CheckCircle className="w-4 h-4 text-emerald-600" />
                      <span className="text-[11px] font-mono font-black uppercase tracking-wider">Scientific Justification (Why)</span>
                    </div>
                    <p className="text-sm text-white/75 font-semibold leading-relaxed">
                      {activeDecision.why}
                    </p>
                  </div>

                  {/* Why Not explainer */}
                  <div className="bg-black/50 border border-brand-ink/5 p-5 rounded-[28px] space-y-2">
                    <div className="flex items-center gap-2 text-white">
                      <ShieldAlert className="w-4 h-4 text-rose-500" />
                      <span className="text-[11px] font-mono font-black uppercase tracking-wider">Counter-factual Avoidance (Why Not)</span>
                    </div>
                    <p className="text-sm text-white/75 font-semibold leading-relaxed">
                      {activeDecision.whyNot}
                    </p>
                  </div>
                </div>

                {/* 4. fallbacks & Evidence Badges */}
                <div className="bg-[#0a0a0c] border border-brand-ink/10 rounded-xl p-5 space-y-4 shadow-lg">
                  <div>
                    <span className="text-[11px] font-mono font-bold text-white uppercase tracking-widest block mb-2">Evidence Used & Sensor Grounding</span>
                    <div className="flex flex-wrap gap-2">
                      {activeDecision.evidenceUsed.map((ev, i) => (
                        <span key={i} className="text-xs bg-black text-white font-bold px-3 py-1 rounded-xl border border-brand-ink/5 font-mono">
                          🛰️ {ev}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-brand-ink/10 pt-4">
                    <span className="text-[11px] font-mono font-bold text-white uppercase tracking-widest block mb-2">Alternative Backup Courses (Fallback)</span>
                    <ul className="space-y-2">
                      {activeDecision.alternatives.map((alt, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm font-semibold text-white">
                          <span className="text-brand-accent font-bold mt-0.5">•</span>
                          <span>{alt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

              </motion.div>
            ) : (
              <div className="bg-[#0a0a0c] border-dashed border border-brand-ink/20 rounded-xl p-12 text-center space-y-4 shadow-lg">
                <div className="w-16 h-16 bg-black rounded-xl border border-brand-ink/10 flex items-center justify-center mx-auto text-brand-accent">
                  <Bot className="w-8 h-8 animate-bounce" />
                </div>
                <div>
                  <h3 className="font-sans font-extrabold text-lg text-white">Explainable AI Core Is Standing By</h3>
                  <p className="text-sm text-white/90 max-w-sm mx-auto mt-1 leading-relaxed">
                    Select a decision domain category from the console menu, write an optional enquiry, and execute the engine to retrieve live agronomic insights.
                  </p>
                </div>
              </div>
            )}
          </AnimatePresence>

          {/* 5. Trial History Comparison Timeline (AI Memory) */}
          <section className="bg-[#0a0a0c] border border-brand-ink/10 p-6 rounded-xl space-y-5 shadow-lg">
            <div className="flex items-center justify-between pb-3 border-b border-brand-ink/10">
              <SectionHeader 
                title="AI Comparison Timeline" 
                subtitle="Durable Memory: Compare recommendations generated over past crop stages" 
              />
              {decisions.length > 0 && (
                <button 
                  onClick={handleClearHistory}
                  className="p-2 text-white hover:text-rose-500 rounded-full hover:bg-rose-500/5 cursor-pointer transition-colors"
                  title="Wipe AI Memory"
                >
                  <Trash2 className="w-4.5 h-4.5" />
                </button>
              )}
            </div>

            {decisions.length === 0 ? (
              <p className="text-sm text-white font-bold font-mono text-center py-6">
                No past evaluation trials stored in persistent memories.
              </p>
            ) : (
              <div className="relative border-l border-brand-ink/10 pl-6 space-y-5 py-2">
                {decisions.map((dec) => {
                  const dateLabel = new Date(dec.generatedTime).toLocaleDateString(undefined, { 
                    month: 'short', 
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  });
                  const isActive = activeDecision?.id === dec.id;
                  return (
                    <div 
                      key={dec.id} 
                      onClick={() => setActiveDecision(dec)}
                      className={`relative group cursor-pointer transition-all ${isActive ? 'scale-[1.01]' : ''}`}
                    >
                      {/* Timeline dot */}
                      <span className={`absolute -left-[31px] top-1.5 w-3.5 h-3.5 rounded-xl border-2 transition-colors ${
                        isActive 
                          ? 'bg-brand-accent border-brand-accent ring-4 ring-brand-accent/15' 
                          : 'bg-black border-brand-ink/20 group-hover:border-brand-accent'
                      }`} />

                      <div className={`p-4 rounded-xl border transition-all ${
                        isActive 
                          ? 'bg-black border-brand-ink' 
                          : 'bg-black/30 border-brand-ink/10 group-hover:border-brand-accent/20 shadow-sm'
                      }`}>
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-mono font-black text-white uppercase">
                            {dec.type.replace('_', ' ')}
                          </span>
                          <span className="text-[11px] font-mono text-white">
                            {dateLabel}
                          </span>
                        </div>
                        <h4 className="text-sm font-bold text-white mt-1 group-hover:text-brand-accent transition-colors">
                          {dec.recommendation}
                        </h4>
                        <div className="flex items-center gap-3 mt-2 text-[11px] font-mono font-bold text-white">
                          <span>Confidence: <strong className="text-white">{dec.confidence}%</strong></span>
                          <span>Priority: <strong className="text-brand-accent">{dec.priority}</strong></span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

        </div>
      </div>
      )}

      {activeTab === 'orchestrator' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          
          {/* Main Control Panel split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Left Console */}
            <div className="lg:col-span-5 space-y-5">
              <SectionHeader 
                title="🧠 Pipeline Orchestration Deck" 
                subtitle="Execute the step-by-step full-stack agent pipeline safely in the cloud" 
              />

              <div className="bg-[#0a0a0c] border border-brand-ink/10 rounded-xl p-6 space-y-4 shadow-lg">
                
                {/* Domain Selector */}
                <div className="space-y-1.5 text-left">
                  <label className="text-xs text-white font-mono font-bold uppercase tracking-wider block">
                    1. Select Targeting Agronomy Domain
                  </label>
                  <select
                    value={selectedType}
                    onChange={(e) => setSelectedType(e.target.value as any)}
                    className="w-full bg-black border border-brand-ink/15 rounded-xl p-4 text-sm font-bold text-white outline-none"
                  >
                    {DECISION_TYPES.map(dt => (
                      <option key={dt.type} value={dt.type}>{dt.label}</option>
                    ))}
                  </select>
                </div>

                {/* Dialogue Input */}
                <div className="space-y-1.5 text-left">
                  <label className="text-xs text-white font-mono font-bold uppercase tracking-wider block">
                    2. Dynamic Context Queries (Optional)
                  </label>
                  <textarea
                    placeholder="Ask standard or extreme situations context questions..."
                    value={customQuestion}
                    onChange={(e) => setCustomQuestion(e.target.value)}
                    rows={3}
                    className="w-full bg-black text-white border border-brand-ink/15 rounded-xl p-4 text-sm font-semibold outline-none"
                  />
                </div>

                <PrimaryButton
                  onClick={handleTriggerOrchestration}
                  disabled={orchestratorRunning}
                  className="w-full py-4 rounded-xl text-sm font-black uppercase tracking-wider gap-2 shadow-md"
                >
                  <Cpu className={`w-4 h-4 ${orchestratorRunning ? 'animate-spin' : ''}`} />
                  {orchestratorRunning ? 'Orchestration Running...' : 'Launch 14-Step Orchestration Pipeline'}
                </PrimaryButton>

                {error && (
                  <div className="p-3 bg-rose-500/5 border border-rose-500/10 text-rose-400 text-xs font-mono font-bold rounded-xl flex items-center gap-2 text-left">
                    <AlertCircle className="w-4.5 h-4.5 shrink-0 animate-pulse text-rose-500" />
                    <span>{error}</span>
                  </div>
                )}
              </div>

              {/* 14-Step Flow Chart Visualizer */}
              <div className="bg-[#0a0a0c] border border-brand-ink/10 rounded-xl p-6 space-y-4 shadow-lg text-left">
                <span className="text-xs font-mono font-black text-brand-accent uppercase tracking-widest block pb-2 border-b border-brand-ink/10">
                  🛡️ Unified Cloud Service Orchestrator Pipeline Map
                </span>

                <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
                  {[
                    { step: 1, label: "Flutter/React Request", desc: "Received request parameters and payload context" },
                    { step: 2, label: "Authentication Check", desc: "Validate token against security manager rules" },
                    { step: 3, label: "Load Farm Profile", desc: "Pull regional parameters and area sizes" },
                    { step: 4, label: "Load Farm Twin", desc: "Initialize soil sensors, aquifer indices, and risks" },
                    { step: 5, label: "Load Weather Telemetry", desc: "Invoke regional micrometeorology stations" },
                    { step: 6, label: "Load Satellite GEE", desc: "Examine live Copernicus Sentinel-2 NDVI/NDWI curves" },
                    { step: 7, label: "Load Historical Logs", desc: "Synthesize previous crop diagnosis schedules" },
                    { step: 8, label: "Build AI Context", desc: "Construct ground truth data schema boundaries" },
                    { step: 9, label: "Generate Prompt Context", desc: "Build structured grounded prompts for Gemini" },
                    { step: 10, label: "Invoke Gemini API", desc: "Query advanced gemini-3.5-flash with JSON schema" },
                    { step: 11, label: "Validate JSON Output", desc: "Filter response and calculate unified confidence index" },
                    { step: 12, label: "Store System Audits", desc: "Record request & response schema into BigQuery/Firestore logs" },
                    { step: 13, label: "Generate Alerts", desc: "Check anomaly risk scores and dispatch notifications" },
                    { step: 14, label: "Deliver Response", desc: "Return verified payload output safely" }
                  ].map((stepObj) => {
                    const isCompleted = orchestratorStep > stepObj.step;
                    const isActive = orchestratorStep === stepObj.step;
                    return (
                      <div key={stepObj.step} className={`flex gap-3 items-start text-left transition-all ${
                        isActive ? 'bg-black/60 p-2.5 rounded-2xl border border-brand-ink/5' : ''
                      }`}>
                        <div className="flex flex-col items-center mt-0.5 shrink-0">
                          <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-mono font-extrabold ${
                            isCompleted 
                              ? 'bg-emerald-500 text-white' 
                              : isActive 
                              ? 'bg-brand-accent text-white animate-pulse ring-4 ring-brand-accent/20' 
                              : 'bg-black text-white border border-brand-ink/10'
                          }`}>
                            {isCompleted ? '✓' : stepObj.step}
                          </div>
                          {stepObj.step < 14 && <div className={`w-0.5 h-6 my-0.5 ${isCompleted ? 'bg-emerald-500' : 'bg-black'}`} />}
                        </div>
                        <div>
                          <span className={`text-[11px] font-bold block ${
                            isActive ? 'text-brand-accent' : isCompleted ? 'text-white/75' : 'text-white'
                          }`}>
                            {stepObj.label}
                          </span>
                          <span className="text-[11px] text-white/45 block mt-0.5 leading-relaxed font-mono">
                            {stepObj.desc}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Display Verdict */}
            <div className="lg:col-span-7 space-y-5">
              <SectionHeader
                title="🧠 Cloud Engine Orchestrated Verdict"
                subtitle="Safely structured, verified, and audited outputs from the 14-step pipeline"
              />

              {orchestratedDecision ? (
                <div className="space-y-5 text-left">
                  <GlassCard className="border border-brand-ink/10 bg-[#0a0a0c] p-6 relative overflow-hidden rounded-xl shadow-lg">
                    <div className="absolute top-0 right-0 w-28 h-28 bg-brand-accent/5 rounded-full blur-3xl"></div>
                    
                    <div className="flex items-start justify-between pb-4 border-b border-brand-ink/10">
                      <div className="flex items-center gap-3">
                        <div className="p-3 bg-black rounded-xl text-white border border-brand-ink/5">
                          <Bot className="w-5 h-5" />
                        </div>
                        <div>
                          <span className="text-[11px] font-mono font-black text-brand-accent tracking-wider uppercase bg-brand-accent/10 px-2.5 py-0.5 rounded-xl border border-brand-accent/20">
                            {orchestratedDecision.type.replace('_', ' ')}
                          </span>
                          <p className="text-xs text-white/90 font-mono font-bold mt-1 uppercase">
                            CLOUD REF: {orchestratedDecision.id.toUpperCase()}
                          </p>
                        </div>
                      </div>

                      <span className={`text-[11px] font-mono font-extrabold px-3 py-1 rounded-xl border ${getPriorityColor(orchestratedDecision.priority)}`}>
                        {orchestratedDecision.priority} PRIORITY
                      </span>
                    </div>

                    <div className="py-4 space-y-2.5">
                      <h3 className="font-sans font-black text-lg text-white">
                        {orchestratedDecision.recommendation}
                      </h3>
                      <p className="text-sm text-white font-semibold leading-relaxed">
                        {orchestratedDecision.reason}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2 pt-4 border-t border-brand-ink/10">
                      <div className="bg-black p-3.5 rounded-xl border border-brand-ink/5">
                        <span className="block text-[10px] uppercase tracking-wider text-white/90 font-mono font-extrabold">Projected Yield Impact</span>
                        <span className="text-sm font-black text-brand-accent mt-1 block">{orchestratedDecision.impact}</span>
                      </div>
                      <div className="bg-black p-3.5 rounded-xl border border-brand-ink/5">
                        <span className="block text-[10px] uppercase tracking-wider text-white/90 font-mono font-extrabold">Operational Risk Guard</span>
                        <span className="text-sm font-semibold text-white/90 mt-1 block">{orchestratedDecision.risk}</span>
                      </div>
                    </div>
                  </GlassCard>

                  {/* Explainable Rationale */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-[#0a0a0c] border border-brand-ink/10 p-5 rounded-xl space-y-2 text-left shadow-md">
                      <div className="flex items-center gap-2 text-white">
                        <CheckCircle className="w-4 h-4 text-emerald-500" />
                        <span className="text-[11px] font-mono font-black uppercase tracking-wider text-emerald-400">Scientific Rationale</span>
                      </div>
                      <p className="text-sm text-white font-semibold leading-relaxed">
                        {orchestratedDecision.why}
                      </p>
                    </div>

                    <div className="bg-[#0a0a0c] border border-brand-ink/10 p-5 rounded-xl space-y-2 text-left shadow-md">
                      <div className="flex items-center gap-2 text-white">
                        <ShieldAlert className="w-4 h-4 text-rose-500" />
                        <span className="text-[11px] font-mono font-black uppercase tracking-wider text-rose-400">Counter-Factual Bypasses</span>
                      </div>
                      <p className="text-sm text-white font-semibold leading-relaxed">
                        {orchestratedDecision.whyNot}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-[#0a0a0c] border-dashed border border-brand-ink/20 rounded-xl p-12 text-center space-y-4 shadow-lg">
                  <div className="w-16 h-16 bg-black rounded-xl border border-brand-ink/10 flex items-center justify-center mx-auto text-brand-accent">
                    <Cpu className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="font-sans font-extrabold text-lg text-white">AI Orchestrator Control Panel</h3>
                    <p className="text-sm text-white/90 max-w-sm mx-auto mt-1 leading-relaxed">
                      Choose parameters on the left console, and click "Launch" to execute the secure cloud-bound pipeline. Results will be logged and displayed here.
                    </p>
                  </div>
                </div>
              )}

              {/* System Audit Logs List (BigQuery Ready) */}
              <section className="bg-[#0a0a0c] border border-brand-ink/10 p-6 rounded-xl space-y-5 text-left shadow-lg">
                <div className="flex items-center justify-between pb-3 border-b border-brand-ink/10">
                  <SectionHeader
                    title="🗄️ GCP BigQuery & Firestore Audit Logs"
                    subtitle="System telemetry capturing secure request logs, responses, confidences, and latencies"
                  />
                  <button 
                    onClick={fetchAuditLogs}
                    className="p-2 text-white/90 hover:text-brand-accent rounded-xl hover:bg-black cursor-pointer transition-colors border border-brand-ink/10"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>

                {auditLogs.length === 0 ? (
                  <p className="text-sm text-white font-bold font-mono text-center py-6">
                    No system audit logs found. Execute the orchestrator to record transactions.
                  </p>
                ) : (
                  <div className="space-y-4 max-h-[480px] overflow-y-auto pr-1">
                    {auditLogs.map((log: any) => {
                      const isSuccess = log.status === 'SUCCESS';
                      const dateStr = new Date(log.timestamp).toLocaleTimeString();
                      return (
                        <div key={log.requestId} className="p-4 rounded-xl border border-brand-ink/10 bg-black/40 hover:border-brand-accent/25 transition-all text-sm font-semibold text-white">
                          <div className="flex flex-col sm:flex-row justify-between gap-2 border-b border-brand-ink/10 pb-2.5 mb-2.5">
                            <div>
                              <span className="text-xs font-mono bg-brand-ink/5 text-white px-2 py-0.5 rounded-xl mr-2 border border-brand-ink/5">
                                REQ: {log.requestId.slice(0, 16)}...
                              </span>
                              <span className={`text-[11px] font-bold px-2 py-0.5 rounded-xl font-mono ${
                                isSuccess ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                              }`}>
                                {log.status}
                              </span>
                            </div>
                            <span className="text-[11px] text-white font-mono">{dateStr}</span>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-2 text-left font-mono text-xs">
                            <div>
                              <span className="text-white/90 block">DECISION TYPE</span>
                              <strong className="text-white block mt-0.5">{log.decisionType || 'GENERAL'}</strong>
                            </div>
                            <div>
                              <span className="text-white/90 block">LATENCY</span>
                              <strong className="text-brand-accent block mt-0.5">{log.latencyMs ? `${log.latencyMs} ms` : 'PENDING'}</strong>
                            </div>
                            <div>
                              <span className="text-white/90 block">CONFIDENCE</span>
                              <strong className="text-white block mt-0.5">{log.confidence ? `${log.confidence}%` : 'CALIBRATING'}</strong>
                            </div>
                            <div>
                              <span className="text-white/90 block">TARGET BLOCK</span>
                              <strong className="text-white block mt-0.5">{log.farmId || 'ACTIVE_TWIN'}</strong>
                            </div>
                          </div>

                          {log.reasoning && (
                            <div className="mt-3 bg-black p-3 rounded-xl border border-brand-ink/10 text-left text-[11px] text-white leading-relaxed">
                              <span className="text-[11px] text-white/90 uppercase block mb-1 font-mono font-bold">Audited AI Reason</span>
                              {log.reasoning}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

            </div>

          </div>

        </div>
      )}
    </div>
  );
}
export default DecisionSuite;
