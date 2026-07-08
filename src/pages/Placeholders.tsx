import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { SectionHeader, GlassCard, GradientCard, PrimaryButton, SecondaryButton } from '../components/UI';
import { 
  Sprout, ScanLine, Bot, Bell, Trash2, Plus, Search, Mic, MicOff, 
  Send, Volume2, VolumeX, Play, Pause, TrendingUp, Droplets, 
  Thermometer, Compass, FileText, Check, CheckCircle, AlertTriangle, 
  ArrowRight, Clock, Activity, Info, X, Camera, Upload, ArrowLeft,
  ChevronRight, Sparkles, Filter, Leaf, ShieldAlert, CheckCircle2, RefreshCw
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useNavigate } from 'react-router-dom';

// ==========================================
// 1. FARM COMPONENT (MY PLOT INTELLIGENCE)
// ==========================================

interface FarmLog {
  id: string;
  date: string;
  activity: string;
  crop: string;
  notes: string;
  severity: 'low' | 'medium' | 'high';
}

const DEFAULT_LOGS: FarmLog[] = [
  { id: '1', date: '2026-07-02', activity: 'Soil Amendment', crop: 'Tomato', notes: 'Applied organic vermicompost & Trichoderma bio-fungicide to bed root zones.', severity: 'low' },
  { id: '2', date: '2026-06-29', activity: 'Irrigation', crop: 'Tomato', notes: 'Ran micro-drip system for 150 minutes. Soil moisture reached optimal 75%.', severity: 'low' },
  { id: '3', date: '2026-06-25', activity: 'Pest Spray', crop: 'Tomato', notes: 'Sprayed diluted 5% Neem oil to combat whitefly infestation on Plot B corners.', severity: 'medium' },
];

export function Farm() {
  const { farm } = useApp();
  const navigate = useNavigate();
  const [logs, setLogs] = useState<FarmLog[]>(() => {
    const saved = localStorage.getItem('farm_logs');
    return saved ? JSON.parse(saved) : DEFAULT_LOGS;
  });

  // Log Form State
  const [showLogForm, setShowLogForm] = useState(false);
  const [newLog, setNewLog] = useState({
    activity: '',
    crop: farm?.crop || 'Tomato',
    notes: '',
    severity: 'low' as 'low' | 'medium' | 'high'
  });

  // Crop Cycle Slider State
  const [cropDay, setCropDay] = useState(38); // Day 38 of growth

  useEffect(() => {
    localStorage.setItem('farm_logs', JSON.stringify(logs));
  }, [logs]);

  // Handle Log Creation
  const handleAddLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLog.activity || !newLog.notes) return;
    
    const log: FarmLog = {
      id: 'log_' + Date.now(),
      date: new Date().toISOString().split('T')[0],
      activity: newLog.activity,
      crop: newLog.crop,
      notes: newLog.notes,
      severity: newLog.severity
    };

    setLogs([log, ...logs]);
    setNewLog({ activity: '', crop: farm?.crop || 'Tomato', notes: '', severity: 'low' });
    setShowLogForm(false);
  };

  const handleDeleteLog = (id: string) => {
    setLogs(logs.filter(l => l.id !== id));
  };

  // Crop Cycle Stages
  const stages = [
    { name: 'Sowing', days: '0 - 10', desc: 'Seed emergence and root anchoring.' },
    { name: 'Vegetative', days: '11 - 45', desc: 'Foliage growth and canopy expansion.' },
    { name: 'Flowering', days: '46 - 75', desc: 'Blossom sets and pollination window.' },
    { name: 'Harvesting', days: '76 - 100', desc: 'Fruit ripening and harvesting.' },
  ];

  // Find Active Stage
  const getActiveStageIdx = (day: number) => {
    if (day <= 10) return 0;
    if (day <= 45) return 1;
    if (day <= 75) return 2;
    return 3;
  };

  const activeStageIdx = getActiveStageIdx(cropDay);
  const activeStage = stages[activeStageIdx];

  // Pre-configured recommendations based on growth day
  const getCareTips = (day: number) => {
    if (day <= 10) return [
      'Maintain surface soil dampness; do not let seedbed crust.',
      'Protect sprouting trays from direct torrential rain.',
      'Check for initial damping-off root rot anomalies.'
    ];
    if (day <= 45) return [
      'Apply nitrogen-rich organic compost (or urea) for canopy development.',
      'Activate drip schedule to 120 minutes every alternate morning.',
      'Check lower stems for early signs of leaf blight spores.'
    ];
    if (day <= 75) return [
      'Incorporate potash/phosphorus-rich meals to bolster blossom strength.',
      'Reduce top-down sprinkler irrigation; switch entirely to ground-drip to protect pollen.',
      'Erect supports/trellises for heavy foliage loads.'
    ];
    return [
      'Gradually decrease watering frequency to heighten tomato sugars.',
      'Harvest mature tomatoes individually when reached 85% pink/red blush.',
      'Prepare field beds for upcoming crop rotation cycle.'
    ];
  };

  const activeCareTips = getCareTips(cropDay);

  return (
    <div className="p-1.5 md:p-4 space-y-6 animate-in fade-in slide-in-from-bottom-3 duration-500 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-sans font-extrabold text-3xl text-brand-ink tracking-tight">
            My Plot Intelligence
          </h1>
          <p className="text-sm text-white/70 font-medium">
            Real-time soil metrics, growth timelines, and structural logs
          </p>
        </div>
        
        <PrimaryButton 
          onClick={() => navigate('/complete-profile')}
          className="md:w-auto py-3 px-6 text-xs rounded-full"
        >
          <Compass className="w-4 h-4 mr-1.5" /> Reconfigure Plot GPS
        </PrimaryButton>
      </div>

      {/* Plot Metadata Card */}
      {farm ? (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Luxury Dark Bento Block */}
          <div className="md:col-span-8 bg-brand-ink rounded-[32px] p-6 text-brand-bg flex flex-col justify-between relative overflow-hidden border border-brand-ink/10 min-h-[220px]">
            <div className="absolute top-0 right-0 w-32 h-32 bg-brand-accent/10 rounded-full blur-3xl"></div>
            
            <div className="space-y-4 relative z-10">
              <div className="flex items-center justify-between">
                <span className="text-[10px] bg-brand-bg/10 text-brand-bg border border-brand-bg/15 px-3.5 py-1 rounded-full font-mono font-bold tracking-widest uppercase">
                  Active Plot
                </span>
                <span className="text-[10px] font-mono font-bold text-brand-accent">GPS MATCHED • ID: {farm.farmId.slice(5, 12).toUpperCase()}</span>
              </div>
              <div>
                <h3 className="font-sans font-black text-3xl text-brand-bg tracking-tight">{farm.farmName}</h3>
                <p className="text-brand-bg/70 text-sm mt-1">
                  Cultivating <strong className="text-brand-accent font-extrabold">{farm.crop}</strong> across {farm.farmArea} Acres
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-8 pt-4 border-t border-brand-bg/10 text-brand-bg relative z-10">
              <div>
                <span className="block text-[9px] text-brand-bg/40 font-mono font-bold uppercase tracking-wider">Soil Type</span>
                <span className="text-xs font-bold">{farm.soilType}</span>
              </div>
              <div>
                <span className="block text-[9px] text-brand-bg/40 font-mono font-bold uppercase tracking-wider">Irrigation</span>
                <span className="text-xs font-bold">{farm.irrigationMethod} Drip</span>
              </div>
              <div>
                <span className="block text-[9px] text-brand-bg/40 font-mono font-bold uppercase tracking-wider">Water Source</span>
                <span className="text-xs font-bold truncate">{farm.waterSource.split(' ')[0]}</span>
              </div>
              <div>
                <span className="block text-[9px] text-brand-bg/40 font-mono font-bold uppercase tracking-wider">Water Depth</span>
                <span className="text-xs font-bold">{farm.groundwaterDepth || '120m'}</span>
              </div>
            </div>
          </div>

          {/* Real-time Soil Chemical Matrix */}
          <GlassCard className="md:col-span-4 flex flex-col justify-between p-6 border border-brand-ink/10 rounded-[32px] bg-black">
            <div className="pb-3 border-b border-brand-ink/5">
              <h4 className="font-sans font-bold text-brand-ink text-sm flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-brand-accent" /> Bio-Chemical Index
              </h4>
              <p className="text-[10px] text-white/70 font-medium">Nutrients analyzed from localized state data</p>
            </div>

            <div className="space-y-3.5 my-4">
              {[
                { name: 'Nitrogen (N)', val: '84 ppm', desc: 'Optimal', isWarning: false, barWidth: '80%' },
                { name: 'Phosphorus (P)', val: '42 ppm', desc: 'Good', isWarning: false, barWidth: '60%' },
                { name: 'Potassium (K)', val: '185 ppm', desc: 'Slightly Low', isWarning: true, barWidth: '40%' },
                { name: 'Soil pH', val: '6.4 pH', desc: 'Optimal Acidic', isWarning: false, barWidth: '92%' },
              ].map((chem, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-white/70 font-semibold">{chem.name}</span>
                    <span className="text-white/70 font-mono text-[10px] font-bold">
                      {chem.val} • <span className={chem.isWarning ? 'text-brand-accent' : 'text-brand-ink'}>{chem.desc}</span>
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-brand-bg rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full ${chem.isWarning ? 'bg-brand-accent' : 'bg-brand-ink'}`}
                      style={{ width: chem.barWidth }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-brand-accent/5 border border-brand-accent/15 p-2.5 rounded-2xl text-[10px] font-mono font-bold text-brand-accent text-center uppercase tracking-wider">
              SOIL HEALTH: EXCELLENT (92/100)
            </div>
          </GlassCard>
        </div>
      ) : (
        <GlassCard className="text-center p-8 space-y-4 border border-brand-ink/10 rounded-[32px] bg-black">
          <Sprout className="w-12 h-12 text-white/70 mx-auto" />
          <h3 className="font-sans font-bold text-lg text-brand-ink">No Farm Profile Configured</h3>
          <p className="text-xs text-white/70">Please complete the agronomic profile step to register coordinates.</p>
          <PrimaryButton onClick={() => navigate('/complete-profile')} className="max-w-xs mx-auto py-3 px-6 rounded-full">
            Configure Profile
          </PrimaryButton>
        </GlassCard>
      )}

      {/* Interactive Crop Cycle Slider */}
      <section className="bg-black border border-brand-ink/10 p-6 md:p-8 rounded-[36px]">
        <SectionHeader 
          title="Interactive Crop Lifecycle Monitor" 
          subtitle="Adjust the slider to inspect growth stage timelines and custom AI agronomy tips"
        />

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 mt-6">
          {/* Timeline and slider */}
          <div className="md:col-span-7 space-y-6">
            <div className="flex justify-between items-center bg-brand-bg p-4 rounded-3xl border border-brand-ink/5">
              <div>
                <span className="text-[10px] font-mono font-bold text-white/70 uppercase">Growth Telemetry</span>
                <h5 className="font-sans font-extrabold text-2xl text-brand-ink">Day {cropDay} <span className="text-xs text-white/70 font-semibold font-sans">out of 100</span></h5>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-mono font-bold text-white/70 uppercase">Active Phase</span>
                <h5 className="font-sans font-bold text-lg text-brand-accent">{activeStage.name}</h5>
              </div>
            </div>

            {/* Range Slider */}
            <div className="space-y-4">
              <input 
                type="range" 
                min="1" 
                max="100" 
                value={cropDay} 
                onChange={(e) => setCropDay(parseInt(e.target.value))}
                className="w-full h-2 bg-brand-bg rounded-lg appearance-none cursor-pointer accent-brand-accent focus:outline-none"
              />
              
              {/* Graphic Timeline dots */}
              <div className="flex justify-between text-[10px] font-mono font-bold text-white/70 px-1">
                <span>DAY 1 (Sow)</span>
                <span>DAY 30</span>
                <span>DAY 50</span>
                <span>DAY 75</span>
                <span>DAY 100 (Ripen)</span>
              </div>
            </div>

            {/* Stages indicator strip */}
            <div className="grid grid-cols-4 gap-2">
              {stages.map((stg, sIdx) => {
                const isActive = activeStageIdx === sIdx;
                return (
                  <div 
                    key={sIdx} 
                    className={`p-3 rounded-2xl border text-center transition-all ${
                      isActive 
                        ? 'bg-brand-accent/5 border-brand-accent text-brand-ink font-bold ring-2 ring-brand-accent/5' 
                        : 'bg-brand-bg border-brand-ink/5 text-white/70'
                    }`}
                  >
                    <span className="block text-xs font-sans font-bold">{stg.name}</span>
                    <span className="text-[10px] font-mono tracking-wider font-bold opacity-80">{stg.days} Days</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* AI Tips Column */}
          <div className="md:col-span-5 bg-brand-bg border border-brand-ink/5 p-6 rounded-3xl flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center gap-1.5 pb-2 border-b border-brand-ink/5">
                <Sparkles className="w-4.5 h-4.5 text-brand-accent" />
                <h5 className="text-xs font-mono font-black tracking-wider text-brand-ink uppercase">Phase Guidelines</h5>
              </div>
              <p className="text-xs text-white/70 leading-relaxed font-medium italic">
                "{activeStage.desc} Optimize care according to localized coordinates."
              </p>
              
              <ul className="space-y-3">
                {activeCareTips.map((tip, tIdx) => (
                  <li key={tIdx} className="flex items-start gap-2 text-xs font-semibold text-brand-ink">
                    <CheckCircle2 className="w-4 h-4 text-brand-accent shrink-0 mt-0.5" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="text-[10px] text-white/70 mt-4 border-t border-brand-ink/5 pt-3 flex items-center justify-between font-mono font-bold">
              <span>AGRONOMIC FORECAST</span>
              <span className="text-brand-accent font-bold">STABLE PLOT CONTROL</span>
            </div>
          </div>
        </div>
      </section>

      {/* Log Book / Crop Journal */}
      <section className="space-y-4">
        <div className="flex justify-between items-center">
          <SectionHeader title="Plot Log & Crop Journal" subtitle="Document pesticide applications, water adjustments, or harvest events" />
          <SecondaryButton 
            onClick={() => setShowLogForm(!showLogForm)}
            className="w-auto py-2.5 px-4 text-xs rounded-full border border-brand-ink/10"
          >
            {showLogForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {showLogForm ? 'Cancel Log' : 'Add Log'}
          </SecondaryButton>
        </div>

        {/* Add Log Form */}
        <AnimatePresence>
          {showLogForm && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <GlassCard className="border border-brand-ink/10 bg-black p-5 md:p-6 mb-4 rounded-[32px]">
                <form onSubmit={handleAddLog} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] text-white/70 font-mono font-bold uppercase tracking-wider block">Activity Category</label>
                      <input 
                        type="text" 
                        required
                        placeholder="e.g. Fertilizer, Weeding, Spraying"
                        value={newLog.activity}
                        onChange={(e) => setNewLog({...newLog, activity: e.target.value})}
                        className="w-full bg-brand-bg text-brand-ink border border-brand-ink/10 rounded-full px-5 py-3 outline-none focus:border-brand-accent text-xs font-semibold"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] text-white/70 font-mono font-bold uppercase tracking-wider block">Target Crop</label>
                      <input 
                        type="text" 
                        required
                        value={newLog.crop}
                        onChange={(e) => setNewLog({...newLog, crop: e.target.value})}
                        className="w-full bg-brand-bg text-brand-ink border border-brand-ink/10 rounded-full px-5 py-3 outline-none focus:border-brand-accent text-xs font-semibold"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] text-white/70 font-mono font-bold uppercase tracking-wider block">Severity Index</label>
                      <select 
                        value={newLog.severity}
                        onChange={(e) => setNewLog({...newLog, severity: e.target.value as any})}
                        className="w-full bg-brand-bg text-brand-ink border border-brand-ink/10 rounded-full px-5 py-3 outline-none focus:border-brand-accent text-xs font-bold"
                      >
                        <option value="low">Low Attention</option>
                        <option value="medium">Medium Attention</option>
                        <option value="high">Critical Severity</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] text-white/70 font-mono font-bold uppercase tracking-wider block">Observations & Notes</label>
                    <textarea 
                      required
                      placeholder="Input detailed measurements, chemicals applied, water volume used, etc."
                      value={newLog.notes}
                      onChange={(e) => setNewLog({...newLog, notes: e.target.value})}
                      rows={3}
                      className="w-full bg-brand-bg text-brand-ink border border-brand-ink/10 rounded-3xl px-5 py-3.5 outline-none focus:border-brand-accent text-xs font-semibold"
                    />
                  </div>

                  <PrimaryButton type="submit" className="py-3 text-xs rounded-full">
                    Save Journal Entry
                  </PrimaryButton>
                </form>
              </GlassCard>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Logs Feed */}
        <div className="space-y-3">
          {logs.map((log) => (
            <div 
              key={log.id} 
              className="p-5 bg-black border border-brand-ink/10 rounded-[28px] flex items-start justify-between gap-4 shadow-sm hover:border-brand-accent/25 transition-all duration-300"
            >
              <div className="space-y-1.5 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-mono font-bold bg-brand-bg text-white/70 px-2 py-0.5 rounded-md uppercase">
                    {log.date}
                  </span>
                  <span className="text-white/70">•</span>
                  <span className="text-xs font-bold text-brand-ink uppercase font-mono tracking-wide">{log.activity}</span>
                  <span className="text-white/70">•</span>
                  <span className="text-[10px] text-brand-accent font-bold">{log.crop}</span>
                </div>
                <p className="text-xs text-white/70 font-medium leading-relaxed">{log.notes}</p>
              </div>

              <div className="flex items-center gap-3">
                <span className={`text-[10px] font-mono font-bold px-2 py-1 rounded-full border ${
                  log.severity === 'high' 
                    ? 'bg-brand-accent/5 border-brand-accent text-brand-accent' 
                    : log.severity === 'medium'
                      ? 'bg-brand-ink/5 border-brand-ink/20 text-brand-ink'
                      : 'bg-brand-bg border-brand-ink/10 text-white/70'
                }`}>
                  {log.severity.toUpperCase()}
                </span>
                
                <button 
                  onClick={() => handleDeleteLog(log.id)}
                  className="p-1.5 rounded-lg hover:bg-brand-accent/5 text-white/70 hover:text-brand-accent cursor-pointer transition-all"
                  title="Delete Entry"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

// ==========================================
// 2. DISEASE SCANNER COMPONENT
// ==========================================

interface LeafSample {
  id: string;
  name: string;
  image: string;
  confidence: string;
  symptoms: string;
  remedyOrganic: string;
  remedyChemical: string;
}

const LEAF_SAMPLES: LeafSample[] = [
  {
    id: 's1',
    name: 'Tomato Late Blight',
    image: 'https://images.unsplash.com/photo-1592417817098-8f3d6eb19675?auto=format&fit=crop&q=80&w=400',
    confidence: '97%',
    symptoms: 'Water-soaked grey/brown irregular lesions appearing on the lower leaves. Fluffy white fungal spores appear under high humidity conditions.',
    remedyOrganic: 'Remove affected lower leaves immediately and bury them. Spray copper-based organic copper hydroxide solution or diluted cold-pressed Neem Oil (10ml per liter) to suppress mycelial extension.',
    remedyChemical: 'Apply systemic metalaxyl-M or protective Mancozeb 75 WP at 2g per liter of water at the first sign of foliage infection.'
  },
  {
    id: 's2',
    name: 'Rice Leaf Blast',
    image: 'https://images.unsplash.com/photo-1530595467537-0b5996c41f2d?auto=format&fit=crop&q=80&w=400',
    confidence: '94%',
    symptoms: 'Diamond-shaped, spindle lesions with grey ash-like centers and reddish-brown necrotic margins. Leaf sheaths may wither rapidly.',
    remedyOrganic: 'Incorporate bio-control Pseudomonas fluorescens (10g/L) as foliar spray. Reduce excess urea application which stimulates vegetative fungal growth.',
    remedyChemical: 'Apply Tricyclazole 75 WP (0.6g/liter) or Isoprothiolane 40 EC immediately to save paddy ears from blast choke.'
  },
  {
    id: 's3',
    name: 'Wheat Leaf Rust',
    image: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&q=80&w=400',
    confidence: '91%',
    symptoms: 'Scattered, reddish-yellow powdery pustules forming linear stripes across leaf blade surfaces. Severely infected leaves dry and drop early.',
    remedyOrganic: 'Sow certified rust-resistant hybrid seeds. Spray botanical extracts like ginger/garlic or dusting natural micronized sulfur powder.',
    remedyChemical: 'Spray Propiconazole 25 EC (Tilt) at 1ml per liter of water to restrict pustule development and rust colonization.'
  },
  {
    id: 's4',
    name: 'Healthy Crop Foliage',
    image: 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?auto=format&fit=crop&q=80&w=400',
    confidence: '99%',
    symptoms: 'Foliage shows vibrant, uniform green pigment. Leaf thickness and cell turgidity are optimal. No spots or pest damages found.',
    remedyOrganic: 'No pesticide required. Apply scheduled organic Panchagavya dilution (3%) as nutrient spray monthly to optimize leaf chlorophyll indexes.',
    remedyChemical: 'No chemical intervention needed. Maintain balanced N-P-K nutrient schedules.'
  }
];

export function DiseaseScanner() {
  const [selectedLeaf, setSelectedLeaf] = useState<LeafSample | null>(null);
  const [uploadPreview, setUploadPreview] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanStep, setScanStep] = useState(0);
  const [showReport, setShowReport] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Simulated scan process messages
  const SCAN_MESSAGES = [
    'Locking focal length and leaf boundary details...',
    'Analyzing leaf pixel structures & color gradients...',
    'Detecting crop species: Solanum lycopersicum...',
    'Performing pattern matching with 50,000+ disease lesions...',
    'Compiling regional disease warnings database...',
    'Generating actionable remedial guidelines...'
  ];

  useEffect(() => {
    let timer: any;
    if (isScanning) {
      setScanStep(0);
      const interval = setInterval(() => {
        setScanStep(prev => {
          if (prev >= SCAN_MESSAGES.length - 1) {
            clearInterval(interval);
            setIsScanning(false);
            setShowReport(true);
            return prev;
          }
          return prev + 1;
        });
      }, 500);

      return () => clearInterval(interval);
    }
  }, [isScanning]);

  const handleSelectSample = (sample: LeafSample) => {
    setSelectedLeaf(sample);
    setUploadPreview(sample.image);
    setShowReport(false);
    setIsScanning(true);
  };

  const handleCustomUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setUploadPreview(reader.result as string);
        const isHealthy = file.name.toLowerCase().includes('health') || Math.random() > 0.5;
        const customReport: LeafSample = isHealthy ? LEAF_SAMPLES[3] : LEAF_SAMPLES[0];
        
        setSelectedLeaf(customReport);
        setShowReport(false);
        setIsScanning(true);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleTriggerUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleReset = () => {
    setSelectedLeaf(null);
    setUploadPreview(null);
    setShowReport(false);
    setIsScanning(false);
  };

  return (
    <div className="p-1.5 md:p-4 space-y-6 animate-in fade-in slide-in-from-bottom-3 duration-500 max-w-4xl mx-auto">
      <div>
        <h1 className="font-sans font-extrabold text-3xl text-brand-ink tracking-tight">
          AI Leaf Disease Scanner
        </h1>
        <p className="text-sm text-white/70 font-medium">
          Upload an image or select a sample leaf to diagnose crop pathologies instantly
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Diagnostic camera panel */}
        <div className="lg:col-span-6 space-y-5">
          <SectionHeader title="Diagnostic Capture Interface" subtitle="Utilize your device camera or choose a sample sheet" />

          {/* Interactive Upload/Preview area */}
          <GlassCard className="relative overflow-hidden p-0 aspect-video rounded-[36px] bg-brand-ink flex flex-col justify-center items-center group text-brand-bg border border-brand-ink">
            {uploadPreview ? (
              <div className="relative w-full h-full">
                <img 
                  src={uploadPreview} 
                  alt="Leaf diagnostic preview" 
                  className="w-full h-full object-cover animate-pulse"
                />

                {/* Cyber Laser Scanner overlay when scanning */}
                <AnimatePresence>
                  {isScanning && (
                    <motion.div 
                      initial={{ top: '0%' }}
                      animate={{ top: ['0%', '98%', '0%'] }}
                      transition={{ repeat: Infinity, duration: 2.2, ease: "easeInOut" }}
                      className="absolute left-0 right-0 h-1.5 bg-brand-accent shadow-[0_0_15px_#E34A33] z-20"
                    />
                  )}
                </AnimatePresence>

                {/* Scanner matrix grid */}
                {isScanning && (
                  <div className="absolute inset-0 bg-[radial-gradient(#E34A33_1px,transparent_1px)] [background-size:16px_16px] opacity-15 pointer-events-none z-10"></div>
                )}

                {/* Dark tint on scanning */}
                <div className={`absolute inset-0 bg-black transition-opacity ${isScanning ? 'opacity-40' : 'opacity-0'} pointer-events-none`} />
              </div>
            ) : (
              <div className="p-8 text-center flex flex-col items-center gap-4">
                <div className="w-16 h-16 bg-white/10 border border-white/10 rounded-2xl flex items-center justify-center text-brand-accent">
                  <Camera className="w-8 h-8" />
                </div>
                <div>
                  <h5 className="font-bold text-sm text-brand-bg">Awaiting Crop Leaf Image</h5>
                  <p className="text-xs text-brand-bg/60 max-w-xs mt-1 font-medium">
                    Position the leaf directly under clear sunlight and lock autofocus to get clean diagnostics.
                  </p>
                </div>
                <div className="flex gap-2">
                  <PrimaryButton onClick={handleTriggerUploadClick} className="py-2.5 px-4 text-xs rounded-full">
                    <Upload className="w-4 h-4 mr-1" /> Upload Image
                  </PrimaryButton>
                  <input 
                    type="file" 
                    accept="image/*" 
                    ref={fileInputRef}
                    onChange={handleCustomUpload}
                    className="hidden" 
                  />
                </div>
              </div>
            )}
          </GlassCard>

          {/* Quick-select leaf samples */}
          <div className="space-y-3">
            <span className="text-[10px] text-white/70 font-mono font-bold uppercase tracking-wider block">Diagnostic Testing Samples</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {LEAF_SAMPLES.map((sample) => (
                <button
                  key={sample.id}
                  onClick={() => handleSelectSample(sample)}
                  disabled={isScanning}
                  className={`p-2.5 rounded-[20px] border text-left flex flex-col gap-2 transition-all cursor-pointer ${
                    selectedLeaf?.id === sample.id 
                      ? 'border-brand-accent bg-brand-accent/5 text-brand-ink font-bold shadow-md' 
                      : 'border-brand-ink/10 bg-black hover:border-brand-accent/30 text-brand-ink'
                  }`}
                >
                  <img src={sample.image} alt={sample.name} className="w-full h-14 object-cover rounded-xl" />
                  <span className="text-[10px] truncate block text-center font-bold">{sample.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Diagnostic Verdict report panel */}
        <div className="lg:col-span-6 space-y-5">
          <SectionHeader title="Diagnostics Verdict Log" subtitle="Comprehensive findings from high-precision neural matching" />

          {isScanning && (
            <GlassCard className="border border-brand-ink/10 min-h-[300px] flex flex-col items-center justify-center p-8 text-center space-y-6 bg-black rounded-[32px]">
              <div className="relative">
                <div className="w-16 h-16 border-4 border-brand-accent border-t-transparent rounded-full animate-spin"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <Leaf className="w-6 h-6 text-brand-accent animate-pulse" />
                </div>
              </div>
              <div className="space-y-2">
                <span className="text-[9px] font-mono bg-brand-accent/10 text-brand-accent px-3.5 py-1 rounded-full font-bold">
                  STEP {scanStep + 1} OF 6
                </span>
                <p className="text-xs font-bold text-brand-ink font-mono mt-2">
                  {SCAN_MESSAGES[scanStep]}
                </p>
              </div>
            </GlassCard>
          )}

          {showReport && selectedLeaf && (
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 120, damping: 15 }}
            >
              <GlassCard className="border border-brand-ink/10 bg-black p-6 md:p-7 space-y-6 rounded-[32px]">
                {/* Header of Report */}
                <div className="flex items-center justify-between pb-3 border-b border-brand-ink/5">
                  <div className="flex items-center gap-3">
                    <div className={`p-2.5 rounded-2xl ${selectedLeaf.name.includes('Healthy') ? 'bg-brand-bg text-brand-ink' : 'bg-brand-accent/5 text-brand-accent'}`}>
                      <ScanLine className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-extrabold text-brand-ink font-sans text-base">{selectedLeaf.name}</h4>
                      <p className="text-[10px] text-white/70 font-mono font-bold uppercase tracking-wider">DIAGNOSTIC VERDICT</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-mono text-white/70 uppercase block">Confidence</span>
                    <span className="text-lg font-black text-brand-accent font-mono">{selectedLeaf.confidence}</span>
                  </div>
                </div>

                {/* Report Data bento blocks */}
                <div className="space-y-4">
                  <div className="space-y-1 bg-brand-bg p-3 rounded-2xl border border-brand-ink/5">
                    <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-white/70 block">Symptom Observations</span>
                    <p className="text-xs text-white/70 leading-relaxed font-semibold">{selectedLeaf.symptoms}</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Organic Remedy */}
                    <div className="bg-brand-bg border border-brand-ink/5 p-4 rounded-2xl space-y-2">
                      <div className="flex items-center gap-1.5 text-brand-ink">
                        <CheckCircle className="w-4 h-4 shrink-0 text-brand-accent" />
                        <span className="text-[10px] font-mono font-black tracking-wider uppercase">Biological Remediation</span>
                      </div>
                      <p className="text-[11px] text-white/70 font-semibold leading-relaxed">{selectedLeaf.remedyOrganic}</p>
                    </div>

                    {/* Chemical Remedy */}
                    <div className="bg-brand-accent/5 border border-brand-accent/10 p-4 rounded-2xl space-y-2">
                      <div className="flex items-center gap-1.5 text-brand-accent">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span className="text-[10px] font-mono font-black tracking-wider uppercase">Chemical Application</span>
                      </div>
                      <p className="text-[11px] text-white/70 font-semibold leading-relaxed">{selectedLeaf.remedyChemical}</p>
                    </div>
                  </div>
                </div>

                {/* Report buttons */}
                <div className="flex gap-3 pt-3 border-t border-brand-ink/5">
                  <SecondaryButton onClick={handleReset} className="flex-1 py-3 text-xs rounded-full border border-brand-ink/10">
                    <RefreshCw className="w-4 h-4 mr-1" /> Reset Scanner
                  </SecondaryButton>
                  <PrimaryButton className="flex-1 py-3 text-xs rounded-full">
                    <Sparkles className="w-4 h-4 mr-1" /> Save Report
                  </PrimaryButton>
                </div>
              </GlassCard>
            </motion.div>
          )}

          {!uploadPreview && !isScanning && (
            <GlassCard className="border-dashed border-2 border-brand-ink/10 min-h-[300px] flex flex-col items-center justify-center p-8 text-center space-y-3 bg-black rounded-[32px]">
              <Camera className="w-12 h-12 text-white/70 animate-pulse" />
              <div>
                <h5 className="font-bold text-sm text-brand-ink">Diagnostic scanner idle</h5>
                <p className="text-xs text-white/70 max-w-xs mt-1 font-medium">
                  Upload custom leaves or tap one of our sample diseases to trigger the scanning processor.
                </p>
              </div>
            </GlassCard>
          )}
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 3. AI VOICE ASSISTANT COMPONENT
// ==========================================

interface MessageItem {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  audioDuration?: string;
  lang?: string;
}

const VOICE_SUGGESTIONS = [
  { text: 'Yellow spots on tomato leaves treatment?', lang: 'en' },
  { text: 'Kharif season Rice optimal sowing window?', lang: 'en' },
  { text: 'PM-Kisan installment credit verification?', lang: 'en' },
  { text: 'टमाटर की पत्तियों पर पीले धब्बे का उपचार?', lang: 'hi' },
  { text: 'खरीप हंगामात भात पेरणीची योग्य वेळ?', lang: 'mr' }
];

export function AIVoice() {
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [inputText, setInputText] = useState('');
  const [currentlyPlayingAudio, setCurrentlyPlayingAudio] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto scroll
  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSpeaking, isListening]);

  // Handle suggested prompt clicks
  const handlePromptClick = (text: string, lang: string) => {
    handleSendMessage(text, lang);
  };

  const handleSendMessage = async (textToSubmit?: string, textLang: string = 'en') => {
    const text = textToSubmit || inputText;
    if (!text.trim()) return;

    const userMsg: MessageItem = {
      id: 'm_' + Date.now(),
      sender: 'user',
      text: text,
      lang: textLang
    };

    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    
    setIsSpeaking(true);
    setCurrentlyPlayingAudio('thinking');

    await new Promise(resolve => setTimeout(resolve, 1500));

    let answerText = `I have received your question regarding "${text}". Based on regional agronomic parameters, I advise reviewing localized irrigation models and checking soil chemical metrics to ensure ideal conditions.`;
    
    const lowerTxt = text.toLowerCase();
    if (lowerTxt.includes('tomato') && lowerTxt.includes('yellow')) {
      answerText = "Yellow patches on tomato leaves are usually caused by Early Blight or Magnesium deficiency. Check the lower leaves: if they have concentric black rings, it is Early Blight. Apply organic neem oil and remove infected leaves. If it is uniform yellowing between veins, apply Epsom salt (Magnesium Sulfate).";
    } else if (lowerTxt.includes('kharif') || lowerTxt.includes('sowing')) {
      answerText = "For the Kharif season, the optimal sowing window for Rice in Western/Central India is from June 15 to July 10, timed immediately with the arrival of the Southwest monsoon showers. Sowing during this period ensures adequate soil moisture.";
    } else if (lowerTxt.includes('pm-kisan') || lowerTxt.includes('pm kisan') || lowerTxt.includes('installment')) {
      answerText = "Your 17th PM-Kisan installment of ₹2,000 has been successfully processed and credited via Direct Benefit Transfer (DBT) to your linked bank account. You can verify the transaction reference inside the Profile tab under Government Services.";
    } else if (text.includes('पीले धब्बे') || text.includes('उपचार')) {
      answerText = "टमाटर की पत्तियों पर पीले धब्बे आमतौर पर अगेती झुलसा (Early Blight) या मैग्नीशियम की कमी के कारण होते हैं। निचली पत्तियों की जाँच करें: यदि उन पर संकेंद्रीय काले घेरे हैं, तो यह अगेती झुलसा है। जैविक नीम का तेल लगाएं और संक्रमित पत्तियों को हटा दें। यदि यह नसों के बीच समान पीलापन है, तो एप्सम सॉल्ट (मैग्नीशियम सल्फेट) का छिड़काव करें।";
    } else if (text.includes('पेरणीची')) {
      answerText = "खरीप हंगामासाठी, पश्चिम/मध्य भारतात भात पेरणीचा सर्वोत्तम काळ १५ जून ते १० जुलै हा आहे, जो नैऋत्य मान्सूनच्या आगमनाशी जुळवून घेतला जातो. या कालावधीत पेरणी केल्याने पुरेसा ओलावा मिळतो आणि उत्पादनात वाढ होते.";
    }

    const aiMsg: MessageItem = {
      id: 'm_' + (Date.now() + 1),
      sender: 'assistant',
      text: answerText,
      audioDuration: '0:18',
      lang: textLang
    };

    setMessages(prev => [...prev, aiMsg]);
    setIsSpeaking(false);
    setCurrentlyPlayingAudio(aiMsg.id);
  };

  const toggleMicInput = () => {
    if (isListening) {
      setIsListening(false);
      const transcripts = [
        'Optimal drip irrigation schedule for tomato?',
        'How can I get government subsidy on fertilizer?',
        'What are early symptoms of crop root blight?'
      ];
      const randomT = transcripts[Math.floor(Math.random() * transcripts.length)];
      handleSendMessage(randomT);
    } else {
      setIsListening(true);
    }
  };

  return (
    <div className="p-1.5 md:p-4 space-y-6 animate-in fade-in slide-in-from-bottom-3 duration-500 max-w-4xl mx-auto">
      <div>
        <h1 className="font-sans font-extrabold text-3xl text-brand-ink tracking-tight">
          AI Voice Assistant
        </h1>
        <p className="text-sm text-white/70 font-medium">
          Speak in your native language (Hindi, Marathi, English) for localized agronomic insights
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Core Audio Wave Visualizer */}
        <div className="lg:col-span-5 flex flex-col justify-between bg-brand-ink rounded-[32px] p-6 text-brand-bg min-h-[300px] relative overflow-hidden border border-brand-ink/10">
          <div className="absolute top-0 right-0 w-36 h-36 bg-brand-accent/15 rounded-full blur-3xl"></div>
          
          <div className="space-y-4">
             <div className="flex items-center justify-between">
               <span className="text-[10px] bg-brand-bg/10 text-brand-bg border border-brand-bg/15 px-3.5 py-1 rounded-full font-mono font-bold tracking-widest uppercase">
                 VOICE ENGINE
               </span>
               <span className="text-[10px] font-mono text-brand-accent font-black">STABLE COMPILE</span>
             </div>
             <div>
                <h4 className="font-sans font-black text-2xl tracking-tight">FarmSaarthi Voice AI</h4>
                <p className="text-xs text-brand-bg/60 font-medium">Bilingual real-time translation & speech synthesis actively calibrated</p>
             </div>
          </div>

          {/* Simulated Wave visualization */}
          <div className="h-28 flex items-center justify-center gap-1 my-4">
             {[...Array(18)].map((_, idx) => {
               const delay = idx * 100;
               return (
                 <motion.div 
                   key={idx}
                   animate={isListening || isSpeaking ? {
                     height: ['20px', '90px', '20px']
                   } : {
                     height: '20px'
                   }}
                   transition={isListening || isSpeaking ? {
                     repeat: Infinity,
                     duration: 1.2,
                     delay: delay / 1000,
                     ease: "easeInOut"
                   } : {}}
                   className={`w-[4px] rounded-full ${isListening ? 'bg-brand-accent' : 'bg-brand-bg/75'}`}
                 />
               );
             })}
          </div>

          <div className="text-center">
            <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-brand-bg/40">
              {isListening ? 'LISTENING TO MICROPHONE INPUT...' : isSpeaking ? 'AI THINKING...' : 'SPEECH SYNTHESIS ENGINE STANDBY'}
            </span>
          </div>
        </div>

        {/* Text/Chat Interface */}
        <div className="lg:col-span-7 bg-black border border-brand-ink/10 rounded-[32px] p-6 flex flex-col justify-between min-h-[420px]">
          <div className="flex-1 flex flex-col justify-between overflow-hidden">
            {/* Messages scrolling list */}
            <div className="space-y-4 max-h-[300px] overflow-y-auto mb-4 pr-1.5 custom-scrollbar">
              {messages.length === 0 ? (
                <div className="text-center py-12 space-y-4">
                   <div className="p-3 bg-brand-bg text-white/70 rounded-full inline-block">
                     <Bot className="w-8 h-8 text-brand-accent" />
                   </div>
                   <div>
                     <h5 className="font-bold text-brand-ink text-sm">Dialogue Journal Empty</h5>
                     <p className="text-xs text-white/70 max-w-xs mx-auto mt-1 font-medium">
                       Tap a suggested prompt below or use the microphone button to initiate a query session.
                     </p>
                   </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {messages.map((msg) => (
                    <div 
                      key={msg.id} 
                      className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div className={`p-4 rounded-3xl max-w-[85%] space-y-2 ${
                        msg.sender === 'user' 
                          ? 'bg-brand-ink text-brand-bg rounded-tr-none' 
                          : 'bg-brand-bg border border-brand-ink/5 text-brand-ink rounded-tl-none'
                      }`}>
                        <p className="text-xs font-semibold leading-relaxed">{msg.text}</p>
                        
                        {/* Audio play bar for assistant messages */}
                        {msg.sender === 'assistant' && (
                          <div className="flex items-center gap-2.5 bg-black border border-brand-ink/5 p-2 rounded-2xl">
                            <button 
                              onClick={() => setCurrentlyPlayingAudio(currentlyPlayingAudio === msg.id ? null : msg.id)}
                              className="p-1.5 bg-brand-bg rounded-lg hover:bg-brand-accent hover:text-brand-bg transition-all cursor-pointer text-brand-ink"
                            >
                              {currentlyPlayingAudio === msg.id ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                            </button>
                            
                            {/* Animated wave bars */}
                            <div className="flex items-center gap-0.5 flex-1 h-4">
                              {[...Array(24)].map((_, wIdx) => {
                                const isPlaying = currentlyPlayingAudio === msg.id;
                                return (
                                  <div 
                                    key={wIdx} 
                                    className="w-[2px] bg-brand-accent rounded-full transition-all"
                                    style={{
                                      height: isPlaying 
                                        ? `${Math.max(15, Math.random() * 100)}%` 
                                        : '30%',
                                      transitionDuration: '150ms'
                                    }}
                                  />
                                );
                              })}
                            </div>

                            <span className="text-[9px] font-mono text-white/70">{msg.audioDuration}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                  
                  {/* Thinking status block */}
                  {currentlyPlayingAudio === 'thinking' && (
                    <div className="flex justify-start">
                      <div className="bg-brand-bg border border-brand-ink/5 p-4 rounded-3xl rounded-tl-none">
                        <div className="flex items-center gap-1.5">
                          <div className="w-1.5 h-1.5 bg-brand-accent rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                          <div className="w-1.5 h-1.5 bg-brand-accent rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                          <div className="w-1.5 h-1.5 bg-brand-accent rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                        </div>
                      </div>
                    </div>
                  )}

                  <div ref={scrollRef} />
                </div>
              )}
            </div>

            {/* Voice Suggestions row */}
            {messages.length === 0 && (
              <div className="py-2 border-t border-brand-ink/5">
                <span className="text-[9px] text-white/70 font-mono font-bold uppercase tracking-wider block mb-2">Suggested Voice Prompts</span>
                <div className="flex flex-wrap gap-2">
                  {VOICE_SUGGESTIONS.map((sug, sIdx) => (
                    <button
                      key={sIdx}
                      onClick={() => handlePromptClick(sug.text, sug.lang)}
                      className="text-[11px] font-bold bg-brand-bg hover:bg-brand-accent/5 text-brand-ink border border-brand-ink/10 px-4 py-2 rounded-full cursor-pointer transition-colors"
                    >
                      {sug.text}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Dialogue Form inputs */}
          <div className="flex items-center gap-2 mt-4 pt-4 border-t border-brand-ink/5">
            <button 
              onClick={toggleMicInput}
              className={`p-4 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                isListening 
                  ? 'bg-brand-accent text-[#0c0c0e] animate-pulse' 
                  : 'bg-brand-bg hover:bg-brand-accent/10 text-brand-ink'
              }`}
            >
              {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>
            <input 
              type="text" 
              placeholder="Ask a custom farming question..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
              className="flex-1 bg-brand-bg text-brand-ink border border-brand-ink/10 rounded-full px-5 py-3.5 outline-none focus:border-brand-accent text-xs font-semibold"
            />
            <button 
              onClick={() => handleSendMessage()}
              className="p-4 bg-brand-ink hover:bg-brand-accent text-[#0c0c0e] rounded-full cursor-pointer transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 4. NOTIFICATIONS HUB COMPONENT
// ==========================================

interface NotificationItem {
  id: string;
  category: 'weather' | 'scheme' | 'pest';
  title: string;
  body: string;
  timestamp: string;
  isRead: boolean;
  severity: 'critical' | 'alert' | 'bulletin';
}

const DEFAULT_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'n1',
    category: 'weather',
    title: 'Severe Rainfall Warning',
    body: 'Expect heavy monsoon thunderstorm bursts starting from 4:00 PM today. Approximate precipitation rate is 30mm/hour. Secure fertilizer compounds in dry enclosures immediately.',
    timestamp: '2 hours ago',
    isRead: false,
    severity: 'critical'
  },
  {
    id: 'n2',
    category: 'pest',
    title: 'Fall Armyworm Infestation Outbreak',
    body: 'Warning! Fall Armyworm larvae spotted in neighboring blocks within 12km. Inspect all maize and cereal leaves carefully for concentric chewing marks.',
    timestamp: '5 hours ago',
    isRead: false,
    severity: 'alert'
  },
  {
    id: 'n3',
    category: 'scheme',
    title: 'PM Fasal Bima Enrollment Extension',
    body: 'The central government has officially extended registration for PM Fasal Bima Yojana crop insurance coverage until July 15. Submit land records to claim subsidies.',
    timestamp: '1 day ago',
    isRead: true,
    severity: 'bulletin'
  }
];

export function Notifications() {
  const [items, setItems] = useState<NotificationItem[]>(() => {
    const saved = localStorage.getItem('hub_notifications');
    return saved ? JSON.parse(saved) : DEFAULT_NOTIFICATIONS;
  });

  useEffect(() => {
    localStorage.setItem('hub_notifications', JSON.stringify(items));
  }, [items]);

  const markAsRead = (id: string) => {
    setItems(items.map(item => item.id === id ? { ...item, isRead: true } : item));
  };

  const deleteNotification = (id: string) => {
    setItems(items.filter(item => item.id !== id));
  };

  const clearAll = () => {
    setItems([]);
  };

  return (
    <div className="p-1.5 md:p-4 space-y-6 animate-in fade-in slide-in-from-bottom-3 duration-500 max-w-4xl mx-auto">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="font-sans font-extrabold text-3xl text-brand-ink tracking-tight">
            Saarthi Alerts Hub
          </h1>
          <p className="text-sm text-white/70 font-medium">
            Real-time critical weather sirens, government scheme warnings, and plot guidelines
          </p>
        </div>
        
        {items.length > 0 && (
          <SecondaryButton onClick={clearAll} className="w-auto py-2.5 px-4 text-xs rounded-full border border-brand-ink/10">
            <Trash2 className="w-4 h-4 text-brand-accent mr-1" /> Clear All Alerts
          </SecondaryButton>
        )}
      </div>

      <div className="space-y-4">
        {items.length === 0 ? (
          <GlassCard hoverEffect={false} className="text-center p-12 space-y-4 min-h-[350px] flex flex-col justify-center items-center bg-black border border-brand-ink/10 rounded-[32px]">
            <Bell className="w-14 h-14 text-white/70 animate-bounce" style={{ animationDuration: '4s' }} />
            <div>
              <h4 className="font-bold text-base text-brand-ink">All Clear! No Active Alarms</h4>
              <p className="text-xs text-white/70 max-w-xs mx-auto mt-1 font-medium">
                Your farm plot is secure. We will notify you instantly of any incoming micro-weather threats or bio-infestations.
              </p>
            </div>
          </GlassCard>
        ) : (
          <div className="space-y-3.5">
            {items.map((item) => (
              <div 
                key={item.id} 
                className={`p-5 rounded-[28px] border transition-all duration-300 relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                  item.isRead 
                    ? 'bg-black/70 border-brand-ink/10' 
                    : 'bg-black border-brand-accent/20 shadow-md ring-2 ring-brand-accent/5'
                }`}
              >
                {/* Glow pill indicator for unread */}
                {!item.isRead && (
                  <div className="absolute top-0 left-0 bottom-0 w-1.5 bg-brand-accent" />
                )}

                <div className="flex items-start gap-4 flex-1">
                  <div className={`p-3 rounded-2xl shrink-0 ${
                    item.severity === 'critical' 
                      ? 'bg-brand-accent/5 text-brand-accent' 
                      : item.severity === 'alert'
                        ? 'bg-brand-ink/5 text-brand-ink'
                        : 'bg-brand-bg text-white/70'
                  }`}>
                    <Bell className="w-5 h-5 animate-pulse" />
                  </div>

                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md uppercase ${
                        item.severity === 'critical' 
                          ? 'bg-brand-accent/10 text-brand-accent' 
                          : item.severity === 'alert'
                            ? 'bg-brand-ink text-brand-bg'
                            : 'bg-brand-bg text-white/70'
                      }`}>
                        {item.severity}
                      </span>
                      <span className="text-[10px] font-mono font-bold text-white/70">{item.timestamp}</span>
                    </div>
                    
                    <h5 className="font-bold text-sm text-brand-ink font-sans mt-1">{item.title}</h5>
                    <p className="text-xs text-white/70 leading-relaxed font-medium">{item.body}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 justify-end pl-14 md:pl-0">
                  {!item.isRead && (
                    <button 
                      onClick={() => markAsRead(item.id)}
                      className="px-4 py-2 bg-brand-accent text-[#0c0c0e] hover:bg-brand-accent/90 text-[10px] font-bold rounded-full cursor-pointer transition-colors"
                    >
                      Acknowledge
                    </button>
                  )}
                  <button 
                    onClick={() => deleteNotification(item.id)}
                    className="p-2.5 hover:bg-brand-accent/5 text-white/70 hover:text-brand-accent rounded-full cursor-pointer transition-all"
                    title="Delete Notification"
                  >
                    <Trash2 className="w-4.5 h-4.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
