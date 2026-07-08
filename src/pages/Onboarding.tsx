import { useNavigate } from 'react-router-dom';
import { PrimaryButton } from '../components/UI';
import { motion } from 'motion/react';
import { CloudRain, ScanLine, Bot } from 'lucide-react';

export function Onboarding() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-brand-bg flex flex-col relative overflow-hidden transition-colors duration-300">
      {/* Tiny top branding banner matching the minimalist theme */}
      <div className="absolute top-8 left-8 flex items-center gap-2">
        <span className="font-mono text-[10px] font-bold tracking-widest text-white uppercase">AI.STUDIO // 2026</span>
      </div>

      <div className="flex-1 flex flex-col justify-end p-8 pb-14 pt-24 max-w-md mx-auto w-full z-10">
        
        {/* Apple-style floating stacked bento cards with new color pairings */}
        <motion.div 
          initial={{ y: 25, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 100, damping: 15, delay: 0.2 }}
          className="mb-14 flex justify-center gap-5"
        >
           {/* Climate card */}
           <motion.div 
             whileHover={{ y: 0, rotate: -2 }}
             className="w-24 h-32 bg-[#0a0a0c] rounded-[24px] shadow-[0_8px_30px_rgba(0,0,0,0.02)] border border-brand-ink/10 p-4 flex flex-col justify-between translate-y-6 transition-all duration-300"
           >
              <div className="w-9 h-9 bg-brand-bg rounded-xl flex items-center justify-center text-white">
                <CloudRain className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <div className="w-10 h-1.5 bg-brand-ink/10 rounded-full" />
                <div className="w-6 h-1 bg-brand-ink/5 rounded-full" />
              </div>
           </motion.div>

           {/* Voice Advisor Card (Center, prominent - Luxury Solid Carbon) */}
           <motion.div 
             whileHover={{ y: -10, rotate: 2 }}
             className="w-28 h-40 bg-black border border-brand-accent/30 shadow-[0_0_24px_rgba(0,255,127,0.15)] rounded-[32px] shadow-xl p-5 flex flex-col justify-between -translate-y-4"
           >
              <div className="w-11 h-11 bg-brand-accent/10 border border-brand-accent/20 rounded-2xl flex items-center justify-center text-brand-accent shadow-md">
                <Bot className="w-6 h-6 animate-pulse" />
              </div>
              <div className="space-y-1.5">
                <div className="w-14 h-2 bg-brand-accent/20 rounded-full" />
                <div className="w-8 h-1.5 bg-brand-accent/20 rounded-full" />
              </div>
           </motion.div>

           {/* Scanner Card */}
           <motion.div 
             whileHover={{ y: -4, rotate: 4 }}
             className="w-24 h-32 bg-[#0a0a0c] rounded-[24px] shadow-[0_8px_30px_rgba(0,0,0,0.02)] border border-brand-ink/10 p-4 flex flex-col justify-between translate-y-2 transition-all duration-300"
           >
              <div className="w-9 h-9 bg-brand-bg rounded-xl flex items-center justify-center text-brand-accent">
                <ScanLine className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <div className="w-10 h-1.5 bg-brand-ink/10 rounded-full" />
                <div className="w-6 h-1 bg-brand-ink/5 rounded-full" />
              </div>
           </motion.div>
        </motion.div>

        {/* Brand details and headline */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="space-y-6"
        >
          <div className="space-y-3">
            <h2 className="font-sans font-extrabold text-5xl md:text-6xl text-white leading-[0.85] -tracking-[0.04em]">
              Smart Farming.<br/>
              <span className="text-brand-accent">Optimized Yields.</span>
            </h2>
            <p className="text-white/70 text-base md:text-lg leading-relaxed font-medium">
              Get customized crop advisory diagnostics, instant weather advisories, and state-of-the-art AI-powered scanning.
            </p>
          </div>
          
          <PrimaryButton onClick={() => navigate('/login')}>
            Get Started
          </PrimaryButton>
        </motion.div>

        {/* Brand footer inside the page */}
        <div className="mt-12 pt-4 border-t border-brand-ink/10 flex justify-between text-[10px] font-mono tracking-widest text-white/70 uppercase">
          <span>[01] SYSTEM</span>
          <span>SECURE // ENCRYPTED</span>
        </div>
      </div>
    </div>
  );
}
