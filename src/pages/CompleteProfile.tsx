import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../context/AppContext';
import { PrimaryButton, GlassCard } from '../components/UI';
import { 
  User, Sprout, MapPin, Languages, CheckCircle, 
  Compass, ArrowRight, ArrowLeft 
} from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../types';

export function CompleteProfile() {
  const { user, completeProfileFlow, isLoading, error, clearError } = useApp();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);

  // Form State
  const [personal, setPersonal] = useState({
    fullName: user?.fullName || '',
    email: user?.email || '',
    gender: user?.gender || '',
    dateOfBirth: user?.dateOfBirth || '',
  });

  const [farm, setFarm] = useState({
    farmName: 'My Main Farm',
    farmArea: '3.5',
    soilType: 'Red Soil',
    waterSource: 'Borewell',
    crop: 'Tomato',
    cropSeason: 'Kharif',
    irrigationMethod: 'Drip Irrigation',
    groundwaterDepth: '100m',
  });

  const [location, setLocation] = useState({
    state: 'Maharashtra',
    district: 'Nashik',
    village: 'Vadalibhoi',
    pincode: '422306',
    latitude: 20.2526,
    longitude: 74.2215,
  });

  const [selectedLanguage, setSelectedLanguage] = useState(user?.language || 'en');
  const [gpsLoading, setGpsLoading] = useState(false);

  const requestGPS = () => {
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation(prev => ({
          ...prev,
          latitude: parseFloat(position.coords.latitude.toFixed(6)),
          longitude: parseFloat(position.coords.longitude.toFixed(6)),
        }));
        setGpsLoading(false);
      },
      (error) => {
        console.error(error);
        setGpsLoading(false);
      }
    );
  };

  const handleNext = () => {
    if (step < 5) {
      setStep(step + 1);
    } else {
      handleFinish();
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  const handleFinish = async () => {
    clearError();
    await completeProfileFlow(
      {
        fullName: personal.fullName,
        email: personal.email,
        gender: personal.gender,
        dateOfBirth: personal.dateOfBirth,
        state: location.state,
        district: location.district,
        village: location.village,
        pincode: location.pincode,
        language: selectedLanguage,
      },
      farm
    );
    navigate('/app');
  };

  const stepsList = [
    { title: 'Personal', icon: User },
    { title: 'Farm', icon: Sprout },
    { title: 'Location', icon: MapPin },
    { title: 'Language', icon: Languages },
    { title: 'Finish', icon: CheckCircle },
  ];

  return (
    <div className="min-h-screen bg-brand-bg flex flex-col justify-between py-12 px-4 md:px-8 relative overflow-hidden">
      {/* Decorative premium glowing mesh nodes */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-brand-accent/5 rounded-full blur-3xl -translate-y-12 translate-x-12"></div>
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-brand-accent/5 rounded-full blur-3xl translate-y-12 -translate-x-12"></div>

      {/* Header with Step Indicator */}
      <div className="max-w-xl mx-auto w-full mb-8 z-10 text-center space-y-4">
        <div className="space-y-1.5">
          <h1 className="font-sans font-extrabold text-3xl text-white tracking-tight leading-none">
            Agronomic Profile Configuration
          </h1>
          <p className="text-white/70 text-sm font-medium">
            Customize FarmSaarthi AI algorithms to match your fields
          </p>
        </div>

        {/* Step Progress Bar - High Contrast Premium Look */}
        <div className="relative flex justify-between items-center px-2 pt-2">
          <div className="absolute left-6 right-6 top-[28px] h-0.5 bg-white/10 -z-10" />
          <div 
            className="absolute left-6 top-[28px] h-0.5 bg-brand-accent -z-10 transition-all duration-500 shadow-[0_0_8px_rgba(227,74,51,0.5)]" 
            style={{ width: `${((step - 1) / (stepsList.length - 1)) * 94}%` }}
          />
          {stepsList.map((s, idx) => {
            const currentIdx = idx + 1;
            const Icon = s.icon;
            const isActive = currentIdx <= step;
            return (
              <div key={idx} className="flex flex-col items-center gap-2">
                <div 
                  className={`w-11 h-11 rounded-full flex items-center justify-center transition-all duration-300 ${
                    isActive 
                      ? 'bg-black text-brand-bg scale-110 border-2 border-brand-accent' 
                      : 'bg-black text-white/70 border border-brand-ink/10'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <span className={`text-[10px] font-mono font-bold uppercase tracking-wider ${
                  isActive ? 'text-brand-accent font-extrabold' : 'text-white/70'
                }`}>
                  {s.title}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Steps Content inside animated GlassCard */}
      <div className="max-w-xl mx-auto w-full flex-1 flex items-center justify-center z-10 mb-8">
        <GlassCard className="w-full p-6 md:p-8 shadow-xl bg-black/80 border border-brand-ink/10 rounded-[32px]">
          {error && (
            <div className="mb-4 p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-600 text-xs font-bold flex items-center gap-2 animate-in fade-in zoom-in-95">
              <span>{error}</span>
            </div>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ x: 12, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -12, opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="space-y-6"
            >
              {/* STEP 1: PERSONAL DETAILS */}
              {step === 1 && (
                <div className="space-y-5">
                  <div className="space-y-1.5 pb-2 border-b border-brand-ink/5">
                    <h3 className="font-sans font-extrabold text-xl text-white">Farmer Information</h3>
                    <p className="text-xs text-white/70 font-medium">Verify account legal ownership</p>
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-[10px] text-white/70 font-mono font-bold uppercase tracking-wider block ml-1">Full Name</label>
                    <input 
                      type="text" 
                      value={personal.fullName}
                      onChange={(e) => setPersonal({...personal, fullName: e.target.value})}
                      placeholder="e.g. Ramesh Chandra"
                      className="w-full bg-brand-bg text-white border border-brand-ink/10 rounded-full py-3.5 px-5 outline-none focus:border-brand-accent focus:ring-4 focus:ring-brand-accent/5 font-semibold transition-all text-sm"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] text-white/70 font-mono font-bold uppercase tracking-wider block ml-1">Email Address (Optional)</label>
                    <input 
                      type="email" 
                      value={personal.email}
                      onChange={(e) => setPersonal({...personal, email: e.target.value})}
                      placeholder="ramesh@gmail.com"
                      className="w-full bg-brand-bg text-white border border-brand-ink/10 rounded-full py-3.5 px-5 outline-none focus:border-brand-accent focus:ring-4 focus:ring-brand-accent/5 font-semibold transition-all text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] text-white/70 font-mono font-bold uppercase tracking-wider block ml-1">Gender Identity</label>
                      <select 
                        value={personal.gender}
                        onChange={(e) => setPersonal({...personal, gender: e.target.value})}
                        className="w-full bg-brand-bg text-white border border-brand-ink/10 rounded-full py-3.5 px-5 outline-none focus:border-brand-accent font-bold transition-all text-sm"
                      >
                        <option value="">Select Gender</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] text-white/70 font-mono font-bold uppercase tracking-wider block ml-1">Date of Birth</label>
                      <input 
                        type="date" 
                        value={personal.dateOfBirth}
                        onChange={(e) => setPersonal({...personal, dateOfBirth: e.target.value})}
                        className="w-full bg-brand-bg text-white border border-brand-ink/10 rounded-full py-3.5 px-5 outline-none focus:border-brand-accent font-bold transition-all text-sm"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: FARM DETAILS */}
              {step === 2 && (
                <div className="space-y-5">
                  <div className="space-y-1.5 pb-2 border-b border-brand-ink/5">
                    <h3 className="font-sans font-extrabold text-xl text-white">Crop & Soil Matrix</h3>
                    <p className="text-xs text-white/70 font-medium">Define your plot layout diagnostics</p>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] text-white/70 font-mono font-bold uppercase tracking-wider block ml-1">Farm Name</label>
                      <input 
                        type="text" 
                        value={farm.farmName}
                        onChange={(e) => setFarm({...farm, farmName: e.target.value})}
                        className="w-full bg-brand-bg text-white border border-brand-ink/10 rounded-full py-3.5 px-5 outline-none focus:border-brand-accent font-semibold text-sm"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] text-white/70 font-mono font-bold uppercase tracking-wider block ml-1">Area (Acres)</label>
                      <input 
                        type="number" 
                        step="0.1"
                        value={farm.farmArea}
                        onChange={(e) => setFarm({...farm, farmArea: e.target.value})}
                        className="w-full bg-brand-bg text-white border border-brand-ink/10 rounded-full py-3.5 px-5 outline-none focus:border-brand-accent font-semibold text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] text-white/70 font-mono font-bold uppercase tracking-wider block ml-1">Soil Classification</label>
                      <select 
                        value={farm.soilType}
                        onChange={(e) => setFarm({...farm, soilType: e.target.value})}
                        className="w-full bg-brand-bg text-white border border-brand-ink/10 rounded-full py-3.5 px-5 outline-none focus:border-brand-accent font-bold text-sm"
                      >
                        <option value="Black Soil">Black Clayey Soil</option>
                        <option value="Red Soil">Red Sandy Soil</option>
                        <option value="Alluvial Soil">Alluvial Soil</option>
                        <option value="Sandy Loam">Sandy Loam</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] text-white/70 font-mono font-bold uppercase tracking-wider block ml-1">Active Harvest Crop</label>
                      <select 
                        value={farm.crop}
                        onChange={(e) => setFarm({...farm, crop: e.target.value})}
                        className="w-full bg-brand-bg text-white border border-brand-ink/10 rounded-full py-3.5 px-5 outline-none focus:border-brand-accent font-bold text-sm"
                      >
                        <option value="Tomato">Tomato</option>
                        <option value="Rice">Rice (Paddy)</option>
                        <option value="Wheat">Wheat</option>
                        <option value="Cotton">Cotton</option>
                        <option value="Sugarcane">Sugarcane</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] text-white/70 font-mono font-bold uppercase tracking-wider block ml-1">Irrigation Supply</label>
                      <select 
                        value={farm.waterSource}
                        onChange={(e) => setFarm({...farm, waterSource: e.target.value})}
                        className="w-full bg-brand-bg text-white border border-brand-ink/10 rounded-full py-3.5 px-5 outline-none focus:border-brand-accent font-bold text-sm"
                      >
                        <option value="Borewell">Borewell</option>
                        <option value="Canal">Canal Irrigation</option>
                        <option value="Rainfed">Rainfed (Only Rain)</option>
                        <option value="Open Well">Open Well</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] text-white/70 font-mono font-bold uppercase tracking-wider block ml-1">Hydraulic Mechanism</label>
                      <select 
                        value={farm.irrigationMethod}
                        onChange={(e) => setFarm({...farm, irrigationMethod: e.target.value})}
                        className="w-full bg-brand-bg text-white border border-brand-ink/10 rounded-full py-3.5 px-5 outline-none focus:border-brand-accent font-bold text-sm"
                      >
                        <option value="Drip Irrigation">Drip Irrigation</option>
                        <option value="Sprinkler">Sprinkler</option>
                        <option value="Flood Irrigation">Flood</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: LOCATION */}
              {step === 3 && (
                <div className="space-y-5">
                  <div className="space-y-1.5 pb-2 border-b border-brand-ink/5">
                    <h3 className="font-sans font-extrabold text-xl text-white">Spatial Coordinates</h3>
                    <p className="text-xs text-white/70 font-medium">Verify satellite positioning and state</p>
                  </div>
                  
                  <div className="flex gap-2">
                    <button 
                      type="button"
                      onClick={requestGPS}
                      disabled={gpsLoading}
                      className="flex-1 bg-brand-accent/5 hover:bg-brand-accent/10 text-brand-accent border border-brand-accent/10 rounded-full py-4 px-4 flex items-center justify-center gap-2 text-sm font-bold transition-all active:scale-98 cursor-pointer"
                    >
                      <Compass className={gpsLoading ? "animate-spin w-5 h-5" : "w-5 h-5"} />
                      {gpsLoading ? 'Acquiring GPS Fix...' : 'Query Device GPS coordinates'}
                    </button>
                  </div>

                  <div className="bg-brand-bg p-4 border border-brand-ink/5 rounded-[24px] flex flex-col gap-2">
                     <span className="text-[10px] font-bold text-white/70 font-mono tracking-wider uppercase">Active Coordinates telemetry</span>
                     <div className="flex justify-between font-mono text-xs">
                        <span>LATITUDE: <strong className="text-brand-accent font-extrabold">{location.latitude}</strong></span>
                        <span>LONGITUDE: <strong className="text-brand-accent font-extrabold">{location.longitude}</strong></span>
                     </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] text-white/70 font-mono font-bold uppercase tracking-wider block ml-1">State</label>
                      <input 
                        type="text" 
                        value={location.state}
                        onChange={(e) => setLocation({...location, state: e.target.value})}
                        className="w-full bg-brand-bg text-white border border-brand-ink/10 rounded-full py-3.5 px-5 outline-none focus:border-brand-accent font-semibold text-sm"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] text-white/70 font-mono font-bold uppercase tracking-wider block ml-1">District</label>
                      <input 
                        type="text" 
                        value={location.district}
                        onChange={(e) => setLocation({...location, district: e.target.value})}
                        className="w-full bg-brand-bg text-white border border-brand-ink/10 rounded-full py-3.5 px-5 outline-none focus:border-brand-accent font-semibold text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] text-white/70 font-mono font-bold uppercase tracking-wider block ml-1">Village</label>
                      <input 
                        type="text" 
                        value={location.village}
                        onChange={(e) => setLocation({...location, village: e.target.value})}
                        className="w-full bg-brand-bg text-white border border-brand-ink/10 rounded-full py-3.5 px-5 outline-none focus:border-brand-accent font-semibold text-sm"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] text-white/70 font-mono font-bold uppercase tracking-wider block ml-1">Postal Pincode</label>
                      <input 
                        type="text" 
                        value={location.pincode}
                        onChange={(e) => setLocation({...location, pincode: e.target.value})}
                        className="w-full bg-brand-bg text-white border border-brand-ink/10 rounded-full py-3.5 px-5 outline-none focus:border-brand-accent font-semibold text-sm"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 4: LANGUAGE */}
              {step === 4 && (
                <div className="space-y-5">
                  <div className="space-y-1.5 pb-2 border-b border-brand-ink/5">
                    <h3 className="font-sans font-extrabold text-xl text-white">Localization Dialect</h3>
                    <p className="text-xs text-white/70 font-medium">Preferred language for translations and voice AI advisories</p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 max-h-64 overflow-y-auto pr-1">
                    {SUPPORTED_LANGUAGES.map((lang) => (
                      <button
                        key={lang.code}
                        type="button"
                        onClick={() => setSelectedLanguage(lang.code)}
                        className={`p-4 rounded-[24px] border text-left transition-all duration-300 flex flex-col justify-between h-22 cursor-pointer ${
                          selectedLanguage === lang.code
                            ? 'bg-brand-accent/5 border-brand-accent text-white ring-2 ring-brand-accent/5'
                            : 'bg-black border-brand-ink/10 text-white/70 hover:border-brand-accent/30'
                        }`}
                      >
                        <span className="font-bold text-sm">{lang.nativeName}</span>
                        <span className="text-[10px] font-mono tracking-widest text-white/70 uppercase font-semibold">{lang.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* STEP 5: FINISH */}
              {step === 5 && (
                <div className="text-center py-6 space-y-4">
                  <div className="w-16 h-16 bg-black text-brand-accent rounded-full flex items-center justify-center mx-auto mb-2 shadow-lg">
                    <CheckCircle className="w-9 h-9" />
                  </div>
                  <h3 className="font-sans font-black text-2xl text-white">All Set, {personal.fullName || 'Farmer'}!</h3>
                  <p className="text-sm text-white/70 max-w-sm mx-auto leading-relaxed">
                    Your profile and plot coordinates are securely configured. FarmSaarthi AI satellite analysis and real-time Advisory recommendations are active.
                  </p>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Navigation Controls */}
          <div className="flex gap-4 mt-8 pt-6 border-t border-brand-ink/5">
            {step > 1 && (
              <button
                type="button"
                onClick={handleBack}
                className="py-4 px-6 rounded-full font-bold border border-brand-ink/10 text-white/70 hover:bg-white/5 transition-all flex items-center justify-center gap-2 active:scale-98 cursor-pointer text-sm"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
            )}

            <PrimaryButton 
              onClick={handleNext} 
              isLoading={isLoading}
              className="flex-1 text-sm py-4 rounded-full"
            >
              <span>{step === 5 ? 'Launch FarmSaarthi' : 'Continue'}</span>
              {step < 5 && <ArrowRight className="w-4 h-4 ml-1.5" />}
            </PrimaryButton>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
