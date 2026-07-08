import { Outlet, NavLink, useLocation, Navigate, useNavigate } from 'react-router-dom';
import { Home, Sprout, Bot, User, Bell, Compass, Network, Brain, Sparkles, Landmark, Wifi, WifiOff, ShieldAlert, Globe, LogOut } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../context/AppContext';
import { useTranslation, LanguageCode } from '../context/LocalizationContext';
import OfficerLayout from './role_layouts/OfficerLayout';
import ExpertLayout from './role_layouts/ExpertLayout';
import DistrictAdminLayout from './role_layouts/DistrictAdminLayout';
import SuperAdminLayout from './role_layouts/SuperAdminLayout';

export function AppLayout() {
  const location = useLocation();
  const { isOffline, user, logout } = useApp();
  const { lang, setLang, languages } = useTranslation();

  // Route security checks
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.status === 'inactive') {
    return <InactiveAccountView logout={logout} />;
  }

  // Switch layouts completely based on the authenticated role!
  // No shared bottom nav or dashboard as requested. Every role has its own separate layout and home.
  switch (user.role) {
    case 'officer':
      return <OfficerLayout />;
    case 'expert':
      return <ExpertLayout />;
    case 'district_admin':
      return <DistrictAdminLayout />;
    case 'super_admin':
      return <SuperAdminLayout />;
    case 'farmer':
    default:
      // Continue to default Farmer layout
      break;
  }

  return (
    <div className="min-h-screen bg-brand-bg font-sans text-brand-ink flex flex-col md:flex-row relative transition-colors duration-300 overflow-hidden">
      <div className="dot-grid"></div>
      
      {/* Animated Background Orbs */}
      <motion.div 
         className="fixed top-[-20%] left-[-10%] w-[50vw] h-[50vw] rounded-full bg-brand-accent/5 blur-[120px] pointer-events-none z-0"
        animate={{ 
          scale: [1, 1.2, 1],
          opacity: [0.3, 0.5, 0.3],
          x: [0, 50, 0]
        }}
        transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div 
         className="fixed bottom-[-20%] right-[-10%] w-[50vw] h-[50vw] rounded-full bg-blue-500/5 blur-[120px] pointer-events-none z-0"
        animate={{ 
          scale: [1, 1.3, 1],
          opacity: [0.2, 0.4, 0.2],
          x: [0, -50, 0]
        }}
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut", delay: 2 }}
      />

      {/* Global Desktop Floating Language Switcher */}
      <div className="hidden md:flex fixed top-4 right-6 z-50 items-center gap-2 bg-[#0a0a0c]/85 border border-brand-ink/10 px-3 py-1.5 rounded-xl shadow-md backdrop-blur-md">
        <Globe className="w-4 h-4 text-brand-accent animate-pulse" />
        <select
          value={lang}
          onChange={(e) => setLang(e.target.value as LanguageCode)}
          className="bg-transparent border-none text-[11px] font-mono font-bold text-white outline-none cursor-pointer pr-4 focus:ring-0"
        >
          {languages.map((l) => (
            <option key={l.code} value={l.code} className="bg-black text-white text-xs">
              {l.label}
            </option>
          ))}
        </select>
      </div>

      {/* Top App Bar - Mobile Only */}
      <header className="md:hidden sticky top-0 z-40 bg-black/85 backdrop-blur-2xl border-b border-white/5 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <motion.div 
             whileTap={{ scale: 0.9 }}
            className="bg-[#0a0a0c] border border-white/5 p-2.5 rounded-full text-brand-accent shadow-[0_0_15px_rgba(0,255,127,0.1)]"
          >
             <Sprout className="w-5 h-5" />
          </motion.div>
          <div>
            <div className="font-mono text-[10px] font-bold tracking-widest text-white uppercase">FARMSAARTHI // 2026</div>
            <p className="text-[10px] font-mono uppercase tracking-widest text-brand-accent -mt-0.5">Your Agri Companion</p>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          {/* Mobile Language Selector Dropdown */}
          <div className="flex items-center bg-[#121214] border border-white/5 px-2 py-1 rounded-xl text-[10px] font-mono font-bold text-white">
            <Globe className="w-3 h-3 text-brand-accent mr-1 shrink-0" />
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value as LanguageCode)}
              className="bg-transparent border-none text-[10px] outline-none cursor-pointer font-bold focus:ring-0 text-white w-18"
            >
              {languages.map((l) => (
                <option key={l.code} value={l.code} className="bg-black text-white text-[10px]">
                  {l.label.split(' ')[0]}
                </option>
              ))}
            </select>
          </div>

          <NavLink to="/app/offline-sync" className="flex items-center gap-1 bg-[#121214] border border-white/5 px-2.5 py-1.5 rounded-xl text-[10px] font-mono font-bold">
            {isOffline ? (
              <>
                <WifiOff className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-amber-400 uppercase">OFFLINE</span>
              </>
            ) : (
              <>
                <Wifi className="w-3.5 h-3.5 text-brand-accent" />
                <span className="text-brand-accent uppercase">ONLINE</span>
              </>
            )}
          </NavLink>
          <motion.button 
             whileTap={{ scale: 0.9 }}
            className="p-2.5 rounded-full bg-[#0a0a0c] border border-white/5 hover:bg-[#1a1a1c] transition-colors relative"
          >
            <Bell className="w-5 h-5 text-white" />
            <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-brand-accent rounded-full ring-2 ring-brand-bg animate-pulse shadow-[0_0_8px_rgba(0,255,127,0.8)]"></span>
          </motion.button>
        </div>
      </header>

      {/* Connectivity Ribbon for Desktop / Desktop App Bar */}
      {isOffline && (
        <div className="hidden md:flex fixed top-0 left-0 right-0 bg-amber-500/10 border-b border-amber-500/20 text-amber-200 px-6 py-2 z-40 items-center justify-between backdrop-blur-xl pl-32 font-mono text-xs">
          <div className="flex items-center gap-2">
            <WifiOff className="w-4 h-4 text-amber-400" />
            <span>Working in Offline Cache Mode. Transactions will queue.</span>
          </div>
          <NavLink to="/app/offline-sync" className="underline text-amber-400 hover:text-amber-300 font-bold">
            Manage Outbox Queue
          </NavLink>
        </div>
      )}

      {/* Main Content Area */}
      <main className={cn(
        "flex-1 pb-28 md:pb-6 md:pl-28 overflow-x-hidden max-w-7xl mx-auto w-full px-4 md:px-8 pt-4 md:pt-8 relative z-10 min-h-screen",
        isOffline && "md:pt-14"
      )}>
         <AnimatePresence mode="wait">
           <motion.div
             key={location.pathname}
             initial={{ opacity: 0, y: 15, filter: "blur(8px)" }}
             animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
             exit={{ opacity: 0, y: -15, filter: "blur(8px)" }}
             transition={{ duration: 0.3, ease: "easeOut" }}
             className="h-full"
           >
             <Outlet />
           </motion.div>
         </AnimatePresence>
      </main>

      {/* Bottom Nav / Side Nav */}
      <BottomNav />
    </div>
  );
}

function BottomNav() {
  const { t } = useTranslation();
  const { logout } = useApp();
  const navigate = useNavigate();
  const navItems = [
    { icon: Home, label: t('nav.home', 'Home'), path: '/app' },
    { icon: Sprout, label: t('nav.farm', 'Farm'), path: '/app/farm' },
    { icon: Landmark, label: t('nav.market', 'Market'), path: '/app/market-intelligence' },
    { icon: Compass, label: t('nav.recommend', 'Recommend'), path: '/app/recommendations' },
    { icon: Wifi, label: t('nav.sync', 'Sync'), path: '/app/offline-sync' },
    { icon: Brain, label: t('nav.memory', 'Memory'), path: '/app/memory-hub' },
    { icon: Sparkles, label: t('nav.ai_agent', 'AI Agent'), path: '/app/ai-agent' },
    { icon: Bot, label: t('nav.ai_voice', 'AI Voice'), path: '/app/ai' },
    { icon: Network, label: t('nav.village', 'Village'), path: '/app/village-network' },
    { icon: User, label: t('nav.profile', 'Profile'), path: '/app/profile' },
  ];

  return (
    <nav className="fixed bottom-5 left-4 right-4 md:left-0 md:right-auto md:top-0 md:bottom-0 md:w-24 z-50 rounded-[28px] md:rounded-none bg-[#0a0a0c]/90 md:bg-gradient-to-b md:from-[#0c0c0e] md:to-[#141416] backdrop-blur-3xl border border-brand-ink/10 md:border-r md:border-t-0 md:border-l-0 md:border-b-0 shadow-[0_16px_50px_rgba(0,0,0,0.4)]">
      <div className="flex md:flex-col items-center justify-start md:gap-4 px-4 py-3 md:py-8 md:h-full overflow-x-auto md:overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] md:[scrollbar-width:none] md:[&::-webkit-scrollbar]:hidden gap-4 w-full">
        
        {/* Desktop Top Branding Logo */}
        <div className="hidden md:flex flex-col items-center gap-1.5 mb-10 border-b border-brand-ink/10 pb-6 w-full text-center shrink-0">
          <div className="bg-[#0a0a0c] border border-brand-ink/10 p-3 rounded-full text-brand-accent shadow-sm group hover:scale-105 transition-transform duration-300">
             <Sprout className="w-6 h-6 filter drop-shadow-[0_0_6px_rgba(0,255,127,0.3)]" />
          </div>
          <span className="text-xs font-mono font-bold tracking-widest text-white uppercase mt-2">SAARTHI</span>
          <span className="text-[10px] font-mono text-brand-accent tracking-widest font-bold">// 2026</span>
        </div>

        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/app'}
            className={({ isActive }) => cn(
              "flex flex-col items-center justify-center w-14 h-14 md:w-16 md:h-16 rounded-[24px] transition-all duration-300 relative group outline-none cursor-pointer shrink-0",
              isActive ? "text-brand-accent drop-shadow-[0_0_8px_rgba(0,255,127,0.4)]" : "text-white/90 hover:text-white"
            )}
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.div
                    layoutId="nav-bubble-pill"
                    className="absolute inset-0 bg-brand-accent/10 border border-brand-accent/20 rounded-[22px] md:rounded-[24px] -z-10 shadow-[inset_0_1px_4px_rgba(0,255,127,0.05)]"
                    transition={{ type: "spring", bounce: 0.15, duration: 0.5 }}
                  />
                )}
                <item.icon className={cn("w-5 h-5 md:w-6 md:h-6 mb-0.5 md:mb-0 transition-transform duration-300", isActive && "scale-110 text-brand-accent")} strokeWidth={isActive ? 2.5 : 2} />
                <span className="text-[10px] md:hidden font-semibold tracking-tight mt-0.5">{item.label}</span>
              </>
            )}
          </NavLink>
        ))}

        <button
          onClick={() => {
            logout();
            navigate('/login');
          }}
          className="flex flex-col items-center justify-center w-14 h-14 md:w-16 md:h-16 rounded-[24px] text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-all duration-300 cursor-pointer shrink-0 md:mt-auto group"
          title={t('nav.logout', 'Logout')}
        >
          <LogOut className="w-5 h-5 md:w-6 md:h-6 mb-0.5 md:mb-0 group-hover:scale-110 transition-transform" strokeWidth={2} />
          <span className="text-[10px] md:hidden font-semibold tracking-tight mt-0.5">{t('nav.logout', 'Logout')}</span>
        </button>
      </div>
    </nav>
  );
}

interface InactiveAccountViewProps {
  logout: () => void;
}

function InactiveAccountView({ logout }: InactiveAccountViewProps) {
  return (
    <div className="min-h-screen bg-brand-bg text-white flex flex-col items-center justify-center p-6 relative">
      <div className="dot-grid font-sans"></div>
      <div className="w-full max-w-md bg-[#0a0a0c]/85 border border-red-500/30 p-6 rounded-3xl text-center space-y-4 shadow-xl relative z-10 backdrop-blur-md">
        <div className="w-16 h-16 bg-red-500/10 border border-red-500/20 text-red-500 p-4 rounded-full mx-auto flex items-center justify-center">
          <ShieldAlert className="w-8 h-8 animate-pulse" />
        </div>
        <h2 className="text-xl font-display font-black uppercase tracking-wider">Access Clearance Suspended</h2>
        <p className="text-xs text-white/70 leading-relaxed font-medium">
          Your credentials for this region have been suspended or marked as inactive by the system administrator. Please contact District Extension Headquarters to re-verify your identity badge.
        </p>
        <button
          type="button"
          onClick={logout}
          className="w-full py-3 bg-red-500 hover:bg-red-600 text-white rounded-full font-mono text-xs font-bold uppercase transition-colors cursor-pointer"
        >
          Logout of Account
        </button>
      </div>
    </div>
  );
}
