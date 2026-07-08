import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { 
  Home, Map, Inbox, AlertTriangle, BarChart3, CloudSun, UserCheck, Bell, Settings, LogOut, 
  MapPin, CheckCircle, Clock, Send, Users, ShieldAlert, Cpu 
} from 'lucide-react';
import { GlassCard, PrimaryButton } from '../UI';
import { motion, AnimatePresence } from 'motion/react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';

const VILLAGE_STATS = [
  { village: 'Vadalibhoi', cases: 14, activeFarmers: 112, generalHealth: '88%' },
  { village: 'Chandwad', cases: 5, activeFarmers: 98, generalHealth: '94%' },
  { village: 'Niphad', cases: 22, activeFarmers: 180, generalHealth: '76%' },
  { village: 'Dindori', cases: 8, activeFarmers: 145, generalHealth: '91%' },
];

const INITIAL_CASES = [
  { id: 'case_101', farmer: 'Suresh Patil', village: 'Vadalibhoi', crop: 'Tomato', disease: 'Early Blight', severity: 'high', status: 'Pending Assignment', date: '2026-07-06' },
  { id: 'case_102', farmer: 'Harish Rao', village: 'Niphad', crop: 'Grapes', disease: 'Powdery Mildew', severity: 'critical', status: 'Pending Assignment', date: '2026-07-06' },
  { id: 'case_103', farmer: 'Devendra Shinde', village: 'Dindori', crop: 'Onion', disease: 'Purple Blotch', severity: 'medium', status: 'Assigned to Dr. Ananya', date: '2026-07-05' },
];

const ANALYTICS_DATA = [
  { name: 'June 30', cases: 12, resolved: 8 },
  { name: 'July 1', cases: 18, resolved: 14 },
  { name: 'July 2', cases: 15, resolved: 12 },
  { name: 'July 3', cases: 24, resolved: 16 },
  { name: 'July 4', cases: 30, resolved: 22 },
  { name: 'July 5', cases: 22, resolved: 19 },
  { name: 'July 6', cases: 35, resolved: 26 },
];

export default function OfficerLayout() {
  const { user, logout } = useApp();
  const [activeTab, setActiveTab] = useState<'home' | 'heatmap' | 'requests' | 'analytics' | 'settings'>('home');
  const [cases, setCases] = useState(INITIAL_CASES);
  const [selectedCase, setSelectedCase] = useState<string | null>(null);
  const [assignedExpert, setAssignedExpert] = useState('');
  const [notifications, setNotifications] = useState([
    { id: 1, title: 'Critical Alert: Niphad Village', msg: 'Grape Powdery Mildew cases increased by 15% this week.', time: '10m ago' },
    { id: 2, title: 'Expert Advice Filed', msg: 'Dr. Ananya submitted advice for Devendra Shinde onion plot.', time: '2h ago' }
  ]);

  const handleAssignExpert = (caseId: string) => {
    if (!assignedExpert) return;
    setCases(prev => prev.map(c => c.id === caseId ? { ...c, status: `Assigned to ${assignedExpert}` } : c));
    setNotifications(prev => [
      { id: Date.now(), title: 'Expert Assigned Successfully', msg: `Case ${caseId} assigned to ${assignedExpert}.`, time: 'Just now' },
      ...prev
    ]);
    setSelectedCase(null);
    setAssignedExpert('');
  };

  const navItems = [
    { id: 'home', label: 'Village Hub', icon: Home },
    { id: 'heatmap', label: 'Disease Map', icon: Map },
    { id: 'requests', label: 'Farmer Requests', icon: Inbox },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-brand-bg font-sans text-brand-ink flex flex-col md:flex-row relative overflow-hidden">
      <div className="dot-grid"></div>

      {/* Decorative Officer Blue Glow Sphere */}
      <div className="fixed top-[-20%] left-[-10%] w-[50vw] h-[50vw] rounded-full bg-blue-500/5 blur-[120px] pointer-events-none z-0" />

      {/* Desktop Side Navigation */}
      <aside className="hidden md:flex flex-col justify-between items-center w-28 bg-[#0a0a0c]/95 border-r border-white/5 py-8 px-4 z-40 h-screen sticky top-0 shrink-0">
        <div className="flex flex-col items-center gap-1.5 w-full text-center">
          <div className="bg-blue-500/10 border border-blue-500/20 p-3 rounded-full text-blue-400 shadow-md">
            <Users className="w-6 h-6 filter drop-shadow-[0_0_6px_rgba(59,130,246,0.3)]" />
          </div>
          <span className="text-[10px] font-mono font-black tracking-widest text-white uppercase mt-2">OFFICER</span>
          <span className="text-[8px] font-mono text-blue-400 tracking-widest font-black">// REGION A</span>
        </div>

        <nav className="flex flex-col gap-5 w-full">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id as any)}
              className={`flex flex-col items-center justify-center w-18 h-18 rounded-3xl transition-all relative group cursor-pointer ${
                activeTab === item.id 
                  ? 'text-blue-400' 
                  : 'text-white/60 hover:text-white'
              }`}
            >
              {activeTab === item.id && (
                <motion.div
                  layoutId="officer-nav-pill"
                  className="absolute inset-0 bg-blue-500/10 border border-blue-500/20 rounded-3xl -z-10"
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
          <div className="p-2 bg-blue-500/10 text-blue-400 rounded-full border border-blue-500/20">
            <Users className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[10px] font-mono font-black text-white uppercase tracking-widest">OFFICER HUB</div>
            <div className="text-[9px] font-mono text-blue-400 font-bold uppercase tracking-widest">NASHIK REGION</div>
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
                <span className="text-xs font-mono font-bold text-blue-400 uppercase tracking-widest px-2.5 py-1 bg-blue-500/10 border border-blue-500/20 rounded-full">
                  OFFICIAL ACCESS // ACTIVE
                </span>
                <span className="text-[10px] font-mono text-white/50 tracking-widest">JURISDICTION: 4 VILLAGES</span>
              </div>
              <h1 className="text-3xl font-display font-extrabold text-white mt-1 uppercase tracking-tight">
                {user?.fullName || 'Agriculture Officer'}
              </h1>
              <p className="text-white/70 text-sm font-medium">Nashik District Agricultural Extension Wing</p>
            </div>

            <div className="flex items-center gap-3">
              <div className="bg-[#0a0a0c] border border-white/5 rounded-2xl px-4 py-2.5 font-mono text-xs flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
                <span className="text-white/60">GPS GRID LOCKED:</span>
                <span className="text-blue-400 font-bold">20.2526° N</span>
              </div>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {activeTab === 'home' && (
              /* TAB 1: VILLAGE HUB DASHBOARD */
              <motion.div
                key="home"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="space-y-6"
              >
                {/* Statistics Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <GlassCard className="p-5 border-l-4 border-l-blue-500 bg-[#0a0a0c]/70">
                    <div className="text-xs font-mono font-bold text-white/50 uppercase tracking-widest">Active Farmers</div>
                    <div className="text-3xl font-sans font-black text-white mt-1">535</div>
                    <div className="text-[10px] font-mono text-blue-400 mt-1 font-bold">↑ 8% THIS SEASON</div>
                  </GlassCard>
                  <GlassCard className="p-5 border-l-4 border-l-amber-500 bg-[#0a0a0c]/70">
                    <div className="text-xs font-mono font-bold text-white/50 uppercase tracking-widest">Active Infections</div>
                    <div className="text-3xl font-sans font-black text-white mt-1">41</div>
                    <div className="text-[10px] font-mono text-amber-400 mt-1 font-bold">14 CRITICAL CASES</div>
                  </GlassCard>
                  <GlassCard className="p-5 border-l-4 border-l-emerald-500 bg-[#0a0a0c]/70">
                    <div className="text-xs font-mono font-bold text-white/50 uppercase tracking-widest">Crop Health Index</div>
                    <div className="text-3xl font-sans font-black text-white mt-1">87%</div>
                    <div className="text-[10px] font-mono text-emerald-400 mt-1 font-bold">OPTIMAL CLIMATE COEFF</div>
                  </GlassCard>
                  <GlassCard className="p-5 border-l-4 border-l-purple-500 bg-[#0a0a0c]/70">
                    <div className="text-xs font-mono font-bold text-white/50 uppercase tracking-widest">Experts Deployed</div>
                    <div className="text-3xl font-sans font-black text-white mt-1">8</div>
                    <div className="text-[10px] font-mono text-purple-400 mt-1 font-bold">94% ASSIGNMENT RATE</div>
                  </GlassCard>
                </div>

                {/* Village list and quick alerts */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-2">
                    <h3 className="text-lg font-display font-extrabold text-white mb-4 uppercase tracking-wider">Village Jurisdiction Summary</h3>
                    <div className="space-y-3">
                      {VILLAGE_STATS.map((val) => (
                        <div key={val.village} className="flex items-center justify-between p-4 bg-[#0a0a0c]/80 border border-white/5 hover:border-blue-500/20 rounded-2xl transition-all">
                          <div className="flex items-center gap-3">
                            <MapPin className="w-5 h-5 text-blue-400" />
                            <div>
                              <div className="text-sm font-bold text-white">{val.village}</div>
                              <div className="text-xs text-white/50 font-medium">{val.activeFarmers} Enrolled Farmers</div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-xs font-mono font-bold text-white uppercase tracking-wider">Health Index: <span className="text-emerald-400">{val.generalHealth}</span></div>
                            <div className="text-[10px] font-mono text-rose-400 mt-0.5">{val.cases} Reported Disease Cases</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Officer Notifications / System Alerts */}
                  <div>
                    <h3 className="text-lg font-display font-extrabold text-white mb-4 uppercase tracking-wider">Extension Notifications</h3>
                    <div className="space-y-3">
                      {notifications.map((notif) => (
                        <div key={notif.id} className="p-4 bg-blue-500/5 border border-blue-500/10 rounded-2xl">
                          <div className="flex justify-between items-start">
                            <div className="text-xs font-bold text-blue-400 uppercase tracking-wider font-mono">{notif.title}</div>
                            <span className="text-[9px] font-mono text-white/40">{notif.time}</span>
                          </div>
                          <p className="text-xs text-white/70 mt-1.5 leading-relaxed font-medium">{notif.msg}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'heatmap' && (
              /* TAB 2: DISEASE HEATMAP */
              <motion.div
                key="heatmap"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="space-y-6"
              >
                <div className="text-left mb-2">
                  <h3 className="text-xl font-display font-black text-white uppercase tracking-tight">Active Disease Heatmap</h3>
                  <p className="text-xs text-white/70">Geolocated satellite indices and agricultural scanner data</p>
                </div>

                <GlassCard className="p-6 bg-[#0a0a0c]/80 flex flex-col justify-between relative overflow-hidden min-h-[400px]">
                  {/* Mock Geographic Grid Map Representation */}
                  <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#3b82f6_1.5px,transparent_1.5px)] bg-[size:16px_16px]"></div>
                  
                  <div className="relative z-10 w-full h-80 border border-white/5 rounded-3xl bg-black/60 p-4 flex flex-col justify-between">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-mono font-bold text-blue-400 bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 rounded-full uppercase tracking-widest">NASHIK DISTRICT SECTOR C</span>
                      <span className="text-[10px] font-mono text-white/40">GEO-COORD LOCKED</span>
                    </div>

                    {/* Highly Visual Map Simulation Nodes */}
                    <div className="grid grid-cols-4 gap-4 p-8 relative">
                      {/* Vadalibhoi Node */}
                      <div className="flex flex-col items-center gap-1">
                        <div className="w-14 h-14 rounded-full bg-rose-500/20 border border-rose-500/40 flex items-center justify-center relative animate-pulse">
                          <span className="w-6 h-6 rounded-full bg-rose-500/40 flex items-center justify-center text-rose-100 text-xs font-extrabold font-mono">14</span>
                          <span className="absolute -inset-1 border border-rose-500/20 rounded-full animate-ping"></span>
                        </div>
                        <span className="text-[10px] font-mono font-bold text-white">Vadalibhoi</span>
                        <span className="text-[8px] font-mono text-rose-400 font-bold uppercase tracking-widest leading-none">Tomato Blight</span>
                      </div>

                      {/* Niphad Node */}
                      <div className="flex flex-col items-center gap-1">
                        <div className="w-16 h-16 rounded-full bg-red-500/30 border border-red-500/50 flex items-center justify-center relative">
                          <span className="w-8 h-8 rounded-full bg-red-500/50 flex items-center justify-center text-red-100 text-xs font-extrabold font-mono">22</span>
                          <span className="absolute -inset-2 border border-red-500/20 rounded-full animate-ping"></span>
                        </div>
                        <span className="text-[10px] font-mono font-bold text-white">Niphad</span>
                        <span className="text-[8px] font-mono text-red-400 font-bold uppercase tracking-widest leading-none">Mildew CRIT</span>
                      </div>

                      {/* Chandwad Node */}
                      <div className="flex flex-col items-center gap-1">
                        <div className="w-10 h-10 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center relative">
                          <span className="w-5 h-5 rounded-full bg-amber-500/30 flex items-center justify-center text-amber-100 text-[10px] font-extrabold font-mono">5</span>
                        </div>
                        <span className="text-[10px] font-mono font-bold text-white">Chandwad</span>
                        <span className="text-[8px] font-mono text-amber-400 font-bold uppercase tracking-widest leading-none">Onion Blotch</span>
                      </div>

                      {/* Dindori Node */}
                      <div className="flex flex-col items-center gap-1">
                        <div className="w-12 h-12 rounded-full bg-rose-500/15 border border-rose-500/35 flex items-center justify-center relative animate-pulse">
                          <span className="w-6 h-6 rounded-full bg-rose-500/35 flex items-center justify-center text-rose-100 text-xs font-extrabold font-mono">8</span>
                        </div>
                        <span className="text-[10px] font-mono font-bold text-white">Dindori</span>
                        <span className="text-[8px] font-mono text-rose-400 font-bold uppercase tracking-widest leading-none">Pest Alert</span>
                      </div>
                    </div>

                    <div className="flex justify-between text-[10px] font-mono text-white/50">
                      <span>RADAR SCAN: ACTIVE</span>
                      <span>RESOLUTION: 10M SATELLITE RADIAL</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4 text-center mt-4">
                    <div className="p-3 bg-red-500/5 border border-red-500/10 rounded-2xl">
                      <div className="text-xs text-white/60 font-medium">HIGH RISK AREAS</div>
                      <div className="text-sm font-bold text-red-400 mt-1">2 SECTORS</div>
                    </div>
                    <div className="p-3 bg-amber-500/5 border border-amber-500/10 rounded-2xl">
                      <div className="text-xs text-white/60 font-medium">PREVENTATIVE SPRAYING</div>
                      <div className="text-sm font-bold text-amber-400 mt-1">RECOMMENDED</div>
                    </div>
                    <div className="p-3 bg-emerald-500/5 border border-emerald-500/10 rounded-2xl">
                      <div className="text-xs text-white/60 font-medium">WEATHER FORECAST</div>
                      <div className="text-sm font-bold text-emerald-400 mt-1">HIGH HUMIDITY</div>
                    </div>
                  </div>
                </GlassCard>
              </motion.div>
            )}

            {activeTab === 'requests' && (
              /* TAB 3: FARMER REQUESTS & ASSIGNMENT FLOW */
              <motion.div
                key="requests"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="space-y-6"
              >
                <div className="text-left mb-2">
                  <h3 className="text-xl font-display font-black text-white uppercase tracking-tight">Farmer Extension Requests</h3>
                  <p className="text-xs text-white/70">Assign specialized agronomy experts to diagnose critical crop pathology logs</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Requests list */}
                  <div className="lg:col-span-2 space-y-3">
                    {cases.map((c) => (
                      <div key={c.id} className={`p-4 bg-[#0a0a0c]/80 border rounded-2xl transition-all cursor-pointer hover:border-blue-500/30 ${
                        selectedCase === c.id ? 'border-blue-500 shadow-md' : 'border-white/5'
                      }`} onClick={() => setSelectedCase(c.id)}>
                        <div className="flex justify-between items-start">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-white">{c.farmer}</span>
                              <span className="text-[10px] font-mono text-white/40">// {c.village}</span>
                            </div>
                            <div className="text-xs text-white/70 font-medium mt-1">
                              Crop: <span className="text-white font-bold">{c.crop}</span> | disease: <span className="text-rose-400 font-bold">{c.disease}</span>
                            </div>
                          </div>
                          <span className={`text-[9px] font-mono px-2.5 py-1 rounded-full uppercase tracking-wider border font-bold ${
                            c.severity === 'critical' ? 'bg-red-500/10 text-red-400 border-red-500/20' :
                            c.severity === 'high' ? 'bg-orange-500/10 text-orange-400 border-orange-500/20' :
                            'bg-amber-500/10 text-amber-400 border-amber-500/20'
                          }`}>
                            {c.severity}
                          </span>
                        </div>
                        
                        <div className="flex justify-between items-center mt-3 pt-3 border-t border-white/5 text-[10px] font-mono">
                          <span className="text-white/40">SUBMITTED: {c.date}</span>
                          <span className="text-blue-400 font-bold uppercase">{c.status}</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Expert Assignment Panel */}
                  <div>
                    <GlassCard className="p-5 border border-white/10 relative overflow-hidden bg-[#0c0c0f]">
                      <h4 className="text-sm font-mono font-bold text-white uppercase tracking-wider mb-4 border-b border-white/5 pb-2">
                        Expert Assignment Portal
                      </h4>

                      {selectedCase ? (
                        <div className="space-y-4">
                          <div className="p-3 bg-[#0a0a0c] border border-white/5 rounded-xl text-xs">
                            <span className="text-white/40 block font-mono">SELECTED CASE</span>
                            <span className="text-white font-bold block mt-1">
                              {cases.find(c => c.id === selectedCase)?.farmer} — {cases.find(c => c.id === selectedCase)?.crop} ({cases.find(c => c.id === selectedCase)?.disease})
                            </span>
                          </div>

                          <div className="space-y-2">
                            <label className="text-[10px] text-white/60 font-mono font-bold uppercase block">Select Available Expert</label>
                            <select 
                              value={assignedExpert} 
                              onChange={(e) => setAssignedExpert(e.target.value)}
                              className="w-full bg-[#0a0a0c] text-white border border-white/10 rounded-xl py-3 px-4 text-xs font-mono font-bold outline-none focus:border-blue-400"
                            >
                              <option value="">-- CHOOSE AGRI EXPERT --</option>
                              <option value="Dr. Ananya Iyer (Pathology)">Dr. Ananya Iyer (Pathology)</option>
                              <option value="Dr. R. K. Prasad (Entomology)">Dr. R. K. Prasad (Entomology)</option>
                              <option value="Prof. Meera Sen (Soil Chemistry)">Prof. Meera Sen (Soil Chemistry)</option>
                            </select>
                          </div>

                          <PrimaryButton onClick={() => handleAssignExpert(selectedCase)} disabled={!assignedExpert}>
                            Deploy Expert Advice Order
                          </PrimaryButton>
                        </div>
                      ) : (
                        <div className="text-center py-10 text-xs text-white/40 font-mono">
                          Select a farmer request on the left to deploy diagnostic assignment
                        </div>
                      )}
                    </GlassCard>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'analytics' && (
              /* TAB 4: M3 ANALYTICS CHARTS */
              <motion.div
                key="analytics"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="space-y-6"
              >
                <div className="text-left mb-2">
                  <h3 className="text-xl font-display font-black text-white uppercase tracking-tight">M3 Disease Diagnostic Analytics</h3>
                  <p className="text-xs text-white/70">Track infections and resolution metrics in the active jurisdiction</p>
                </div>

                <GlassCard className="p-5 bg-[#0a0a0c]/80 border border-white/5">
                  <div className="mb-4">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-blue-400">Cases vs Resolution Rate</span>
                  </div>
                  <div className="w-full h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={ANALYTICS_DATA} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <defs>
                          <linearGradient id="colorCases" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#ef4444" stopOpacity={0.2}/>
                            <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                          </linearGradient>
                          <linearGradient id="colorResolved" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2}/>
                            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <XAxis dataKey="name" stroke="#666" fontSize={9} fontClassName="font-mono" />
                        <YAxis stroke="#666" fontSize={9} fontClassName="font-mono" />
                        <Tooltip contentStyle={{ backgroundColor: '#0a0a0c', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px', fontSize: '11px', color: '#fff' }} />
                        <Area type="monotone" dataKey="cases" stroke="#ef4444" strokeWidth={2} fillOpacity={1} fill="url(#colorCases)" name="Reported Cases" />
                        <Area type="monotone" dataKey="resolved" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorResolved)" name="Resolved" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </GlassCard>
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
                  <h3 className="text-xl font-display font-black text-white uppercase tracking-tight border-b border-white/5 pb-3">Officer Profile Credentials</h3>
                  
                  <div className="grid grid-cols-2 gap-4 text-xs font-mono">
                    <div>
                      <span className="text-white/40 uppercase block">Full Name</span>
                      <span className="text-white font-bold block mt-1">{user?.fullName || 'Officer Vikram Singh'}</span>
                    </div>
                    <div>
                      <span className="text-white/40 uppercase block">Official Email</span>
                      <span className="text-white font-bold block mt-1">{user?.email || 'vikram.singh@government.in'}</span>
                    </div>
                    <div>
                      <span className="text-white/40 uppercase block">Badge ID Code</span>
                      <span className="text-blue-400 font-bold block mt-1">AGRI-NASHIK-7399</span>
                    </div>
                    <div>
                      <span className="text-white/40 uppercase block">Jurisdiction Level</span>
                      <span className="text-white font-bold block mt-1">District Extension Officer</span>
                    </div>
                  </div>

                  <div className="bg-blue-500/5 p-4 border border-blue-500/10 rounded-2xl space-y-2">
                    <span className="text-[10px] font-mono font-bold text-blue-400 block uppercase tracking-wider">Access Security Role Block</span>
                    <p className="text-xs text-white/70 font-medium">
                      Your credentials are bound strictly to agricultural audit parameters. You cannot delete primary farmer profiles or modify district magistrate records.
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
                activeTab === item.id ? 'text-blue-400' : 'text-white/55'
              }`}
            >
              <item.icon className="w-5 h-5" />
              <span className="text-[9px] font-bold tracking-tight leading-none">{item.label.split(' ')[0]}</span>
            </button>
          ))}
        </nav>

        {/* Global Officer Footer */}
        <footer className="mt-12 text-center text-[10px] font-mono tracking-widest text-white/30 uppercase select-none pb-4">
          © KRISHISAARTHI // AGRICULTURE OFFICERS INTERFACE // 2026
        </footer>
      </main>
    </div>
  );
}
