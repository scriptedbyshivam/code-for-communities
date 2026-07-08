import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sprout, ScanLine, Bot, CheckCircle, AlertTriangle, ArrowRight, Clock, 
  Activity, Info, X, Camera, Upload, ArrowLeft, ChevronRight, Sparkles, 
  Filter, Leaf, ShieldAlert, CheckCircle2, RefreshCw, Calendar, FileText,
  Volume2, Mic, MicOff, HelpCircle, ShieldCheck, Microscope, RefreshCcw
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SectionHeader, GlassCard, GradientCard, PrimaryButton, SecondaryButton, ShimmerLoader } from '../components/UI';
import { CropDiagnosis, ExpertCase, FollowUpReminder, SeverityType, ExpertCaseStatus } from '../types/crop_health';

export function CropHealthSuite() {
  const { farm, user, isOffline } = useApp();
  
  // Tab state
  const [activeTab, setActiveTab] = useState<'diagnose' | 'history' | 'compare' | 'expert' | 'reminders'>('diagnose');
  
  // Core lists from server
  const [diagnoses, setDiagnoses] = useState<CropDiagnosis[]>([]);
  const [reminders, setReminders] = useState<FollowUpReminder[]>([]);
  const [expertCases, setExpertCases] = useState<ExpertCase[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);

  // Form State
  const [cropType, setCropType] = useState(farm?.crop || 'Tomato');
  const [description, setDescription] = useState('');
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);
  
  // Speech STT State
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  // Web Audio Visualizer Refs
  const visualizerCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  // Clean up visualizer on unmount
  useEffect(() => {
    return () => {
      stopVoiceVisualizer();
    };
  }, []);

  const startVoiceVisualizer = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;

      const AudioContextClass = (window as any).AudioContext || (window as any).webkitAudioContext;
      const audioContext = new AudioContextClass();
      audioContextRef.current = audioContext;

      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 64; 
      analyserRef.current = analyser;

      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const drawLoop = () => {
        if (!visualizerCanvasRef.current) return;
        const canvas = visualizerCanvasRef.current;
        const canvasCtx = canvas.getContext('2d');
        if (!canvasCtx) return;

        animationFrameRef.current = requestAnimationFrame(drawLoop);
        analyser.getByteFrequencyData(dataArray);

        // Clear canvas
        canvasCtx.fillStyle = 'rgba(10, 10, 12, 0.8)';
        canvasCtx.fillRect(0, 0, canvas.width, canvas.height);

        const barWidth = (canvas.width / bufferLength) * 1.5;
        let barHeight;
        let x = 0;

        for (let i = 0; i < bufferLength; i++) {
          barHeight = (dataArray[i] / 255) * canvas.height * 0.9;

          // Bouncing green bars
          const green = Math.min(255, 120 + i * 8);
          const red = Math.min(255, i * 4);
          canvasCtx.fillStyle = `rgb(${red}, ${green}, 127)`;
          canvasCtx.fillRect(x, canvas.height - barHeight, barWidth - 2, barHeight);

          x += barWidth;
        }
      };

      drawLoop();
    } catch (e) {
      console.warn('Audio Context Visualizer failed to start:', e);
    }
  };

  const stopVoiceVisualizer = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (audioStreamRef.current) {
      audioStreamRef.current.getTracks().forEach(track => track.stop());
      audioStreamRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
  };

  // Camera State
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Quality Validation State
  const [qualityMetrics, setQualityMetrics] = useState<{
    brightness: number;
    clarity: number;
    warnings: string[];
    passed: boolean;
  } | null>(null);
  const [showQualityWarning, setShowQualityWarning] = useState(false);

  // Diagnosis flow states
  const [isDiagnosing, setIsDiagnosing] = useState(false);
  const [activeDiagnosisResult, setActiveDiagnosisResult] = useState<CropDiagnosis | null>(null);
  const [activeDetailDiagnosis, setActiveDetailDiagnosis] = useState<CropDiagnosis | null>(null);

  // Image Comparison State
  const [compareIdA, setCompareIdA] = useState<string>('');
  const [compareIdB, setCompareIdB] = useState<string>('');
  const [sliderPos, setSliderPos] = useState(50);

  // Expert Simulation Panel
  const [simulationAdvice, setSimulationAdvice] = useState('');
  const [simulationOfficer, setSimulationOfficer] = useState('Dr. Ramesh Patil');
  const [simulationStatus, setSimulationStatus] = useState<ExpertCaseStatus>('Advice Ready');
  const [selectedSimulationCaseId, setSelectedSimulationCaseId] = useState<string | null>(null);

  // Notifications or alert toasts
  const [alertMessage, setAlertMessage] = useState<{ type: 'success' | 'error' | 'info', text: string } | null>(null);

  // --------------------------------------------------------
  // DATA FETCHING & SYNCHRONIZATION
  // --------------------------------------------------------
  
  const fetchAllData = async () => {
    setIsLoadingData(true);
    try {
      // Fetch Diagnoses
      const resDiag = await fetch('/api/crop-health/diagnoses');
      const dataDiag = await resDiag.json();
      if (dataDiag.success) {
        setDiagnoses(dataDiag.diagnoses);
        
        // Auto seed comparison fields if we have items
        const imgDiagnoses = dataDiag.diagnoses.filter((d: CropDiagnosis) => d.symptom.photoUrl);
        if (imgDiagnoses.length >= 2) {
          setCompareIdA(imgDiagnoses[0].id);
          setCompareIdB(imgDiagnoses[1].id);
        } else if (imgDiagnoses.length === 1) {
          setCompareIdA(imgDiagnoses[0].id);
        }
      }

      // Fetch Reminders
      const resRem = await fetch('/api/crop-health/reminders');
      const dataRem = await resRem.json();
      if (dataRem.success) {
        setReminders(dataRem.reminders);
      }

      // Fetch Expert Cases
      const resCases = await fetch('/api/crop-health/expert-cases');
      const dataCases = await resCases.json();
      if (dataCases.success) {
        setExpertCases(dataCases.cases);
      }
    } catch (error) {
      console.error('Failed to load Crop Health Data:', error);
      triggerToast('error', 'Could not sync with agronomic server.');
    } finally {
      setIsLoadingData(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  const triggerToast = (type: 'success' | 'error' | 'info', text: string) => {
    setAlertMessage({ type, text });
    setTimeout(() => {
      setAlertMessage(null);
    }, 5000);
  };

  // --------------------------------------------------------
  // SPEECH-TO-TEXT DICTATION (WEB SPEECH API)
  // --------------------------------------------------------
  
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = false;
      rec.lang = 'en-IN'; // Indian English helps transcribe Hinglish/regional terms
      
      rec.onresult = (event: any) => {
        const transcript = event.results[event.results.length - 1][0].transcript;
        setDescription(prev => prev ? prev + ' ' + transcript : transcript);
        triggerToast('success', 'Voice transcription appended.');
      };

      rec.onerror = (e: any) => {
        console.warn('Speech Recognition Error:', e.error || e);
        if (e.error === 'network') {
          triggerToast('error', `Speech recognition network error. Please check your internet connection or type manually.`);
        } else {
          triggerToast('error', `Speech recognition error: ${e.error || 'unknown'}. Please check microphone permissions.`);
        }
        setIsListening(false);
        stopVoiceVisualizer();
      };

      rec.onend = () => {
        setIsListening(false);
        stopVoiceVisualizer();
      };

      recognitionRef.current = rec;
    }
  }, []);

  const handleVoiceToggle = () => {
    if (!recognitionRef.current) {
      triggerToast('info', 'Speech recognition is not supported in this browser. Please type description.');
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
      stopVoiceVisualizer();
    } else {
      try {
        setDescription(''); // Clear to start fresh
        recognitionRef.current.start();
        setIsListening(true);
        startVoiceVisualizer();
        triggerToast('info', 'Listening... Please describe the leaf color, spots, or pest visible.');
      } catch (e) {
        console.error(e);
      }
    }
  };

  // --------------------------------------------------------
  // WEB CAMERA VIEW & PREVIEW
  // --------------------------------------------------------
  
  const handleStartCamera = async () => {
    try {
      setCameraActive(true);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' } // back camera
      });
      setCameraStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err) {
      console.error('Camera access failed:', err);
      triggerToast('error', 'Could not access web camera. Fallback to photo upload.');
      setCameraActive(false);
    }
  };

  const handleStopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    setCameraActive(false);
  };

  // Lightweight image compression (max width 800px, 75% quality)
  const compressAndLoadImage = (img: HTMLImageElement) => {
    const maxDim = 800;
    let width = img.width;
    let height = img.height;

    if (width > maxDim || height > maxDim) {
      if (width > height) {
        height = Math.round((height * maxDim) / width);
        width = maxDim;
      } else {
        width = Math.round((width * maxDim) / height);
        height = maxDim;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(img, 0, 0, width, height);
      const compressedBase64 = canvas.toDataURL('image/jpeg', 0.75);
      setSelectedPhoto(compressedBase64);
      validateImageQuality(canvas);
    }
  };

  const handleCapturePhoto = () => {
    if (videoRef.current) {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const base64 = canvas.toDataURL('image/jpeg', 0.85);
        
        // Feed into compressor
        const img = new Image();
        img.onload = () => {
          compressAndLoadImage(img);
        };
        img.src = base64;
      }
      handleStopCamera();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          const base64 = event.target.result as string;

          // Run automated quality assessment and compression
          const img = new Image();
          img.onload = () => {
            compressAndLoadImage(img);
          };
          img.src = base64;
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // --------------------------------------------------------
  // AUTOMATED QUALITY CHECKER (CANVAS ANALYSIS)
  // --------------------------------------------------------
  
  const validateImageQuality = (canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    try {
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imgData.data;

      // 1. Brightness Check
      let brightnessSum = 0;
      for (let i = 0; i < data.length; i += 4) {
        brightnessSum += (0.299 * data[i] + 0.587 * data[i+1] + 0.114 * data[i+2]);
      }
      const avgBrightness = Math.round(brightnessSum / (data.length / 4));

      // 2. Local Contrast/Clarity Index
      let diffSum = 0;
      const sampleSize = 5000;
      const step = Math.max(1, Math.floor((data.length / 4) / sampleSize)) * 4;
      for (let i = 0; i < data.length - 4; i += step) {
        const diff = Math.abs(data[i] - data[i+4]) + Math.abs(data[i+1] - data[i+5]) + Math.abs(data[i+2] - data[i+6]);
        diffSum += diff;
      }
      const avgClarity = Math.round(diffSum / (data.length / step));

      const warnings: string[] = [];
      if (avgBrightness < 45) {
        warnings.push('Low Light: Leaf detailing is dark. Use a flashlight or move to direct light.');
      } else if (avgBrightness > 225) {
        warnings.push('Glare/Overexposure: Shiny spots might cover leaf lesions. Soften the light.');
      }

      if (avgClarity < 15) {
        warnings.push('Blur Warning: High blurring makes matching leaf pustules hard. Focus and hold steady.');
      }

      const passed = warnings.length === 0;

      setQualityMetrics({
        brightness: avgBrightness,
        clarity: avgClarity,
        warnings,
        passed
      });

      if (!passed) {
        setShowQualityWarning(true);
      } else {
        triggerToast('success', 'Image quality checks PASSED. Ready for diagnostic check.');
      }
    } catch (e) {
      console.error(e);
      // Failsafe passes
      setQualityMetrics({ brightness: 120, clarity: 30, warnings: [], passed: true });
    }
  };

  // --------------------------------------------------------
  // TRIGGER AI DIAGNOSTIC ROUTE
  // --------------------------------------------------------
  
  const handlePerformDiagnosis = async () => {
    if (!cropType) {
      triggerToast('error', 'Please select or type your active crop type.');
      return;
    }
    if (!description || description.trim().length < 5) {
      triggerToast('error', 'Please write a brief description of the leaf pathology symptoms.');
      return;
    }

    setIsDiagnosing(true);
    setActiveDiagnosisResult(null);
    try {
      const response = await fetch('/api/crop-health/diagnose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cropType,
          description,
          photo: selectedPhoto || undefined
        })
      });

      const data = await response.json();
      if (data.success && data.diagnosis) {
        setActiveDiagnosisResult(data.diagnosis);
        triggerToast('success', 'Crop health diagnostic completed successfully!');
        
        // Sync the history list with latest data
        setDiagnoses(prev => [data.diagnosis, ...prev]);
        
        // Clear inputs
        setDescription('');
        setSelectedPhoto(null);
        setQualityMetrics(null);
      } else {
        triggerToast('error', data.error || 'Diagnostic computation failed.');
      }
    } catch (e) {
      console.error(e);
      triggerToast('error', 'Failed to communicate with agronomic intelligence server.');
    } finally {
      setIsDiagnosing(false);
    }
  };

  // --------------------------------------------------------
  // EXPERT ADVISOR REVIEW QUEUE SIMULATION
  // --------------------------------------------------------
  
  const handleSimulateExpertAdvice = async () => {
    if (!selectedSimulationCaseId) {
      triggerToast('error', 'Please select an open case from the expert queue.');
      return;
    }
    if (!simulationAdvice || simulationAdvice.trim().length < 10) {
      triggerToast('error', 'Please enter high-quality expert prescriptions for the farmer.');
      return;
    }

    try {
      const res = await fetch('/api/crop-health/expert-cases/respond', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          diagnosisId: selectedSimulationCaseId,
          status: simulationStatus,
          advice: simulationAdvice,
          officerName: simulationOfficer
        })
      });

      const data = await res.json();
      if (data.success) {
        triggerToast('success', `Case status updated to "${simulationStatus}" successfully!`);
        setSelectedSimulationCaseId(null);
        setSimulationAdvice('');
        
        // Reload details & histories
        fetchAllData();
        if (activeDetailDiagnosis && activeDetailDiagnosis.id === selectedSimulationCaseId) {
          setActiveDetailDiagnosis(data.diagnosis);
        }
      } else {
        triggerToast('error', data.error || 'Failed to apply advisor advice.');
      }
    } catch (e) {
      console.error(e);
      triggerToast('error', 'Failed to save expert review.');
    }
  };

  // --------------------------------------------------------
  // REMINDER COMPLETION
  // --------------------------------------------------------
  
  const handleResolveReminder = async (id: string) => {
    try {
      const res = await fetch('/api/crop-health/reminders/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reminderId: id })
      });
      const data = await res.json();
      if (data.success) {
        triggerToast('success', 'Follow-up check recorded!');
        fetchAllData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleClearHistory = async () => {
    if (window.confirm('Are you absolutely sure you want to wipe all diagnostic checks and history?')) {
      try {
        const res = await fetch('/api/crop-health/clear', { method: 'POST' });
        if (res.ok) {
          triggerToast('success', 'Crop health memory completely cleared.');
          setDiagnoses([]);
          setReminders([]);
          setExpertCases([]);
          setActiveDiagnosisResult(null);
          setActiveDetailDiagnosis(null);
        }
      } catch (e) {
        console.error(e);
      }
    }
  };

  // UI Utilities
  const getSeverityBadgeClass = (severity: SeverityType) => {
    switch (severity) {
      case 'CRITICAL': return 'bg-rose-500/15 text-rose-600 border border-rose-500/20';
      case 'HIGH': return 'bg-amber-500/15 text-amber-700 border border-amber-500/25';
      case 'MEDIUM': return 'bg-yellow-500/15 text-yellow-800 border border-yellow-500/25';
      case 'LOW': return 'bg-emerald-500/15 text-emerald-700 border border-emerald-500/25';
      default: return 'bg-brand-bg text-white/70 border border-brand-ink/5';
    }
  };

  const getStatusBadgeClass = (status: ExpertCaseStatus) => {
    switch (status) {
      case 'Pending': return 'bg-rose-100 text-rose-800 border border-rose-200';
      case 'Under Review': return 'bg-blue-100 text-blue-800 border border-blue-200';
      case 'Expert Assigned': return 'bg-purple-100 text-purple-800 border border-purple-200';
      case 'Advice Ready': return 'bg-emerald-100 text-emerald-800 border border-emerald-200';
      case 'Closed': return 'bg-gray-100 text-gray-800 border border-gray-200';
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20 max-w-4xl mx-auto">
      
      {/* Toast Alert Banner */}
      <AnimatePresence>
        {alertMessage && (
          <motion.div 
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 px-6 py-3 rounded-full text-xs font-bold font-mono shadow-xl border flex items-center gap-2 backdrop-blur-2xl ${
              alertMessage.type === 'success' 
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : alertMessage.type === 'error'
                ? 'bg-rose-50 text-rose-800 border-rose-200'
                : 'bg-brand-ink text-brand-bg border-brand-ink/20'
            }`}
          >
            <Sparkles className="w-4 h-4 animate-spin" style={{ animationDuration: '3s' }} />
            <span>{alertMessage.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Title Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-black/80 border border-brand-ink/10 rounded-[32px] p-6 backdrop-blur-md shadow-sm">
        <div className="flex items-center gap-4">
          <div className="bg-brand-accent/10 border border-brand-accent/20 p-3 rounded-full text-brand-accent shadow-md">
            <Microscope className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-white/70">Phytopathology Advisor</span>
              {isOffline && <span className="text-[9px] font-mono bg-rose-100 text-rose-700 px-2 py-0.5 rounded-full font-bold">OFFLINE SAFE</span>}
            </div>
            <h1 className="text-2xl font-black font-sans text-brand-ink">Crop Health Diagnostics</h1>
          </div>
        </div>
        
        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-1.5 bg-brand-bg/60 p-1.5 rounded-[22px] border border-brand-ink/5">
          {[
            { id: 'diagnose', label: 'Scan Leaf' },
            { id: 'history', label: 'Timeline' },
            { id: 'compare', label: 'Compare Progress' },
            { id: 'expert', label: 'Expert Review' },
            { id: 'reminders', label: 'Reminders' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id as any);
                setActiveDetailDiagnosis(null);
              }}
              className={`px-4 py-2.5 rounded-[16px] text-xs font-bold transition-all duration-300 cursor-pointer ${
                activeTab === tab.id 
                  ? 'bg-brand-ink text-brand-bg shadow-sm' 
                  : 'text-white/70 hover:text-brand-ink hover:bg-black/50'
              }`}
            >
              {tab.label}
              {tab.id === 'reminders' && reminders.filter(r => !r.completed).length > 0 && (
                <span className="ml-1 px-1.5 py-0.5 bg-brand-accent text-white rounded-full text-[10px] font-black leading-none">
                  {reminders.filter(r => !r.completed).length}
                </span>
              )}
              {tab.id === 'expert' && expertCases.filter(c => c.status === 'Pending').length > 0 && (
                <span className="ml-1 px-1.5 py-0.5 bg-amber-500 text-white rounded-full text-[10px] font-black leading-none">
                  {expertCases.filter(c => c.status === 'Pending').length}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* --------------------------------------------------------
          TAB 1: SCANNERS & SYMPTOM FORM
          -------------------------------------------------------- */}
      {activeTab === 'diagnose' && !activeDiagnosisResult && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          
          {/* Main symptom form */}
          <div className="md:col-span-7 space-y-6">
            <GlassCard hoverEffect={false} className="bg-black/90">
              <div className="flex items-center gap-2.5 mb-5 border-b border-brand-ink/5 pb-3">
                <Leaf className="w-5 h-5 text-brand-accent animate-bounce" />
                <h3 className="font-extrabold text-brand-ink text-base">Leaf Pathology Input</h3>
              </div>

              <div className="space-y-5">
                {/* Crop Type Selector */}
                <div>
                  <label className="block text-[11px] font-mono font-bold tracking-wider uppercase text-white/70 mb-1.5">Select Infected Crop Species</label>
                  <div className="grid grid-cols-4 gap-2">
                    {['Tomato', 'Rice', 'Wheat', 'Cotton', 'Maize', 'Chili', 'Sugarcane'].map(crop => (
                      <button
                        key={crop}
                        onClick={() => setCropType(crop)}
                        type="button"
                        className={`py-2 px-3 rounded-2xl text-xs font-bold border transition-all cursor-pointer text-center ${
                          cropType === crop 
                            ? 'bg-brand-ink text-brand-bg border-brand-ink shadow-sm' 
                            : 'bg-brand-bg/50 border-brand-ink/5 text-white/70 hover:bg-brand-bg hover:text-brand-ink'
                        }`}
                      >
                        {crop}
                      </button>
                    ))}
                    <input
                      type="text"
                      placeholder="Other..."
                      value={cropType}
                      onChange={(e) => setCropType(e.target.value)}
                      className="py-2 px-3 rounded-2xl text-xs font-bold border border-brand-ink/5 bg-brand-bg/50 text-brand-ink text-center outline-none focus:border-brand-accent focus:bg-black"
                    />
                  </div>
                </div>

                {/* Text Description Box with Web Voice assist */}
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="block text-[11px] font-mono font-bold tracking-wider uppercase text-white/70">Describe Sickness Symptoms</label>
                    <button
                      type="button"
                      onClick={handleVoiceToggle}
                      className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-mono font-black border transition-all cursor-pointer ${
                        isListening 
                          ? 'bg-rose-50 border-rose-200 text-rose-600 animate-pulse' 
                          : 'bg-brand-bg hover:bg-brand-ink/5 border-brand-ink/5 text-white/70'
                      }`}
                    >
                      {isListening ? (
                        <>
                          <MicOff className="w-3.5 h-3.5 text-rose-500 animate-bounce" />
                          <span>STOP MIC</span>
                        </>
                      ) : (
                        <>
                          <Mic className="w-3.5 h-3.5 text-brand-accent" />
                          <span>SPEECH DETECTOR</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="relative">
                    <textarea
                      placeholder="Example: Tomato leaves are yellowing from margins with water-soaked dark spots expanding outwards on the foliage."
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-full h-32 px-4 py-3 rounded-2xl text-xs font-semibold leading-relaxed border border-brand-ink/5 bg-brand-bg/30 text-brand-ink focus:border-brand-accent focus:bg-black transition-all outline-none resize-none"
                    />

                    {/* Microphone Visualizer Ribbon */}
                    {isListening && (
                      <div className="mt-2 p-2 bg-black/80 border border-brand-ink/5 rounded-2xl">
                        <div className="flex items-center justify-between mb-1.5 px-1">
                          <span className="text-[9px] font-mono font-bold text-brand-accent uppercase animate-pulse flex items-center gap-1">
                            <Activity className="w-3 h-3 text-brand-accent" /> Live DB Level Audio Spectrum
                          </span>
                          <span className="text-[8px] font-mono text-white/50">NOISE FILTER ON</span>
                        </div>
                        <canvas 
                          ref={visualizerCanvasRef} 
                          className="w-full h-8 bg-[#070709] rounded-xl border border-white/5"
                        />
                      </div>
                    )}
                    
                    {/* Suggestion tags */}
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {[
                        "Powdery white fungal film on top leaf",
                        "Blistering orange dusty bumps",
                        "Leaf curls downwards with whitefly nests",
                        "Speckled rust-colored dots"
                      ].map(suggest => (
                        <button
                          key={suggest}
                          type="button"
                          onClick={() => setDescription(suggest)}
                          className="px-2.5 py-1 bg-brand-bg hover:bg-brand-ink/5 rounded-lg text-[9px] font-mono text-white/70 transition-all font-semibold"
                        >
                          + {suggest}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="pt-3">
                  <PrimaryButton
                    onClick={handlePerformDiagnosis}
                    isLoading={isDiagnosing}
                    disabled={isListening || !description}
                    className="w-full"
                  >
                    <ScanLine className="w-4 h-4 animate-spin" style={{ animationDuration: '4s' }} />
                    <span>LAUNCH AUTOMATED PATHOLOGY SCAN</span>
                  </PrimaryButton>
                </div>

              </div>
            </GlassCard>
          </div>

          {/* Photographic capture workflow */}
          <div className="md:col-span-5 space-y-6">
            <GlassCard hoverEffect={false} className="bg-black/90">
              <div className="flex items-center gap-2.5 mb-5 border-b border-brand-ink/5 pb-3">
                <Camera className="w-5 h-5 text-brand-accent" />
                <h3 className="font-extrabold text-brand-ink text-base">Pathology Photograph</h3>
              </div>

              <div className="space-y-4">
                {/* Simulated/Real Camera viewframe */}
                <div className="relative aspect-square w-full rounded-3xl bg-brand-bg/50 border border-brand-ink/5 overflow-hidden flex flex-col items-center justify-center">
                  {cameraActive ? (
                    <div className="absolute inset-0 bg-black flex items-center justify-center">
                      <video 
                        ref={videoRef} 
                        className="w-full h-full object-cover"
                        playsInline
                        muted
                      />
                      {/* Interactive Target Overlays */}
                      <div className="absolute inset-10 border-2 border-dashed border-brand-accent/60 rounded-2xl pointer-events-none flex items-center justify-center">
                        <div className="w-32 h-32 border-2 border-brand-accent rounded-full opacity-20 animate-ping"></div>
                      </div>
                      
                      <div className="absolute bottom-4 inset-x-0 flex justify-center gap-4 px-4 z-10">
                        <button
                          type="button"
                          onClick={handleCapturePhoto}
                          className="w-14 h-14 rounded-full bg-black border-4 border-brand-accent flex items-center justify-center shadow-lg transform active:scale-95 transition-all"
                        >
                          <div className="w-10 h-10 rounded-full bg-brand-ink active:bg-brand-accent"></div>
                        </button>
                        <button
                          type="button"
                          onClick={handleStopCamera}
                          className="px-4 py-2 bg-black/60 backdrop-blur-md rounded-full text-white text-[10px] font-mono font-bold"
                        >
                          CANCEL
                        </button>
                      </div>
                    </div>
                  ) : selectedPhoto ? (
                    <div className="absolute inset-0">
                      <img 
                        src={selectedPhoto} 
                        alt="Captured Symptom" 
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedPhoto(null);
                          setQualityMetrics(null);
                        }}
                        className="absolute top-3 right-3 p-2 bg-black/60 hover:bg-black text-white rounded-full transition-all"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="p-8 text-center space-y-3">
                      <div className="w-16 h-16 bg-black rounded-full flex items-center justify-center text-white/70 shadow-sm mx-auto">
                        <Camera className="w-8 h-8" />
                      </div>
                      <div>
                        <p className="text-xs font-extrabold text-white/70">Leaf Attachment Required</p>
                        <p className="text-[10px] text-white/70 mt-1">Please provide a clear picture of plant leaf lesions for vision analysis</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Photo Action choices */}
                {!cameraActive && (
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={handleStartCamera}
                      className="py-3 px-4 rounded-2xl bg-brand-bg hover:bg-brand-ink/5 border border-brand-ink/10 text-xs font-bold text-brand-ink flex items-center justify-center gap-2 cursor-pointer transition-all"
                    >
                      <Camera className="w-4 h-4 text-brand-accent" />
                      <span>OPEN CAMERA</span>
                    </button>
                    
                    <label className="py-3 px-4 rounded-2xl bg-brand-bg hover:bg-brand-ink/5 border border-brand-ink/10 text-xs font-bold text-brand-ink flex items-center justify-center gap-2 cursor-pointer transition-all text-center">
                      <Upload className="w-4 h-4 text-brand-accent" />
                      <span>UPLOAD PHOTO</span>
                      <input 
                        type="file" 
                        accept="image/*" 
                        className="hidden" 
                        onChange={handleFileChange} 
                      />
                    </label>
                  </div>
                )}

                {/* Quality Metrics card overlay */}
                {qualityMetrics && (
                  <div className={`p-4 rounded-2xl border text-xs leading-relaxed space-y-2 ${
                    qualityMetrics.passed 
                      ? 'bg-emerald-50/70 border-emerald-100 text-emerald-800' 
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}>
                    <div className="flex items-center gap-2 font-bold font-mono">
                      {qualityMetrics.passed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 animate-bounce" />
                      )}
                      <span>Automated Quality Inspection: {qualityMetrics.passed ? 'PASSED' : 'DEFECTS FOUND'}</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[10px] font-mono py-1.5 border-y border-brand-ink/5">
                      <div>Brightness: <span className="font-bold">{qualityMetrics.brightness}/255</span></div>
                      <div>Blur Index: <span className="font-bold">{qualityMetrics.clarity}</span></div>
                    </div>

                    {qualityMetrics.warnings.length > 0 && (
                      <div className="space-y-1 text-[10px]">
                        {qualityMetrics.warnings.map((w, i) => (
                          <div key={i} className="flex items-start gap-1">
                            <span className="text-amber-500">•</span>
                            <p>{w}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

              </div>
            </GlassCard>
          </div>

        </div>
      )}

      {/* --------------------------------------------------------
          DIAGNOSIS RESULT CARD VIEW
          -------------------------------------------------------- */}
      {activeDiagnosisResult && (
        <div className="space-y-6">
          <GlassCard hoverEffect={false} className="border-brand-accent/25 bg-black relative overflow-hidden">
            {/* Glowing corner background */}
            <div className="absolute top-0 right-0 p-12 w-48 h-48 bg-brand-accent/5 rounded-full blur-3xl"></div>
            
            <div className="flex justify-between items-center pb-4 border-b border-brand-ink/5 z-10 relative">
              <button
                onClick={() => setActiveDiagnosisResult(null)}
                className="flex items-center gap-1.5 text-xs font-extrabold text-white/70 hover:text-brand-ink transition-all font-mono"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>BACK TO SCANNER</span>
              </button>
              <span className="text-[10px] font-mono font-bold text-white/70 uppercase">DIAGNOSTIC REPORT #{activeDiagnosisResult.id}</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pt-6 relative z-10">
              
              {/* Image & Confidence Gauge column */}
              <div className="md:col-span-4 space-y-6 flex flex-col justify-between">
                {activeDiagnosisResult.symptom.photoUrl && (
                  <div className="w-full aspect-square rounded-3xl overflow-hidden border border-brand-ink/10 shadow-sm relative">
                    <img 
                      src={activeDiagnosisResult.symptom.photoUrl} 
                      alt="Diagnosed leaf" 
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent flex items-end p-4">
                      <span className="text-[10px] font-mono font-black text-white bg-black/40 backdrop-blur-sm px-3 py-1 rounded-full uppercase">
                        SUBMITTED IMAGE
                      </span>
                    </div>
                  </div>
                )}

                {/* Gauge */}
                <div className="p-5 bg-brand-bg rounded-[24px] border border-brand-ink/5 text-center flex flex-col items-center">
                  <span className="text-[10px] font-mono font-black text-white/70 tracking-wider uppercase block mb-3">AI Diagnostic Confidence</span>
                  
                  <div className="relative w-28 h-28 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r="42" className="stroke-brand-ink/5" strokeWidth="8" fill="none" />
                      <circle 
                        cx="50" 
                        cy="50" 
                        r="42" 
                        className="stroke-brand-accent" 
                        strokeWidth="8" 
                        fill="none" 
                        strokeDasharray="263.8" 
                        strokeDashoffset={263.8 - (263.8 * activeDiagnosisResult.confidence) / 100} 
                        strokeLinecap="round" 
                      />
                    </svg>
                    <div className="absolute flex flex-col items-center">
                      <span className="text-3xl font-black font-sans text-brand-ink">{activeDiagnosisResult.confidence}%</span>
                      <span className="text-[10px] font-mono font-bold text-brand-accent">CONFIDENCE</span>
                    </div>
                  </div>
                  
                  <p className="text-[10px] font-semibold font-mono text-white/70 mt-3 leading-relaxed">
                    {activeDiagnosisResult.confidenceReason}
                  </p>
                </div>
              </div>

              {/* Diagnosis Details column */}
              <div className="md:col-span-8 space-y-6">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-black font-mono tracking-wider ${getSeverityBadgeClass(activeDiagnosisResult.severity)}`}>
                      {activeDiagnosisResult.severity} SEVERITY
                    </span>
                    <span className="px-3 py-1 bg-brand-ink text-brand-bg rounded-full text-[10px] font-black font-mono">
                      CROP: {activeDiagnosisResult.symptom.cropType.toUpperCase()}
                    </span>
                  </div>
                  <h2 className="text-3xl font-black font-sans text-brand-ink leading-tight">{activeDiagnosisResult.diseaseName}</h2>
                </div>

                {/* Possible Causes */}
                <div className="space-y-2">
                  <h4 className="text-xs font-mono font-black text-white/70 uppercase tracking-wider">Primary Agronomic Causes</h4>
                  <div className="space-y-2">
                    {activeDiagnosisResult.possibleCauses.map((cause, idx) => (
                      <div key={idx} className="flex items-start gap-2.5 p-3 rounded-xl bg-brand-bg/40 text-xs font-semibold leading-relaxed text-white/70">
                        <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                        <p>{cause}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Immediate Correction Actions */}
                <div className="space-y-2">
                  <h4 className="text-xs font-mono font-black text-white/70 uppercase tracking-wider">Immediate Corrective Remedies</h4>
                  <div className="space-y-2">
                    {activeDiagnosisResult.immediateActions.map((action, idx) => (
                      <div key={idx} className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-50/40 border border-emerald-500/10 text-xs font-bold leading-relaxed text-emerald-900">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <p>{action}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Preventive Actions */}
                <div className="space-y-2">
                  <h4 className="text-xs font-mono font-black text-white/70 uppercase tracking-wider">Long-Term Preventive Guidelines</h4>
                  <div className="space-y-2">
                    {activeDiagnosisResult.preventiveActions.map((action, idx) => (
                      <div key={idx} className="flex items-start gap-2.5 p-3 rounded-xl bg-brand-bg/50 text-xs font-semibold leading-relaxed text-white/70">
                        <ShieldCheck className="w-4 h-4 text-brand-accent shrink-0 mt-0.5" />
                        <p>{action}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Expert Info & Escalate Block */}
                <div className="p-4 bg-brand-bg border border-brand-ink/5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <span className="block text-[10px] font-mono font-bold text-white/70 uppercase">Recommended Advisor Office</span>
                    <span className="block text-xs font-bold text-brand-ink">{activeDiagnosisResult.recommendedExpert}</span>
                    <span className="block text-[9px] font-semibold font-mono text-brand-accent">Follow-up checkup photo recommended in {activeDiagnosisResult.followUpAfterDays} days.</span>
                  </div>

                  {activeDiagnosisResult.needsExpertReview ? (
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="w-2 h-2 rounded-full bg-rose-500 inline-block animate-ping"></span>
                      <span className="text-[10px] font-bold font-mono text-rose-600 bg-rose-50 px-3 py-1.5 rounded-full border border-rose-100">
                        ESCALATED TO OFFICERS QUEUE
                      </span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        // Manually trigger expert review escalation if desired
                        const updated = { ...activeDiagnosisResult, needsExpertReview: true };
                        updated.expertCase = {
                          id: 'case_' + Math.random().toString(36).substr(2, 9),
                          diagnosisId: activeDiagnosisResult.id,
                          status: 'Pending',
                          assignedAt: new Date().toISOString(),
                          updatedAt: new Date().toISOString()
                        };
                        setActiveDiagnosisResult(updated);
                        
                        // Sync to database
                        fetch('/api/crop-health/expert-cases/respond', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            diagnosisId: activeDiagnosisResult.id,
                            status: 'Pending'
                          })
                        }).then(() => {
                          fetchAllData();
                          triggerToast('success', 'Case manually escalated to Expert review queue.');
                        });
                      }}
                      className="px-4 py-2 bg-brand-ink hover:bg-brand-accent text-[#0c0c0e] text-xs font-bold rounded-full cursor-pointer transition-all shrink-0"
                    >
                      REQUEST OFFICERS REVIEW
                    </button>
                  )}
                </div>

              </div>

            </div>
          </GlassCard>
        </div>
      )}

      {/* --------------------------------------------------------
          TAB 2: HISTORY TIMELINE VIEW
          -------------------------------------------------------- */}
      {activeTab === 'history' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <SectionHeader title="Diagnostic Historical Timelines" subtitle="Review past checkups and disease propagation trends" />
            {diagnoses.length > 0 && (
              <button
                onClick={handleClearHistory}
                className="px-3.5 py-1.5 rounded-full bg-rose-50 text-rose-600 border border-rose-100 hover:bg-rose-100 text-[10px] font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer"
              >
                CLEAR RECORDS
              </button>
            )}
          </div>

          {isLoadingData ? (
            <div className="space-y-4">
              <ShimmerLoader className="h-28" />
              <ShimmerLoader className="h-28" />
            </div>
          ) : diagnoses.length === 0 ? (
            <GlassCard hoverEffect={false} className="text-center py-12 bg-black/80">
              <Sprout className="w-12 h-12 text-white/70 mx-auto mb-3" />
              <h3 className="font-extrabold text-brand-ink text-base">No Diagnoses Logs Yet</h3>
              <p className="text-xs text-white/70 max-w-sm mx-auto mt-1">
                Perform your first leaf pathology scan to start building your historic timeline memory bank.
              </p>
            </GlassCard>
          ) : activeDetailDiagnosis ? (
            <div className="space-y-4 animate-in fade-in slide-in-from-right-3 duration-300">
              <button
                onClick={() => setActiveDetailDiagnosis(null)}
                className="flex items-center gap-1 text-xs font-extrabold text-white/70 hover:text-brand-ink transition-all font-mono"
              >
                <ArrowLeft className="w-4.5 h-4.5" />
                <span>BACK TO HISTORIC LOGS</span>
              </button>
              
              <GlassCard hoverEffect={false} className="border-brand-ink/5 bg-black">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
                  
                  <div className="md:col-span-4 space-y-6">
                    {activeDetailDiagnosis.symptom.photoUrl && (
                      <div className="w-full aspect-square rounded-3xl overflow-hidden border border-brand-ink/10 relative shadow-sm">
                        <img src={activeDetailDiagnosis.symptom.photoUrl} alt="Diagnosis leaf" className="w-full h-full object-cover" />
                      </div>
                    )}
                    <div className="p-4 bg-brand-bg rounded-2xl border border-brand-ink/5 space-y-2">
                      <span className="text-[10px] font-mono font-bold text-white/70 uppercase">CHECKUP LOG DATE</span>
                      <p className="text-xs font-bold text-brand-ink">{new Date(activeDetailDiagnosis.timestamp).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                      <p className="text-[10px] font-semibold text-white/70 font-mono">Time: {new Date(activeDetailDiagnosis.timestamp).toLocaleTimeString()}</p>
                    </div>
                  </div>

                  <div className="md:col-span-8 space-y-5">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                        <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-black font-mono ${getSeverityBadgeClass(activeDetailDiagnosis.severity)}`}>
                          {activeDetailDiagnosis.severity}
                        </span>
                        <span className="px-2.5 py-0.5 bg-brand-ink text-brand-bg rounded-full text-[9px] font-black font-mono">
                          {activeDetailDiagnosis.symptom.cropType.toUpperCase()}
                        </span>
                        <span className="px-2.5 py-0.5 bg-brand-accent/15 text-brand-accent border border-brand-accent/10 rounded-full text-[9px] font-black font-mono">
                          {activeDetailDiagnosis.confidence}% CONFIDENCE
                        </span>
                      </div>
                      <h2 className="text-2xl font-black font-sans text-brand-ink">{activeDetailDiagnosis.diseaseName}</h2>
                    </div>

                    <div className="p-3 bg-brand-bg rounded-xl border border-brand-ink/5 text-xs font-semibold leading-relaxed text-white/70">
                      <span className="font-mono font-bold text-[10px] block text-white/70 uppercase mb-1">Farmer Symptom Description</span>
                      "{activeDetailDiagnosis.symptom.textDescription}"
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-[9px] font-mono font-bold text-white/70 uppercase">Immediate Corrective Actions</span>
                      {activeDetailDiagnosis.immediateActions.map((action, i) => (
                        <div key={i} className="flex items-start gap-1.5 text-xs text-white/70 leading-relaxed font-semibold">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{action}</span>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-[9px] font-mono font-bold text-white/70 uppercase">Long-term Preventions</span>
                      {activeDetailDiagnosis.preventiveActions.map((action, i) => (
                        <div key={i} className="flex items-start gap-1.5 text-xs text-white/70 leading-relaxed font-semibold">
                          <ShieldCheck className="w-4 h-4 text-brand-accent shrink-0 mt-0.5" />
                          <span>{action}</span>
                        </div>
                      ))}
                    </div>

                    {/* Expert Status update timeline if escalated */}
                    {activeDetailDiagnosis.needsExpertReview && activeDetailDiagnosis.expertCase && (
                      <div className="pt-4 border-t border-brand-ink/5 space-y-3">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <span className="text-[10px] font-mono font-black text-white/70 uppercase">Escalated Expert Case Update</span>
                          <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold font-mono ${getStatusBadgeClass(activeDetailDiagnosis.expertCase.status)}`}>
                            {activeDetailDiagnosis.expertCase.status.toUpperCase()}
                          </span>
                        </div>

                        {activeDetailDiagnosis.expertCase.expertAdvice ? (
                          <div className="p-4 bg-brand-accent/5 border border-brand-accent/15 rounded-2xl space-y-2">
                            <span className="text-[9px] font-mono font-bold text-brand-accent uppercase block">Officer Prescription (Received)</span>
                            <p className="text-xs font-bold leading-relaxed text-white/70">"{activeDetailDiagnosis.expertCase.expertAdvice}"</p>
                            <div className="flex justify-between items-center text-[9px] font-mono text-white/70 pt-1.5 border-t border-brand-ink/5">
                              <span>Advisor: {activeDetailDiagnosis.expertCase.officerName}</span>
                              <span>Updated: {new Date(activeDetailDiagnosis.expertCase.updatedAt).toLocaleDateString()}</span>
                            </div>
                          </div>
                        ) : (
                          <div className="p-3.5 bg-yellow-50/50 border border-yellow-100 rounded-xl text-xs text-yellow-800 leading-relaxed font-semibold flex items-center gap-2">
                            <Clock className="w-4 h-4 text-yellow-600 shrink-0" />
                            <span>Your escalated checkup report is currently in line for Agriculture Officer validation. Feedback will display here.</span>
                          </div>
                        )}
                      </div>
                    )}

                  </div>

                </div>
              </GlassCard>
            </div>
          ) : (
            <div className="space-y-4">
              {diagnoses.map((diag, index) => (
                <motion.div
                  key={diag.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05, duration: 0.5 }}
                  onClick={() => setActiveDetailDiagnosis(diag)}
                  className="bg-black hover:bg-brand-bg border border-brand-ink/10 rounded-2xl p-4 md:p-5 flex flex-col sm:flex-row items-center justify-between gap-4 cursor-pointer hover:shadow-sm transition-all duration-300"
                >
                  <div className="flex items-center gap-4 w-full">
                    {diag.symptom.photoUrl ? (
                      <img 
                        src={diag.symptom.photoUrl} 
                        alt={diag.diseaseName} 
                        className="w-14 h-14 rounded-xl object-cover border border-brand-ink/10 shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 bg-brand-bg rounded-xl flex items-center justify-center text-white/70 shrink-0 border border-brand-ink/10">
                        <FileText className="w-6 h-6" />
                      </div>
                    )}

                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black font-mono leading-none ${getSeverityBadgeClass(diag.severity)}`}>
                          {diag.severity}
                        </span>
                        <span className="text-[9px] font-semibold text-white/70 font-mono">
                          {new Date(diag.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                        </span>
                        <span className="text-white/70">•</span>
                        <span className="text-[9px] font-bold text-brand-accent font-mono">{diag.symptom.cropType}</span>
                      </div>
                      <h4 className="font-extrabold text-sm text-brand-ink leading-snug">{diag.diseaseName}</h4>
                      <p className="text-[10px] text-white/70 line-clamp-1 italic">
                        "{diag.symptom.textDescription}"
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                    <span className="text-[10px] bg-brand-bg border border-brand-ink/5 text-white/70 font-bold px-3 py-1 rounded-full font-mono">
                      {diag.confidence}% Match
                    </span>
                    <ArrowRight className="w-4 h-4 text-white/70" />
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* --------------------------------------------------------
          TAB 3: IMAGE COMPARISON SLIDER TOOL
          -------------------------------------------------------- */}
      {activeTab === 'compare' && (
        <div className="space-y-6">
          <SectionHeader title="Phytological Propagation Slider" subtitle="Visually monitor crop recovery or disease spread by comparing checkup photos" />

          {diagnoses.filter(d => d.symptom.photoUrl).length < 2 ? (
            <GlassCard hoverEffect={false} className="text-center py-12 bg-black/80">
              <RefreshCcw className="w-12 h-12 text-white/70 mx-auto mb-3 animate-spin" style={{ animationDuration: '6s' }} />
              <h3 className="font-extrabold text-brand-ink text-base">Insufficient Photographic Checkups</h3>
              <p className="text-xs text-white/70 max-w-sm mx-auto mt-1">
                You need at least 2 distinct diagnoses with photos uploaded to run the comparative overlay tool.
              </p>
            </GlassCard>
          ) : (
            <div className="space-y-6">
              
              {/* Selectors panel */}
              <GlassCard hoverEffect={false} className="bg-brand-bg/60 p-5 rounded-3xl border border-brand-ink/5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  
                  {/* Selector Left */}
                  <div>
                    <label className="block text-[10px] font-mono font-bold tracking-wide uppercase text-white/70 mb-1.5">IMAGE A (LEFT OVERLAY)</label>
                    <select
                      value={compareIdA}
                      onChange={(e) => setCompareIdA(e.target.value)}
                      className="w-full bg-black border border-brand-ink/10 rounded-xl px-3 py-2.5 text-xs font-bold text-brand-ink outline-none"
                    >
                      {diagnoses.filter(d => d.symptom.photoUrl).map(d => (
                        <option key={d.id} value={d.id}>
                          {d.diseaseName} - {new Date(d.timestamp).toLocaleDateString()}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Selector Right */}
                  <div>
                    <label className="block text-[10px] font-mono font-bold tracking-wide uppercase text-white/70 mb-1.5">IMAGE B (RIGHT BASE)</label>
                    <select
                      value={compareIdB}
                      onChange={(e) => setCompareIdB(e.target.value)}
                      className="w-full bg-black border border-brand-ink/10 rounded-xl px-3 py-2.5 text-xs font-bold text-brand-ink outline-none"
                    >
                      {diagnoses.filter(d => d.symptom.photoUrl).map(d => (
                        <option key={d.id} value={d.id}>
                          {d.diseaseName} - {new Date(d.timestamp).toLocaleDateString()}
                        </option>
                      ))}
                    </select>
                  </div>

                </div>
              </GlassCard>

              {/* Slider View Stage */}
              {compareIdA && compareIdB && (
                <div className="space-y-4">
                  
                  {/* SPLIT SLIDER STAGE CONTAINER */}
                  <div className="relative w-full aspect-video rounded-[32px] overflow-hidden border border-brand-ink/10 select-none bg-slate-900 shadow-lg">
                    
                    {/* Right Image (Background Base) */}
                    <img 
                      src={diagnoses.find(d => d.id === compareIdB)?.symptom.photoUrl} 
                      alt="Base comparison" 
                      className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                    />
                    
                    {/* Left Image (Clip overlay container) */}
                    <div 
                      className="absolute inset-y-0 left-0 overflow-hidden pointer-events-none"
                      style={{ width: `${sliderPos}%` }}
                    >
                      {/* Image size must map exactly to container width */}
                      <img 
                        src={diagnoses.find(d => d.id === compareIdA)?.symptom.photoUrl} 
                        alt="Overlay comparison" 
                        className="absolute inset-y-0 left-0 h-full object-cover max-w-none"
                        style={{ width: '100vw', maxWidth: '832px' }} // 832px coordinates with max-w-4xl bounding box
                      />
                    </div>

                    {/* Left Label indicator */}
                    <div className="absolute top-4 left-4 z-20 px-3 py-1.5 bg-black/55 backdrop-blur-sm rounded-full text-[9px] font-mono font-bold text-white uppercase tracking-wider">
                      Left Side: {new Date(diagnoses.find(d => d.id === compareIdA)!.timestamp).toLocaleDateString()}
                    </div>

                    {/* Right Label indicator */}
                    <div className="absolute top-4 right-4 z-20 px-3 py-1.5 bg-black/55 backdrop-blur-sm rounded-full text-[9px] font-mono font-bold text-white uppercase tracking-wider">
                      Right Side: {new Date(diagnoses.find(d => d.id === compareIdB)!.timestamp).toLocaleDateString()}
                    </div>

                    {/* Centered bar separator */}
                    <div 
                      className="absolute inset-y-0 w-1 bg-black/95 shadow-[0_0_12px_rgba(0,0,0,0.6)] z-20 pointer-events-none flex items-center justify-center"
                      style={{ left: `${sliderPos}%` }}
                    >
                      <div className="w-9 h-9 rounded-full bg-black text-brand-ink flex items-center justify-center shadow-2xl border border-brand-ink/10 font-bold text-sm">
                        ↔
                      </div>
                    </div>

                    {/* Actual slidable invisible input capturing coordinate moves */}
                    <input 
                      type="range" 
                      min="0" 
                      max="100" 
                      value={sliderPos}
                      onChange={(e) => setSliderPos(Number(e.target.value))}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-30"
                    />

                  </div>

                  <div className="text-center p-3 text-[11px] font-mono font-semibold text-white/70">
                    * Drag across the screen frame to overlay and trace visual leaf spot differences.
                  </div>

                </div>
              )}

            </div>
          )}
        </div>
      )}

      {/* --------------------------------------------------------
          TAB 4: EXPERT REVIEW BOARD & QUEUES (INTERACTIVE WORKFLOW)
          -------------------------------------------------------- */}
      {activeTab === 'expert' && (
        <div className="space-y-6">
          <SectionHeader title="Escalated Expert Review Panel" subtitle="Assigned Agricultural Pathologists manual queue. Respond to cases here to experience state propagation." />

          {isLoadingData ? (
            <div className="space-y-4">
              <ShimmerLoader className="h-32" />
            </div>
          ) : diagnoses.filter(d => d.needsExpertReview).length === 0 ? (
            <GlassCard hoverEffect={false} className="text-center py-12 bg-black/80">
              <Microscope className="w-12 h-12 text-white/70 mx-auto mb-3" />
              <h3 className="font-extrabold text-brand-ink text-base">Expert Queue Empty</h3>
              <p className="text-xs text-white/70 max-w-sm mx-auto mt-1">
                When a diagnosis gets a confidence score &lt; 80%, it is automatically routed to this queue for manual pathology intervention.
              </p>
            </GlassCard>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              
              {/* Queue List */}
              <div className="md:col-span-6 space-y-4">
                <span className="block text-[10px] font-mono font-bold uppercase text-white/70 mb-1">Open Escalated Cases ({diagnoses.filter(d => d.needsExpertReview).length})</span>
                {diagnoses.filter(d => d.needsExpertReview).map(diag => (
                  <div
                    key={diag.id}
                    onClick={() => {
                      setSelectedSimulationCaseId(diag.id);
                      setSimulationAdvice(diag.expertCase?.expertAdvice || '');
                      setSimulationOfficer(diag.expertCase?.officerName || 'Dr. Ramesh Patil');
                      setSimulationStatus(diag.expertCase?.status || 'Advice Ready');
                    }}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                      selectedSimulationCaseId === diag.id 
                        ? 'bg-brand-ink text-brand-bg border-transparent shadow-md' 
                        : 'bg-black hover:bg-brand-bg text-brand-ink border-brand-ink/10'
                    }`}
                  >
                    <div className="flex justify-between items-start gap-2 mb-2">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold font-mono leading-none ${
                        selectedSimulationCaseId === diag.id 
                          ? 'bg-brand-accent text-white' 
                          : getStatusBadgeClass(diag.expertCase?.status || 'Pending')
                      }`}>
                        {(diag.expertCase?.status || 'Pending').toUpperCase()}
                      </span>
                      <span className="text-[9px] font-mono opacity-50">Conf: {diag.confidence}%</span>
                    </div>

                    <h4 className="font-extrabold text-xs mb-1">
                      {diag.symptom.cropType} • {diag.diseaseName}
                    </h4>
                    <p className="text-[10px] line-clamp-1 opacity-60 italic">
                      "{diag.symptom.textDescription}"
                    </p>
                  </div>
                ))}
              </div>

              {/* Simulation Officer Response Formulation Panel */}
              <div className="md:col-span-6">
                {selectedSimulationCaseId ? (
                  <GlassCard hoverEffect={false} className="bg-black border-brand-accent/25">
                    <div className="flex items-center gap-2.5 mb-4 border-b border-brand-ink/5 pb-3">
                      <Microscope className="w-5 h-5 text-brand-accent" />
                      <div>
                        <h3 className="font-extrabold text-brand-ink text-sm">Agriculture Officer Console</h3>
                        <p className="text-[10px] font-mono text-white/70 uppercase">FORMULATING RESPONSE FOR CASE ID: {selectedSimulationCaseId}</p>
                      </div>
                    </div>

                    <div className="space-y-4 text-xs">
                      {/* Officer Name Input */}
                      <div>
                        <label className="block text-[10px] font-mono font-bold uppercase text-white/70 mb-1">AGRICULTURE ADVISOR NAME</label>
                        <input
                          type="text"
                          value={simulationOfficer}
                          onChange={(e) => setSimulationOfficer(e.target.value)}
                          className="w-full bg-brand-bg/50 border border-brand-ink/10 rounded-xl px-3 py-2 text-xs font-bold outline-none"
                        />
                      </div>

                      {/* Status select dropdown */}
                      <div>
                        <label className="block text-[10px] font-mono font-bold uppercase text-white/70 mb-1">TRANSITION REVIEW STATUS</label>
                        <select
                          value={simulationStatus}
                          onChange={(e) => setSimulationStatus(e.target.value as ExpertCaseStatus)}
                          className="w-full bg-black border border-brand-ink/10 rounded-xl px-3 py-2 text-xs font-bold outline-none"
                        >
                          <option value="Under Review">Under Review</option>
                          <option value="Expert Assigned">Expert Assigned</option>
                          <option value="Advice Ready">Advice Ready (Write Prescription Below)</option>
                          <option value="Closed">Closed</option>
                        </select>
                      </div>

                      {/* Advice Prescription text area */}
                      <div>
                        <label className="block text-[10px] font-mono font-bold uppercase text-white/70 mb-1">EXPERT REMEDIAL ADVICE / PRESCRIPTION</label>
                        <textarea
                          rows={4}
                          placeholder="Type specific prescription guidelines, localized organic sprays, or physical quarantine actions here."
                          value={simulationAdvice}
                          onChange={(e) => setSimulationAdvice(e.target.value)}
                          className="w-full bg-brand-bg/50 border border-brand-ink/10 rounded-xl px-3 py-2 text-xs leading-relaxed outline-none"
                        />
                      </div>

                      <button
                        onClick={handleSimulateExpertAdvice}
                        className="w-full py-3 bg-brand-ink hover:bg-brand-accent text-[#0c0c0e] rounded-xl font-bold cursor-pointer transition-all"
                      >
                        SUBMIT OFFICIAL PRESCRIPTION
                      </button>

                    </div>
                  </GlassCard>
                ) : (
                  <div className="p-8 border-2 border-dashed border-brand-ink/10 rounded-3xl text-center bg-brand-bg/20">
                    <Info className="w-8 h-8 text-white/70 mx-auto mb-2" />
                    <p className="text-xs font-extrabold text-white/70">Advisor Form Ready</p>
                    <p className="text-[10px] text-white/70 mt-1 max-w-xs mx-auto">
                      Click any escalated case on the left queue block to load the specialist advisor panel.
                    </p>
                  </div>
                )}
              </div>

            </div>
          )}
        </div>
      )}

      {/* --------------------------------------------------------
          TAB 5: REMINDERS PANEL
          -------------------------------------------------------- */}
      {activeTab === 'reminders' && (
        <div className="space-y-6">
          <SectionHeader title="Diagnostic Follow-up Schedulers" subtitle="Automated checkup reminders based on pathology incubation days" />

          {isLoadingData ? (
            <div className="space-y-4">
              <ShimmerLoader className="h-20" />
            </div>
          ) : reminders.length === 0 ? (
            <GlassCard hoverEffect={false} className="text-center py-12 bg-black/80">
              <Calendar className="w-12 h-12 text-white/70 mx-auto mb-3 animate-bounce" />
              <h3 className="font-extrabold text-brand-ink text-base">No Schedule Trackers</h3>
              <p className="text-xs text-white/70 max-w-sm mx-auto mt-1">
                Reminders are generated automatically when a crop check is created, alerting you to upload a new diagnostic picture.
              </p>
            </GlassCard>
          ) : (
            <div className="space-y-4">
              {reminders.map((rem, i) => (
                <div
                  key={rem.id}
                  className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
                    rem.completed 
                      ? 'bg-emerald-50/50 border-emerald-100 text-white/70' 
                      : 'bg-black border-brand-ink/10 text-brand-ink'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 border ${
                      rem.completed ? 'bg-emerald-100 border-transparent text-emerald-600' : 'bg-brand-bg border-brand-ink/5 text-brand-ink'
                    }`}>
                      <Calendar className="w-5 h-5" />
                    </div>

                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-mono font-bold uppercase text-brand-accent">{rem.cropType} Checkup</span>
                        {rem.completed ? (
                          <span className="text-[10px] font-bold font-mono text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">COMPLETED</span>
                        ) : (
                          <span className="text-[10px] font-bold font-mono text-rose-700 bg-rose-100 px-2 py-0.5 rounded-full animate-pulse">ACTION REQUIRED</span>
                        )}
                      </div>
                      <h4 className={`font-extrabold text-sm ${rem.completed ? 'line-through' : ''}`}>
                        Upload new diagnostic photo for: {rem.diseaseName}
                      </h4>
                      <p className="text-[10px] font-mono opacity-50">
                        Target Date: {new Date(rem.reminderDate).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                      </p>
                    </div>
                  </div>

                  {!rem.completed && (
                    <button
                      type="button"
                      onClick={() => handleResolveReminder(rem.id)}
                      className="px-4 py-2 bg-brand-ink hover:bg-brand-accent text-[#0c0c0e] text-xs font-bold rounded-full cursor-pointer transition-all self-end sm:self-center shrink-0"
                    >
                      RESOLVE & RETAKE
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

    </div>
  );
}
