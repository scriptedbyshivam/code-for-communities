import React, { useState, useEffect } from 'react';
import { 
  Wifi, 
  WifiOff, 
  RefreshCw, 
  Trash2, 
  Send, 
  Volume2, 
  Play, 
  Plus, 
  ShieldAlert, 
  CheckCircle2, 
  FileText, 
  ChevronRight, 
  UserCheck, 
  Calendar, 
  Check, 
  Mic, 
  Sprout, 
  AlertTriangle,
  Flame,
  CloudRain,
  Info,
  Layers
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../context/AppContext';
import { 
  OfflineEngineRepository, 
  PendingUploadItem, 
  SyncStatus, 
  CropHistoryItem,
  ConflictResolutionStrategy,
  SMS_ADVISORY_TEMPLATES
} from '../repositories/offlineEngineRepository';
import { CropDiagnosis } from '../types/crop_health';

export function OfflineSyncHub() {
  const { user, farm, currentLanguage, setLanguage, isOffline, setOfflineState } = useApp();
  const repo = OfflineEngineRepository.getInstance();

  // Local States
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(repo.getSyncStatus());
  const [pendingUploads, setPendingUploads] = useState<PendingUploadItem[]>(repo.getPendingUploads());
  const [cropHistory, setCropHistory] = useState<CropHistoryItem[]>(farm ? repo.getCropHistory(farm.farmId) : []);
  const [diagnosisHistory, setDiagnosisHistory] = useState<CropDiagnosis[]>(repo.getDiseaseDiagnosisHistory());
  const [conflictStrategy, setConflictStrategy] = useState<ConflictResolutionStrategy>('KEEP_LATEST');
  
  // Data Entry Form
  const [newCropName, setNewCropName] = useState('Wheat');
  const [newSeason, setNewSeason] = useState('Rabi');
  const [newYear, setNewYear] = useState(2026);
  const [newYield, setNewYield] = useState('18 Quintals');
  const [newRevenue, setNewRevenue] = useState('38700');

  // SMS Generator States
  const [smsType, setSmsType] = useState<'irrigation' | 'rain_alert' | 'dry_spell' | 'disease_followup' | 'expert_reminder'>('irrigation');
  const [smsLang, setSmsLang] = useState(currentLanguage || 'en');
  const [generatedSms, setGeneratedSms] = useState('');

  // Voice Engine States
  const [voiceQuery, setVoiceQuery] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [activeSpeechText, setActiveSpeechText] = useState('');

  // Hydrate Data on Load
  useEffect(() => {
    if (farm) {
      setCropHistory(repo.getCropHistory(farm.farmId));
    }
    setDiagnosisHistory(repo.getDiseaseDiagnosisHistory());
    setPendingUploads(repo.getPendingUploads());
    setSyncStatus(repo.getSyncStatus());

    // Event listener for automatic sync status notifications
    const handleSyncUpdate = (e: any) => {
      setSyncStatus(e.detail);
      setPendingUploads(repo.getPendingUploads());
      if (farm) {
        setCropHistory(repo.getCropHistory(farm.farmId));
      }
      setDiagnosisHistory(repo.getDiseaseDiagnosisHistory());
    };

    window.addEventListener('krishi_sync_status_updated', handleSyncUpdate);
    return () => {
      window.removeEventListener('krishi_sync_status_updated', handleSyncUpdate);
    };
  }, [farm]);

  // Handle Online/Offline trigger
  const handleToggleConnectivity = (offline: boolean) => {
    setOfflineState(offline);
    if (!offline) {
      // Trigger automatic background synchronization when toggled to online
      triggerSync();
    }
  };

  // Perform Manual Sync Action
  const triggerSync = async () => {
    try {
      await repo.triggerAutoSync(conflictStrategy);
      setPendingUploads(repo.getPendingUploads());
      setSyncStatus(repo.getSyncStatus());
      if (farm) {
        setCropHistory(repo.getCropHistory(farm.farmId));
      }
      setDiagnosisHistory(repo.getDiseaseDiagnosisHistory());
    } catch (e) {
      console.error(e);
    }
  };

  // Enqueue a simulated offline crop data entry record
  const handleAddCropRecord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!farm) return;

    const newItem: CropHistoryItem = {
      id: 'crop_hist_' + Math.random().toString(36).substr(2, 9),
      cropName: newCropName,
      season: newSeason,
      year: Number(newYear),
      yieldQuantity: newYield,
      revenue: Number(newRevenue),
      farmId: farm.farmId,
      createdAt: new Date().toISOString()
    };

    repo.addCropHistoryItem(newItem);
    setCropHistory(repo.getCropHistory(farm.farmId));
    setPendingUploads(repo.getPendingUploads());
    
    // Clear form and display feedback
    setNewCropName('Wheat');
    setNewYield('18 Quintals');
    setNewRevenue('38700');
  };

  // Generate localized SMS representation
  useEffect(() => {
    const text = repo.generateSMS(smsType, smsLang, {
      crop: farm?.crop || 'Wheat',
      village: user?.village || 'Vadalibhoi',
      date: '10th July 2026',
      time: '11:30 AM'
    });
    setGeneratedSms(text);
  }, [smsType, smsLang, farm, user]);

  // Speak loaded recommendation
  const handleSpeakRecommendation = (text: string) => {
    setActiveSpeechText(text);
    setIsSpeaking(true);
    repo.speakAdvisory(text, smsLang);
  };

  const stopSpeaking = () => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setActiveSpeechText('');
  };

  // Handle Voice Command queuing when offline
  const handleQueueVoiceCommand = (e: React.FormEvent) => {
    e.preventDefault();
    if (!voiceQuery.trim()) return;

    repo.queueVoiceCommand(voiceQuery);
    setPendingUploads(repo.getPendingUploads());
    setVoiceQuery('');
  };

  // Clean queue helper
  const handleClearQueue = () => {
    localStorage.removeItem('krishi_pending_uploads');
    setPendingUploads([]);
  };

  // Mock a disease diagnosis while offline to see it get queued
  const handleMockOfflineDiagnosis = () => {
    const mockDiagnosis: CropDiagnosis = {
      id: 'diagnosis_' + Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toISOString(),
      symptom: {
        textDescription: 'Simulated brown spots visible on leaves with yellow margins',
        cropType: farm?.crop || 'Tomato',
        symptomSeverity: 'MEDIUM'
      },
      diseaseName: 'Early Blight (Alternaria solani)',
      confidence: 94,
      severity: 'MEDIUM',
      possibleCauses: ['Excess humidity', 'Spore germination on wet foliage'],
      immediateActions: ['Prune lower leaves infected', 'Apply bio-fungicide Bacillus subtilis'],
      preventiveActions: ['Adopt drip irrigation instead of sprinkler', 'Ensure crop rotation'],
      recommendedExpert: 'Dr. Ramesh Kumar (Pathologist)',
      followUpAfterDays: 7,
      confidenceReason: 'Grounded using early blight training index',
      needsExpertReview: false
    };

    repo.addDiseaseDiagnosis(mockDiagnosis);
    setDiagnosisHistory(repo.getDiseaseDiagnosisHistory());
    setPendingUploads(repo.getPendingUploads());
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="font-mono text-xs font-bold uppercase tracking-widest text-brand-accent">
            ENGINE SHELL // SYSTEM-LEVEL
          </span>
          <h1 className="font-sans font-black text-3xl text-white mt-1">
            Offline-First Sync & Comm Engine
          </h1>
          <p className="text-sm text-white/60 mt-1 max-w-2xl">
            Empowering rural farmers with reliable database persistence, autonomous background queues, multilingual audio playback, and GSM SMS generation.
          </p>
        </div>

        {/* Manual Connectivity Simulator Toggle */}
        <div className="bg-[#0a0a0c] border border-brand-ink/10 rounded-2xl p-2 flex items-center gap-1">
          <button 
            onClick={() => handleToggleConnectivity(false)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-mono font-bold uppercase tracking-wider transition-all cursor-pointer ${
              !isOffline 
                ? 'bg-brand-accent text-black shadow-[0_0_12px_rgba(0,255,127,0.3)]' 
                : 'text-white/60 hover:text-white'
            }`}
          >
            <Wifi className="w-4 h-4" />
            Online
          </button>
          <button 
            onClick={() => handleToggleConnectivity(true)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-mono font-bold uppercase tracking-wider transition-all cursor-pointer ${
              isOffline 
                ? 'bg-amber-500 text-black shadow-[0_0_12px_rgba(245,158,11,0.3)]' 
                : 'text-white/60 hover:text-white'
            }`}
          >
            <WifiOff className="w-4 h-4" />
            Offline
          </button>
        </div>
      </div>

      {/* Connectivity Alert Ribbon */}
      <AnimatePresence>
        {isOffline ? (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-amber-500/10 border border-amber-500/20 text-amber-200 p-4 rounded-2xl flex items-center gap-3"
          >
            <WifiOff className="w-5 h-5 text-amber-400 shrink-0" />
            <div className="text-xs">
              <span className="font-black uppercase tracking-wider block font-mono">Offline Operations Enabled</span>
              All profiles, disease diagnoses, and crop entries will be saved locally and queued for automated sync when network restores.
            </div>
          </motion.div>
        ) : (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-brand-accent/10 border border-brand-accent/20 text-brand-accent p-4 rounded-2xl flex items-center gap-3"
          >
            <Wifi className="w-5 h-5 text-brand-accent shrink-0" />
            <div className="text-xs text-white/90">
              <span className="font-black uppercase tracking-wider block font-mono text-brand-accent">Broadband Connection Established</span>
              Sync engine is actively listening for queues. Direct cloud persistence is fully operational.
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Section 1: Sync Status & Queue overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Core Sync Engine Monitor */}
        <div className="bg-[#0a0a0c] border border-brand-ink/10 rounded-2xl p-6 relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 right-0 p-8 w-24 h-24 bg-brand-accent/5 rounded-full blur-2xl pointer-events-none"></div>
          
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-sans font-extrabold text-lg text-white">Sync Intelligence</h2>
              <span className={`px-2.5 py-1 rounded-md text-[10px] font-mono font-bold uppercase ${
                syncStatus.status === 'SYNCING' ? 'bg-blue-500/15 text-blue-400 animate-pulse border border-blue-500/10' :
                syncStatus.status === 'SUCCESS' ? 'bg-brand-accent/15 text-brand-accent border border-brand-accent/10' :
                syncStatus.status === 'FAILED' ? 'bg-rose-500/15 text-rose-400 border border-rose-500/10' :
                'bg-white/5 text-white/60'
              }`}>
                {syncStatus.status}
              </span>
            </div>

            <div className="space-y-3 font-mono text-xs">
              <div className="flex justify-between border-b border-white/5 pb-2">
                <span className="text-white/60">Last Attempt:</span>
                <span className="text-white font-bold">{syncStatus.lastSyncTime ? new Date(syncStatus.lastSyncTime).toLocaleTimeString() : 'Never'}</span>
              </div>
              <div className="flex justify-between border-b border-white/5 pb-2">
                <span className="text-white/60">Successful Sync:</span>
                <span className="text-brand-accent font-bold">{syncStatus.lastSuccessfulSync ? new Date(syncStatus.lastSuccessfulSync).toLocaleTimeString() : 'Never'}</span>
              </div>
              <div className="flex justify-between border-b border-white/5 pb-2">
                <span className="text-white/60">Conflict Strategy:</span>
                <span className="text-white font-bold">{conflictStrategy}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/60">Active Queue Size:</span>
                <span className={`font-bold ${pendingUploads.length > 0 ? 'text-amber-400' : 'text-white/60'}`}>
                  {pendingUploads.length} payloads
                </span>
              </div>
            </div>

            {syncStatus.failedSyncReason && (
              <div className="mt-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/15 text-rose-300 font-mono text-[11px]">
                <span className="font-bold block">REASON:</span> {syncStatus.failedSyncReason}
              </div>
            )}
          </div>

          <div className="mt-6 space-y-2">
            <button 
              onClick={triggerSync}
              disabled={isOffline || syncStatus.status === 'SYNCING'}
              className="w-full bg-brand-accent disabled:bg-white/5 disabled:text-white/30 text-black py-2.5 rounded-xl font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-brand-accent/80 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncStatus.status === 'SYNCING' ? 'animate-spin' : ''}`} />
              Sync Outbox Now
            </button>
            {isOffline && (
              <p className="text-[10px] text-center text-amber-400 font-mono">
                ⚠ Cannot trigger sync while simulated offline
              </p>
            )}
          </div>
        </div>

        {/* Offline Queue Monitor */}
        <div className="lg:col-span-2 bg-[#0a0a0c] border border-brand-ink/10 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 border-b border-white/5 pb-3">
              <div>
                <h2 className="font-sans font-extrabold text-lg text-white">Pending Sync Outbox</h2>
                <p className="text-xs text-white/50">Stored transactions scheduled for bulk delivery</p>
              </div>
              {pendingUploads.length > 0 && (
                <button 
                  onClick={handleClearQueue}
                  className="flex items-center gap-1.5 text-xs font-mono font-bold text-rose-400 hover:text-rose-300 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear Outbox
                </button>
              )}
            </div>

            <div className="max-h-[160px] overflow-y-auto space-y-2.5 pr-2">
              {pendingUploads.length === 0 ? (
                <div className="h-[120px] flex flex-col items-center justify-center text-center text-white/40">
                  <CheckCircle2 className="w-8 h-8 text-brand-accent/60 mb-2" />
                  <p className="text-xs font-mono">Outbox is clean. All transactions are synced.</p>
                </div>
              ) : (
                pendingUploads.map((item) => (
                  <div 
                    key={item.id}
                    className="p-3 bg-white/[0.02] border border-white/5 rounded-xl flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <div className="bg-brand-accent/10 border border-brand-accent/20 p-2 rounded-lg text-brand-accent">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-mono font-bold text-white flex items-center gap-2">
                          <span>{item.type}</span>
                          <span className="text-[10px] font-normal text-white/40">({item.id})</span>
                        </div>
                        <p className="text-white/50 text-[10px] line-clamp-1 mt-0.5 font-mono">
                          {JSON.stringify(item.payload)}
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase tracking-wider ${
                        item.status === 'SYNCING' ? 'bg-blue-500/20 text-blue-400' :
                        item.status === 'FAILED' ? 'bg-rose-500/20 text-rose-400' :
                        'bg-amber-500/20 text-amber-400'
                      }`}>
                        {item.status}
                      </span>
                      <p className="text-[10px] font-mono text-white/40 mt-0.5">Retries: {item.retryCount}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-white/5 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs text-white/60">
              <span className="font-mono">Conflict Resolution:</span>
              <select 
                value={conflictStrategy}
                onChange={(e) => setConflictStrategy(e.target.value as ConflictResolutionStrategy)}
                className="bg-[#121214] border border-white/10 rounded-lg px-2 py-1 text-white text-xs outline-none font-bold"
              >
                <option value="KEEP_LATEST">Keep Latest (Timestamp)</option>
                <option value="CLIENT_WINS">Client Wins</option>
                <option value="SERVER_WINS">Server Wins</option>
              </select>
            </div>

            <button 
              onClick={handleMockOfflineDiagnosis}
              className="px-4 py-2 bg-white/5 border border-white/10 hover:bg-white/10 text-white rounded-xl text-xs font-mono font-bold transition-all cursor-pointer"
            >
              + Mock Offline Diagnosis
            </button>
          </div>
        </div>

      </div>

      {/* Section 2: Data Entry & Saved Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Offline crop history entry */}
        <div className="bg-[#0a0a0c] border border-brand-ink/10 rounded-2xl p-6">
          <h2 className="font-sans font-extrabold text-lg text-white mb-1">Offline Yield Data Entry</h2>
          <p className="text-xs text-white/50 mb-4">Record harvested crop data offline. Updates are queued and synced securely.</p>
          
          <form onSubmit={handleAddCropRecord} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-mono font-black text-white/60 uppercase tracking-wider mb-1.5">Crop Name</label>
                <select 
                  value={newCropName}
                  onChange={(e) => setNewCropName(e.target.value)}
                  className="w-full bg-[#121214] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:border-brand-accent transition-colors"
                >
                  <option value="Tomato">Tomato</option>
                  <option value="Wheat">Wheat</option>
                  <option value="Rice">Rice</option>
                  <option value="Cotton">Cotton</option>
                  <option value="Soybean">Soybean</option>
                </select>
              </div>
              
              <div>
                <label className="block text-[10px] font-mono font-black text-white/60 uppercase tracking-wider mb-1.5">Season</label>
                <select 
                  value={newSeason}
                  onChange={(e) => setNewSeason(e.target.value)}
                  className="w-full bg-[#121214] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:border-brand-accent transition-colors"
                >
                  <option value="Kharif">Kharif</option>
                  <option value="Rabi">Rabi</option>
                  <option value="Zaid">Zaid</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-[10px] font-mono font-black text-white/60 uppercase tracking-wider mb-1.5">Harvest Year</label>
                <input 
                  type="number"
                  value={newYear}
                  onChange={(e) => setNewYear(Number(e.target.value))}
                  className="w-full bg-[#121214] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:border-brand-accent transition-colors"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono font-black text-white/60 uppercase tracking-wider mb-1.5">Yield Obtained</label>
                <input 
                  type="text"
                  value={newYield}
                  onChange={(e) => setNewYield(e.target.value)}
                  placeholder="e.g. 15 Qtl"
                  className="w-full bg-[#121214] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:border-brand-accent transition-colors"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono font-black text-white/60 uppercase tracking-wider mb-1.5">Gross Revenue (₹)</label>
                <input 
                  type="number"
                  value={newRevenue}
                  onChange={(e) => setNewRevenue(e.target.value)}
                  placeholder="e.g. 32000"
                  className="w-full bg-[#121214] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:border-brand-accent transition-colors"
                  required
                />
              </div>
            </div>

            <button 
              type="submit"
              className="w-full bg-brand-accent/15 border border-brand-accent/20 hover:bg-brand-accent/25 text-brand-accent py-2.5 rounded-xl font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Enqueue Harvest Record
            </button>
          </form>
        </div>

        {/* Local storage database viewer */}
        <div className="bg-[#0a0a0c] border border-brand-ink/10 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-sans font-extrabold text-lg text-white mb-1">Local Database Cache Viewer</h2>
            <p className="text-xs text-white/50 mb-4">Inspecting current offline tables in browser IndexedDB/LocalStorage</p>

            <div className="space-y-4">
              {/* Crop Yield Records */}
              <div>
                <span className="text-[10px] font-mono font-bold text-white/40 uppercase tracking-wider block mb-2">TABLE: crop_yield_history</span>
                <div className="space-y-1.5 max-h-[120px] overflow-y-auto pr-1">
                  {cropHistory.length === 0 ? (
                    <p className="text-xs text-white/40 italic font-mono">No records in local crop yield table</p>
                  ) : (
                    cropHistory.map((item) => (
                      <div key={item.id} className="flex justify-between items-center text-xs p-2 bg-white/[0.01] rounded-lg border border-white/5 font-mono">
                        <div className="flex items-center gap-2">
                          <Sprout className="w-3.5 h-3.5 text-brand-accent" />
                          <span className="text-white font-bold">{item.cropName}</span>
                          <span className="text-white/40">({item.season} {item.year})</span>
                        </div>
                        <div className="text-right">
                          <span className="text-white">{item.yieldQuantity}</span>
                          <span className="text-brand-accent ml-2">₹{item.revenue.toLocaleString()}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Offline Diagnosis Cache */}
              <div>
                <span className="text-[10px] font-mono font-bold text-white/40 uppercase tracking-wider block mb-2">TABLE: disease_diagnosis_cache</span>
                <div className="space-y-1.5 max-h-[120px] overflow-y-auto pr-1">
                  {diagnosisHistory.length === 0 ? (
                    <p className="text-xs text-white/40 italic font-mono">No disease diagnoses stored in cache</p>
                  ) : (
                    diagnosisHistory.map((diag) => (
                      <div key={diag.id} className="text-xs p-2.5 bg-white/[0.01] rounded-lg border border-white/5 font-mono">
                        <div className="flex justify-between items-start mb-1">
                          <span className="text-white font-bold">{diag.diseaseName}</span>
                          <span className="text-[10px] text-brand-accent font-extrabold">{diag.confidence}% Confidence</span>
                        </div>
                        <p className="text-[10px] text-white/50 line-clamp-1">{diag.symptom.textDescription}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Section 3: SMS Engine & Multilingual advisory builder */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* SMS advisory architecture */}
        <div className="bg-[#0a0a0c] border border-brand-ink/10 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h2 className="font-sans font-extrabold text-lg text-white">SMS Advisory Architecture</h2>
              <span className="font-mono text-[10px] bg-brand-accent/15 border border-brand-accent/20 px-2 py-0.5 rounded text-brand-accent font-bold">GSM READY</span>
            </div>
            <p className="text-xs text-white/50 mb-4">Generate ultra-concise SMS notifications compliant with rural 160-character cellular SMS gateway specifications.</p>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-mono font-black text-white/60 uppercase tracking-wider mb-1.5">Advisory Template</label>
                  <select 
                    value={smsType}
                    onChange={(e: any) => setSmsType(e.target.value)}
                    className="w-full bg-[#121214] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                  >
                    <option value="irrigation">Irrigation Reminder</option>
                    <option value="rain_alert">Rainfall Warning</option>
                    <option value="dry_spell">Dry Spell Advisory</option>
                    <option value="disease_followup">Disease Follow-up</option>
                    <option value="expert_reminder">Expert Appointment</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-mono font-black text-white/60 uppercase tracking-wider mb-1.5">Language Gateway</label>
                  <select 
                    value={smsLang}
                    onChange={(e: any) => {
                      setSmsLang(e.target.value);
                      setLanguage(e.target.value);
                    }}
                    className="w-full bg-[#121214] border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                  >
                    <option value="en">English</option>
                    <option value="hi">Hindi (हिन्दी)</option>
                    <option value="mr">Marathi (मराठी)</option>
                    <option value="ta">Tamil (தமிழ்)</option>
                    <option value="te">Telugu (తెలుగు)</option>
                    <option value="kn">Kannada (ಕನ್ನಡ)</option>
                    <option value="gu">Gujarati (ગુજરાતી)</option>
                    <option value="pa">Punjabi (ਪੰਜਾਬੀ)</option>
                  </select>
                </div>
              </div>

              {/* Generated SMS Terminal Preview */}
              <div className="bg-[#121214] border border-white/5 rounded-2xl p-4 font-mono">
                <div className="flex justify-between text-[10px] text-white/40 mb-2 border-b border-white/5 pb-1.5">
                  <span>OUTGOING GSM PACKET</span>
                  <span className={generatedSms.length > 160 ? "text-rose-400 font-bold" : "text-brand-accent font-bold"}>
                    {generatedSms.length} / 160 CHARS
                  </span>
                </div>
                <p className="text-white text-xs leading-relaxed italic">
                  "{generatedSms}"
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center gap-3">
            <button 
              onClick={() => {
                alert(`SMS broadcast simulated successfully to phone network in ${smsLang.toUpperCase()}!`);
              }}
              className="flex-1 bg-brand-accent text-black py-2.5 rounded-xl font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-brand-accent/90 transition-colors cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              Broadcast GSM SMS
            </button>
            <button 
              onClick={() => handleSpeakRecommendation(generatedSms)}
              className="bg-white/5 border border-white/10 hover:bg-white/10 text-white p-2.5 rounded-xl transition-all cursor-pointer"
              title="Speak SMS message aloud"
            >
              <Volume2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Voice Advisory Engine */}
        <div className="bg-[#0a0a0c] border border-brand-ink/10 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h2 className="font-sans font-extrabold text-lg text-white">Voice-First AI Assistant</h2>
              <span className="font-mono text-[10px] bg-blue-500/15 border border-blue-500/20 px-2 py-0.5 rounded text-blue-400 font-bold">TTS ACTIVE</span>
            </div>
            <p className="text-xs text-white/50 mb-4">Hands-free voice advisory playback. Enter spoken query commands that get queued locally when offline.</p>

            <div className="space-y-4">
              {/* Last advisor playback cache */}
              <div className="bg-white/[0.01] border border-white/5 rounded-xl p-3.5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-mono text-white/40 uppercase tracking-widest block">Last Cached Recommendation</span>
                  {isSpeaking ? (
                    <span className="flex items-center gap-1 text-[10px] text-brand-accent font-mono">
                      <span className="w-1.5 h-1.5 bg-brand-accent rounded-full animate-ping"></span> Speaking...
                    </span>
                  ) : null}
                </div>
                
                <p className="text-xs text-white/80 font-sans leading-relaxed">
                  "Maintain strict water irrigation checks over the next 48 hours. Temperature is forecasted high at 34°C. Check drip emitters for salt clogging."
                </p>

                <div className="mt-3 flex items-center justify-between">
                  <button 
                    onClick={() => handleSpeakRecommendation("Maintain strict water irrigation checks over the next 48 hours. Temperature is forecasted high at 34 degrees Celsius. Check drip emitters for salt clogging.")}
                    className="flex items-center gap-1.5 text-xs text-brand-accent font-mono font-bold hover:underline"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    Offline Audio Playback
                  </button>
                  {isSpeaking && (
                    <button 
                      onClick={stopSpeaking}
                      className="text-xs text-rose-400 font-mono font-bold hover:underline"
                    >
                      Stop
                    </button>
                  )}
                </div>
              </div>

              {/* Voice Input command form */}
              <form onSubmit={handleQueueVoiceCommand} className="space-y-2">
                <label className="block text-[10px] font-mono font-black text-white/60 uppercase tracking-wider">Voice Query (offline queued)</label>
                <div className="relative">
                  <input 
                    type="text"
                    value={voiceQuery}
                    onChange={(e) => setVoiceQuery(e.target.value)}
                    placeholder="Ask crop question (e.g. 'how to treat white rot on onions')"
                    className="w-full bg-[#121214] border border-white/10 rounded-xl pl-4 pr-10 py-2.5 text-xs text-white"
                  />
                  <button 
                    type="submit"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-brand-accent p-1.5 hover:text-white transition-colors"
                  >
                    <Mic className="w-4 h-4" />
                  </button>
                </div>
              </form>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-white/5 text-[10px] font-mono text-white/40 flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-brand-accent" />
            <span>Voice requests queue automatically in background sync, resolving when network is restored.</span>
          </div>
        </div>

      </div>

    </div>
  );
}
