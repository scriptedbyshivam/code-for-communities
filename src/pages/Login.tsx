import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Sprout, Phone, Lock, Eye, EyeOff, AlertCircle, ArrowLeft, Mail, Shield, User, Landmark, ShieldAlert, Cpu } from 'lucide-react';
import { GlassCard, PrimaryButton } from '../components/UI';
import { useApp } from '../context/AppContext';
import { UserRole } from '../types';

export function Login() {
  const navigate = useNavigate();
  const { 
    loginWithPhone, 
    verifyOtpAndLogin,
    loginWithGoogle, 
    loginWithEmailAndPassword, 
    loginGuest, 
    loginAsDemoRole, 
    error, 
    isLoading, 
    clearError 
  } = useApp();
  
  const [activeTab, setActiveTab] = useState<'real' | 'demo'>('demo'); // Default to demo on first launch as requested
  const [authRole, setAuthRole] = useState<UserRole>('farmer');
  
  // Real login states
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    setLocalError(null);

    if (!phoneNumber || phoneNumber.length < 10) {
      setLocalError('Please enter a valid 10-digit mobile number');
      return;
    }

    const success = await loginWithPhone(phoneNumber);
    if (success) {
      setOtpSent(true);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    setLocalError(null);

    if (!otpCode) {
      setLocalError('Please enter the verification code');
      return;
    }

    const success = await verifyOtpAndLogin(phoneNumber, otpCode);
    if (success) {
      navigate('/complete-profile');
    }
  };

  const handleEmailPasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    setLocalError(null);

    if (!email || !password) {
      setLocalError('Please fill in all credentials');
      return;
    }

    const success = await loginWithEmailAndPassword(email, password, authRole);
    if (success) {
      if (authRole === 'farmer') {
        navigate('/complete-profile');
      } else {
        navigate('/app');
      }
    }
  };

  const handleGoogleLogin = async () => {
    clearError();
    setLocalError(null);
    const success = await loginWithGoogle();
    if (success) {
      navigate('/complete-profile');
    }
  };

  const handleWorkspaceLogin = async () => {
    clearError();
    setLocalError(null);
    setIsLoadingLocal(true);
    // Simulate Workspace authentication
    await new Promise((resolve) => setTimeout(resolve, 1500));
    setIsLoadingLocal(false);
    const success = await loginAsDemoRole('officer');
    if (success) {
      navigate('/app');
    }
  };

  const [isLoadingLocal, setIsLoadingLocal] = useState(false);

  const handleSelectDemoRole = async (role: UserRole) => {
    clearError();
    setLocalError(null);
    const success = await loginAsDemoRole(role);
    if (success) {
      navigate('/app');
    }
  };

  const roleColors: Record<UserRole, { primary: string; glow: string; text: string; bg: string }> = {
    farmer: { primary: '#00ff7f', glow: 'shadow-[0_0_20px_rgba(0,255,127,0.3)]', text: 'text-emerald-400', bg: 'bg-emerald-500/10' },
    officer: { primary: '#00a2ff', glow: 'shadow-[0_0_20px_rgba(0,162,255,0.3)]', text: 'text-blue-400', bg: 'bg-blue-500/10' },
    expert: { primary: '#aa00ff', glow: 'shadow-[0_0_20px_rgba(170,0,255,0.3)]', text: 'text-purple-400', bg: 'bg-purple-500/10' },
    district_admin: { primary: '#ff8c00', glow: 'shadow-[0_0_20px_rgba(255,140,0,0.3)]', text: 'text-orange-400', bg: 'bg-orange-500/10' },
    super_admin: { primary: '#ff3b30', glow: 'shadow-[0_0_20px_rgba(255,59,48,0.3)]', text: 'text-red-400', bg: 'bg-red-500/10' },
  };

  const currentRoleStyle = roleColors[authRole];

  return (
    <div className="min-h-screen bg-brand-bg flex flex-col items-center justify-center p-6 relative overflow-hidden transition-colors duration-300">
      <div className="dot-grid"></div>
      
      {/* Dynamic Role Glow Background Orbs */}
      <motion.div 
        className="fixed top-[-10%] left-[-10%] w-[40vw] h-[40vw] rounded-full blur-[130px] pointer-events-none z-0 opacity-40"
        style={{ backgroundColor: activeTab === 'demo' ? '#111' : currentRoleStyle.primary }}
        animate={{ scale: [1, 1.15, 1] }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
      />

      <motion.div 
        initial={{ y: 25, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 100, damping: 15 }}
        className="w-full max-w-lg z-10 space-y-6"
      >
        {/* Brand Icon Header */}
        <div className="text-center space-y-3">
          <motion.div 
            whileHover={{ rotate: 10, scale: 1.05 }}
            className="inline-flex bg-black p-4 rounded-full shadow-md border border-brand-ink/10"
            style={{ borderColor: activeTab === 'demo' ? 'rgba(240, 240, 242, 0.1)' : `${currentRoleStyle.primary}40` }}
          >
             <Sprout className="w-10 h-10" style={{ color: activeTab === 'demo' ? '#00ff7f' : currentRoleStyle.primary }} />
          </motion.div>
          <div className="space-y-1">
            <h1 className="font-sans font-extrabold text-3xl text-white tracking-tight leading-tight">
              KrishiSaarthi Portal
            </h1>
            <p className="text-white/70 text-sm font-medium">
              Multi-Role Role Based Access Control (RBAC) Platform
            </p>
          </div>
        </div>

        {/* Dynamic Navigation Tabs between Real Login and Demo login */}
        <div className="flex bg-[#0a0a0c] border border-white/5 p-1 rounded-full w-full max-w-sm mx-auto">
          <button
            type="button"
            onClick={() => { setActiveTab('demo'); clearError(); setLocalError(null); }}
            className={`flex-1 py-2 px-4 rounded-full text-xs font-mono font-bold uppercase tracking-wider transition-all cursor-pointer text-center ${
              activeTab === 'demo' 
                ? 'bg-white/10 text-brand-accent shadow-sm' 
                : 'text-white/50 hover:text-white'
            }`}
          >
            Demo Sandbox
          </button>
          <button
            type="button"
            onClick={() => { setActiveTab('real'); clearError(); setLocalError(null); }}
            className={`flex-1 py-2 px-4 rounded-full text-xs font-mono font-bold uppercase tracking-wider transition-all cursor-pointer text-center ${
              activeTab === 'real' 
                ? 'bg-white/10 text-white shadow-sm' 
                : 'text-white/50 hover:text-white'
            }`}
          >
            Secure Auth
          </button>
        </div>

        {/* Beautiful Glass Login Card */}
        <GlassCard className="p-6 md:p-8 space-y-6 shadow-xl relative overflow-hidden bg-[#0a0a0c]/85 border border-brand-ink/15 backdrop-blur-md">
          
          {/* Error display */}
          {(error || localError) && (
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-rose-200 text-xs font-bold flex items-start gap-2.5 shadow-sm"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span>{localError || error}</span>
            </motion.div>
          )}

          <AnimatePresence mode="wait">
            {activeTab === 'demo' ? (
              /* DEMO SANDBOX VIEW (On first launch) */
              <motion.div
                key="demo-tab"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-4"
              >
                <div className="text-center pb-2">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-brand-accent px-3 py-1 bg-brand-accent/5 border border-brand-accent/15 rounded-full">
                    No-Setup Instant Preview Mode
                  </span>
                  <p className="text-xs text-white/70 mt-3 px-4 leading-relaxed font-medium">
                    Select a secure sandbox identity to instantly view the separated dashboards, unique themes, and permissions.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3.5 pt-2">
                  {/* Farmer Demo */}
                  <motion.button
                    whileHover={{ scale: 1.01, x: 2 }}
                    whileTap={{ scale: 0.99 }}
                    onClick={() => handleSelectDemoRole('farmer')}
                    className="flex items-center justify-between p-4 bg-[#111] hover:bg-[#151518] rounded-2xl border border-emerald-500/20 text-left transition-all hover:shadow-[0_0_15px_rgba(16,185,129,0.1)] cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="p-2.5 bg-emerald-500/10 text-emerald-400 rounded-xl">
                        <Sprout className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-white uppercase tracking-wider font-mono">Farmer Demo</div>
                        <p className="text-[10px] text-white/50 font-medium">AI weather, disease scanner, crop advisor</p>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-emerald-400 font-bold bg-emerald-500/10 px-2.5 py-1 rounded-full uppercase tracking-widest border border-emerald-500/10">GREEN</span>
                  </motion.button>

                  {/* Officer Demo */}
                  <motion.button
                    whileHover={{ scale: 1.01, x: 2 }}
                    whileTap={{ scale: 0.99 }}
                    onClick={() => handleSelectDemoRole('officer')}
                    className="flex items-center justify-between p-4 bg-[#111] hover:bg-[#151518] rounded-2xl border border-blue-500/20 text-left transition-all hover:shadow-[0_0_15px_rgba(59,130,246,0.1)] cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="p-2.5 bg-blue-500/10 text-blue-400 rounded-xl">
                        <User className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-white uppercase tracking-wider font-mono">Agri Officer Demo</div>
                        <p className="text-[10px] text-white/50 font-medium">Village heatmap, requests, cases & assignments</p>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-blue-400 font-bold bg-blue-500/10 px-2.5 py-1 rounded-full uppercase tracking-widest border border-blue-500/10">BLUE</span>
                  </motion.button>

                  {/* Expert Demo */}
                  <motion.button
                    whileHover={{ scale: 1.01, x: 2 }}
                    whileTap={{ scale: 0.99 }}
                    onClick={() => handleSelectDemoRole('expert')}
                    className="flex items-center justify-between p-4 bg-[#111] hover:bg-[#151518] rounded-2xl border border-purple-500/20 text-left transition-all hover:shadow-[0_0_15px_rgba(168,85,247,0.1)] cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="p-2.5 bg-purple-500/10 text-purple-400 rounded-xl">
                        <Cpu className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-white uppercase tracking-wider font-mono">Agri Expert Demo</div>
                        <p className="text-[10px] text-white/50 font-medium">Diagnoses review, disease reports & advice</p>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-purple-400 font-bold bg-purple-500/10 px-2.5 py-1 rounded-full uppercase tracking-widest border border-purple-500/10">PURPLE</span>
                  </motion.button>

                  {/* District Admin Demo */}
                  <motion.button
                    whileHover={{ scale: 1.01, x: 2 }}
                    whileTap={{ scale: 0.99 }}
                    onClick={() => handleSelectDemoRole('district_admin')}
                    className="flex items-center justify-between p-4 bg-[#111] hover:bg-[#151518] rounded-2xl border border-orange-500/20 text-left transition-all hover:shadow-[0_0_15px_rgba(249,115,22,0.1)] cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="p-2.5 bg-orange-500/10 text-orange-400 rounded-xl">
                        <Landmark className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-white uppercase tracking-wider font-mono">District Admin Demo</div>
                        <p className="text-[10px] text-white/50 font-medium">District metrics, officers, experts, datasets</p>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-orange-400 font-bold bg-orange-500/10 px-2.5 py-1 rounded-full uppercase tracking-widest border border-orange-500/10">ORANGE</span>
                  </motion.button>

                  {/* Super Admin Demo */}
                  <motion.button
                    whileHover={{ scale: 1.01, x: 2 }}
                    whileTap={{ scale: 0.99 }}
                    onClick={() => handleSelectDemoRole('super_admin')}
                    className="flex items-center justify-between p-4 bg-[#111] hover:bg-[#151518] rounded-2xl border border-red-500/20 text-left transition-all hover:shadow-[0_0_15px_rgba(239,68,68,0.1)] cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="p-2.5 bg-red-500/10 text-red-400 rounded-xl">
                        <ShieldAlert className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-white uppercase tracking-wider font-mono">Super Admin Demo</div>
                        <p className="text-[10px] text-white/50 font-medium">All access, RBAC rules, flags, logs & metrics</p>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-red-400 font-bold bg-red-500/10 px-2.5 py-1 rounded-full uppercase tracking-widest border border-red-500/10">RED</span>
                  </motion.button>
                </div>
              </motion.div>
            ) : (
              /* SECURE AUTHENTICATION VIEW (REAL CREDENTIALS) */
              <motion.div
                key="real-tab"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="space-y-5"
              >
                {/* Role Picker for Auth */}
                <div className="space-y-1.5">
                  <label className="text-[10px] text-white/70 font-mono font-bold uppercase tracking-wider block ml-1">Select Authentication Persona</label>
                  <div className="grid grid-cols-5 gap-2 bg-black/60 p-1 border border-white/5 rounded-2xl">
                    {(['farmer', 'officer', 'expert', 'district_admin', 'super_admin'] as UserRole[]).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => { setAuthRole(r); setOtpSent(false); }}
                        className={`py-2 rounded-xl text-[10px] font-mono font-black uppercase tracking-tighter transition-all cursor-pointer ${
                          authRole === r 
                            ? 'bg-white/10 text-white font-bold' 
                            : 'text-white/40 hover:text-white/70'
                        }`}
                        style={{ color: authRole === r ? roleColors[r].primary : undefined }}
                      >
                        {r === 'district_admin' ? 'DIST' : r === 'super_admin' ? 'SUPER' : r}
                      </button>
                    ))}
                  </div>
                </div>

                {authRole === 'farmer' ? (
                  /* FARMER AUTH FIELDS: SMS OTP or Google Login */
                  <div className="space-y-4">
                    <AnimatePresence mode="wait">
                      {!otpSent ? (
                        <motion.form 
                          key="farmer-phone-form"
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: 10 }}
                          onSubmit={handleSendOtp} 
                          className="space-y-4"
                        >
                          <div className="space-y-2">
                            <label className="text-[10px] text-white/70 font-mono font-bold uppercase tracking-wider block ml-1">Mobile SMS Identifier</label>
                            <div className="relative group">
                              <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/70 group-focus-within:text-brand-accent transition-colors" />
                              <input 
                                type="tel" 
                                required
                                placeholder="99999 99999" 
                                value={phoneNumber}
                                onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                                className="w-full bg-brand-bg text-white border border-brand-ink/10 rounded-full py-3.5 pl-12 pr-4 outline-none focus:border-brand-accent focus:ring-4 focus:ring-brand-accent/5 transition-all font-bold tracking-wider placeholder:font-medium placeholder:text-white/70 placeholder:tracking-normal text-sm"
                              />
                            </div>
                          </div>

                          <PrimaryButton type="submit" isLoading={isLoading}>
                            Send Mobile SMS OTP
                          </PrimaryButton>
                        </motion.form>
                      ) : (
                        <motion.form 
                          key="farmer-otp-form"
                          initial={{ opacity: 0, x: 10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -10 }}
                          onSubmit={handleVerifyOtp} 
                          className="space-y-4"
                        >
                          <div className="space-y-2">
                            <div className="flex justify-between items-center px-1">
                              <label className="text-[10px] text-white/70 font-mono font-bold uppercase tracking-wider">SMS OTP Code</label>
                              <button 
                                type="button" 
                                onClick={() => setOtpSent(false)}
                                className="text-xs font-bold text-brand-accent flex items-center gap-1 hover:underline transition-all cursor-pointer"
                              >
                                <ArrowLeft className="w-3.5 h-3.5" /> Change Number
                              </button>
                            </div>
                            <div className="relative group">
                              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/70 group-focus-within:text-brand-accent transition-colors" />
                              <input 
                                type="text" 
                                required
                                placeholder="Enter 6-digit OTP (123456)" 
                                value={otpCode}
                                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                className="w-full bg-brand-bg text-white border border-brand-ink/10 rounded-full py-3.5 pl-12 pr-4 outline-none focus:border-brand-accent focus:ring-4 focus:ring-brand-accent/5 transition-all font-mono font-extrabold tracking-[0.4em] placeholder:font-medium placeholder:text-white/70 placeholder:tracking-normal text-sm text-center"
                              />
                            </div>
                            <p className="text-[11px] text-white/70 font-medium px-1 mt-1 font-sans">
                              Verification Code is: <strong className="text-brand-accent font-bold">123456</strong>
                            </p>
                          </div>

                          <PrimaryButton type="submit" isLoading={isLoading}>
                            Confirm Code & Login
                          </PrimaryButton>
                        </motion.form>
                      )}
                    </AnimatePresence>

                    <div className="relative flex items-center py-2 select-none">
                      <div className="flex-grow border-t border-brand-ink/10"></div>
                      <span className="flex-shrink-0 mx-4 text-white/70 text-[10px] font-mono font-bold uppercase tracking-wider">OR SIGN IN WITH</span>
                      <div className="flex-grow border-t border-brand-ink/10"></div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <button 
                        type="button"
                        onClick={handleGoogleLogin}
                        disabled={isLoading}
                        className="py-3 px-4 rounded-full font-bold text-white bg-transparent border border-brand-ink/10 hover:bg-white/5 shadow-sm transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer text-[10px] tracking-wider uppercase font-mono"
                      >
                        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0">
                          <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                          <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                          <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                          <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                        </svg>
                        <span>Google</span>
                      </button>
                      
                      <button 
                        type="button"
                        onClick={loginGuest}
                        disabled={isLoading}
                        className="py-3 px-4 rounded-full font-bold text-brand-accent bg-brand-accent/5 hover:bg-brand-accent/10 border border-brand-accent/10 shadow-sm transition-all duration-300 flex items-center justify-center gap-1 cursor-pointer text-[10px] tracking-wider uppercase font-mono"
                      >
                        <span>Guest Demo</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  /* OFFICER/EXPERT/ADMIN/SUPER-ADMIN: Email + Password */
                  <form onSubmit={handleEmailPasswordLogin} className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-[10px] text-white/70 font-mono font-bold uppercase tracking-wider block ml-1">Official Email Address</label>
                      <div className="relative group">
                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/70 group-focus-within:text-brand-accent transition-colors" />
                        <input 
                          type="email" 
                          required
                          placeholder="name@government.in" 
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full bg-brand-bg text-white border border-brand-ink/10 rounded-full py-3.5 pl-12 pr-4 outline-none focus:border-brand-accent focus:ring-4 focus:ring-brand-accent/5 transition-all text-sm font-medium"
                          style={{ '--tw-ring-color': currentRoleStyle.primary } as React.CSSProperties}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] text-white/70 font-mono font-bold uppercase tracking-wider block ml-1">Password Credentials</label>
                      <div className="relative group">
                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/70 group-focus-within:text-brand-accent transition-colors" />
                        <input 
                          type={showPassword ? 'text' : 'password'} 
                          required
                          placeholder="••••••••" 
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full bg-brand-bg text-white border border-brand-ink/10 rounded-full py-3.5 pl-12 pr-12 outline-none focus:border-brand-accent focus:ring-4 focus:ring-brand-accent/5 transition-all text-sm font-medium"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-white/50 hover:text-white"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="pt-2">
                      <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full py-3.5 px-6 rounded-full font-bold text-black text-xs tracking-wider uppercase font-mono shadow-md transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                        style={{ backgroundColor: currentRoleStyle.primary }}
                      >
                        {isLoading ? 'Verifying...' : `Access ${authRole.replace('_', ' ')} Portal`}
                      </button>
                    </div>

                    {authRole === 'officer' && (
                      <div className="space-y-3 pt-1">
                        <div className="relative flex items-center py-1 select-none">
                          <div className="flex-grow border-t border-brand-ink/10"></div>
                          <span className="flex-shrink-0 mx-4 text-white/40 text-[9px] font-mono tracking-widest uppercase">SECURE OAUTH</span>
                          <div className="flex-grow border-t border-brand-ink/10"></div>
                        </div>
                        <button
                          type="button"
                          onClick={handleWorkspaceLogin}
                          disabled={isLoadingLocal}
                          className="w-full py-3 px-4 rounded-full font-bold text-white bg-transparent border border-blue-500/30 hover:bg-blue-500/5 shadow-sm transition-all duration-300 flex items-center justify-center gap-2.5 cursor-pointer text-[10px] tracking-wider uppercase font-mono text-blue-300"
                        >
                          <svg className="w-4 h-4" viewBox="0 0 24 24">
                            <path fill="currentColor" d="M19.345 9.715H12V12.72h4.22c-.175.923-.74 1.705-1.572 2.247v1.865h2.528c1.478-1.305 2.33-3.23 2.33-5.52c0-.52-.047-1.025-.16-1.597z"/>
                            <path fill="currentColor" d="M12 19.8c1.97 0 3.63-.615 4.84-1.68l-2.528-1.865c-.71.455-1.615.735-2.312.735c-1.815 0-3.355-1.165-3.9-2.733H5.474v1.93c1.192 2.24 3.606 3.613 6.526 3.613z"/>
                            <path fill="currentColor" d="M8.1 14.257a4.67 4.67 0 0 1-.252-1.507c0-.525.093-1.033.252-1.507V9.313H5.474A7.834 7.834 0 0 0 4.5 12.75a7.834 7.834 0 0 0 .974 3.437l2.626-1.93z"/>
                            <path fill="currentColor" d="M12 7.143c1.07 0 2.03.353 2.788 1.027l2.1-2.022c-1.27-1.123-2.93-1.808-4.888-1.808A7.834 7.834 0 0 0 5.474 9.313l2.626 1.93c.545-1.568 2.085-2.1 3.9-2.1z"/>
                          </svg>
                          <span>Sign in with Google Workspace</span>
                        </button>
                      </div>
                    )}
                  </form>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Secure system footer indicator */}
          <div className="pt-2 border-t border-brand-ink/10 flex justify-between items-center text-[9px] font-mono tracking-wider text-white/50 uppercase select-none">
            <span className="flex items-center gap-1"><Shield className="w-3 h-3 text-brand-accent" /> SYSTEM_ACTIVE</span>
            <span>SECURE AES_256</span>
          </div>
        </GlassCard>
      </motion.div>
    </div>
  );
}
