import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Map, ShieldAlert, Users, TrendingUp, AlertTriangle, CheckCircle,
  FileText, Download, Send, Phone, MessageSquare, Bell, UserCheck,
  Award, Activity, RefreshCw, Layers, MapPin, Eye, EyeOff, ClipboardList, HelpCircle
} from 'lucide-react';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip,
  BarChart, Bar, CartesianGrid, Legend
} from 'recharts';
import { useApp } from '../context/AppContext';
import { GlassCard, PrimaryButton, SecondaryButton } from '../components/UI';
import { VillageMap } from '../components/VillageMap';

interface VillageStats {
  villageName: string;
  district: string;
  state: string;
  latitude: number;
  longitude: number;
  totalFarms: number;
  activeCrops: Record<string, number>;
  avgNdvi: number;
  avgNdwi: number;
  diseaseHotspotScore: number;
  heatStressHotspotScore: number;
  droughtHotspotScore: number;
  waterStressHotspotScore: number;
  lowVegHotspotScore: number;
  overallRiskScore: number;
  riskTrend: 'RISING' | 'STABLE' | 'FALLING';
}

interface OutbreakAlert {
  id: string;
  title: string;
  severity: 'CRITICAL' | 'HIGH' | 'WARNING';
  confidence: number;
  affectedVillages: string[];
  cropType: string;
  diseaseOrStress: string;
  detectedAt: string;
  suggestedAction: string;
  notifiedCount: number;
  deliveryChannels: string[];
}

interface ExpertCaseReview {
  id: string;
  diagnosisId: string;
  farmerName: string;
  villageName: string;
  cropType: string;
  diseaseName: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  symptomText: string;
  photoUrl?: string;
  status: 'Pending' | 'Under Review' | 'Expert Assigned' | 'Advice Ready' | 'Closed';
  officerName?: string;
  expertAdvice?: string;
  timestamp: string;
  updatedAt: string;
}

const TREND_DATA = [
  { month: 'Jan', LateBlight: 12, LeafBlast: 8, Rust: 4, DroughtStress: 15 },
  { month: 'Feb', LateBlight: 19, LeafBlast: 15, Rust: 11, DroughtStress: 22 },
  { month: 'Mar', LateBlight: 25, LeafBlast: 12, Rust: 18, DroughtStress: 42 },
  { month: 'Apr', LateBlight: 14, LeafBlast: 28, Rust: 22, DroughtStress: 60 },
  { month: 'May', LateBlight: 8, LeafBlast: 35, Rust: 15, DroughtStress: 85 },
  { month: 'Jun', LateBlight: 45, LeafBlast: 48, Rust: 30, DroughtStress: 35 },
  { month: 'Jul', LateBlight: 68, LeafBlast: 52, Rust: 40, DroughtStress: 20 }
];

export function VillageIntelligence() {
  const { user, updateUser } = useApp();
  
  // Simulated Multi-Role Interface
  const [activeRole, setActiveRole] = useState<'farmer' | 'officer'>('officer');
  const [selectedVillage, setSelectedVillage] = useState<string>('Vadalibhoi');
  
  // Data states
  const [villages, setVillages] = useState<VillageStats[]>([]);
  const [outbreaks, setOutbreaks] = useState<OutbreakAlert[]>([]);
  const [expertCases, setExpertCases] = useState<ExpertCaseReview[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Interactive UI states
  const [activeTab, setActiveTab] = useState<'map' | 'outbreaks' | 'expert' | 'reports'>('map');
  const [notifiedStates, setNotifiedStates] = useState<Record<string, { success: boolean; channel: string; payload: any }>>({});
  const [notifyingAlertId, setNotifyingAlertId] = useState<string | null>(null);
  
  // Expert Advisory state
  const [selectedCase, setSelectedCase] = useState<ExpertCaseReview | null>(null);
  const [advisoryNote, setAdvisoryNote] = useState('');
  const [assigneeName, setAssigneeName] = useState('Dr. Sandeep Kumar (KVK)');
  const [isSubmittingAdvisory, setIsSubmittingAdvisory] = useState(false);
  
  // Report builder state
  const [selectedReportType, setSelectedReportType] = useState<'VILLAGE_HEALTH' | 'DISTRICT_SUMMARY' | 'CROP_DISEASE' | 'WEEKLY_ADVISORY'>('VILLAGE_HEALTH');
  const [reportPreview, setReportPreview] = useState<any | null>(null);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);

  const fetchNetworkData = async () => {
    setIsLoading(true);
    try {
      const [resStats, resOutbreaks, resCases] = await Promise.all([
        fetch('/api/village-network/stats'),
        fetch('/api/village-network/outbreaks'),
        fetch('/api/village-network/expert-cases')
      ]);
      
      const statsData = await resStats.json();
      const outbreaksData = await resOutbreaks.json();
      const casesData = await resCases.json();
      
      if (statsData.success) setVillages(statsData.stats);
      if (outbreaksData.success) setOutbreaks(outbreaksData.outbreaks);
      if (casesData.success) setExpertCases(casesData.cases);
    } catch (error) {
      console.error('Failed to load Village network state:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchNetworkData();
  }, []);

  const handleDispatchNotification = async (alertId: string, channel: 'SMS' | 'WhatsApp' | 'Push') => {
    setNotifyingAlertId(alertId);
    try {
      const res = await fetch('/api/village-network/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ alertId, channel })
      });
      const data = await res.json();
      if (data.success) {
        setNotifiedStates(prev => ({
          ...prev,
          [alertId]: { success: true, channel, payload: data.payload }
        }));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setNotifyingAlertId(null);
    }
  };

  const handleSubmitAdvisory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCase || !advisoryNote.trim()) return;
    
    setIsSubmittingAdvisory(true);
    try {
      const res = await fetch('/api/village-network/expert-cases/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          diagnosisId: selectedCase.diagnosisId,
          status: 'Advice Ready',
          advice: advisoryNote,
          officerName: assigneeName
        })
      });
      const data = await res.json();
      if (data.success) {
        setExpertCases(data.cases);
        setSelectedCase(null);
        setAdvisoryNote('');
        fetchNetworkData(); // Refresh and sync
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsSubmittingAdvisory(false);
    }
  };

  const handleGenerateReportPreview = async () => {
    setIsGeneratingReport(true);
    try {
      const res = await fetch(`/api/village-network/reports?type=${selectedReportType}`);
      const data = await res.json();
      if (data.success) {
        setReportPreview(data.report);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsGeneratingReport(false);
    }
  };

  // Converts report data to CSV format
  const convertToCSV = (report: any): string => {
    if (!report) return '';
    const lines: string[] = [];
    
    // Add Metadata Header Section
    lines.push(`"REPORT TITLE","${report.title ? report.title.replace(/"/g, '""') : ''}"`);
    lines.push(`"REPORT ID","${report.reportId || ''}"`);
    lines.push(`"GENERATED AT","${report.generatedAt || ''}"`);
    lines.push(`"SUMMARY","${report.summary ? report.summary.replace(/"/g, '""') : ''}"`);
    lines.push('');
    
    // Add Meta info block
    if (report.meta) {
      lines.push('"META METRICS"');
      Object.entries(report.meta).forEach(([key, val]) => {
        lines.push(`"${key}","${String(val).replace(/"/g, '""')}"`);
      });
      lines.push('');
    }
    
    // Add Data Table
    if (Array.isArray(report.data) && report.data.length > 0) {
      lines.push('"REPORT DATA TABLE"');
      // Get the headers from the keys of the first object
      const headers = Object.keys(report.data[0]);
      lines.push(headers.map(h => `"${h.toUpperCase()}"`).join(','));
      
      report.data.forEach((row: any) => {
        const values = headers.map(header => {
          const val = row[header];
          const valStr = val === null || val === undefined ? '' : String(val);
          return `"${valStr.replace(/"/g, '""')}"`;
        });
        lines.push(values.join(','));
      });
    }
    
    return lines.join('\n');
  };

  // Converts report data to a nicely formatted plain-text document
  const convertToDocument = (report: any): string => {
    if (!report) return '';
    const sections: string[] = [];
    
    sections.push(`================================================================================`);
    sections.push(`REPORT: ${report.title ? report.title.toUpperCase() : 'ANALYTICAL REPORT'}`);
    sections.push(`================================================================================`);
    sections.push(`Report ID:    ${report.reportId || ''}`);
    sections.push(`Generated At: ${report.generatedAt || ''}`);
    sections.push(`Type:         ${report.type || ''}`);
    sections.push(`--------------------------------------------------------------------------------`);
    sections.push(`SUMMARY:\n${report.summary || ''}`);
    sections.push(`--------------------------------------------------------------------------------`);
    
    if (report.meta) {
      sections.push(`METRICS:`);
      Object.entries(report.meta).forEach(([key, val]) => {
        const formattedKey = key
          .replace(/([A-Z])/g, ' $1')
          .replace(/^./, str => str.toUpperCase());
        sections.push(`  - ${formattedKey}: ${val}`);
      });
      sections.push(`--------------------------------------------------------------------------------`);
    }
    
    if (Array.isArray(report.data) && report.data.length > 0) {
      sections.push(`DETAILED REPORT DATA:\n`);
      const headers = Object.keys(report.data[0]);
      
      // Calculate column widths for nice printing
      const colWidths: Record<string, number> = {};
      headers.forEach(h => {
        colWidths[h] = Math.max(h.length, ...report.data.map((row: any) => String(row[h] || '').length));
      });
      
      // Print header row
      const headerRow = headers.map(h => h.toUpperCase().padEnd(colWidths[h])).join('  |  ');
      sections.push(headerRow);
      sections.push(headers.map(h => '-'.repeat(colWidths[h])).join('--|--'));
      
      // Print data rows
      report.data.forEach((row: any) => {
        const rowStr = headers.map(h => String(row[h] ?? '').padEnd(colWidths[h])).join('  |  ');
        sections.push(rowStr);
      });
    }
    
    sections.push(`================================================================================`);
    sections.push(`Generated by Farmsaarthi Village Intelligence Network`);
    sections.push(`================================================================================`);
    
    return sections.join('\n');
  };

  // Triggers immediate browser simulated CSV file download
  const handleDownloadCSV = () => {
    if (!reportPreview) return;
    const csvContent = convertToCSV(reportPreview);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', url);
    downloadAnchor.setAttribute('download', `${reportPreview.type.toLowerCase()}_report_${Date.now()}.csv`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    URL.revokeObjectURL(url);
  };

  // Triggers immediate browser simulated text document download
  const handleDownloadDocument = () => {
    if (!reportPreview) return;
    const docContent = convertToDocument(reportPreview);
    const blob = new Blob([docContent], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', url);
    downloadAnchor.setAttribute('download', `${reportPreview.type.toLowerCase()}_report_${Date.now()}.txt`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    URL.revokeObjectURL(url);
  };

  const activeVillageData = villages.find(v => v.villageName === selectedVillage) || villages[0];

  return (
    <div className="space-y-6 select-none animate-in fade-in duration-300">
      
      {/* 1. Header with Role Sandbox Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-brand-ink/10 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-brand-accent/10 text-brand-accent text-[9px] font-mono font-black uppercase tracking-wider">
              DISTRICT ADVISORY
            </span>
            <span className="w-1.5 h-1.5 bg-brand-accent rounded-full animate-ping" />
          </div>
          <h2 className="font-sans font-black text-2xl text-white tracking-tight mt-1">
            Village Intelligence Network
          </h2>
          <p className="text-xs text-white/70 font-medium">
            Aggregated multispectral hotspots, outbreak detection models, and Agriculture Officer extensions.
          </p>
        </div>

        {/* Role Sandbox Sandbox Toggle */}
        <div className="flex items-center gap-2.5 bg-brand-bg border border-brand-ink/10 p-1 rounded-2xl w-fit self-start">
          <button
            onClick={() => setActiveRole('officer')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold uppercase transition-all cursor-pointer ${
              activeRole === 'officer'
                ? 'bg-brand-ink text-brand-bg shadow-sm'
                : 'text-white/70 hover:text-white'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Agri Officer View</span>
          </button>
          <button
            onClick={() => setActiveRole('farmer')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold uppercase transition-all cursor-pointer ${
              activeRole === 'farmer'
                ? 'bg-brand-ink text-brand-bg shadow-sm'
                : 'text-white/70 hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Farmer Portal</span>
          </button>
        </div>
      </div>

      {/* Loading Overlay */}
      {isLoading && (
        <div className="flex flex-col items-center justify-center py-24 space-y-4">
          <RefreshCw className="w-10 h-10 text-brand-accent animate-spin" />
          <p className="text-xs font-mono font-bold text-white/70 uppercase tracking-widest animate-pulse">
            Sensing village networks and synchronizing telemetry...
          </p>
        </div>
      )}

      {!isLoading && (
        <>
          {/* ========================================================================= */}
          {/* ROLE: AGRICULTURE OFFICER PORTAL */}
          {/* ========================================================================= */}
          {activeRole === 'officer' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* LEFT NAVIGATION COLUMN: Secondary Tabs */}
              <div className="lg:col-span-3 space-y-3">
                <div className="bg-black border border-brand-ink/10 rounded-[28px] p-4.5 space-y-1.5">
                  <span className="block text-[10px] font-mono font-black text-white/70 uppercase tracking-widest mb-3 px-1">
                    Command Control Modules
                  </span>
                  {[
                    { id: 'map', label: 'Village Heatmaps', icon: Map },
                    { id: 'outbreaks', label: 'Outbreak Detection', icon: ShieldAlert, badge: outbreaks.length },
                    { id: 'expert', label: 'Expert Review Queue', icon: ClipboardList, badge: expertCases.filter(c => c.status === 'Pending' || c.status === 'Under Review').length },
                    { id: 'reports', label: 'Download Reports', icon: FileText }
                  ].map(tab => {
                    const Icon = tab.icon;
                    const isActive = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id as any)}
                        className={`w-full flex items-center justify-between p-3.5 rounded-2xl text-xs font-extrabold uppercase tracking-wide transition-all cursor-pointer ${
                          isActive 
                            ? 'bg-brand-ink text-brand-bg shadow-sm' 
                            : 'hover:bg-brand-bg text-white/70 hover:text-white'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <Icon className="w-4 h-4" />
                          <span>{tab.label}</span>
                        </div>
                        {tab.badge && tab.badge > 0 ? (
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-black ${isActive ? 'bg-brand-accent text-white' : 'bg-brand-accent/25 text-brand-accent'}`}>
                            {tab.badge}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>

                {/* Micro metrics card */}
                <div className="bg-brand-bg border border-brand-ink/10 rounded-[28px] p-5 space-y-4">
                  <span className="text-[9px] font-mono font-black text-brand-accent uppercase tracking-widest block">
                    Telemetry Stats
                  </span>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-0.5">
                      <span className="text-[10px] text-white/70 font-mono font-bold">VILLAGES</span>
                      <p className="text-xl font-sans font-black">{villages.length}</p>
                    </div>
                    <div className="space-y-0.5">
                      <span className="text-[10px] text-white/70 font-mono font-bold">TOTAL FARMS</span>
                      <p className="text-xl font-sans font-black">
                        {villages.reduce((sum, v) => sum + v.totalFarms, 0)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* RIGHT CONTENT WORKSPACE */}
              <div className="lg:col-span-9 space-y-6">
                
                {/* TAB 1: INTERACTIVE MAP & VILLAGE HEATMAPS */}
                {activeTab === 'map' && (
                  <div className="space-y-6">
                    
                    {/* SVG INTERACTIVE GEO-MAP CONTAINER */}
                    <GlassCard className="p-6 space-y-4">
                      <div className="flex items-center justify-between border-b border-brand-ink/5 pb-3">
                        <div>
                          <h3 className="font-sans font-black text-base text-white">District Interactive Hotspot Map</h3>
                          <p className="text-[10px] text-white/70 font-semibold font-mono uppercase">
                            NASHIK SECTOR COMMAND // CLICK ON NODES TO ROTATE AGGREGATES
                          </p>
                        </div>
                        <Layers className="w-4.5 h-4.5 text-brand-accent" />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                        
                        {/* Interactive Google Map */}
                        <div className="md:col-span-7 bg-brand-bg border border-brand-ink/10 rounded-[24px] p-2 flex flex-col items-center justify-center relative min-h-[300px]">
                          <VillageMap 
                            villages={villages} 
                            selectedVillage={selectedVillage} 
                            onSelectVillage={setSelectedVillage} 
                          />
                        </div>

                        {/* RIGHT PANE: Selected Village aggregations */}
                        <div className="md:col-span-5 space-y-4">
                          <div className="bg-brand-bg border border-brand-ink/10 rounded-[24px] p-4 space-y-3">
                            <div className="flex items-center justify-between border-b border-brand-ink/5 pb-2">
                              <div>
                                <h4 className="font-sans font-black text-sm text-white">
                                  {activeVillageData.villageName} Aggregates
                                </h4>
                                <p className="text-[10px] font-mono font-bold text-white/70">
                                  {activeVillageData.district}, {activeVillageData.state}
                                </p>
                              </div>
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-black uppercase ${
                                activeVillageData.riskTrend === 'RISING' 
                                  ? 'bg-rose-500/10 text-rose-600' 
                                  : activeVillageData.riskTrend === 'FALLING'
                                    ? 'bg-emerald-500/10 text-emerald-600'
                                    : 'bg-brand-accent/10 text-brand-accent'
                              }`}>
                                {activeVillageData.riskTrend} RISK
                              </span>
                            </div>

                            {/* Hotspots bars list */}
                            <div className="space-y-2.5 pt-1">
                              {[
                                { label: 'Pathogen Disease Score', value: activeVillageData.diseaseHotspotScore, color: 'bg-rose-500' },
                                { label: 'Drought Stress Index', value: activeVillageData.droughtHotspotScore, color: 'bg-amber-600' },
                                { label: 'High Thermal Heat Stress', value: activeVillageData.heatStressHotspotScore, color: 'bg-orange-500' },
                                { label: 'Crop Water Stress Index', value: activeVillageData.waterStressHotspotScore, color: 'bg-sky-500' },
                                { label: 'Low Veg Hotspot (NDVI Gap)', value: activeVillageData.lowVegHotspotScore, color: 'bg-emerald-600' }
                              ].map((bar, i) => (
                                <div key={i} className="space-y-1">
                                  <div className="flex justify-between items-center text-[9px] font-bold text-white/70">
                                    <span>{bar.label}</span>
                                    <span>{bar.value}%</span>
                                  </div>
                                  <div className="w-full bg-brand-ink/5 h-2 rounded-full overflow-hidden border border-brand-ink/5">
                                    <motion.div 
                                      initial={{ width: 0 }}
                                      animate={{ width: `${bar.value}%` }}
                                      className={`h-full rounded-full ${bar.color}`} 
                                    />
                                  </div>
                                </div>
                              ))}
                            </div>

                            {/* Crop Distribution percentages */}
                            <div className="pt-2 border-t border-brand-ink/5">
                              <span className="block text-[10px] font-mono font-bold text-white/70 uppercase mb-1.5">
                                Primary Crop Allocations
                              </span>
                              <div className="flex flex-wrap gap-2">
                                {Object.entries(activeVillageData.activeCrops).map(([crop, count]) => (
                                  <div key={crop} className="bg-black border border-brand-ink/10 px-2.5 py-1 rounded-xl text-[9px] font-bold text-white">
                                    🌾 {crop}: {count} plots
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>

                      </div>
                    </GlassCard>

                    {/* DISEASE TREND OVER TIME CHARTS */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      
                      {/* Line Chart: Pathogen proliferation profiles */}
                      <GlassCard className="p-5 space-y-4">
                        <div>
                          <h4 className="font-sans font-black text-sm text-white">Weekly Pathogen Infection Curve</h4>
                          <p className="text-[10px] font-mono font-bold text-white/70">AGGREGATE WEEKLY DIAGNOSIS CLUSTERS</p>
                        </div>
                        <div className="h-[200px] w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={TREND_DATA}>
                              <defs>
                                <linearGradient id="colorBlight" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3}/>
                                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                                </linearGradient>
                                <linearGradient id="colorBlast" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                                </linearGradient>
                              </defs>
                              <XAxis dataKey="month" tick={{ fontSize: 9, fontFamily: 'monospace' }} />
                              <YAxis tick={{ fontSize: 9, fontFamily: 'monospace' }} />
                              <Tooltip contentStyle={{ fontSize: 10, borderRadius: 12 }} />
                              <Area type="monotone" dataKey="LateBlight" stroke="#ef4444" fillOpacity={1} fill="url(#colorBlight)" name="Blight Outbreaks" />
                              <Area type="monotone" dataKey="LeafBlast" stroke="#3b82f6" fillOpacity={1} fill="url(#colorBlast)" name="Rice Leaf Blast" />
                            </AreaChart>
                          </ResponsiveContainer>
                        </div>
                      </GlassCard>

                      {/* Bar chart: Stress Hotspots comparison */}
                      <GlassCard className="p-5 space-y-4">
                        <div>
                          <h4 className="font-sans font-black text-sm text-white">Sector Thermal vs Drought Index</h4>
                          <p className="text-[10px] font-mono font-bold text-white/70">COMPRESSED HEATINDEX VS DRY SPELLS</p>
                        </div>
                        <div className="h-[200px] w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={TREND_DATA}>
                              <XAxis dataKey="month" tick={{ fontSize: 9, fontFamily: 'monospace' }} />
                              <YAxis tick={{ fontSize: 9, fontFamily: 'monospace' }} />
                              <Tooltip contentStyle={{ fontSize: 10, borderRadius: 12 }} />
                              <Bar dataKey="DroughtStress" fill="#d97706" radius={[4, 4, 0, 0]} name="Drought Score" />
                              <Bar dataKey="Rust" fill="#f97316" radius={[4, 4, 0, 0]} name="Airborne Rust" />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </GlassCard>

                    </div>

                    {/* TOP RISK VILLAGE RANKINGS CARD */}
                    <GlassCard className="p-5 space-y-4">
                      <div>
                        <h4 className="font-sans font-black text-sm text-white">High-Risk Village Rankings</h4>
                        <p className="text-[10px] font-mono font-bold text-white/70">COMPUTE RANKINGS BY COMPOSITE RISK FACTORS</p>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="border-b border-brand-ink/10 text-white/70 font-mono uppercase text-[9px] font-bold">
                              <th className="py-2.5">Village</th>
                              <th className="py-2.5">District</th>
                              <th className="py-2.5">Active Crops</th>
                              <th className="py-2.5">Pathogens</th>
                              <th className="py-2.5">Drought score</th>
                              <th className="py-2.5 text-right">Composite Risk</th>
                            </tr>
                          </thead>
                          <tbody>
                            {villages.map((vil, idx) => (
                              <tr 
                                key={vil.villageName}
                                onClick={() => setSelectedVillage(vil.villageName)}
                                className={`border-b border-brand-ink/5 hover:bg-brand-bg/40 cursor-pointer transition-colors ${
                                  selectedVillage === vil.villageName ? 'bg-brand-bg' : ''
                                }`}
                              >
                                <td className="py-3 font-bold flex items-center gap-2">
                                  <span className="font-mono text-white/70">#{idx+1}</span>
                                  <span>{vil.villageName}</span>
                                </td>
                                <td className="py-3 text-white/70">{vil.district}</td>
                                <td className="py-3 font-mono text-[10px] text-white/70">
                                  {Object.keys(vil.activeCrops).join(', ')}
                                </td>
                                <td className="py-3 font-bold text-rose-600">{vil.diseaseHotspotScore}%</td>
                                <td className="py-3 font-bold text-amber-600">{vil.droughtHotspotScore}%</td>
                                <td className="py-3 text-right">
                                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-black ${
                                    vil.overallRiskScore > 70 
                                      ? 'bg-rose-500/10 text-rose-600' 
                                      : vil.overallRiskScore > 40 
                                        ? 'bg-amber-500/10 text-amber-600' 
                                        : 'bg-emerald-500/10 text-emerald-600'
                                  }`}>
                                    {vil.overallRiskScore} / 100
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </GlassCard>

                  </div>
                )}

                {/* TAB 2: OUTBREAK DETECTION & BROADCAST COMM */}
                {activeTab === 'outbreaks' && (
                  <div className="space-y-6">
                    <GlassCard className="p-6 space-y-4">
                      <div>
                        <h3 className="font-sans font-black text-base text-white">Automated Regional Outbreak Patterns</h3>
                        <p className="text-[10px] text-white/70 font-semibold font-mono uppercase">
                          SENSING SHIFT THRESHOLDS & COMMUNITY TRANSMISSIONS
                        </p>
                      </div>

                      <div className="space-y-4">
                        {outbreaks.map(alert => {
                          const dispatched = notifiedStates[alert.id];
                          return (
                            <div key={alert.id} className="p-4 bg-brand-bg rounded-[24px] border border-brand-ink/10 space-y-3 relative overflow-hidden">
                              <div className="flex items-start justify-between gap-4">
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-black tracking-wider uppercase ${
                                      alert.severity === 'CRITICAL' 
                                        ? 'bg-rose-500 text-white' 
                                        : alert.severity === 'HIGH'
                                          ? 'bg-amber-500 text-white'
                                          : 'bg-brand-accent text-white'
                                    }`}>
                                      {alert.severity} ALERT
                                    </span>
                                    <span className="text-[10px] font-mono text-white/70">
                                      Confidence Score: {alert.confidence}%
                                    </span>
                                  </div>
                                  <h4 className="font-sans font-black text-sm text-white mt-1.5">{alert.title}</h4>
                                  <p className="text-[11px] font-semibold text-brand-accent mt-0.5">
                                    📍 Affected Village Boundaries: {alert.affectedVillages.join(', ')}
                                  </p>
                                </div>
                                <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0" />
                              </div>

                              <p className="text-xs font-semibold text-white/70 leading-relaxed">
                                {alert.suggestedAction}
                              </p>

                              {/* Notification Dispatches Actions Console */}
                              <div className="pt-3 border-t border-brand-ink/5 flex flex-col sm:flex-row items-center justify-between gap-3">
                                <div className="text-[10px] font-mono font-bold text-white/70">
                                  GATEWAY READY: BROADCAST TO {alert.notifiedCount} FARMERS
                                </div>
                                
                                <div className="flex flex-wrap gap-2">
                                  <button
                                    onClick={() => handleDispatchNotification(alert.id, 'SMS')}
                                    disabled={notifyingAlertId === alert.id}
                                    className="flex items-center gap-1.5 px-3 py-1.5 bg-brand-ink text-brand-bg hover:bg-brand-accent hover:text-brand-bg transition-colors rounded-xl text-[10px] font-bold cursor-pointer uppercase shadow-sm disabled:opacity-50"
                                  >
                                    <Phone className="w-3 h-3" />
                                    <span>Broadcast SMS</span>
                                  </button>
                                  
                                  <button
                                    onClick={() => handleDispatchNotification(alert.id, 'WhatsApp')}
                                    disabled={notifyingAlertId === alert.id}
                                    className="flex items-center gap-1.5 px-3 py-1.5 bg-black border border-brand-ink/15 hover:border-emerald-500 hover:text-emerald-600 transition-colors rounded-xl text-[10px] font-bold cursor-pointer uppercase shadow-sm disabled:opacity-50"
                                  >
                                    <MessageSquare className="w-3 h-3" />
                                    <span>WhatsApp Comm</span>
                                  </button>
                                </div>
                              </div>

                              {/* Dispatched payload simulated display */}
                              {dispatched && (
                                <motion.div 
                                  initial={{ opacity: 0, y: 5 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  className="mt-3.5 p-3.5 bg-emerald-500/5 border border-emerald-500/15 rounded-2xl space-y-2"
                                >
                                  <div className="flex items-center gap-1.5 text-emerald-700 text-[10px] font-mono font-black uppercase">
                                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                                    <span>Outbound Gateway Dispatched successfully (Unicode Payload Route)</span>
                                  </div>
                                  <pre className="text-[9px] font-mono text-emerald-800 bg-black/50 p-2 rounded-lg border border-emerald-500/10 overflow-x-auto max-h-[100px] select-text">
                                    {JSON.stringify(dispatched.payload, null, 2)}
                                  </pre>
                                </motion.div>
                              )}

                            </div>
                          );
                        })}
                      </div>
                    </GlassCard>
                  </div>
                )}

                {/* TAB 3: EXPERT REVIEW CASES QUEUE & UPDATE */}
                {activeTab === 'expert' && (
                  <div className="space-y-6 animate-in fade-in duration-300">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                      
                      {/* Left: Pending cases listing */}
                      <div className="md:col-span-6 space-y-4">
                        <GlassCard className="p-5 space-y-4">
                          <span className="text-[10px] font-mono font-black text-white/70 uppercase tracking-widest block">
                            Agronomic Review Queue
                          </span>

                          <div className="space-y-3">
                            {expertCases.length === 0 ? (
                              <p className="text-center py-8 text-xs font-mono font-bold text-white/70 uppercase">
                                Zero pending reviews in current district
                              </p>
                            ) : (
                              expertCases.map(c => (
                                <div
                                  key={c.id}
                                  onClick={() => setSelectedCase(c)}
                                  className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer hover:scale-[1.01] ${
                                    selectedCase?.id === c.id 
                                      ? 'bg-brand-ink border-brand-ink text-brand-bg shadow-sm' 
                                      : 'bg-brand-bg border-brand-ink/10 hover:border-brand-accent/20'
                                  }`}
                                >
                                  <div className="flex items-center justify-between border-b border-brand-ink/5 pb-1.5">
                                    <span className="text-[10px] font-mono font-bold uppercase opacity-85">
                                      🌾 {c.cropType} diagnosis
                                    </span>
                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-black ${
                                      c.status === 'Advice Ready' 
                                        ? 'bg-emerald-500/10 text-emerald-600' 
                                        : 'bg-amber-500/10 text-amber-600'
                                    }`}>
                                      {c.status}
                                    </span>
                                  </div>

                                  <h4 className="font-sans font-black text-xs tracking-tight mt-1.5 leading-snug">
                                    {c.diseaseName}
                                  </h4>
                                  <p className="text-[10px] leading-relaxed mt-1 opacity-70 line-clamp-2">
                                    "{c.symptomText}"
                                  </p>

                                  <div className="flex items-center justify-between text-[10px] font-mono opacity-50 pt-2 border-t border-brand-ink/5 mt-2">
                                    <span>Farmer: {c.farmerName} ({c.villageName})</span>
                                    <span>{new Date(c.timestamp).toLocaleDateString()}</span>
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        </GlassCard>
                      </div>

                      {/* Right: Active Case Diagnosis Notes Form */}
                      <div className="md:col-span-6">
                        {selectedCase ? (
                          <GlassCard className="p-5 space-y-4">
                            <span className="text-[10px] font-mono font-black text-brand-accent uppercase tracking-widest block">
                              Diagnosis Review Desk
                            </span>

                            <div className="space-y-3 border-b border-brand-ink/5 pb-3">
                              <div className="flex items-center gap-3">
                                {selectedCase.photoUrl && (
                                  <img 
                                    src={selectedCase.photoUrl} 
                                    alt="Symptom Leaf" 
                                    className="w-12 h-12 object-cover rounded-xl border border-brand-ink/10"
                                    referrerPolicy="no-referrer"
                                  />
                                )}
                                <div>
                                  <h4 className="font-sans font-black text-sm text-white">{selectedCase.diseaseName}</h4>
                                  <p className="text-[10px] text-white/70 font-semibold font-mono">
                                    Reported by {selectedCase.farmerName} from {selectedCase.villageName}
                                  </p>
                                </div>
                              </div>

                              <p className="text-xs text-white/70 italic font-semibold leading-relaxed bg-brand-bg p-3 rounded-2xl border border-brand-ink/5">
                                "{selectedCase.symptomText}"
                              </p>
                            </div>

                            <form onSubmit={handleSubmitAdvisory} className="space-y-4">
                              <div className="space-y-1">
                                <label className="text-[10px] font-mono font-bold text-white/70 uppercase">Assign extension Specialist</label>
                                <input 
                                  type="text" 
                                  required
                                  value={assigneeName}
                                  onChange={e => setAssigneeName(e.target.value)}
                                  className="w-full bg-brand-bg text-white border border-brand-ink/10 rounded-xl p-2.5 outline-none focus:border-brand-accent text-xs font-semibold"
                                />
                              </div>

                              <div className="space-y-1">
                                <label className="text-[10px] font-mono font-bold text-white/70 uppercase">Treatment advisory & notes</label>
                                <textarea
                                  required
                                  rows={4}
                                  placeholder="Type detailed prescription, dosing parameters, or organic mitigation recipe..."
                                  value={advisoryNote}
                                  onChange={e => setAdvisoryNote(e.target.value)}
                                  className="w-full bg-brand-bg text-white border border-brand-ink/10 rounded-2xl p-3 outline-none focus:border-brand-accent text-xs font-semibold leading-relaxed resize-none"
                                />
                              </div>

                              <PrimaryButton type="submit" isLoading={isSubmittingAdvisory}>
                                Publish Advisory to Farmer Page
                              </PrimaryButton>
                            </form>
                          </GlassCard>
                        ) : (
                          <div className="bg-black border border-brand-ink/10 rounded-[28px] p-8 text-center space-y-2">
                            <ClipboardList className="w-10 h-10 text-white/70 mx-auto" />
                            <h4 className="font-sans font-black text-sm text-white">Select a case for review</h4>
                            <p className="text-xs text-white/70 font-semibold font-mono max-w-[200px] mx-auto uppercase">
                              Escalated cases require manual phytopathology confirmation and advisory prescriptions.
                            </p>
                          </div>
                        )}
                      </div>

                    </div>
                  </div>
                )}

                {/* TAB 4: REPORTS EXPORTER */}
                {activeTab === 'reports' && (
                  <div className="space-y-6">
                    <GlassCard className="p-6 space-y-4">
                      <div className="border-b border-brand-ink/5 pb-3">
                        <h3 className="font-sans font-black text-base text-white">Synthesis Command Reports Exporter</h3>
                        <p className="text-[10px] text-white/70 font-semibold font-mono uppercase">
                          PREPARE STRUCTURED REGIONAL BIOMETRICS DATASETS
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {[
                          { id: 'VILLAGE_HEALTH', label: 'Village health stats', desc: 'Composite water, NDWI, NDVI & risks indexes' },
                          { id: 'DISTRICT_SUMMARY', label: 'District summary advisory', desc: 'Active pathogens warnings & perimeter recommendations' },
                          { id: 'CROP_DISEASE', label: 'Pathogens vector spread matrix', desc: 'Aggregated disease escalations queue statuses' },
                          { id: 'WEEKLY_ADVISORY', label: 'Weekly agronomic advisor', desc: 'Structured advisory work prescriptions' }
                        ].map(rep => (
                          <div
                            key={rep.id}
                            onClick={() => setSelectedReportType(rep.id as any)}
                            className={`p-4 rounded-[22px] border text-left cursor-pointer transition-all ${
                              selectedReportType === rep.id 
                                ? 'bg-brand-ink border-brand-ink text-brand-bg shadow-sm' 
                                : 'bg-brand-bg border-brand-ink/10 hover:border-brand-accent/20'
                            }`}
                          >
                            <span className="block text-[10px] font-mono font-black uppercase opacity-60">Report Profile</span>
                            <h4 className="font-sans font-black text-xs mt-1.5 leading-snug">{rep.label}</h4>
                            <p className="text-[10px] font-semibold opacity-70 mt-1 leading-relaxed">{rep.desc}</p>
                          </div>
                        ))}
                      </div>

                      <div className="pt-2 flex justify-end">
                        <button
                          onClick={handleGenerateReportPreview}
                          disabled={isGeneratingReport}
                          className="flex items-center gap-1.5 px-6 py-3 bg-brand-ink text-brand-bg hover:bg-brand-accent hover:text-brand-bg transition-colors rounded-full text-xs font-bold uppercase cursor-pointer shadow-md disabled:opacity-50"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${isGeneratingReport ? 'animate-spin' : ''}`} />
                          <span>Synthesize Analytical Report</span>
                        </button>
                      </div>

                      {/* Generated Report JSON display */}
                      {reportPreview && (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="bg-brand-bg/55 border border-brand-ink/10 rounded-[24px] p-5 space-y-4"
                        >
                          <div className="flex items-center justify-between border-b border-brand-ink/5 pb-2">
                            <div>
                              <h4 className="font-sans font-black text-xs text-white uppercase">
                                📊 Report generated: {reportPreview.title}
                              </h4>
                              <p className="text-[9px] font-mono text-white/70 uppercase">
                                PRE-CACHE MATRIX SYNCED // READY FOR EXPORT
                              </p>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                onClick={handleDownloadCSV}
                                className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 text-white hover:bg-emerald-700 transition-colors rounded-xl text-[10px] font-bold cursor-pointer uppercase shadow-sm"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>Save CSV</span>
                              </button>

                              <button
                                onClick={handleDownloadDocument}
                                className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white hover:bg-blue-700 transition-colors rounded-xl text-[10px] font-bold cursor-pointer uppercase shadow-sm"
                              >
                                <FileText className="w-3.5 h-3.5" />
                                <span>Save Document</span>
                              </button>
                            </div>
                          </div>

                          <p className="text-xs text-white/70 font-semibold leading-relaxed">
                            {reportPreview.summary}
                          </p>

                          <pre className="text-[9px] font-mono text-white/70 bg-black p-3.5 rounded-2xl border border-brand-ink/5 overflow-x-auto max-h-[180px] select-text">
                            {JSON.stringify(reportPreview, null, 2)}
                          </pre>
                        </motion.div>
                      )}

                    </GlassCard>
                  </div>
                )}

              </div>

            </div>
          )}

          {/* ========================================================================= */}
          {/* ROLE: FARMER INBOX & CRISIS RESPONSE CENTRAL */}
          {/* ========================================================================= */}
          {activeRole === 'farmer' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Left Column: Nearby community risk levels */}
              <div className="lg:col-span-4 space-y-5">
                <GlassCard className="p-5 space-y-4">
                  <div className="flex items-center justify-between border-b border-brand-ink/5 pb-2">
                    <div>
                      <h4 className="font-sans font-black text-sm text-white">Community Risk Levels</h4>
                      <p className="text-[10px] font-mono font-bold text-white/70 uppercase">Your Village Area: Vadalibhoi</p>
                    </div>
                    <MapPin className="w-4 h-4 text-rose-500" />
                  </div>

                  {villages.find(v => v.villageName === 'Vadalibhoi') ? (
                    <div className="space-y-4">
                      {/* Overall Village index */}
                      <div className="bg-brand-bg border border-brand-ink/5 p-4 rounded-2xl text-center">
                        <span className="text-[9px] font-mono font-black text-white/70 uppercase tracking-wider block">
                          Composite Stress Factor
                        </span>
                        <p className="text-3xl font-sans font-black text-white mt-1">
                          {villages.find(v => v.villageName === 'Vadalibhoi')?.overallRiskScore} / 100
                        </p>
                      </div>

                      {/* Hotspots bars list */}
                      <div className="space-y-2.5 pt-1">
                        {[
                          { label: 'Pathogen Disease Core', value: villages.find(v => v.villageName === 'Vadalibhoi')?.diseaseHotspotScore, color: 'bg-rose-500' },
                          { label: 'Heat Index Stress', value: villages.find(v => v.villageName === 'Vadalibhoi')?.heatStressHotspotScore, color: 'bg-orange-500' },
                          { label: 'Drought Spells', value: villages.find(v => v.villageName === 'Vadalibhoi')?.droughtHotspotScore, color: 'bg-amber-600' }
                        ].map((bar, i) => (
                          <div key={i} className="space-y-1">
                            <div className="flex justify-between items-center text-[9px] font-bold text-white/70">
                              <span>{bar.label}</span>
                              <span>{bar.value}%</span>
                            </div>
                            <div className="w-full bg-brand-ink/5 h-2 rounded-full overflow-hidden border border-brand-ink/5">
                              <div className={`h-full rounded-full ${bar.color}`} style={{ width: `${bar.value}%` }} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="text-center text-xs font-mono font-bold text-white/70 uppercase">
                      No matching metrics found.
                    </p>
                  )}
                </GlassCard>
              </div>

              {/* Right Column: Local Outbreak Alert Inbox & Expert Advisories */}
              <div className="lg:col-span-8 space-y-6">
                
                {/* 1. Alerts Inbox */}
                <GlassCard className="p-5 space-y-4">
                  <div className="flex items-center gap-2 pb-2 border-b border-brand-ink/5">
                    <Bell className="w-4.5 h-4.5 text-rose-500" />
                    <div>
                      <h4 className="font-sans font-black text-sm text-white">Community Outbreak Notifications</h4>
                      <p className="text-[10px] font-mono font-bold text-white/70">ANONYMOUS BROADCAST ADVISORIES BY DISTRICT COMMAND</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {outbreaks.filter(o => o.affectedVillages.includes('Vadalibhoi')).map(o => (
                      <div key={o.id} className="p-4 bg-rose-500/5 border border-rose-500/10 rounded-2xl relative overflow-hidden">
                        <div className="flex items-center justify-between mb-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-mono font-black uppercase">
                            {o.severity} ALERT
                          </span>
                          <span className="text-[9px] font-mono text-rose-700">
                            Confidence: {o.confidence}%
                          </span>
                        </div>
                        <h4 className="font-sans font-black text-xs text-rose-950">{o.title}</h4>
                        <p className="text-[11px] text-rose-900 leading-relaxed mt-1 font-semibold">
                          {o.suggestedAction}
                        </p>
                        <span className="block text-[10px] font-mono opacity-40 text-right mt-3">
                          Sent: {new Date(o.detectedAt).toLocaleDateString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </GlassCard>

                {/* 2. My Expert Cases & Prescriptions Tracker */}
                <GlassCard className="p-5 space-y-4">
                  <div className="flex items-center gap-2 pb-2 border-b border-brand-ink/5">
                    <Award className="w-4.5 h-4.5 text-brand-accent" />
                    <div>
                      <h4 className="font-sans font-black text-sm text-white">Extension Officers Consultations</h4>
                      <p className="text-[10px] font-mono font-bold text-white/70">TRACK MANDATED PHYTOME DIAGNOSES PRESCRIPTIONS</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {expertCases.length === 0 ? (
                      <p className="text-center py-6 text-xs font-mono font-bold text-white/70 uppercase">
                        Zero diagnosis cases uploaded to Review Queue.
                      </p>
                    ) : (
                      expertCases.map(c => (
                        <div key={c.id} className="p-4 bg-brand-bg border border-brand-ink/10 rounded-2xl space-y-3">
                          <div className="flex items-center justify-between border-b border-brand-ink/5 pb-2">
                            <div>
                              <h4 className="font-sans font-black text-xs text-white">
                                Diagnosis: {c.diseaseName}
                              </h4>
                              <p className="text-[10px] font-mono text-white/70 uppercase mt-0.5">
                                Crop: {c.cropType} // Filed {new Date(c.timestamp).toLocaleDateString()}
                              </p>
                            </div>

                            <span className={`px-2.5 py-1 rounded-full text-[9px] font-mono font-black ${
                              c.status === 'Advice Ready' 
                                ? 'bg-emerald-500/15 text-emerald-700' 
                                : 'bg-amber-500/15 text-amber-700'
                            }`}>
                              {c.status}
                            </span>
                          </div>

                          <div className="space-y-1">
                            <span className="block text-[10px] font-mono font-bold text-white/70 uppercase">
                              My Symptoms Description:
                            </span>
                            <p className="text-xs text-white/70 leading-relaxed font-semibold italic">
                              "{c.symptomText}"
                            </p>
                          </div>

                          {/* Render Expert advice response if ready */}
                          {c.expertAdvice ? (
                            <div className="p-3 bg-emerald-500/5 border border-emerald-500/10 rounded-xl space-y-1">
                              <div className="flex items-center gap-1 text-emerald-800 text-[10px] font-mono font-bold">
                                <span>👨‍⚕️ extension Advice published by:</span>
                                <span className="font-black underline">{c.officerName}</span>
                              </div>
                              <p className="text-xs font-black text-emerald-950 leading-relaxed">
                                ⚡ Advice: {c.expertAdvice}
                              </p>
                            </div>
                          ) : (
                            <div className="p-3 bg-amber-500/5 border border-amber-500/10 rounded-xl text-xs font-semibold text-amber-800 leading-relaxed">
                              ⏳ District Officer has accepted this case. Under Review. Prescriptions will appear shortly.
                            </div>
                          )}

                        </div>
                      ))
                    )}
                  </div>
                </GlassCard>

              </div>

            </div>
          )}
        </>
      )}

    </div>
  );
}

export default VillageIntelligence;
