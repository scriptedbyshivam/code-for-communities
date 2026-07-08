import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { 
  Building2, Users, Briefcase, FileSpreadsheet, BarChart2, ShieldAlert, LogOut, 
  MapPin, UserCheck, Trash2, PlusCircle, Database, Search, ArrowUpRight, Bell, Settings 
} from 'lucide-react';
import { GlassCard, PrimaryButton } from '../UI';
import { motion, AnimatePresence } from 'motion/react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';

const INITIAL_OFFICERS = [
  { id: 'off_001', name: 'Vikram Singh', village: 'Vadalibhoi Sector', status: 'Active', load: '14 cases' },
  { id: 'off_002', name: 'Sunita Patil', village: 'Niphad Sector', status: 'Active', load: '22 cases' },
  { id: 'off_003', name: 'Rajesh Shinde', village: 'Chandwad Sector', status: 'Idle', load: '5 cases' },
];

const INITIAL_EXPERTS = [
  { id: 'exp_01', name: 'Dr. Ananya Iyer', spec: 'Phytopathology', status: 'Assigned', load: '4 cases' },
  { id: 'exp_02', name: 'Dr. R. K. Prasad', spec: 'Entomology', status: 'Assigned', load: '2 cases' },
  { id: 'exp_03', name: 'Prof. Meera Sen', spec: 'Soil Chemist', status: 'Available', load: '0 cases' },
];

const METRICS_DATA = [
  { name: 'Vadalibhoi', Farmers: 112, ActiveCases: 14, ResolvedCases: 80 },
  { name: 'Chandwad', Farmers: 98, ActiveCases: 5, ResolvedCases: 45 },
  { name: 'Niphad', Farmers: 180, ActiveCases: 22, ResolvedCases: 120 },
  { name: 'Dindori', Farmers: 145, ActiveCases: 8, ResolvedCases: 95 },
];

export default function DistrictAdminLayout() {
  const { user, logout } = useApp();
  const [activeTab, setActiveTab] = useState<'overview' | 'officers' | 'experts' | 'datasets' | 'settings'>('overview');
  
  const [officers, setOfficers] = useState(INITIAL_OFFICERS);
  const [experts, setExperts] = useState(INITIAL_EXPERTS);
  
  // Add Officer states
  const [showAddOfficer, setShowAddOfficer] = useState(false);
  const [newOffName, setNewOffName] = useState('');
  const [newOffSector, setNewOffSector] = useState('');
  
  // Dataset import states
  const [datasetName, setDatasetName] = useState('');
  const [datasetRecords, setDatasetRecords] = useState('142 records');
  const [datasetHistory, setDatasetHistory] = useState([
    { name: 'mandi_prices_july_2026.csv', size: '24KB', date: '2026-07-05', status: 'Synced' },
    { name: 'landsat_indices_dindori.json', size: '184KB', date: '2026-07-02', status: 'Synced' }
  ]);

  const handleAddOfficer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOffName || !newOffSector) return;

    setOfficers(prev => [
      ...prev,
      {
        id: `off_00${prev.length + 1}`,
        name: newOffName,
        village: newOffSector,
        status: 'Active',
        load: '0 cases'
      }
    ]);

    setNewOffName('');
    setNewOffSector('');
    setShowAddOfficer(false);
  };

  const handleRemoveOfficer = (id: string) => {
    setOfficers(prev => prev.filter(o => o.id !== id));
  };

  const handleImportDataset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!datasetName) return;

    setDatasetHistory(prev => [
      {
        name: datasetName.endsWith('.csv') ? datasetName : `${datasetName}.csv`,
        size: '42KB',
        date: new Date().toISOString().split('T')[0],
        status: 'Synced'
      },
      ...prev
    ]);

    setDatasetName('');
  };

  const navItems = [
    { id: 'overview', label: 'Performance', icon: BarChart2 },
    { id: 'officers', label: 'Officers', icon: Users },
    { id: 'experts', label: 'Experts', icon: Briefcase },
    { id: 'datasets', label: 'Datasets', icon: FileSpreadsheet },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-brand-bg font-sans text-brand-ink flex flex-col md:flex-row relative overflow-hidden">
      <div className="dot-grid"></div>

      {/* Decorative Admin Orange Glow Sphere */}
      <div className="fixed top-[-20%] left-[-10%] w-[50vw] h-[50vw] rounded-full bg-orange-500/5 blur-[120px] pointer-events-none z-0" />

      {/* Desktop Side Navigation */}
      <aside className="hidden md:flex flex-col justify-between items-center w-28 bg-[#0a0a0c]/95 border-r border-white/5 py-8 px-4 z-40 h-screen sticky top-0 shrink-0">
        <div className="flex flex-col items-center gap-1.5 w-full text-center">
          <div className="bg-orange-500/10 border border-orange-500/20 p-3 rounded-full text-orange-400 shadow-md">
            <Building2 className="w-6 h-6 filter drop-shadow-[0_0_6px_rgba(251,146,60,0.3)]" />
          </div>
          <span className="text-[10px] font-mono font-black tracking-widest text-white uppercase mt-2">ADMIN</span>
          <span className="text-[8px] font-mono text-orange-400 tracking-widest font-black">// DISTRICT B</span>
        </div>

        <nav className="flex flex-col gap-5 w-full">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id as any)}
              className={`flex flex-col items-center justify-center w-18 h-18 rounded-3xl transition-all relative group cursor-pointer ${
                activeTab === item.id 
                  ? 'text-orange-400' 
                  : 'text-white/60 hover:text-white'
              }`}
            >
              {activeTab === item.id && (
                <motion.div
                  layoutId="admin-nav-pill"
                  className="absolute inset-0 bg-orange-500/10 border border-orange-500/20 rounded-3xl -z-10"
                  transition={{ type: 'spring', duration: 0.4 }}
                />
              )}
              <item.icon className="w-5.5 h-5.5" />
              <span className="text-[9px] font-semibold mt-1.5 text-center leading-none tracking-tight">{item.label}</span>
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
          <div className="p-2 bg-orange-500/10 text-orange-400 rounded-full border border-orange-500/20">
            <Building2 className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[10px] font-mono font-black text-white uppercase tracking-widest">DISTRICT PANEL</div>
            <div className="text-[9px] font-mono text-orange-400 font-bold uppercase tracking-widest">NASHIK DISTRICT</div>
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
                <span className="text-xs font-mono font-bold text-orange-400 uppercase tracking-widest px-2.5 py-1 bg-orange-500/10 border border-orange-500/20 rounded-full">
                  DISTRICT COMMISSIONER CONTEXT
                </span>
                <span className="text-[10px] font-mono text-white/50 tracking-widest">NASHIK DIV S-2</span>
              </div>
              <h1 className="text-3xl font-display font-extrabold text-white mt-1 uppercase tracking-tight">
                {user?.fullName || 'District Admin'}
              </h1>
              <p className="text-white/70 text-sm font-medium">Chief Agricultural Director - District Extension Head</p>
            </div>

            <div className="bg-[#0a0a0c] border border-white/5 rounded-2xl px-4 py-2.5 font-mono text-xs flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-orange-400 animate-pulse" />
              <span className="text-white/60">SYS COGNITIVE METRICS:</span>
              <span className="text-orange-400 font-bold">100% HEALTHY</span>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {activeTab === 'overview' && (
              /* TAB 1: DISTRICT OVERVIEW & CHARTS */
              <motion.div
                key="overview"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="space-y-6"
              >
                {/* Metrics top banner */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <GlassCard className="p-5 border-l-4 border-l-orange-500 bg-[#0a0a0c]/75">
                    <span className="text-[10px] font-mono font-bold text-white/50 uppercase tracking-wider block">Jurisdiction Officers</span>
                    <span className="text-3xl font-sans font-black text-white block mt-1">{officers.length}</span>
                    <span className="text-[9px] font-mono text-orange-400 font-bold block mt-1">ALL ON-DUTY</span>
                  </GlassCard>
                  <GlassCard className="p-5 border-l-4 border-l-purple-500 bg-[#0a0a0c]/75">
                    <span className="text-[10px] font-mono font-bold text-white/50 uppercase tracking-wider block">Agronomy Experts</span>
                    <span className="text-3xl font-sans font-black text-white block mt-1">{experts.length}</span>
                    <span className="text-[9px] font-mono text-purple-400 font-bold block mt-1">PATHOLOGY CO-ORDINATION</span>
                  </GlassCard>
                  <GlassCard className="p-5 border-l-4 border-l-emerald-500 bg-[#0a0a0c]/75">
                    <span className="text-[10px] font-mono font-bold text-white/50 uppercase tracking-wider block">Total District Cases</span>
                    <span className="text-3xl font-sans font-black text-white block mt-1">344</span>
                    <span className="text-[9px] font-mono text-emerald-400 font-bold block mt-1">92% RESOLVED RATE</span>
                  </GlassCard>
                  <GlassCard className="p-5 border-l-4 border-l-amber-500 bg-[#0a0a0c]/75">
                    <span className="text-[10px] font-mono font-bold text-white/50 uppercase tracking-wider block">Active Datasets</span>
                    <span className="text-3xl font-sans font-black text-white block mt-1">12</span>
                    <span className="text-[9px] font-mono text-amber-400 font-bold block mt-1">LANDSAT SECURED</span>
                  </GlassCard>
                </div>

                {/* District metrics charts */}
                <GlassCard className="p-5 bg-[#0a0a0c]/80 border border-white/5">
                  <div className="mb-4">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-orange-400">District Extension Analytics</span>
                  </div>
                  <div className="w-full h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={METRICS_DATA} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <XAxis dataKey="name" stroke="#666" fontSize={9} fontClassName="font-mono" />
                        <YAxis stroke="#666" fontSize={9} fontClassName="font-mono" />
                        <Tooltip contentStyle={{ backgroundColor: '#0a0a0c', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px', fontSize: '11px', color: '#fff' }} />
                        <Legend wrapperStyle={{ fontSize: '10px', fontFamily: 'monospace' }} />
                        <Bar dataKey="Farmers" fill="#fb923c" name="Enrolled Farmers" />
                        <Bar dataKey="ActiveCases" fill="#f87171" name="Infection Cases" />
                        <Bar dataKey="ResolvedCases" fill="#4ade80" name="Resolved Cases" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </GlassCard>
              </motion.div>
            )}

            {activeTab === 'officers' && (
              /* TAB 2: OFFICER DIRECTORY & ASSIGNMENT */
              <motion.div
                key="officers"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="space-y-6"
              >
                <div className="flex justify-between items-center mb-2">
                  <div>
                    <h3 className="text-xl font-display font-black text-white uppercase tracking-tight">Extension Officer Directory</h3>
                    <p className="text-xs text-white/70">Create, deploy, and evaluate agricultural officers across active sectors</p>
                  </div>
                  <button 
                    onClick={() => setShowAddOfficer(!showAddOfficer)}
                    className="py-2.5 px-4 bg-orange-500/10 hover:bg-orange-500/20 text-orange-400 border border-orange-500/20 rounded-full font-mono text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <PlusCircle className="w-4 h-4" /> Add Extension Officer
                  </button>
                </div>

                {showAddOfficer && (
                  <motion.form 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    onSubmit={handleAddOfficer}
                    className="p-5 bg-[#0a0a0c] border border-orange-500/20 rounded-3xl space-y-4 max-w-xl"
                  >
                    <h4 className="text-xs font-mono font-bold text-white uppercase tracking-wider">Register Extension Officer Credentials</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-[10px] text-white/60 font-mono block">Officer Full Name</label>
                        <input 
                          type="text" 
                          required
                          placeholder="e.g., Sunita Deshmukh" 
                          value={newOffName} 
                          onChange={(e) => setNewOffName(e.target.value)}
                          className="w-full bg-brand-bg text-white border border-white/10 rounded-xl py-3 px-4 text-xs font-medium outline-none focus:border-orange-400"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] text-white/60 font-mono block">Assigned Sector/Village</label>
                        <input 
                          type="text" 
                          required
                          placeholder="e.g., Niphad Sector" 
                          value={newOffSector} 
                          onChange={(e) => setNewOffSector(e.target.value)}
                          className="w-full bg-brand-bg text-white border border-white/10 rounded-xl py-3 px-4 text-xs font-medium outline-none focus:border-orange-400"
                        />
                      </div>
                    </div>
                    <div className="flex gap-3">
                      <PrimaryButton type="submit">Submit Registration</PrimaryButton>
                      <button type="button" onClick={() => setShowAddOfficer(false)} className="py-3 px-6 border border-white/10 rounded-full text-xs text-white/60 font-mono font-bold hover:bg-white/5 transition-all cursor-pointer">
                        Cancel
                      </button>
                    </div>
                  </motion.form>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {officers.map((off) => (
                    <GlassCard key={off.id} className="p-5 bg-[#0a0a0c]/80 border border-white/5 space-y-4 relative group hover:border-orange-500/20 transition-all">
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="text-[10px] font-mono text-orange-400 font-bold bg-orange-500/10 px-2 py-0.5 rounded-full border border-orange-500/10">{off.id}</span>
                          <h4 className="text-base font-bold text-white mt-2">{off.name}</h4>
                          <span className="text-xs text-white/50 font-medium block mt-0.5">{off.village}</span>
                        </div>
                        <button 
                          onClick={() => handleRemoveOfficer(off.id)}
                          className="p-2 text-white/40 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-all cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex justify-between items-center text-[10px] font-mono pt-3 border-t border-white/5">
                        <span className="text-emerald-400 flex items-center gap-1">● {off.status}</span>
                        <span className="text-white/40">{off.load} active</span>
                      </div>
                    </GlassCard>
                  ))}
                </div>
              </motion.div>
            )}

            {activeTab === 'experts' && (
              /* TAB 3: EXPERT DIRECTORY */
              <motion.div
                key="experts"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="space-y-6"
              >
                <div className="text-left mb-2">
                  <h3 className="text-xl font-display font-black text-white uppercase tracking-tight">Agronomy Research Experts</h3>
                  <p className="text-xs text-white/70">Certified diagnostic panel specialized in plant pathology and agricultural soil vectors</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {experts.map((exp) => (
                    <GlassCard key={exp.id} className="p-5 bg-[#0a0a0c]/80 border border-white/5 space-y-4 hover:border-orange-500/20 transition-all">
                      <div>
                        <span className="text-[10px] font-mono text-purple-400 font-bold bg-purple-500/10 px-2 py-0.5 rounded-full border border-purple-500/10">{exp.spec}</span>
                        <h4 className="text-base font-bold text-white mt-2">{exp.name}</h4>
                        <span className="text-xs text-white/40 font-mono block mt-1">ID: {exp.id}</span>
                      </div>

                      <div className="flex justify-between items-center text-[10px] font-mono pt-3 border-t border-white/5">
                        <span className="text-purple-400">● {exp.status}</span>
                        <span className="text-white/40">{exp.load} cases active</span>
                      </div>
                    </GlassCard>
                  ))}
                </div>
              </motion.div>
            )}

            {activeTab === 'datasets' && (
              /* TAB 4: DATASET MANAGEMENT */
              <motion.div
                key="datasets"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="space-y-6"
              >
                <div className="text-left mb-2">
                  <h3 className="text-xl font-display font-black text-white uppercase tracking-tight">Dataset Control Panel</h3>
                  <p className="text-xs text-white/70">Upload or synchronize regional commodity rates and Landsat radar datasets</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Upload Form */}
                  <div>
                    <GlassCard className="p-5 bg-[#0c0c0f] border border-orange-500/20 space-y-4">
                      <h4 className="text-sm font-mono font-bold text-white uppercase tracking-wider border-b border-white/5 pb-2">
                        Synchronize Dataset CSV
                      </h4>

                      <form onSubmit={handleImportDataset} className="space-y-4">
                        <div className="space-y-2">
                          <label className="text-[10px] text-white/60 font-mono block ml-1">Dataset File Name</label>
                          <input 
                            type="text" 
                            required
                            placeholder="e.g., wheat_mandi_prices_nashik.csv" 
                            value={datasetName}
                            onChange={(e) => setDatasetName(e.target.value)}
                            className="w-full bg-brand-bg text-white border border-white/10 rounded-xl py-3 px-4 text-xs font-medium outline-none focus:border-orange-400"
                          />
                        </div>

                        <div className="space-y-2">
                          <label className="text-[10px] text-white/60 font-mono block ml-1">Target Records Estimate</label>
                          <input 
                            type="text" 
                            disabled
                            value={datasetRecords}
                            className="w-full bg-[#0a0a0c] text-white/40 border border-white/10 rounded-xl py-3 px-4 text-xs font-mono font-bold outline-none cursor-not-allowed"
                          />
                        </div>

                        <PrimaryButton type="submit" disabled={!datasetName}>
                          Synchronize Database Block
                        </PrimaryButton>
                      </form>
                    </GlassCard>
                  </div>

                  {/* Sync History list */}
                  <div className="lg:col-span-2 space-y-3">
                    <h4 className="text-sm font-mono font-bold text-white uppercase tracking-wider pl-1">Active Synchronizations</h4>
                    {datasetHistory.map((hist) => (
                      <div key={hist.name} className="p-4 bg-[#0a0a0c]/80 border border-white/5 rounded-2xl flex items-center justify-between font-mono text-xs">
                        <div className="flex items-center gap-3">
                          <Database className="w-5 h-5 text-orange-400 shrink-0" />
                          <div>
                            <span className="text-white font-bold block">{hist.name}</span>
                            <span className="text-[10px] text-white/40 block mt-0.5">SIZE: {hist.size} | UPLOADED: {hist.date}</span>
                          </div>
                        </div>
                        <span className="text-[10px] text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/10">{hist.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'settings' && (
              /* TAB 5: SETTINGS */
              <motion.div
                key="settings"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="max-w-2xl"
              >
                <GlassCard className="p-6 space-y-6">
                  <h3 className="text-xl font-display font-black text-white uppercase tracking-tight border-b border-white/5 pb-3">District Authority Credentials</h3>
                  
                  <div className="grid grid-cols-2 gap-4 text-xs font-mono">
                    <div>
                      <span className="text-white/40 uppercase block">Full Name</span>
                      <span className="text-white font-bold block mt-1">{user?.fullName || 'District Administrator'}</span>
                    </div>
                    <div>
                      <span className="text-white/40 uppercase block">Jurisdiction Scope</span>
                      <span className="text-orange-400 font-bold block mt-1">District extension directorate</span>
                    </div>
                    <div>
                      <span className="text-white/40 uppercase block">Commission License</span>
                      <span className="text-white font-bold block mt-1">AG-COMM-DIST-NASHIK-992</span>
                    </div>
                    <div>
                      <span className="text-white/40 uppercase block">Administrative level</span>
                      <span className="text-white font-bold block mt-1">Grade-A Public Agronomy Director</span>
                    </div>
                  </div>

                  <div className="bg-orange-500/5 p-4 border border-orange-500/10 rounded-2xl space-y-2">
                    <span className="text-[10px] font-mono font-bold text-orange-400 block uppercase tracking-wider">Access Security Block</span>
                    <p className="text-xs text-white/70 font-medium">
                      Your credentials are bound strictly to extension officers and specialists within your geolocated sector. You cannot override security rules or access remote database configs.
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
                activeTab === item.id ? 'text-orange-400' : 'text-white/55'
              }`}
            >
              <item.icon className="w-5 h-5" />
              <span className="text-[9px] font-bold tracking-tight leading-none">{item.label}</span>
            </button>
          ))}
        </nav>

        {/* Global District Admin Footer */}
        <footer className="mt-12 text-center text-[10px] font-mono tracking-widest text-white/30 uppercase select-none pb-4">
          © KRISHISAARTHI // DISTRICT COMMISSIONER BOARD // 2026
        </footer>
      </main>
    </div>
  );
}
