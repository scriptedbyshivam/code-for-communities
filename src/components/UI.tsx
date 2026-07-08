import React from 'react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';
import { Loader2 } from 'lucide-react';

export function PrimaryButton({ children, className, isLoading, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { isLoading?: boolean }) {
  return (
    <motion.button
      whileHover={{ scale: 1.015, y: -1 }}
      whileTap={{ scale: 0.98 }}
      className={cn(
        "w-full py-4 px-8 font-mono font-black text-[11px] uppercase tracking-wider text-[#0c0c0e] bg-brand-accent hover:bg-white hover:text-black transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer border-none rounded-xl shadow-[0_8px_24px_rgba(0,255,127,0.2)] disabled:opacity-50 disabled:cursor-not-allowed",
        className
      )}
      disabled={isLoading || props.disabled}
      {...props}
    >
      {isLoading ? <Loader2 className="animate-spin w-4 h-4 text-[#0c0c0e]" /> : children}
    </motion.button>
  );
}

export function SecondaryButton({ children, className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <motion.button
      whileHover={{ scale: 1.01, y: -0.5 }}
      whileTap={{ scale: 0.98 }}
      className={cn(
        "w-full py-4 px-6 font-mono font-bold text-[10px] uppercase tracking-wider text-white bg-[#0a0a0c]/60 hover:bg-brand-ink/10 border border-brand-ink/20 hover:border-brand-accent/50 transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer rounded-xl",
        className
      )}
      {...props}
    >
      {children}
    </motion.button>
  );
}

export function GlassCard({ children, className, hoverEffect = true, ...props }: React.HTMLAttributes<HTMLDivElement> & { hoverEffect?: boolean }) {
  return (
    <motion.div
      whileHover={hoverEffect ? { y: -3, borderColor: 'rgba(0, 255, 127, 0.2)' } : undefined}
      transition={{ type: "spring", stiffness: 350, damping: 25 }}
      className={cn(
        "bg-[#0a0a0c]/90 border border-brand-ink/15 rounded-2xl p-6 md:p-8 shadow-[0_20px_50px_rgba(0,0,0,0.5)] backdrop-blur-md relative overflow-hidden transition-all duration-300",
        className
      )}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function GradientCard({ children, className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "bg-gradient-to-br from-black to-[#0a0a0c] rounded-2xl p-6 md:p-8 text-brand-ink relative overflow-hidden border border-brand-ink/15 shadow-[0_20px_50px_rgba(0,0,0,0.5)]",
        className
      )}
      {...props}
    >
      {/* Premium minimal decorative grid block */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(240,240,242,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(240,240,242,0.02)_1px,transparent_1px)] bg-[size:20px_20px] opacity-40 pointer-events-none"></div>
      <div className="absolute -top-12 -right-12 p-16 w-44 h-44 bg-brand-accent/5 rounded-full blur-3xl -translate-y-6 translate-x-6"></div>
      <div className="relative z-10">{children}</div>
    </div>
  );
}

export function SectionHeader({ title, action, subtitle }: { title: string; action?: React.ReactNode; subtitle?: string }) {
  return (
    <div className="flex flex-col gap-1.5 mb-6 text-left">
      <div className="flex items-baseline justify-between flex-wrap gap-2">
        <h2 className="font-display font-bold text-3xl md:text-[36px] text-left not-italic text-white uppercase tracking-tight">{title}</h2>
        {action && (
          <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-brand-accent cursor-pointer hover:text-white hover:underline transition-all">
            {action}
          </div>
        )}
      </div>
      {subtitle && <p className="text-[10px] font-mono uppercase tracking-widest text-white leading-relaxed font-semibold">{subtitle}</p>}
    </div>
  );
}

export function ShimmerLoader({ className }: { className?: string }) {
  return (
    <div className={cn("animate-pulse bg-slate-200/60 dark:bg-slate-800/60 rounded-2xl", className)}>
      <div className="h-full w-full bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full animate-[shimmer_1.5s_infinite]" />
    </div>
  );
}
