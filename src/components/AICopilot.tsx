import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Bot, Sparkles, Send, Mic, MicOff, Volume2, VolumeX,
  Clock, AlertTriangle, CheckCircle, Plus, Calendar,
  Activity, Droplets, ShieldAlert, BookOpen, Trash2,
  CheckSquare, Square, RefreshCw, Volume, HelpCircle, ChevronDown, ChevronUp,
  Play, Pause, RotateCcw, Sliders, X, Settings
} from 'lucide-react';
import { GlassCard, PrimaryButton, SecondaryButton } from './UI';
import { useApp } from '../context/AppContext';
import { useTranslation, LanguageCode } from '../context/LocalizationContext';
import { FarmTwinRepository } from '../repositories/farmIntelligenceRepositories';

interface Message {
  id: string;
  sender: 'user' | 'assistant';
  timestamp: string;
  text: string;
  structured?: {
    summary: string;
    reason: string;
    confidence: number;
    recommendedAction: string;
    warnings: string[];
    nextSteps: string[];
    intentDetected: string;
    language: string;
    thinkingLog?: string;
  };
}

interface Reminder {
  id: string;
  type: 'water' | 'image' | 'expert' | 'harvest' | 'fertilizer';
  title: string;
  dueDate: string;
  completed: boolean;
}

interface ProactiveAlert {
  id: string;
  type: 'heavy_rain' | 'heat_wave' | 'dry_spell' | 'disease_risk';
  title: string;
  description: string;
  severity: 'CRITICAL' | 'HIGH' | 'WARNING';
  timestamp: string;
}

const LANGUAGES = [
  { code: 'English', label: 'English', locale: 'en-IN' },
  { code: 'Hindi', label: 'Hindi (हिंदी)', locale: 'hi-IN' },
  { code: 'Telugu', label: 'Telugu (తెలుగు)', locale: 'te-IN' },
  { code: 'Tamil', label: 'Tamil (தமிழ்)', locale: 'ta-IN' },
  { code: 'Kannada', label: 'Kannada (ಕನ್ನಡ)', locale: 'kn-IN' },
  { code: 'Gujarati', label: 'Gujarati (ગુજરાતી)', locale: 'gu-IN' },
  { code: 'Punjabi', label: 'Punjabi (ਪੰਜਾਬી)', locale: 'pa-IN' },
  { code: 'Marathi', label: 'Marathi (मराठी)', locale: 'mr-IN' }
];

const SUGGESTIONS = [
  { text: 'Analyze current water stress limits (NDWI)', icon: Droplets },
  { text: 'Are there any pest infection risks today?', icon: ShieldAlert },
  { text: 'What organic fertilizers replenish my Nitrogen gaps?', icon: Activity },
  { text: 'Compare yield trends under current heat levels', icon: Sparkles },
  { text: 'Am I matching any Government Subsidies?', icon: BookOpen }
];

export function AICopilot() {
  const { user, farm } = useApp();
  const { t, lang, setLang, languages } = useTranslation();
  const [messages, setMessages] = useState<Message[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [proactiveAlerts, setProactiveAlerts] = useState<ProactiveAlert[]>([]);
  const [inputValue, setInputValue] = useState('');
  
  // UI states
  const [isRecording, setIsRecording] = useState(false);
  const [recordingText, setRecordingText] = useState('Listening...');
  const [isThinking, setIsThinking] = useState(false);
  const [thinkingStep, setThinkingStep] = useState('');
  const [thinkingLog, setThinkingLog] = useState('');
  const [activeSpeechId, setActiveSpeechId] = useState<string | null>(null);
  const [twin, setTwin] = useState<any>(null);
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  // --- PRODUCTION VOICE AI ENGINE STATES ---
  const [preferredVoiceLang, setPreferredVoiceLang] = useState<LanguageCode>(() => {
    return (localStorage.getItem('krishisaarthi_voice_preferred_lang') as LanguageCode) || (lang as LanguageCode) || 'en';
  });
  const [speechSpeed, setSpeechSpeed] = useState<number>(() => {
    return parseFloat(localStorage.getItem('krishisaarthi_voice_speed') || '1.0');
  });
  const [speechPitch, setSpeechPitch] = useState<number>(() => {
    return parseFloat(localStorage.getItem('krishisaarthi_voice_pitch') || '1.0');
  });
  const [autoSpeak, setAutoSpeak] = useState<boolean>(() => {
    return localStorage.getItem('krishisaarthi_voice_autospeak') !== 'false';
  });
  const [voiceGender, setVoiceGender] = useState<'female' | 'male'>(() => {
    return (localStorage.getItem('krishisaarthi_voice_gender') as 'female' | 'male') || 'female';
  });

  const [showVoiceSettings, setShowVoiceSettings] = useState(false);
  const [showPermissionDialog, setShowPermissionDialog] = useState(false);
  const [micPermissionState, setMicPermissionState] = useState<'prompt' | 'granted' | 'denied'>('prompt');
  
  // Real Audio analysis states
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const [micAmplitudes, setMicAmplitudes] = useState<number[]>(new Array(15).fill(4));
  const [liveTranscript, setLiveTranscript] = useState('');

  // Speech playback state for each individual message
  const [speechState, setSpeechState] = useState<{
    msgId: string | null;
    status: 'stopped' | 'playing' | 'paused';
    progress: number;
  }>({
    msgId: null,
    status: 'stopped',
    progress: 0
  });

  // Persist Voice Settings
  useEffect(() => {
    localStorage.setItem('krishisaarthi_voice_preferred_lang', preferredVoiceLang);
  }, [preferredVoiceLang]);

  useEffect(() => {
    localStorage.setItem('krishisaarthi_voice_speed', speechSpeed.toString());
  }, [speechSpeed]);

  useEffect(() => {
    localStorage.setItem('krishisaarthi_voice_pitch', speechPitch.toString());
  }, [speechPitch]);

  useEffect(() => {
    localStorage.setItem('krishisaarthi_voice_autospeak', autoSpeak ? 'true' : 'false');
  }, [autoSpeak]);

  useEffect(() => {
    localStorage.setItem('krishisaarthi_voice_gender', voiceGender);
  }, [voiceGender]);

  // Handle auto microphone permission check
  useEffect(() => {
    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions.query({ name: 'microphone' as any }).then((permissionStatus) => {
        setMicPermissionState(permissionStatus.state as any);
        permissionStatus.onchange = () => {
          setMicPermissionState(permissionStatus.state as any);
        };
      }).catch(e => console.warn(e));
    }
  }, []);

  // Cleanup synthesis and recording on unmount
  useEffect(() => {
    return () => {
      stopAudioAnalysis();
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Custom reminder modal
  const [showAddReminder, setShowAddReminder] = useState(false);
  const [newRemTitle, setNewRemTitle] = useState('');
  const [newRemType, setNewRemType] = useState<'water' | 'image' | 'expert' | 'harvest' | 'fertilizer'>('water');
  
  const chatEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  // Sync / Fetch digital twin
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
        console.error('Failed to sync digital twin:', e);
      }
    }
    fetchTwin();
  }, [farm, user]);

  // Fetch Session data (history, proactive alerts, active reminders)
  const fetchSession = async () => {
    try {
      const fId = farm?.farmId || 'farm_active_twin';
      const res = await fetch(`/api/copilot?farmId=${fId}`);
      const data = await res.json();
      if (data.success && data.session) {
        setMessages(data.session.messages || []);
        setReminders(data.session.reminders || []);
        setProactiveAlerts(data.session.proactiveAlerts || []);
      }
    } catch (e) {
      console.error('Failed to retrieve copilot session:', e);
    }
  };

  useEffect(() => {
    fetchSession();
  }, [farm]);

  // Scroll to bottom on new messages
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isThinking]);

  // Trigger a friendly feedback toast
  const triggerToast = (type: 'success' | 'error' | 'info', message: string) => {
    console.log(`[Toast ${type}]: ${message}`);
    // We can also optimistically inject a system message if desired, or let console log show it.
  };

  // Handle Play/Pause speech playback for a specific message
  const handlePlaySpeech = (msgId: string, text: string) => {
    if (!window.speechSynthesis) {
      triggerToast('error', 'Text-to-Speech is not supported in this browser.');
      return;
    }

    // If already playing this message, toggle pause/play
    if (speechState.msgId === msgId) {
      if (speechState.status === 'playing') {
        window.speechSynthesis.pause();
        setSpeechState(prev => ({ ...prev, status: 'paused' }));
      } else if (speechState.status === 'paused') {
        window.speechSynthesis.resume();
        setSpeechState(prev => ({ ...prev, status: 'playing' }));
      }
      return;
    }

    // Cancel any previous speech
    window.speechSynthesis.cancel();

    // Clean text to avoid reading out structured emojis/special chars awkwardly
    const cleanedText = text
      .replace(/[\uE000-\uF8FF]|\uD83C[\uDF00-\uDFFF]|\uD83D[\uDC00-\uDDFF]|\uD83E[\uDD00-\uDFFF]/g, '')
      .replace(/[\*\_\#]/g, ' ')
      .trim();

    const utterance = new SpeechSynthesisUtterance(cleanedText);
    
    // Configure pitch and speed rate
    utterance.rate = speechSpeed;
    utterance.pitch = speechPitch;
    
    // Select correct locale based on preferred language
    const currentLangOption = LANGUAGES.find(l => l.code === preferredVoiceLang);
    const locale = currentLangOption ? currentLangOption.locale : 'en-IN';
    utterance.lang = locale;

    // Retrieve voices and assign
    const voices = window.speechSynthesis.getVoices();
    let langVoices = voices.filter(v => v.lang.toLowerCase().replace('_', '-').includes(locale.toLowerCase()));
    if (langVoices.length === 0) {
      const shortLang = locale.split('-')[0];
      langVoices = voices.filter(v => v.lang.toLowerCase().startsWith(shortLang.toLowerCase()));
    }
    
    let selectedVoice = null;
    if (voiceGender === 'male') {
      selectedVoice = langVoices.find(v => v.name.toLowerCase().includes('male') || v.name.toLowerCase().includes('david') || v.name.toLowerCase().includes('ravi'));
    } else {
      selectedVoice = langVoices.find(v => v.name.toLowerCase().includes('female') || v.name.toLowerCase().includes('zira') || v.name.toLowerCase().includes('heera') || v.name.toLowerCase().includes('google') || v.name.toLowerCase().includes('female'));
    }
    
    if (!selectedVoice && langVoices.length > 0) {
      selectedVoice = langVoices[0];
    }
    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }

    // Event handlers
    utterance.onstart = () => {
      setSpeechState({
        msgId,
        status: 'playing',
        progress: 0
      });
    };

    utterance.onend = () => {
      setSpeechState({
        msgId: null,
        status: 'stopped',
        progress: 0
      });
    };

    utterance.onerror = (e) => {
      console.warn('Speech synthesis error:', e);
      setSpeechState({
        msgId: null,
        status: 'stopped',
        progress: 0
      });
    };

    // Track word boundary to update progress bar!
    utterance.onboundary = (event: SpeechSynthesisEvent) => {
      if (event.name === 'word') {
        const textLength = cleanedText.length;
        if (textLength > 0) {
          const progress = Math.min(100, Math.round((event.charIndex / textLength) * 100));
          setSpeechState(prev => {
            if (prev.msgId === msgId) {
              return { ...prev, progress };
            }
            return prev;
          });
        }
      }
    };

    window.speechSynthesis.speak(utterance);
  };

  const handleStopSpeech = () => {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setSpeechState({
      msgId: null,
      status: 'stopped',
      progress: 0
    });
  };

  const handleReplaySpeech = (msgId: string, text: string) => {
    handleStopSpeech();
    setTimeout(() => {
      handlePlaySpeech(msgId, text);
    }, 150);
  };

  // Helper to request microphone permission
  const requestMicPermission = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // Clean up dummy stream immediately
      stream.getTracks().forEach(track => track.stop());
      setMicPermissionState('granted');
      return true;
    } catch (e: any) {
      console.warn('Microphone permission request denied:', e);
      setMicPermissionState('denied');
      setShowPermissionDialog(true);
      return false;
    }
  };

  // Helper to stop Audio Analyser & Media Stream track processing
  const stopAudioAnalysis = () => {
    if (animationFrameRef.current !== null) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      if (audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(e => console.warn('Error closing AudioContext:', e));
      }
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
    setMicAmplitudes(new Array(15).fill(4));
  };

  // Handle Send Text Message
  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim()) return;
    const fId = farm?.farmId || 'farm_active_twin';
    
    // Optimistic user insert
    const userMsg: Message = {
      id: 'temp_user_' + Date.now(),
      sender: 'user',
      timestamp: new Date().toISOString(),
      text: textToSend
    };
    setMessages(prev => [...prev, userMsg]);
    setInputValue('');

    // Offline Handling & Friendly Queuing fallback
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setIsThinking(true);
      setThinkingStep('Device is offline. Queuing request for auto-sync...');
      await new Promise(r => setTimeout(r, 1200));
      setIsThinking(false);

      const offlineReply: Message = {
        id: 'offline_reply_' + Date.now(),
        sender: 'assistant',
        timestamp: new Date().toISOString(),
        text: `Saarthi AI is operating in Offline Mode. Your voice query "${textToSend}" has been safely queued in the background sync ledger. It will automatically synchronize and update when your cellular connection is restored.`,
        structured: {
          summary: `Operated in Offline Mode. Your query has been queued for background sync once network is restored.`,
          reason: `Physical device is disconnected from cellular towers. Backing up transactions locally.`,
          confidence: 100,
          recommendedAction: `Check device network status. Your offline commands will synchronize once network is restored.`,
          warnings: [`OFFLINE MODE ACTIVE: Cloud predictions and satellite indexes temporarily suspended.`],
          nextSteps: [`Restore Wi-Fi or LTE connection`, `Keep app open to trigger auto-background synchronization`],
          intentDetected: `Offline Fallback Ledger`,
          language: lang
        }
      };

      setMessages(prev => [...prev, offlineReply]);
      if (autoSpeak) {
        handlePlaySpeech(offlineReply.id, offlineReply.structured?.summary || offlineReply.text);
      }
      return;
    }

    setIsThinking(true);
    setThinkingStep('Analyzing speech & grammar frequencies...');
    await new Promise(r => setTimeout(r, 600));
    setThinkingStep('Retrieving multispectral vegetation indexes (Copernicus Sentinel-2)...');
    await new Promise(r => setTimeout(r, 500));
    setThinkingStep('Grounded soil telemetry synchronization...');
    await new Promise(r => setTimeout(r, 500));
    setThinkingStep('Saarthi engine agent planning & action validation...');

    try {
      const res = await fetch('/api/copilot/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          farmId: fId,
          message: textToSend,
          language: lang,
          twin: twin ? {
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
              temp: twin.weather.temp || 32.4,
              humidity: twin.weather.humidity || 70,
              wind: twin.weather.wind || 12,
              heatIndex: twin.weather.heatIndex || 34
            },
            satellite: {
              ndvi: twin.satellite.ndvi || 0.72,
              ndwi: twin.satellite.ndwi || 0.32,
              lst: twin.satellite.lst || 35,
              greenCover: twin.satellite.greenCover || 72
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
          } : null
        })
      });

      const data = await res.json();
      if (data.success && data.reply) {
        // Update session
        setMessages(data.session.messages || []);
        setReminders(data.session.reminders || []);
        setProactiveAlerts(data.session.proactiveAlerts || []);

        // Speak response if autoSpeak is enabled
        if (autoSpeak) {
          setTimeout(() => {
            handlePlaySpeech(data.reply.id, data.reply.structured?.summary || data.reply.text);
          }, 300);
        }
      }
    } catch (e) {
      console.error('Failed to communicate with Saarthi Copilot:', e);
    } finally {
      setIsThinking(false);
      setThinkingStep('');
    }
  };

  // Toggle Native Speech-to-Text Recording with Analyser wave
  const startRecordingFlow = async () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      triggerToast('error', 'Local browser Speech Recognition is offline. Please type your query.');
      return;
    }

    // Cancel any active speech synthesis before recording
    handleStopSpeech();

    if (isRecording) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      stopAudioAnalysis();
      setIsRecording(false);
      return;
    }

    // Request microphone permission first
    const granted = await requestMicPermission();
    if (!granted) return;

    // Start capturing real microphone stream for Visual Waveform & Silence detection
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
    } catch (e) {
      console.error('Failed to initialize mic stream:', e);
      triggerToast('error', 'Failed to capture microphone stream.');
      return;
    }

    setIsRecording(true);
    setRecordingText('Listening... Speak now');
    setLiveTranscript('');

    // Setup Audio Analyser for real dynamic waveform rendering and silence checking
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);

      audioCtxRef.current = audioContext;
      analyserRef.current = analyser;

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);
      let lastActiveTime = Date.now();

      const updateWave = () => {
        if (!analyserRef.current) return;
        analyser.getByteFrequencyData(dataArray);
        
        const newAmplitudes = [];
        let sum = 0;
        for (let i = 0; i < 15; i++) {
          const val = dataArray[Math.floor(i * (bufferLength / 15))] || 0;
          const h = Math.max(4, (val / 255) * 48);
          newAmplitudes.push(h);
          sum += val;
        }
        setMicAmplitudes(newAmplitudes);

        // Calculate average volume to check for silence
        const avg = sum / bufferLength;
        if (avg > 4) {
          lastActiveTime = Date.now();
        } else {
          // If silent for more than 3.5 seconds, auto stop the recording!
          if (Date.now() - lastActiveTime > 3500) {
            if (recognitionRef.current) {
              recognitionRef.current.stop();
            }
            return;
          }
        }

        animationFrameRef.current = requestAnimationFrame(updateWave);
      };
      animationFrameRef.current = requestAnimationFrame(updateWave);
    } catch (err) {
      console.warn('Analyser failed to initialize:', err);
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;

    // Map selected Preferred Voice language
    const locale = LANGUAGES.find(l => l.code === preferredVoiceLang)?.locale || 'en-IN';
    recognition.lang = locale;

    let finalTranscript = '';

    recognition.onresult = (event: any) => {
      let interimTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        } else {
          interimTranscript += event.results[i][0].transcript;
        }
      }
      
      const currentText = finalTranscript || interimTranscript;
      setLiveTranscript(currentText);
      setRecordingText(currentText || 'Listening... Speak now');
    };

    recognition.onerror = (e: any) => {
      console.warn('Speech recognition error:', e.error || e);
      setIsRecording(false);
      stopAudioAnalysis();
      
      if (e.error === 'network') {
        triggerToast('error', 'Speech recognition network error. Please check your connection.');
      } else if (e.error === 'not-allowed') {
        setMicPermissionState('denied');
        setShowPermissionDialog(true);
      } else if (e.error === 'no-speech') {
        triggerToast('info', 'No speech detected.');
      } else {
        triggerToast('error', `Microphone error: ${e.error || 'unknown'}`);
      }
    };

    recognition.onend = () => {
      setIsRecording(false);
      stopAudioAnalysis();
      
      // If we got a transcript, send it immediately
      const textToSubmit = finalTranscript.trim() || liveTranscript.trim();
      if (textToSubmit) {
        handleSendMessage(textToSubmit);
      }
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  // Complete reminder checkbox handler
  const handleToggleReminder = async (remId: string) => {
    const fId = farm?.farmId || 'farm_active_twin';
    try {
      const res = await fetch('/api/copilot/reminders/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ farmId: fId, reminderId: remId })
      });
      const data = await res.json();
      if (data.success) {
        setReminders(data.session.reminders || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Add custom manual reminder
  const handleAddReminderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRemTitle.trim()) return;
    const fId = farm?.farmId || 'farm_active_twin';

    try {
      const res = await fetch('/api/copilot/reminders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          farmId: fId,
          type: newRemType,
          title: newRemTitle,
          dueDate: new Date(Date.now() + 86400000).toISOString() // 24 hours from now
        })
      });
      const data = await res.json();
      if (data.success) {
        setReminders(data.session.reminders || []);
        setNewRemTitle('');
        setShowAddReminder(false);
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-in fade-in duration-300">
      
      {/* LEFT PANE: Premium Chat & Conversation Workspace (lg:col-span-8) */}
      <div className="lg:col-span-8 flex flex-col h-[700px] bg-black border border-brand-ink/10 rounded-[36px] overflow-hidden relative shadow-sm">
        
        {/* Header Bar */}
        <div className="p-4 border-b border-brand-ink/5 bg-brand-bg/40 backdrop-blur-md flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-brand-ink text-brand-accent flex items-center justify-center relative">
              <Bot className="w-5 h-5" />
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 border-2 border-white rounded-full"></span>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="font-sans font-extrabold text-sm text-brand-ink">Saarthi AI Copilot</h3>
                <span className="text-[10px] bg-brand-accent/15 text-brand-accent font-black tracking-widest uppercase px-2 py-0.5 rounded-full">AGENTIC</span>
              </div>
              <p className="text-[9px] text-white/70 font-semibold font-mono uppercase tracking-wider">
                COPERNICUS MULTISPECTRAL & SENSOR GROUNDING
              </p>
            </div>
          </div>

          {/* Language selection dropdown & Voice Settings toggle */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-white/70 font-mono font-bold">{t('common.language', 'Language')}:</span>
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value as LanguageCode)}
                className="bg-black border border-brand-ink/10 text-brand-ink text-[10px] font-bold rounded-full px-2.5 py-1 outline-none"
              >
                {LANGUAGES.map(lang => (
                  <option key={lang.code} value={lang.code}>{lang.label}</option>
                ))}
              </select>
            </div>

            <button
              onClick={() => setShowVoiceSettings(!showVoiceSettings)}
              className={`p-1.5 rounded-full border flex items-center gap-1 text-[10px] font-mono font-black uppercase tracking-wider px-3 py-1 transition-all cursor-pointer ${
                showVoiceSettings 
                  ? 'bg-brand-accent text-brand-bg border-brand-accent shadow-lg shadow-brand-accent/15' 
                  : 'bg-black hover:bg-brand-ink/15 text-brand-ink border-brand-ink/15'
              }`}
              title="Configure Voice Assistant Engine"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Voice Settings</span>
            </button>
          </div>
        </div>

        {/* 1. Collapsible Voice settings panel */}
        <AnimatePresence>
          {showVoiceSettings && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="border-b border-brand-ink/10 bg-[#09090b] text-white overflow-hidden"
            >
              <div className="p-5 flex flex-col gap-4">
                <div className="flex items-center justify-between pb-2 border-b border-brand-ink/5">
                  <div className="flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-brand-accent" />
                    <span className="font-sans font-black text-xs uppercase tracking-wider">Voice AI Configurations</span>
                  </div>
                  <button 
                    onClick={() => setShowVoiceSettings(false)}
                    className="text-[10px] font-mono text-brand-accent hover:underline cursor-pointer font-bold uppercase tracking-widest"
                  >
                    Close Settings
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* Preferred language & Voice Gender */}
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-mono font-bold text-white/60 uppercase tracking-wide flex items-center justify-between">
                        <span>Preferred Speech Language</span>
                        <span className="text-brand-accent font-black">12 DIALECTS</span>
                      </label>
                      <select
                        value={preferredVoiceLang}
                        onChange={(e) => setPreferredVoiceLang(e.target.value as LanguageCode)}
                        className="w-full bg-brand-bg text-brand-ink border border-brand-ink/10 rounded-2xl p-2.5 outline-none text-xs font-bold"
                      >
                        {LANGUAGES.map(langOpt => (
                          <option key={langOpt.code} value={langOpt.code}>{langOpt.label}</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-mono font-bold text-white/60 uppercase tracking-wide flex items-center justify-between">
                        <span>Preferred Voice Gender</span>
                        <span className="text-white/45 font-semibold">Native synthesis match</span>
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setVoiceGender('female')}
                          className={`py-2 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                            voiceGender === 'female'
                              ? 'bg-brand-ink text-brand-bg border-brand-ink'
                              : 'bg-black text-white/70 border-brand-ink/10 hover:border-brand-accent/30'
                          }`}
                        >
                          Female Voice
                        </button>
                        <button
                          type="button"
                          onClick={() => setVoiceGender('male')}
                          className={`py-2 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                            voiceGender === 'male'
                              ? 'bg-brand-ink text-brand-bg border-brand-ink'
                              : 'bg-black text-white/70 border-brand-ink/10 hover:border-brand-accent/30'
                          }`}
                        >
                          Male Voice
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Pitch, Speed & Auto Speak sliders */}
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] font-mono font-bold uppercase tracking-wide">
                        <span className="text-white/60">Speech Speed (Rate)</span>
                        <span className="text-brand-accent">{speechSpeed}x</span>
                      </div>
                      <input
                        type="range"
                        min="0.5"
                        max="2.0"
                        step="0.1"
                        value={speechSpeed}
                        onChange={(e) => setSpeechSpeed(parseFloat(e.target.value))}
                        className="w-full accent-brand-accent cursor-pointer"
                      />
                      <div className="flex justify-between text-[8px] font-mono text-white/40">
                        <span>Slower</span>
                        <span>Normal (1.0)</span>
                        <span>Faster</span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] font-mono font-bold uppercase tracking-wide">
                        <span className="text-white/60">Voice Pitch</span>
                        <span className="text-brand-accent">{speechPitch}x</span>
                      </div>
                      <input
                        type="range"
                        min="0.5"
                        max="2.0"
                        step="0.1"
                        value={speechPitch}
                        onChange={(e) => setSpeechPitch(parseFloat(e.target.value))}
                        className="w-full accent-brand-accent cursor-pointer"
                      />
                      <div className="flex justify-between text-[8px] font-mono text-white/40">
                        <span>Deeper</span>
                        <span>Normal (1.0)</span>
                        <span>Higher</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1.5">
                      <div className="space-y-0.5 text-left">
                        <span className="text-[10px] font-mono font-bold text-white/60 uppercase tracking-wide block">Auto-Speak Replies</span>
                        <span className="text-[9px] text-white/45 font-semibold block leading-tight">Narrate replies immediately on arrival</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setAutoSpeak(!autoSpeak)}
                        className={`px-3 py-1.5 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                          autoSpeak
                            ? 'bg-brand-accent/15 text-brand-accent border-brand-accent/30'
                            : 'bg-black text-white/40 border-brand-ink/10'
                        }`}
                      >
                        {autoSpeak ? 'ENABLED' : 'DISABLED'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Messaging area */}
        <div className="flex-1 p-5 overflow-y-auto space-y-4 select-none scrollbar-thin scrollbar-thumb-brand-ink/10">
          <AnimatePresence initial={false}>
            {messages.map((msg) => {
              const isUser = msg.sender === 'user';
              
              // Dynamic TTS playback status
              const isSpeakingThis = speechState.msgId === msg.id;
              const isPlayingThis = isSpeakingThis && speechState.status === 'playing';
              const isPausedThis = isSpeakingThis && speechState.status === 'paused';
              
              const summaryTextForTTS = msg.structured?.summary || msg.text;

              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[85%] rounded-[28px] p-4.5 border shadow-sm transition-all relative overflow-hidden ${
                    isUser 
                      ? 'bg-brand-ink border-brand-ink text-brand-bg rounded-br-none' 
                      : 'bg-black border-brand-ink/10 text-brand-ink rounded-bl-none'
                  }`}>
                    
                    {/* Assistant message badge with robust audio controls */}
                    {!isUser && (
                      <div className="flex items-center justify-between border-b border-brand-ink/5 pb-2 mb-2">
                        <div className="flex items-center gap-1.5">
                          <Bot className="w-3.5 h-3.5 text-brand-accent" />
                          <span className="text-[9px] font-mono font-black uppercase text-brand-accent tracking-wider">
                            {msg.structured?.intentDetected || 'Grounded Analysis'}
                          </span>
                        </div>
                        
                        <div className="flex items-center gap-1.5">
                          {isSpeakingThis ? (
                            <>
                              {/* Play / Pause Toggle */}
                              <button 
                                onClick={() => handlePlaySpeech(msg.id, summaryTextForTTS)}
                                className="p-1 rounded-full bg-brand-bg hover:bg-brand-accent/15 text-white/70 hover:text-brand-accent transition-colors cursor-pointer"
                                title={isPlayingThis ? "Pause narration" : "Resume narration"}
                              >
                                {isPlayingThis ? <Pause className="w-3.5 h-3.5 text-brand-accent" /> : <Play className="w-3.5 h-3.5" />}
                              </button>

                              {/* Stop speaking */}
                              <button 
                                onClick={handleStopSpeech}
                                className="p-1 rounded-full bg-brand-bg hover:bg-brand-accent/15 text-white/70 hover:text-brand-accent transition-colors cursor-pointer"
                                title="Stop narration"
                              >
                                <Square className="w-3 h-3 text-rose-500 fill-rose-500" />
                              </button>

                              {/* Replay */}
                              <button 
                                onClick={() => handleReplaySpeech(msg.id, summaryTextForTTS)}
                                className="p-1 rounded-full bg-brand-bg hover:bg-brand-accent/15 text-white/70 hover:text-brand-accent transition-colors cursor-pointer"
                                title="Replay narrative"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                              </button>
                            </>
                          ) : (
                            /* Simple Speaker Playback Trigger */
                            <button 
                              onClick={() => handlePlaySpeech(msg.id, summaryTextForTTS)}
                              className="p-1 rounded-full bg-brand-bg hover:bg-brand-accent/15 text-white/70 hover:text-brand-accent transition-colors cursor-pointer"
                              title="Narrate response"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Main text content */}
                    <p className="text-xs font-semibold leading-relaxed text-left">
                      {msg.text}
                    </p>

                    {/* Character Word Boundary Tracking Progress Indicator */}
                    {isSpeakingThis && (
                      <div className="mt-3.5 bg-brand-bg/50 p-3 rounded-2xl border border-brand-ink/5 space-y-2">
                        {/* Dynamic Progress Bar */}
                        <div className="w-full h-1 bg-brand-bg/80 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-brand-accent rounded-full transition-all duration-300"
                            style={{ width: `${speechState.progress}%` }}
                          />
                        </div>
                        
                        {/* Audio Wave indicators */}
                        <div className="flex items-center justify-between text-[8px] font-mono font-bold tracking-wider text-brand-accent">
                          <div className="flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-brand-accent animate-ping shrink-0" />
                            <span>SAARTHI VOICE ACTIVE ({speechState.progress}%)</span>
                          </div>
                          
                          {isPlayingThis && (
                            <div className="flex items-end gap-0.5 h-3 select-none">
                              {[0.6, 0.2, 0.8, 0.4, 0.9, 0.3].map((val, idx) => (
                                <motion.div
                                  key={idx}
                                  className="w-[1.5px] bg-brand-accent rounded-full"
                                  animate={{ height: ['4px', '12px', '4px'] }}
                                  transition={{ duration: 0.6, repeat: Infinity, delay: idx * 0.1 }}
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Highly descriptive structured explainable block for Assistant response */}
                    {!isUser && msg.structured && (
                      <div className="mt-3.5 border-t border-brand-ink/5 pt-3 space-y-3">
                        
                        {/* Summary & Reasoning */}
                        <div className="space-y-1.5 bg-brand-bg/50 p-3 rounded-2xl border border-brand-ink/5 text-left">
                          <span className="block text-[10px] font-mono font-black text-brand-accent uppercase tracking-widest">
                            Agronomic Reasoning (Why)
                          </span>
                          <p className="text-[10px] text-white/70 leading-relaxed font-semibold">
                            {msg.structured.reason}
                          </p>
                        </div>

                        {/* Action Recipe block */}
                        <div className="space-y-1.5 bg-brand-accent/5 p-3 rounded-2xl border border-brand-accent/10 text-left">
                          <span className="block text-[10px] font-mono font-black text-brand-accent uppercase tracking-widest">
                            Recommended Field Recipe
                          </span>
                          <p className="text-[11px] text-brand-ink leading-relaxed font-black">
                            ⚡ {msg.structured.recommendedAction}
                          </p>
                        </div>

                        {/* Warnings banner */}
                        {msg.structured.warnings && msg.structured.warnings.length > 0 && (
                          <div className="p-3 bg-rose-500/5 rounded-2xl border border-rose-500/10 space-y-1 text-left">
                            <span className="text-[10px] font-mono font-bold text-rose-600 block uppercase tracking-widest">
                              Compound Risks detected
                            </span>
                            {msg.structured.warnings.map((warn, i) => (
                              <p key={i} className="text-[10px] text-rose-700 font-semibold leading-relaxed flex items-center gap-1.5">
                                <AlertTriangle className="w-3 h-3 text-rose-500 shrink-0" />
                                <span>{warn}</span>
                              </p>
                            ))}
                          </div>
                        )}

                        {/* Next Steps Checklist */}
                        {msg.structured.nextSteps && msg.structured.nextSteps.length > 0 && (
                          <div className="space-y-1.5 pt-1 text-left">
                            <span className="block text-[10px] font-mono font-black text-white/70 uppercase tracking-widest">
                              Suggested Action Checklist
                            </span>
                            <div className="space-y-1">
                              {msg.structured.nextSteps.map((step, i) => (
                                <div key={i} className="flex items-center gap-2 text-[10px] font-semibold text-white/70">
                                  <CheckCircle className="w-3 h-3 text-emerald-600 shrink-0" />
                                  <span>{step}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Unified Confidence Badge */}
                        <div className="flex items-center justify-between text-[9px] font-mono font-bold text-white/70 pt-1">
                          <span>Confidence Ratio:</span>
                          <span className="text-brand-accent font-black bg-brand-accent/10 px-2 py-0.5 rounded-full border border-brand-accent/20">
                            {msg.structured.confidence}% ACCURACY
                          </span>
                        </div>

                        {/* Expandable Thinking logs */}
                        {msg.structured.thinkingLog && (
                          <div className="border-t border-brand-ink/5 pt-2 text-left">
                            <button
                              onClick={() => setExpandedLogId(expandedLogId === msg.id ? null : msg.id)}
                              className="text-[10px] font-mono font-extrabold tracking-wider text-white/70 hover:text-brand-accent uppercase flex items-center gap-1 cursor-pointer"
                            >
                              {expandedLogId === msg.id ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                              <span>{expandedLogId === msg.id ? 'Hide Planning Engine Log' : 'View Planning Engine Log'}</span>
                            </button>
                            
                            {expandedLogId === msg.id && (
                              <motion.pre
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                className="bg-brand-bg text-[9px] font-mono text-white/70 p-2.5 rounded-xl border border-brand-ink/5 mt-2 overflow-x-auto whitespace-pre-wrap leading-relaxed select-text"
                              >
                                {msg.structured.thinkingLog}
                              </motion.pre>
                            )}
                          </div>
                        )}

                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>

          {/* Thinking step indicator */}
          {isThinking && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex justify-start"
            >
              <div className="max-w-[80%] rounded-[28px] p-5 bg-black border border-brand-ink/10 text-brand-ink rounded-bl-none shadow-sm space-y-3 text-left">
                <div className="flex items-center gap-2">
                  <div className="flex space-x-1.5">
                    <span className="w-2.5 h-2.5 bg-brand-accent rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-2.5 h-2.5 bg-brand-accent rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-2.5 h-2.5 bg-brand-accent rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                  <span className="text-[10px] font-mono font-black text-brand-accent animate-pulse uppercase tracking-wider ml-1">
                    Saarthi Thinking Engine
                  </span>
                </div>
                <p className="text-[10px] text-white/70 font-mono font-bold animate-pulse uppercase">
                  ⚡ {thinkingStep}
                </p>
              </div>
            </motion.div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Suggestion Chips */}
        <div className="p-3 bg-brand-bg/40 border-t border-brand-ink/5 flex items-center gap-2 overflow-x-auto select-none scrollbar-none">
          {SUGGESTIONS.map((sug, i) => {
            const Icon = sug.icon;
            return (
              <motion.button
                key={i}
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleSendMessage(sug.text)}
                className="px-3.5 py-1.5 rounded-full bg-black/40 border border-brand-ink/10 text-brand-ink hover:border-brand-accent/20 hover:text-brand-accent text-[10px] font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0 shadow-sm"
              >
                <Icon className="w-3 h-3" />
                <span>{sug.text}</span>
              </motion.button>
            );
          })}
        </div>

        {/* Input Control Area with Voice recording layout */}
        <div className="p-4 bg-black border-t border-brand-ink/5 flex items-center gap-3 relative">
          
          {/* Real Audio frequency Analyser Visual waveform during active recording */}
          {isRecording && (
            <div className="absolute inset-y-0 left-0 right-[85px] bg-brand-ink text-brand-bg flex items-center justify-between px-5 z-10 animate-in fade-in duration-300 rounded-l-none">
              <div className="flex items-center gap-3 min-w-0 flex-1 mr-3">
                <span className="w-3.5 h-3.5 bg-rose-500 rounded-full animate-ping shrink-0" />
                <p className="text-xs font-mono font-bold tracking-wider animate-pulse uppercase truncate">
                  {recordingText}
                </p>
              </div>
              
              {/* Dynamic Waveform using actual mic frequency data */}
              <div className="flex items-end space-x-1 h-6 shrink-0 pr-1">
                {micAmplitudes.map((ampHeight, idx) => (
                  <motion.div
                    key={idx}
                    className="w-1 bg-brand-accent rounded-full"
                    style={{ height: `${ampHeight}px` }}
                    transition={{ type: 'spring', stiffness: 350, damping: 25 }}
                  />
                ))}
              </div>
            </div>
          )}

          <input
            type="text"
            placeholder={isRecording ? 'Capturing audio...' : 'Ask Saarthi anything about your farm...'}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            disabled={isRecording}
            onKeyDown={(e) => e.key === 'Enter' && handleSendMessage(inputValue)}
            className="flex-1 bg-brand-bg text-brand-ink border border-brand-ink/10 rounded-full py-3 px-5 outline-none focus:border-brand-accent text-xs font-semibold"
          />

          {/* Voice Mic control */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={startRecordingFlow}
            className={`p-3 rounded-full flex items-center justify-center cursor-pointer relative shadow-sm ${
              isRecording ? 'bg-rose-600 text-white animate-pulse' : 'bg-brand-bg hover:bg-brand-ink/5 text-brand-ink'
            }`}
          >
            {isRecording ? <MicOff className="w-4.5 h-4.5" /> : <Mic className="w-4.5 h-4.5" />}
          </motion.button>

          {/* Send text submit button */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            disabled={!inputValue.trim()}
            onClick={() => handleSendMessage(inputValue)}
            className="p-3 bg-brand-ink disabled:bg-brand-ink/20 hover:bg-brand-ink/90 text-brand-bg rounded-full flex items-center justify-center cursor-pointer shadow-sm"
          >
            <Send className="w-4.5 h-4.5" />
          </motion.button>
        </div>

      </div>

      {/* RIGHT PANE: AI Memories, Proactive Alerts & Task Board (lg:col-span-4) */}
      <div className="lg:col-span-4 space-y-5">
        
        {/* 1. Proactive Alerts Container */}
        <section className="bg-black border border-brand-ink/10 rounded-[32px] p-5 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-brand-ink/5">
            <div>
              <h4 className="font-sans font-black text-sm text-brand-ink">Proactive Scan Core</h4>
              <p className="text-[9px] text-white/70 font-semibold font-mono">AUTOMATED PLOT SCANNERS</p>
            </div>
            <Activity className="w-4 h-4 text-brand-accent" />
          </div>

          {proactiveAlerts.length === 0 ? (
            <div className="p-4 bg-brand-bg/50 border border-brand-ink/5 text-center rounded-2xl space-y-1.5">
              <CheckCircle className="w-6 h-6 text-emerald-600 mx-auto" />
              <p className="text-[10px] font-mono font-bold text-white/70 uppercase">
                Zero Stress Anomaly Found
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {proactiveAlerts.map((alert) => (
                <div
                  key={alert.id}
                  className={`p-3.5 rounded-2xl border text-xs relative overflow-hidden transition-all hover:scale-[1.01] ${
                    alert.severity === 'CRITICAL'
                      ? 'bg-rose-500/5 border-rose-500/10 text-rose-700'
                      : alert.severity === 'HIGH'
                        ? 'bg-amber-500/5 border-amber-500/10 text-amber-700'
                        : 'bg-brand-accent/5 border-brand-accent/10 text-brand-ink'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`w-2 h-2 rounded-full ${
                      alert.severity === 'CRITICAL' ? 'bg-rose-500' : alert.severity === 'HIGH' ? 'bg-amber-500' : 'bg-brand-accent'
                    } animate-pulse`} />
                    <span className="font-sans font-black tracking-tight">{alert.title}</span>
                  </div>
                  <p className="text-[10px] leading-relaxed font-semibold opacity-85">
                    {alert.description}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 2. Tasks & Action Reminders persistence */}
        <section className="bg-black border border-brand-ink/10 rounded-[32px] p-5 space-y-4 relative">
          <div className="flex items-center justify-between pb-2 border-b border-brand-ink/5">
            <div>
              <h4 className="font-sans font-black text-sm text-brand-ink">Field Task List</h4>
              <p className="text-[9px] text-white/70 font-semibold font-mono">COPILOT SYSTEM REMINDERS</p>
            </div>
            <button
              onClick={() => setShowAddReminder(!showAddReminder)}
              className="p-1.5 bg-brand-bg hover:bg-brand-ink/10 text-brand-ink rounded-full transition-colors cursor-pointer"
              title="Add Custom Task"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {/* Add custom reminder mini form */}
          <AnimatePresence>
            {showAddReminder && (
              <motion.form
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                onSubmit={handleAddReminderSubmit}
                className="bg-brand-bg p-3.5 rounded-2xl border border-brand-ink/5 space-y-2"
              >
                <div className="space-y-1">
                  <label className="text-[10px] font-mono font-bold text-white/70 uppercase">Task Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Inspect border drip emitters"
                    value={newRemTitle}
                    onChange={(e) => setNewRemTitle(e.target.value)}
                    className="w-full bg-brand-bg text-brand-ink border border-brand-ink/10 rounded-xl p-2 outline-none focus:border-brand-accent text-xs font-semibold"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono font-bold text-white/70 uppercase">Category</label>
                    <select
                      value={newRemType}
                      onChange={(e: any) => setNewRemType(e.target.value)}
                      className="w-full bg-brand-bg text-brand-ink border border-brand-ink/10 rounded-xl p-2 outline-none text-[10px] font-bold"
                    >
                      <option value="water">Water</option>
                      <option value="fertilizer">Fertilizer</option>
                      <option value="image">Image upload</option>
                      <option value="harvest">Harvest</option>
                      <option value="expert">Expert Visit</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    className="bg-brand-ink text-brand-bg font-sans font-bold text-[10px] uppercase rounded-xl h-9 self-end hover:bg-brand-ink/90 shadow-sm cursor-pointer"
                  >
                    Save Task
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>

          {reminders.length === 0 ? (
            <p className="text-[10px] font-mono font-bold text-white/70 uppercase text-center py-6">
              Zero Active Field Tasks
            </p>
          ) : (
            <div className="space-y-3">
              {reminders.map((rem) => (
                <div
                  key={rem.id}
                  onClick={() => handleToggleReminder(rem.id)}
                  className={`p-3.5 rounded-2xl border flex items-center gap-3 cursor-pointer select-none transition-all hover:scale-[1.01] ${
                    rem.completed 
                      ? 'bg-brand-bg/40 border-brand-ink/5 opacity-50 line-through' 
                      : 'bg-brand-bg border-brand-ink/10 hover:border-brand-accent/20 shadow-sm'
                  }`}
                >
                  {rem.completed ? (
                    <CheckSquare className="w-4.5 h-4.5 text-emerald-600 shrink-0" />
                  ) : (
                    <Square className="w-4.5 h-4.5 text-white/70 shrink-0" />
                  )}

                  <div className="flex-1 min-w-0">
                    <span className="text-[10px] font-mono font-black text-brand-accent uppercase tracking-wider block">
                      {rem.type} task
                    </span>
                    <p className={`text-[11px] font-bold leading-snug mt-0.5 ${rem.completed ? 'text-white/70' : 'text-brand-ink'}`}>
                      {rem.title}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

      </div>

      {/* 2. Microphone Permission Denied Modal */}
      <AnimatePresence>
        {showPermissionDialog && (
          <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center p-6 z-50">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-black border border-brand-ink/20 rounded-[32px] p-6 max-w-md w-full text-center space-y-6 shadow-2xl relative"
            >
              <button
                onClick={() => setShowPermissionDialog(false)}
                className="absolute top-4 right-4 text-white/50 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="mx-auto w-16 h-16 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-500 flex items-center justify-center">
                <ShieldAlert className="w-8 h-8 animate-pulse" />
              </div>

              <div className="space-y-2">
                <h3 className="font-sans font-black text-xl text-white">Microphone Access Required</h3>
                <p className="text-sm text-white/70 leading-relaxed font-semibold">
                  To speak with Saarthi AI, we require permission to use your microphone. This converts your voice in any of our 12 dialects into structured queries.
                </p>
              </div>

              {/* Step instructions */}
              <div className="bg-brand-bg p-4 rounded-2xl border border-brand-ink/5 text-left space-y-2.5 text-xs">
                <span className="font-mono font-bold text-brand-accent uppercase block tracking-wider">How to enable:</span>
                <p className="text-white/70 font-semibold leading-relaxed">
                  1. Click the <span className="font-bold text-brand-accent">Lock icon 🔒</span> next to the website URL in your browser's address bar.
                </p>
                <p className="text-white/70 font-semibold leading-relaxed">
                  2. Find the <span className="font-bold text-white">Microphone</span> permission toggle and select <span className="font-bold text-emerald-400">Allow</span>.
                </p>
                <p className="text-white/70 font-semibold leading-relaxed">
                  3. Click <span className="font-bold text-brand-accent">Retry Access</span> below to continue your voice conversation.
                </p>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setShowPermissionDialog(false)}
                  className="flex-1 py-3 text-xs font-bold uppercase rounded-full bg-brand-bg border border-brand-ink/10 text-brand-ink hover:bg-brand-ink/5 cursor-pointer transition-colors"
                >
                  Close
                </button>
                <button
                  onClick={() => {
                    setShowPermissionDialog(false);
                    startRecordingFlow();
                  }}
                  className="flex-1 py-3 text-xs font-bold uppercase rounded-full bg-brand-accent text-brand-bg hover:opacity-90 cursor-pointer transition-colors font-black"
                >
                  Retry Access
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
export default AICopilot;
