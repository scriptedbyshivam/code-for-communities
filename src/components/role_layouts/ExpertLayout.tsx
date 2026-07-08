import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { 
  CheckCircle, Clock, BookOpen, AlertCircle, Sparkles, Send, Award, Settings, LogOut, 
  User, Image, FileText, ChevronRight, HelpCircle, Shield, BarChart 
} from 'lucide-react';
import { GlassCard, PrimaryButton } from '../UI';
import { motion, AnimatePresence } from 'motion/react';

const INITIAL_EXPERT_CASES = [
  { 
    id: 'exp_101', 
    farmer: 'Devendra Shinde', 
    crop: 'Onion', 
    disease: 'Purple Blotch', 
    symptoms: 'Sunken purple spots with yellow halos on leaf blades. Stems falling over.',
    aiConfidence: '92%',
    aiTreatment: 'Apply copper-based fungicides. Keep foliage dry.',
    status: 'Pending Verification',
    imgUrl: 'https://images.unsplash.com/photo-1592417817098-8f3d6eb19675?auto=format&fit=crop&q=80&w=400'
  },
  { 
    id: 'exp_102', 
    farmer: 'Ramdas Patel', 
    crop: 'Tomato', 
    disease: 'Early Blight', 
    symptoms: 'Target-like brown concentric rings on older leaves first. Stem lesions forming.',
    aiConfidence: '87%',
    aiTreatment: 'Mancozeb or Chlorothalonil sprays. Prune lower diseased leaves.',
    status: 'Pending Verification',
    imgUrl: 'https://images.unsplash.com/photo-1592417817098-8f3d6eb19675?auto=format&fit=crop&q=80&w=400'
  }
];

export default function ExpertLayout() {
  const { user, logout } = useApp();
  const [activeTab, setActiveTab] = useState<'pending' | 'diagnose' | 'history' | 'profile'>('pending');
  const [cases, setCases] = useState(INITIAL_EXPERT_CASES);
  const [selectedCaseId, setSelectedCaseId] = useState<string>('exp_101');
  const [expertRecommendation, setExpertRecommendation] = useState('');
  const [customDosage, setCustomDosage] = useState('1.5g per Liter of water');
  const [diagnosticVerified, setDiagnosticVerified] = useState(false);
  const [history, setHistory] = useState([
    { id: 'hist_50', farmer: 'Anil Deshmukh', crop: 'Cotton', disease: 'Boll Rot', recommendation: 'Streptocycline + Copper Oxychloride spray immediately', date: '2026-07-02' }
  ]);

  const activeCase = cases.find(c => c.id === selectedCaseId) || cases[0];

  const handleSubmitDiagnosis = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expertRecommendation) return;

    // Add to history
    setHistory(prev => [
      {
        id: `hist_${Date.now()}`,
        farmer: activeCase.farmer,
        crop: activeCase.crop,
        disease: activeCase.disease,
        recommendation: `${expertRecommendation}. Recommended dosage: ${customDosage}`,
        date: new Date().toISOString().split('T')[0]
      },
      ...prev
    ]);

    // Remove from pending cases or mark as complete
    setCases(prev => prev.filter(c => c.id !== activeCase.id));
    setDiagnosticVerified(true);
    setExpertRecommendation('');
    
    // Clear success message after 3 seconds
    setTimeout(() => {
      setDiagnosticVerified(false);
      if (cases.length > 1) {
        setSelectedCaseId(cases.find(c => c.id !== activeCase.id)?.id || '');
      }
    }, 3000);
  };

  const navItems = [
    { id: 'pending', label: 'Pending Cases', icon: Clock },
    { id: 'diagnose', label: 'Diagnosis Panel', icon: Sparkles },
    { id: 'history', label: 'My History', icon: BookOpen },
    { id: 'profile', label: 'Expert Profile', icon: Award },
  ];

  return (
    <div className="min-h-screen bg-brand-bg font-sans text-brand-ink flex flex-col md:flex-row relative overflow-hidden">
      <div className="dot-grid"></div>

      {/* Decorative Expert Purple Glow Sphere */}
      <div className="fixed top-[-20%] left-[-10%] w-[50vw] h-[50vw] rounded-full bg-purple-500/5 blur-[120px] pointer-events-none z-0" />

      {/* Desktop Side Navigation */}
      <aside className="hidden md:flex flex-col justify-between items-center w-28 bg-[#0a0a0c]/95 border-r border-white/5 py-8 px-4 z-40 h-screen sticky top-0 shrink-0">
        <div className="flex flex-col items-center gap-1.5 w-full text-center">
          <div className="bg-purple-500/10 border border-purple-500/20 p-3 rounded-full text-purple-400 shadow-md">
            <Award className="w-6 h-6 filter drop-shadow-[0_0_6px_rgba(168,85,247,0.3)]" />
          </div>
          <span className="text-[10px] font-mono font-black tracking-widest text-white uppercase mt-2">EXPERT</span>
          <span className="text-[8px] font-mono text-purple-400 tracking-widest font-black">// PATHOLOGY</span>
        </div>

        <nav className="flex flex-col gap-5 w-full">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id as any)}
              className={`flex flex-col items-center justify-center w-18 h-18 rounded-3xl transition-all relative group cursor-pointer ${
                activeTab === item.id 
                  ? 'text-purple-400' 
                  : 'text-white/60 hover:text-white'
              }`}
            >
              {activeTab === item.id && (
                <motion.div
                  layoutId="expert-nav-pill"
                  className="absolute inset-0 bg-purple-500/10 border border-purple-500/20 rounded-3xl -z-10"
                  transition={{ type: 'spring', duration: 0.4 }}
                />
              )}
              <item.icon className="w-5.5 h-5.5" />
              <span className="text-[9px] font-semibold mt-1.5 text-center leading-none tracking-tight">{item.label.split(' ')[0]}</span>
            </button>
          ))}
        </nav>

        <button
          onClick={logout}
          className="flex flex-col items-center justify-center w-18 h-18 rounded-3xl text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 transition-all cursor-pointer"
        >
          <LogOut className="w-5.5 h-5.5" />
          <span className="text-[9px] font-semibold mt-1">Logout</span>
        </button>
      </aside>

      {/* Mobile Header bar */}
      <header className="md:hidden bg-[#0a0a0c]/90 border-b border-white/5 p-4 flex items-center justify-between sticky top-0 z-40 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-purple-500/10 text-purple-400 rounded-full border border-purple-500/20">
            <Award className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[10px] font-mono font-black text-white uppercase tracking-widest">EXPERT PORTAL</div>
            <div className="text-[9px] font-mono text-purple-400 font-bold uppercase tracking-widest">DIAGNOSTIC BLOCK</div>
          </div>
        </div>
        <button onClick={logout} className="p-2.5 bg-rose-500/10 text-rose-400 rounded-xl border border-rose-500/20 text-xs font-mono font-bold uppercase cursor-pointer">
          <LogOut className="w-4 h-4" />
        </button>
      </header>

      {/* Main content area */}
      <main className="flex-1 overflow-x-hidden max-w-7xl mx-auto w-full px-4 md:px-8 py-6 md:py-10 z-10 min-h-screen flex flex-col justify-between pb-28 md:pb-10">
        <div>
          {/* Header dashboard banner */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold text-purple-400 uppercase tracking-widest px-2.5 py-1 bg-purple-500/10 border border-purple-500/20 rounded-full">
                  EXPERT LEVEL 3 SENIOR // ADVISORY
                </span>
                <span className="text-[10px] font-mono text-white/50 tracking-widest">DEAL ID: PATH-73</span>
              </div>
              <h1 className="text-3xl font-display font-extrabold text-white mt-1 uppercase tracking-tight">
                {user?.fullName || 'Dr. Ananya Iyer'}
              </h1>
              <p className="text-white/70 text-sm font-medium">Head of Phytopathology - Nashik Agriculture University</p>
            </div>

            <div className="bg-[#0a0a0c] border border-white/5 rounded-2xl px-4 py-2.5 font-mono text-xs flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-purple-400 animate-pulse" />
              <span className="text-white/60">EXPERT STATUS:</span>
              <span className="text-purple-400 font-bold">ONLINE & DISPATCHABLE</span>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {activeTab === 'pending' && (
              /* TAB 1: PENDING CASES FOR DIAGNOSIS */
              <motion.div
                key="pending"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="space-y-6"
              >
                <div className="text-left mb-2">
                  <h3 className="text-xl font-display font-black text-white uppercase tracking-tight">Pending Crop Diagnostics</h3>
                  <p className="text-xs text-white/70">Review farmer-submitted symptomatic photos and AI assessments to produce expert prescriptions</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Cases List */}
                  <div className="lg:col-span-2 space-y-4">
                    {cases.length > 0 ? (
                      cases.map((c) => (
                        <div key={c.id} className="p-5 bg-[#0a0a0c]/80 border border-white/5 hover:border-purple-500/30 rounded-3xl transition-all flex flex-col sm:flex-row gap-5 items-start sm:items-center">
                          <div className="w-full sm:w-28 h-28 shrink-0 bg-white/5 border border-white/10 rounded-2xl overflow-hidden relative">
                            {/* Static high-contrast crop placeholder since we avoid browser iframe block on fetch */}
                            <div className="absolute inset-0 bg-gradient-to-tr from-purple-900/30 to-brand-bg flex items-center justify-center">
                              <Image className="w-8 h-8 text-purple-400/60" />
                            </div>
                          </div>
                          <div className="flex-grow space-y-2">
                            <div className="flex justify-between items-start">
                              <div>
                                <span className="text-[10px] font-mono text-purple-400 font-bold uppercase tracking-wider px-2 py-0.5 bg-purple-500/10 border border-purple-500/20 rounded-full">
                                  {c.crop} Disease Log
                                </span>
                                <h4 className="text-base font-bold text-white mt-1.5">{c.farmer}</h4>
                              </div>
                              <span className="text-xs font-mono text-white/50">{c.id}</span>
                            </div>
                            
                            <p className="text-xs text-white/70 line-clamp-2 leading-relaxed">
                              Symptoms: {c.symptoms}
                            </p>

                            <div className="flex justify-between items-center pt-2 border-t border-white/5 text-[10px] font-mono">
                              <span className="text-emerald-400 font-bold">AI Diagnosis: {c.disease} ({c.aiConfidence})</span>
                              <button 
                                onClick={() => { setSelectedCaseId(c.id); setActiveTab('diagnose'); }}
                                className="text-purple-400 font-bold flex items-center gap-1 hover:underline cursor-pointer"
                              >
                                Diagnosed Case <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-20 bg-[#0a0a0c]/40 border border-dashed border-white/5 rounded-3xl text-sm text-white/40 font-mono">
                        No pending diagnostics found. Excellent job!
                      </div>
                    )}
                  </div>

                  {/* Summary of expertise metrics */}
                  <div>
                    <GlassCard className="p-5 space-y-4">
                      <h4 className="text-sm font-mono font-bold text-white uppercase tracking-wider border-b border-white/5 pb-2">
                        My Diagnostic Performance
                      </h4>
                      <div className="grid grid-cols-2 gap-4 text-center py-2">
                        <div className="p-3 bg-purple-500/5 border border-purple-500/10 rounded-2xl">
                          <span className="text-[10px] text-white/40 font-mono block">VERIFIED CASES</span>
                          <span className="text-2xl font-bold text-white block mt-1">412</span>
                        </div>
                        <div className="p-3 bg-emerald-500/5 border border-emerald-500/10 rounded-2xl">
                          <span className="text-[10px] text-white/40 font-mono block">ACCURACY COEFF</span>
                          <span className="text-2xl font-bold text-emerald-400 block mt-1">98.4%</span>
                        </div>
                      </div>
                      <div className="bg-purple-500/5 p-4 rounded-xl text-xs text-white/70 leading-relaxed font-medium">
                        Your verifications provide reinforcement signals to the local neural crop model, refining autonomous recommendations over time.
                      </div>
                    </GlassCard>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'diagnose' && (
              /* TAB 2: DIAGNOSIS PANEL WITH AI COMPARISON */
              <motion.div
                key="diagnose"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="space-y-6"
              >
                <div className="text-left mb-2">
                  <h3 className="text-xl font-display font-black text-white uppercase tracking-tight">AI & Expert Diagnostic Comparison</h3>
                  <p className="text-xs text-white/70">Validate or refine AI suggestions to issue a legally recognized prescription</p>
                </div>

                {diagnosticVerified && (
                  <motion.div 
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-emerald-200 text-xs font-bold flex items-center gap-2"
                  >
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                    <span>Prescription issued successfully. Farmer notified immediately via mobile push and SMS.</span>
                  </motion.div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Left Column: AI Case Details */}
                  <div className="space-y-4">
                    <GlassCard className="p-5 bg-[#0a0a0c]/80 space-y-4">
                      <div className="flex justify-between items-center border-b border-white/5 pb-2">
                        <span className="text-xs font-mono font-bold text-white uppercase">AI Analysis Log</span>
                        <span className="text-xs font-mono text-purple-400 font-bold">{activeCase.id}</span>
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                        <div>
                          <span className="text-white/40 block">FARMER NAME</span>
                          <span className="text-white font-bold block mt-0.5">{activeCase.farmer}</span>
                        </div>
                        <div>
                          <span className="text-white/40 block">CROP TYPE</span>
                          <span className="text-white font-bold block mt-0.5">{activeCase.crop}</span>
                        </div>
                      </div>

                      <div className="space-y-1 bg-black/40 p-4 border border-white/5 rounded-2xl text-xs">
                        <span className="text-white/40 font-mono block">FARMER DESCRIPTION OF SYMPTOMS</span>
                        <p className="text-white font-medium leading-relaxed mt-1">{activeCase.symptoms}</p>
                      </div>

                      <div className="p-4 bg-purple-500/5 border border-purple-500/10 rounded-2xl space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-bold text-purple-400 uppercase tracking-wider font-mono">AI Crop Model Inference</span>
                          <span className="text-xs font-mono text-white/60 bg-white/10 px-2 py-0.5 rounded font-black">{activeCase.aiConfidence} Match</span>
                        </div>
                        <p className="text-xs text-white font-bold font-mono">Predicted Disease: {activeCase.disease}</p>
                        <p className="text-xs text-white/70 font-medium leading-relaxed">Proposed Treatment: {activeCase.aiTreatment}</p>
                      </div>
                    </GlassCard>
                  </div>

                  {/* Right Column: Expert Prescription Input */}
                  <div>
                    <GlassCard className="p-5 bg-[#0c0c0f] border border-purple-500/25 shadow-lg shadow-purple-500/5 space-y-4">
                      <h4 className="text-sm font-mono font-bold text-white uppercase tracking-wider border-b border-white/5 pb-2">
                        Official Expert Prescription Form
                      </h4>

                      <form onSubmit={handleSubmitDiagnosis} className="space-y-4">
                        <div className="space-y-2">
                          <label className="text-[10px] text-white/60 font-mono font-bold uppercase block ml-1">Expert Diagnostic Verdict</label>
                          <textarea 
                            required
                            rows={3}
                            placeholder="Type diagnostic verdict (e.g., Confirm Tomato Early Blight. Mild infestation. Spray Hexaconazole...)"
                            value={expertRecommendation}
                            onChange={(e) => setExpertRecommendation(e.target.value)}
                            className="w-full bg-brand-bg text-white border border-white/10 rounded-2xl py-3 px-4 text-xs font-medium outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-400/5"
                          />
                        </div>

                        <div className="space-y-2">
                          <label className="text-[10px] text-white/60 font-mono font-bold uppercase block ml-1">Dosage & Spray Frequency</label>
                          <input 
                            type="text"
                            required
                            placeholder="e.g. 1.5g per Liter of water, apply early morning"
                            value={customDosage}
                            onChange={(e) => setCustomDosage(e.target.value)}
                            className="w-full bg-brand-bg text-white border border-white/10 rounded-xl py-3 px-4 text-xs font-medium outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-400/5"
                          />
                        </div>

                        <div className="p-3 bg-purple-500/5 border border-purple-500/10 rounded-xl text-[11px] text-purple-300 font-medium leading-relaxed font-mono">
                          ⚡ Legal Disclaimer: By submitting this prescription, you authenticate this advice as an agricultural research officer.
                        </div>

                        <PrimaryButton type="submit" disabled={!expertRecommendation}>
                          Certify & Issue Prescription
                        </PrimaryButton>
                      </form>
                    </GlassCard>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'history' && (
              /* TAB 3: DIAGNOSTIC HISTORY LOG */
              <motion.div
                key="history"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="space-y-6"
              >
                <div className="text-left mb-2">
                  <h3 className="text-xl font-display font-black text-white uppercase tracking-tight">Prescription Audit History</h3>
                  <p className="text-xs text-white/70">Historical records of diagnostic verdicts filed by you</p>
                </div>

                <div className="space-y-3">
                  {history.map((hist) => (
                    <div key={hist.id} className="p-4 bg-[#0a0a0c]/80 border border-white/5 rounded-2xl font-mono text-xs">
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="text-white/40 block">CASE ID: {hist.id}</span>
                          <span className="text-white font-bold block mt-1">{hist.farmer} — {hist.crop} ({hist.disease})</span>
                        </div>
                        <span className="text-[10px] text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded">VERIFIED</span>
                      </div>
                      <div className="mt-2 pt-2 border-t border-white/5 text-white/70 font-sans">
                        <strong>Advice issued:</strong> {hist.recommendation}
                      </div>
                      <div className="mt-2 text-[9px] text-white/30 text-right uppercase">
                        SUBMITTED DATE: {hist.date}
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {activeTab === 'profile' && (
              /* TAB 4: PROFILE */
              <motion.div
                key="profile"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="max-w-xl"
              >
                <GlassCard className="p-6 space-y-6">
                  <h3 className="text-xl font-display font-black text-white uppercase tracking-tight border-b border-white/5 pb-3">Expert Credentials</h3>
                  
                  <div className="grid grid-cols-2 gap-4 text-xs font-mono">
                    <div>
                      <span className="text-white/40 uppercase block">Full Name</span>
                      <span className="text-white font-bold block mt-1">{user?.fullName || 'Dr. Ananya Iyer'}</span>
                    </div>
                    <div>
                      <span className="text-white/40 uppercase block">Specialization</span>
                      <span className="text-purple-400 font-bold block mt-1">Phytopathology & Crop Nutrition</span>
                    </div>
                    <div>
                      <span className="text-white/40 uppercase block">Expert License</span>
                      <span className="text-white font-bold block mt-1">AG-EXP-93041-NASHIK</span>
                    </div>
                    <div>
                      <span className="text-white/40 uppercase block">Affiliation</span>
                      <span className="text-white font-bold block mt-1">Department of Crop Diagnostics</span>
                    </div>
                  </div>

                  <div className="bg-purple-500/5 p-4 border border-purple-500/10 rounded-2xl space-y-2">
                    <span className="text-[10px] font-mono font-bold text-purple-400 block uppercase tracking-wider">Reinforcement Learning Block</span>
                    <p className="text-xs text-white/70 font-medium">
                      Your expert edits directly update the neural crop disease vectors used by the mobile client model, optimizing resolution precision for remote villages.
                    </p>
                  </div>
                </GlassCard>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Dynamic Mobile Bottom Tabs */}
        <nav className="md:hidden fixed bottom-5 left-4 right-4 z-50 bg-[#0a0a0c]/90 backdrop-blur-3xl border border-white/10 rounded-[24px] shadow-lg py-3 px-2 flex justify-around">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id as any)}
              className={`flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                activeTab === item.id ? 'text-purple-400' : 'text-white/55'
              }`}
            >
              <item.icon className="w-5 h-5" />
              <span className="text-[9px] font-bold tracking-tight leading-none">{item.label.split(' ')[0]}</span>
            </button>
          ))}
        </nav>

        {/* Global Expert Footer */}
        <footer className="mt-12 text-center text-[10px] font-mono tracking-widest text-white/30 uppercase select-none pb-4">
          © KRISHISAARTHI // REGISTERED EXPERTS SYSTEM // 2026
        </footer>
      </main>
    </div>
  );
}
