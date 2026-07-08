import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sprout, Cpu, Layers, Globe, TrendingUp, CheckCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../context/AppContext';

const BOOT_STEPS = [
  { progress: 15, text: 'INITIALIZING COGNITIVE ENGINE...', icon: Cpu },
  { progress: 35, text: 'SYNCHRONIZING LANDSAT SATELITE FEEDS...', icon: Globe },
  { progress: 55, text: 'COMPUTING REAL-TIME AGRI-SOIL INDICES...', icon: Layers },
  { progress: 80, text: 'STREAMING COMMODITY MANDI BENCHMARKS...', icon: TrendingUp },
  { progress: 100, text: 'FARMSAARTHI CORE SECURE PROTOCOL ACTIVE', icon: CheckCircle },
];

export function Splash() {
  const navigate = useNavigate();
  const { user } = useApp();
  const [progress, setProgress] = useState(0);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);

  useEffect(() => {
    // Smooth custom progress increment
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        
        // Dynamic increments to feel organic
        const step = Math.floor(Math.random() * 8) + 4;
        const next = Math.min(prev + step, 100);

        // Update boot text step matching current progress
        const stepIdx = BOOT_STEPS.findIndex(s => next <= s.progress);
        if (stepIdx !== -1) {
          setCurrentStepIndex(stepIdx);
        }

        return next;
      });
    }, 100);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (progress === 100) {
      const timer = setTimeout(() => {
        if (user) {
          if (user.status === 'inactive') {
            navigate('/login');
          } else if (!user.profileCompleted) {
            navigate('/complete-profile');
          } else {
            navigate('/app');
          }
        } else {
          navigate('/onboarding');
        }
      }, 700); // Small professional dwell once 100% is hit
      return () => clearTimeout(timer);
    }
  }, [progress, navigate, user]);

  const CurrentIcon = BOOT_STEPS[currentStepIndex]?.icon || Cpu;

  return (
    <div className="min-h-screen bg-brand-bg text-[#f0f0f2] flex flex-col items-center justify-center relative overflow-hidden select-none">
      {/* Background Animated Tech Grids */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(0,255,127,0.015)_1px,transparent_1px),linear-gradient(90deg,rgba(0,255,127,0.015)_1px,transparent_1px)] bg-[size:24px_24px] opacity-40 pointer-events-none"></div>
      
      {/* Absolute Ambient Glow Spheres with custom speeds */}
      <motion.div 
        animate={{ 
          scale: [1, 1.2, 1],
          opacity: [0.12, 0.22, 0.12],
          x: [-20, 20, -20],
          y: [-20, 20, -20]
        }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-brand-accent/5 blur-3xl pointer-events-none"
      />
      <motion.div 
        animate={{ 
          scale: [1.2, 1, 1.2],
          opacity: [0.08, 0.18, 0.08],
          x: [20, -20, 20],
          y: [20, -20, 20]
        }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full bg-brand-accent/3 blur-3xl pointer-events-none"
      />

      {/* Cybernetic HUD Frame Ring around central icon */}
      <div className="relative flex flex-col items-center justify-center z-10 p-8 max-w-md w-full">
        <div className="relative w-44 h-44 flex items-center justify-center mb-10">
          
          {/* Outer Segmented Scanning Target Scope Ring */}
          <motion.div 
            animate={{ rotate: 360 }}
            transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
            className="absolute inset-0 border-2 border-dashed border-brand-accent/15 rounded-full"
          />
          
          {/* Inner Quick-spinning Target Ring */}
          <motion.div 
            animate={{ rotate: -360 }}
            transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
            className="absolute inset-2 border border-brand-accent/30 rounded-full border-t-transparent border-b-transparent"
          />

          {/* Core App Icon Sphere with neon breathing */}
          <motion.div 
            animate={{ 
              boxShadow: [
                "0 0 20px rgba(0,255,127,0.1)", 
                "0 0 45px rgba(0,255,127,0.35)", 
                "0 0 20px rgba(0,255,127,0.1)"
              ] 
            }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            className="w-28 h-28 bg-[#0a0a0c]/90 border border-brand-accent/30 rounded-full flex items-center justify-center relative z-10 group"
          >
            <motion.div
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
              className="text-brand-accent"
            >
              <Sprout className="w-14 h-14 filter drop-shadow-[0_0_12px_rgba(0,255,127,0.5)]" />
            </motion.div>
          </motion.div>

          {/* Scanner Line Sweep Effect */}
          <motion.div 
            animate={{ y: [-70, 70, -70] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            className="absolute w-36 h-[2px] bg-gradient-to-r from-transparent via-brand-accent/45 to-transparent blur-[1px] z-20 pointer-events-none"
          />
        </div>

        {/* Dynamic Typography Header */}
        <div className="text-center space-y-2 w-full">
          <motion.h1 
            initial={{ letterSpacing: "0.1em", opacity: 0 }}
            animate={{ letterSpacing: "0.22em", opacity: 1 }}
            transition={{ duration: 0.8 }}
            className="font-display font-extrabold text-2xl tracking-[0.22em] text-white uppercase"
          >
            FARMSAARTHI
          </motion.h1>
          <div className="flex items-center justify-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-accent animate-ping" />
            <span className="text-brand-accent text-[10px] font-mono tracking-widest uppercase font-black">
              NEURAL AGRI INTEL // v1.4
            </span>
          </div>
        </div>

        {/* Premium Minimal Progress Block */}
        <div className="w-full mt-12 space-y-4">
          <div className="flex justify-between text-[11px] font-mono font-bold tracking-wider text-white/50">
            <span className="flex items-center gap-1.5 text-brand-accent/90 uppercase">
              <CurrentIcon className="w-3.5 h-3.5 animate-pulse" />
              STAGES [0{currentStepIndex + 1}]
            </span>
            <span className="text-brand-accent text-right tabular-nums">{progress}%</span>
          </div>

          {/* Progress bar with glowing tip */}
          <div className="w-full h-[3px] bg-white/5 rounded-full overflow-hidden relative border border-white/5">
            <motion.div 
              className="h-full bg-gradient-to-r from-brand-accent/40 via-brand-accent to-emerald-400 rounded-full relative"
              style={{ width: `${progress}%` }}
              layoutId="splash-progress"
            >
              <div className="absolute right-0 top-0 bottom-0 w-4 bg-white shadow-[0_0_15px_#00ff7f]" />
            </motion.div>
          </div>

          {/* Terminal Console Activity Log */}
          <div className="h-6 flex items-center justify-center">
            <AnimatePresence mode="wait">
              <motion.p 
                key={currentStepIndex}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                className="text-[9px] font-mono text-white/70 tracking-widest uppercase font-medium text-center truncate max-w-sm"
              >
                {BOOT_STEPS[currentStepIndex]?.text}
              </motion.p>
            </AnimatePresence>
          </div>
        </div>
      </div>
      
      {/* High-Tech HUD footer status */}
      <div className="absolute bottom-10 flex justify-between w-full max-w-lg px-8 text-[9px] font-mono tracking-widest text-white/30 uppercase font-bold">
        <span className="flex items-center gap-1">
          <span className="w-1 h-1 rounded-full bg-brand-accent/50 inline-block" />
          SYS_PING: 14MS
        </span>
        <span>LATENCY_STABLE</span>
        <span>SECURED_BY_AES256</span>
      </div>
    </div>
  );
}
