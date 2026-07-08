import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { GlassCard, PrimaryButton } from '../components/UI';
import { useApp } from '../context/AppContext';
import { 
  User, Sprout, Languages, Shield, LogOut, Settings2, 
  HelpCircle, Info, Check, CheckCircle2, Award, ArrowRight
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { SUPPORTED_LANGUAGES } from '../types';

export function Profile() {
  const navigate = useNavigate();
  const { user, farm, logout, currentLanguage, setLanguage } = useApp();
  const [isEditing, setIsEditing] = useState(false);
  const [showLangSelector, setShowLangSelector] = useState(false);

  // Edit fields
  const [name, setName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [email, setEmail] = useState(user?.email || '');

  const selectedLangObj = SUPPORTED_LANGUAGES.find(l => l.code === currentLanguage);

  // Calculate completeness percentage
  const fields = [
    user?.fullName,
    user?.phone,
    user?.state,
    user?.district,
    user?.village,
    user?.pincode,
    farm?.farmName,
    farm?.farmArea,
    farm?.soilType,
    farm?.crop
  ];
  const completedFieldsCount = fields.filter(Boolean).length;
  const completenessPercent = Math.round((completedFieldsCount / fields.length) * 100);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="p-1.5 md:p-4 space-y-6 animate-in fade-in slide-in-from-bottom-3 duration-500 max-w-4xl mx-auto">
      
      {/* Top Header Card - Curved Luxury Design */}
      <div className="relative bg-brand-ink rounded-[36px] p-8 text-brand-bg shadow-xl overflow-hidden border border-brand-ink/10">
        <div className="absolute -top-10 -right-10 w-44 h-44 bg-brand-accent/10 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-10 -left-10 w-36 h-36 bg-brand-accent/5 rounded-full blur-2xl"></div>
        
        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col md:flex-row items-center gap-5 text-center md:text-left">
            <div className="relative group">
              <motion.img 
                whileHover={{ scale: 1.05 }}
                src={user?.photo || 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=120'} 
                alt="Farmer profile avatar" 
                className="w-24 h-24 rounded-full object-cover border-4 border-brand-bg shadow-xl transition-transform"
              />
              <div className="absolute -bottom-1 -right-1 bg-brand-accent text-[#0c0c0e] p-1.5 rounded-full shadow-lg border-2 border-brand-ink">
                <Award className="w-4 h-4 text-brand-bg animate-bounce" />
              </div>
            </div>
            
            <div className="space-y-1.5">
               <div className="flex items-center justify-center md:justify-start gap-2.5">
                  <h2 className="font-sans font-extrabold text-3xl tracking-tight leading-none text-brand-bg">{user?.fullName || 'Guest Farmer'}</h2>
               </div>
               <p className="text-xs font-mono font-bold tracking-widest text-brand-accent uppercase">
                 {user?.role === 'farmer' ? 'VERIFIED SAARTHI MEMBER' : 'AGRICULTURAL EXPERT'}
               </p>
               <p className="text-xs text-brand-bg/80">
                 {user?.village ? `${user.village}, ${user.district}, ${user.state}` : 'Village Profile not completed'}
               </p>
            </div>
          </div>
          
          {/* Circular Completeness Tracker */}
          <div className="bg-brand-bg/10 backdrop-blur-xl border border-brand-bg/10 rounded-3xl p-5 flex items-center gap-4 min-w-[200px]">
             <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
               <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                 <path className="text-brand-bg/10" strokeWidth="3" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                 <path className="text-brand-accent" strokeWidth="3.2" strokeDasharray={`${completenessPercent}, 100`} strokeLinecap="round" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
               </svg>
               <span className="absolute text-xs font-black font-mono text-brand-accent">{completenessPercent}%</span>
             </div>
             <div>
                 <span className="block text-[10px] text-brand-accent uppercase font-black tracking-wider">Profile Health</span>
                 <span className="text-[11px] text-brand-bg/85 font-bold">Configure farm credentials to reach 100%</span>
             </div>
          </div>
        </div>
      </div>

      {/* Main Stats / Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        
        {/* Profile Card Fields */}
        <GlassCard className="space-y-5 border border-brand-ink/10 rounded-[32px] p-6 bg-black">
          <div className="flex items-center justify-between pb-2 border-b border-brand-ink/5">
            <h3 className="font-bold text-white flex items-center gap-2 font-sans">
              <User className="w-5 h-5 text-brand-accent" /> Account Identification
            </h3>
            <button 
              onClick={() => setIsEditing(!isEditing)}
              className="text-xs font-bold text-brand-accent hover:text-brand-accent/80 transition-colors cursor-pointer"
            >
              {isEditing ? 'Cancel' : 'Edit Info'}
            </button>
          </div>

          <div className="space-y-4 text-sm">
             {isEditing ? (
               <div className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-[10px] text-white/70 font-mono font-bold uppercase tracking-wider block">Full Name</label>
                    <input 
                      type="text" 
                      value={name} 
                      onChange={(e) => setName(e.target.value)} 
                      className="w-full bg-brand-bg border border-brand-ink/10 rounded-full px-5 py-3 outline-none focus:border-brand-accent focus:ring-4 focus:ring-brand-accent/5 font-semibold text-white transition-all text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-white/70 font-mono font-bold uppercase tracking-wider block">Mobile Number</label>
                    <input 
                      type="text" 
                      value={phone} 
                      onChange={(e) => setPhone(e.target.value)} 
                      className="w-full bg-brand-bg border border-brand-ink/10 rounded-full px-5 py-3 outline-none focus:border-brand-accent focus:ring-4 focus:ring-brand-accent/5 font-semibold text-white transition-all text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-white/70 font-mono font-bold uppercase tracking-wider block">Email Address</label>
                    <input 
                      type="email" 
                      value={email} 
                      onChange={(e) => setEmail(e.target.value)} 
                      className="w-full bg-brand-bg border border-brand-ink/10 rounded-full px-5 py-3 outline-none focus:border-brand-accent focus:ring-4 focus:ring-brand-accent/5 font-semibold text-white transition-all text-sm"
                    />
                  </div>
                  <PrimaryButton 
                    onClick={() => {
                      setIsEditing(false);
                    }}
                    className="py-3 text-xs rounded-full mt-2"
                  >
                    Save Identification Details
                  </PrimaryButton>
               </div>
             ) : (
               <div className="space-y-3">
                  <div className="flex justify-between py-2 border-b border-brand-ink/5">
                    <span className="text-white/70 font-medium">Mobile Identity</span>
                    <span className="font-bold text-white">{user?.phone || 'Not provided'}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-brand-ink/5">
                    <span className="text-white/70 font-medium">Contact Email</span>
                    <span className="font-bold text-white">{user?.email || 'Not provided'}</span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-white/70 font-medium">Gender Identity</span>
                    <span className="font-bold text-white">{user?.gender || 'Not specified'}</span>
                  </div>
               </div>
             )}
          </div>
        </GlassCard>

        {/* Farm Account Details */}
        <GlassCard className="space-y-5 border border-brand-ink/10 rounded-[32px] p-6 bg-black">
          <div className="flex items-center justify-between pb-2 border-b border-brand-ink/5">
            <h3 className="font-bold text-white flex items-center gap-2 font-sans">
              <Sprout className="w-5 h-5 text-brand-accent" /> Agronomic Credentials
            </h3>
            <span onClick={() => navigate('/complete-profile')} className="text-xs font-bold text-brand-accent hover:text-brand-accent/80 cursor-pointer">
              Modify
            </span>
          </div>
          
          <div className="space-y-3 text-sm">
             <div className="flex justify-between py-2 border-b border-brand-ink/5">
               <span className="text-white/70 font-medium">Registered Plot Name</span>
               <span className="font-bold text-white">{farm?.farmName || 'Tomato Plot A'}</span>
             </div>
             <div className="flex justify-between py-2 border-b border-brand-ink/5">
               <span className="text-white/70 font-medium">Total Cultivated Area</span>
               <span className="font-bold text-white">{farm?.farmArea || '3.5'} Acres</span>
             </div>
             <div className="flex justify-between py-2">
               <span className="text-white/70 font-medium">Registered Soil Type</span>
               <span className="font-bold text-brand-accent">{farm?.soilType || 'Sandy Loam'}</span>
             </div>
          </div>
        </GlassCard>
      </div>

      {/* Language, Support & Version Card */}
      <GlassCard className="divide-y divide-brand-ink/5 border border-brand-ink/10 rounded-[32px] p-0 overflow-hidden bg-black">
         
         <button 
           onClick={() => setShowLangSelector(!showLangSelector)}
           className="w-full flex items-center justify-between p-5 text-left hover:bg-brand-bg/50 transition-colors outline-none cursor-pointer"
         >
           <div className="flex items-center gap-4">
              <div className="p-2 bg-brand-bg rounded-xl text-white/70">
                <Languages className="w-5 h-5" />
              </div>
              <div>
                <span className="block font-bold text-white text-sm">System Language Settings</span>
                <span className="text-xs text-white/70 font-medium">Active dialect: {selectedLangObj?.nativeName || 'English'}</span>
              </div>
           </div>
           <ArrowRight className="w-4 h-4 text-white/70" />
         </button>

         {showLangSelector && (
           <div className="p-5 bg-brand-bg grid grid-cols-2 gap-2.5">
             {SUPPORTED_LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  onClick={() => {
                    setLanguage(lang.code);
                    setShowLangSelector(false);
                  }}
                  className={`px-3 py-2.5 text-xs font-bold rounded-full border text-center transition-all cursor-pointer ${
                    currentLanguage === lang.code 
                      ? 'bg-brand-accent/5 border-brand-accent text-white ring-2 ring-brand-accent/5' 
                      : 'bg-black border-brand-ink/10 text-white/70 hover:border-brand-accent/30'
                  }`}
                >
                  {lang.nativeName}
                </button>
             ))}
           </div>
         )}

         <div className="flex items-center justify-between p-5">
           <div className="flex items-center gap-4">
              <div className="p-2 bg-brand-bg rounded-xl text-white/70">
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <span className="block font-bold text-white text-sm">Data Custody & Integrity</span>
                <span className="text-xs text-white/70 font-medium">Enterprise database encryption active</span>
              </div>
           </div>
         </div>

         <div className="flex items-center justify-between p-5">
           <div className="flex items-center gap-4">
              <div className="p-2 bg-brand-bg rounded-xl text-white/70">
                <Info className="w-5 h-5" />
              </div>
              <div>
                <span className="block font-bold text-white text-sm">Version Specifications</span>
                <span className="text-xs text-white/70 font-medium">FarmSaarthi AI • v3.1.2 stable build</span>
              </div>
           </div>
         </div>
      </GlassCard>

      {/* Logout Session Call-To-Action */}
      <button
        onClick={handleLogout}
        className="w-full bg-brand-ink text-brand-bg hover:bg-brand-accent hover:text-brand-bg border border-brand-ink rounded-full py-4 flex items-center justify-center gap-2 font-bold transition-all text-sm active:scale-[0.98] cursor-pointer"
      >
        <LogOut className="w-5 h-5" />
        Terminate Active Session
      </button>

    </div>
  );
}
