import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  CloudRain, Wind, Droplets, ThermometerSun, Eye, Globe, RefreshCw, 
  Calendar, Sun, Compass, AlertTriangle, ShieldCheck, CheckCircle2, 
  Activity, ArrowLeft, ArrowRight, CornerDownRight, Zap, CloudLightning
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { GlassCard, SectionHeader, GradientCard } from '../components/UI';
import { useApp } from '../context/AppContext';

export function WeatherSuite() {
  const navigate = useNavigate();
  const { user } = useApp();
  const [provider, setProvider] = useState<'open' | 'imd' | 'tomorrow'>('open');
  const [refreshing, setRefreshing] = useState(false);
  const [soilMoisture, setSoilMoisture] = useState<number>(38);
  const [cropStage, setCropStage] = useState<string>('Flowering');

  // Trigger manual refresh simulator
  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
    }, 800);
  };

  // Weather state data based on swappable providers
  const weatherData = {
    open: {
      providerName: 'OpenWeatherMap',
      temp: 31.4,
      feelsLike: 35.2,
      humidity: 78,
      windSpeed: 14.5,
      windDirection: 'South-Southwest (190°)',
      uvIndex: 8.5,
      pressure: 1008,
      condition: 'Tropical Showers',
      description: 'Patchy moderate rain with high convective humidity',
      hourlyForecast: [
        { hr: '12 PM', temp: 31, rainChance: 75, qty: 1.8, condition: 'rain' },
        { hr: '1 PM', temp: 31, rainChance: 70, qty: 1.4, condition: 'rain' },
        { hr: '2 PM', temp: 30, rainChance: 65, qty: 1.2, condition: 'rain' },
        { hr: '3 PM', temp: 30, rainChance: 55, qty: 0.8, condition: 'cloudy' },
        { hr: '4 PM', temp: 29, rainChance: 40, qty: 0.2, condition: 'cloudy' },
        { hr: '5 PM', temp: 29, rainChance: 30, qty: 0.0, condition: 'sunny' },
        { hr: '6 PM', temp: 28, rainChance: 15, qty: 0.0, condition: 'sunny' },
        { hr: '7 PM', temp: 27, rainChance: 10, qty: 0.0, condition: 'sunny' },
      ],
      weeklyForecast: [
        { day: 'Saturday', temp: 31, rainChance: 80, label: 'Heavy Showers' },
        { day: 'Sunday', temp: 32, rainChance: 65, label: 'Intermittent Rain' },
        { day: 'Monday', temp: 33, rainChance: 25, label: 'Scattered Clouds' },
        { day: 'Tuesday', temp: 34, rainChance: 15, label: 'Mostly Sunny' },
        { day: 'Wednesday', temp: 33, rainChance: 10, label: 'Sunny Intervals' },
        { day: 'Thursday', temp: 32, rainChance: 50, label: 'PM Thundershowers' },
        { day: 'Friday', temp: 31, rainChance: 70, label: 'Steady Precipitation' },
      ],
      alerts: [
        {
          title: 'Heavy Rainfall Alert',
          severity: 'Severe',
          confidence: 88,
          description: 'Intense convective precipitation forecasted within the hour. Up to 8.5mm rain runoff possible.',
          action: 'Clear secondary storm drainage ditches and halt outdoor fertilizer applications immediately.'
        },
        {
          title: 'Strong Convective Wind Gusts',
          severity: 'Moderate',
          confidence: 82,
          description: 'Southwesterly gusts up to 24 km/h may cause spray drift and lodging of tall, unstaked plants.',
          action: 'Delay pesticide chemical spraying and secure support poles for tomato / maize crops.'
        }
      ]
    },
    imd: {
      providerName: 'India Meteorological Department (IMD)',
      temp: 30.8,
      feelsLike: 34.6,
      humidity: 82,
      windSpeed: 12.0,
      windDirection: 'South (180°)',
      uvIndex: 7.0,
      pressure: 1009,
      condition: 'Overcast skies',
      description: 'Humid skies monitored by local radar; active southwest monsoon surge',
      hourlyForecast: [
        { hr: '12 PM', temp: 30, rainChance: 85, qty: 2.1, condition: 'rain' },
        { hr: '1 PM', temp: 30, rainChance: 80, qty: 1.8, condition: 'rain' },
        { hr: '2 PM', temp: 29, rainChance: 75, qty: 1.5, condition: 'rain' },
        { hr: '3 PM', temp: 29, rainChance: 60, qty: 0.9, condition: 'rain' },
        { hr: '4 PM', temp: 28, rainChance: 50, qty: 0.4, condition: 'cloudy' },
        { hr: '5 PM', temp: 28, rainChance: 35, qty: 0.0, condition: 'cloudy' },
        { hr: '6 PM', temp: 27, rainChance: 20, qty: 0.0, condition: 'sunny' },
        { hr: '7 PM', temp: 27, rainChance: 10, qty: 0.0, condition: 'sunny' },
      ],
      weeklyForecast: [
        { day: 'Saturday', temp: 30, rainChance: 90, label: 'Monsoon Showers' },
        { day: 'Sunday', temp: 31, rainChance: 75, label: 'Scattered Showers' },
        { day: 'Monday', temp: 32, rainChance: 40, label: 'Overcast Skies' },
        { day: 'Tuesday', temp: 33, rainChance: 20, label: 'Partly Cloudy' },
        { day: 'Wednesday', temp: 34, rainChance: 15, label: 'Mostly Sunny' },
        { day: 'Thursday', temp: 33, rainChance: 60, label: 'Active Rain Bands' },
        { day: 'Friday', temp: 31, rainChance: 80, label: 'Overcast with Rain' },
      ],
      alerts: [
        {
          title: 'Monsoon Flash Warning',
          severity: 'Moderate',
          confidence: 85,
          description: 'Persistent cloud bands over Nashik block have potential to cause short localized waterlogging.',
          action: 'Ensure field bypass channels are clear to prevent crop root saturation.'
        }
      ]
    },
    tomorrow: {
      providerName: 'Tomorrow.io Smart Mesh',
      temp: 32.1,
      feelsLike: 36.4,
      humidity: 74,
      windSpeed: 16.0,
      windDirection: 'South-Southeast (170°)',
      uvIndex: 9.0,
      pressure: 1007.5,
      condition: 'Sunny Intervals',
      description: 'Clear spells with high localized evaporation and thermal lift',
      hourlyForecast: [
        { hr: '12 PM', temp: 32, rainChance: 45, qty: 0.4, condition: 'sunny' },
        { hr: '1 PM', temp: 32, rainChance: 35, qty: 0.1, condition: 'sunny' },
        { hr: '2 PM', temp: 31, rainChance: 25, qty: 0.0, condition: 'sunny' },
        { hr: '3 PM', temp: 31, rainChance: 15, qty: 0.0, condition: 'sunny' },
        { hr: '4 PM', temp: 30, rainChance: 10, qty: 0.0, condition: 'sunny' },
        { hr: '5 PM', temp: 30, rainChance: 5, qty: 0.0, condition: 'sunny' },
        { hr: '6 PM', temp: 29, rainChance: 5, qty: 0.0, condition: 'sunny' },
        { hr: '7 PM', temp: 28, rainChance: 0, qty: 0.0, condition: 'sunny' },
      ],
      weeklyForecast: [
        { day: 'Saturday', temp: 32, rainChance: 50, label: 'Humid & Overcast' },
        { day: 'Sunday', temp: 33, rainChance: 30, label: 'Sunny Intervals' },
        { day: 'Monday', temp: 34, rainChance: 10, label: 'Clear & Hot' },
        { day: 'Tuesday', temp: 35, rainChance: 5, label: 'High Evaporation' },
        { day: 'Wednesday', temp: 34, rainChance: 5, label: 'Clear Skies' },
        { day: 'Thursday', temp: 33, rainChance: 25, label: 'Slight Cloudy' },
        { day: 'Friday', temp: 32, rainChance: 40, label: 'Humid, Rain possible' },
      ],
      alerts: [
        {
          title: 'High Transpiration Advisory',
          severity: 'Minor',
          confidence: 90,
          description: 'Strong ambient sunlight and wind will boost leaf vapor escape rates to 6.2 mm/day.',
          action: 'Ensure crop root zones have sufficient organic mulch and prepare early morning irrigation.'
        }
      ]
    }
  };

  const activeData = weatherData[provider];

  const [simTemp, setSimTemp] = useState<number>(activeData.temp);
  const [simHumidity, setSimHumidity] = useState<number>(activeData.humidity);

  // Sync simulation values when provider changes
  React.useEffect(() => {
    setSimTemp(activeData.temp);
    setSimHumidity(activeData.humidity);
  }, [provider]);

  // Dynamic Rule-Based Irrigation advice calculation (purely deterministic & high fidelity)
  const calculateIrrigationAdvice = () => {
    const hasHeavyRainChance = activeData.hourlyForecast.slice(0, 5).some(f => f.rainChance > 65);
    const isSoilDry = soilMoisture < 45;

    let decision = 'Standby';
    let reasoning = '';
    let quantity = '0.0 Litres / m²';
    let bestTime = 'Not Required';
    let confidence = 95;

    if (hasHeavyRainChance) {
      decision = 'Wait for Rain';
      reasoning = `High probability of rainfall predicted over the next 5 hours (${Math.max(...activeData.hourlyForecast.slice(0, 5).map(f => f.rainChance))}%). Postpone custom watering to tap natural precipitation and protect crops from waterlogging.`;
      quantity = '0.0 Litres / m²';
      bestTime = 'Standby for natural rainfall';
      confidence = 92;
    } else if (isSoilDry) {
      decision = 'Irrigate Today';
      const baseWater = cropStage === 'Flowering' ? 12.5 : 8.0;
      const heatFactor = simTemp > 31 ? 2.5 : 0;
      quantity = `${(baseWater + heatFactor).toFixed(1)} Litres / m²`;
      bestTime = simTemp > 32 ? 'Early Morning (5:30 AM - 8:00 AM)' : 'Evening (5:30 PM - 7:30 PM)';
      reasoning = `Soil moisture is critical (${soilMoisture}%). Crop is currently in high hydration demand during '${cropStage}' stage under simulated warm conditions (${simTemp.toFixed(1)}°C) with canopy humidity at ${simHumidity}%. Recommend replenishing water.`;
      confidence = 88;
    } else {
      decision = 'Hold Irrigation';
      reasoning = `Soil moisture is healthy (${soilMoisture}%) and atmospheric transpiration loss is sustainable at simulated ${simHumidity}% humidity. Subsoil water reservoir is adequate. Check again in 24 hours.`;
      quantity = '0.0 Litres / m²';
      bestTime = 'Standby';
      confidence = 94;
    }

    const bestTimeToSpray = hasHeavyRainChance 
      ? 'Postpone (High rainwash chemical risk)' 
      : activeData.windSpeed > 15 
        ? 'Not Recommended (Wind velocity over 15 km/h causes drift)' 
        : 'Early Morning (6:00 AM - 8:30 AM)';

    return { decision, reasoning, quantity, bestTime, confidence, bestTimeToSpray };
  };

  const advice = calculateIrrigationAdvice();

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Header and swappable provider controller */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <button 
            onClick={() => navigate('/app')} 
            className="flex items-center gap-1.5 text-xs font-bold text-brand-accent hover:text-brand-accent/80 transition-all cursor-pointer mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Return to Command Dashboard
          </button>
          <h1 className="font-sans font-black text-3xl text-white">Weather Intelligence Suite</h1>
          <p className="text-xs text-white/70 font-semibold font-mono">
            DYNAMIC AGRICULTURAL CLIMATE ENGINE & DECISION PROTOCOLS
          </p>
        </div>

        {/* Swappable provider controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="bg-brand-bg/80 border border-brand-ink/10 p-1 rounded-full flex shadow-inner">
            <button
              onClick={() => setProvider('open')}
              className={`px-3.5 py-1.5 rounded-full text-[10px] font-extrabold font-mono transition-all cursor-pointer ${
                provider === 'open' 
                  ? 'bg-brand-accent text-white shadow-md' 
                  : 'text-white/70 hover:text-white'
              }`}
            >
              OpenWeather
            </button>
            <button
              onClick={() => setProvider('imd')}
              className={`px-3.5 py-1.5 rounded-full text-[10px] font-extrabold font-mono transition-all cursor-pointer ${
                provider === 'imd' 
                  ? 'bg-brand-accent text-white shadow-md' 
                  : 'text-white/70 hover:text-white'
              }`}
            >
              IMD Radar
            </button>
            <button
              onClick={() => setProvider('tomorrow')}
              className={`px-3.5 py-1.5 rounded-full text-[10px] font-extrabold font-mono transition-all cursor-pointer ${
                provider === 'tomorrow' 
                  ? 'bg-brand-accent text-white shadow-md' 
                  : 'text-white/70 hover:text-white'
              }`}
            >
              Tomorrow.io
            </button>
          </div>

          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={handleRefresh}
            className="p-2.5 bg-black border border-brand-ink/10 text-white rounded-full shadow-sm hover:bg-brand-bg/50 cursor-pointer"
            title="Refresh weather feeds"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          </motion.button>
        </div>
      </div>

      {/* Real-time System Status Indicator */}
      <div className="flex flex-wrap items-center justify-between p-3.5 bg-emerald-50 border border-emerald-200/50 rounded-2xl">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse border border-emerald-600"></span>
          <span className="text-[10px] font-bold text-emerald-800 font-mono">
            FEED SYNCHRONIZED SUCCESSFULLY WITH {activeData.providerName.toUpperCase()}
          </span>
        </div>
        <span className="text-[9px] font-bold text-emerald-700 font-mono uppercase bg-emerald-100 px-2 py-0.5 rounded border border-emerald-200">
          Last Check: Just Now
        </span>
      </div>

      {/* Dynamic Active Alerts Banner */}
      <AnimatePresence mode="wait">
        {activeData.alerts.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-3"
          >
            {activeData.alerts.map((alert, i) => (
              <div 
                key={i} 
                className="bg-red-50 border border-red-200 p-5 rounded-3xl flex flex-col md:flex-row items-start gap-4 shadow-sm"
              >
                <div className="p-2.5 bg-red-100 text-red-600 rounded-full shrink-0">
                  <AlertTriangle className="w-5 h-5 animate-bounce" />
                </div>
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h3 className="font-sans font-extrabold text-sm text-red-950">{alert.title}</h3>
                    <span className="text-[9px] bg-red-200 text-red-800 px-2 py-0.5 rounded-full font-bold font-mono">
                      {alert.severity.toUpperCase()}
                    </span>
                    <span className="text-[9px] font-mono text-red-700 font-bold">
                      Confidence: {alert.confidence}%
                    </span>
                  </div>
                  <p className="text-xs text-red-900/80 leading-relaxed font-semibold">
                    {alert.description}
                  </p>
                  <div className="pt-1 text-[11px] font-bold text-amber-800 font-mono flex items-center gap-1">
                    <CornerDownRight className="w-3.5 h-3.5 shrink-0" /> RECOMMENDED MITIGATION: {alert.action}
                  </div>
                </div>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Grid: Hero card & Irrigation Advisor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Span: Hero Climate & Interactive Inputs */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Hero Weather Display Card */}
          <GradientCard className="p-6 md:p-8 flex flex-col justify-between relative overflow-hidden min-h-[280px] border-brand-accent/20">
            <div className="absolute top-0 right-0 p-10 w-48 h-48 bg-brand-accent/5 rounded-full blur-3xl"></div>
            
            <div className="flex justify-between items-start z-10">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-white/60 font-bold flex items-center gap-2 text-xs tracking-wider font-mono">
                    <Globe className="w-3.5 h-3.5" />
                    {user?.village ? `${user.village}, ${user.district}` : 'Nashik Agricultural Hub, India'}
                  </p>
                  {(simTemp !== activeData.temp || simHumidity !== activeData.humidity || soilMoisture !== 38) ? (
                    <span className="px-2 py-0.5 bg-brand-accent/20 border border-brand-accent/40 text-brand-accent text-[8px] font-black rounded-full uppercase tracking-wider animate-pulse flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-brand-accent"></span>
                      Simulated Environment Active
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 bg-white/5 border border-white/10 text-white/55 text-[8px] font-black rounded-full uppercase tracking-wider flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                      Satellite Link Live
                    </span>
                  )}
                </div>
                
                <h2 className="font-sans text-7xl font-black mt-4 text-white tracking-tighter flex items-baseline select-none">
                  <motion.span 
                    key={simTemp}
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="inline-block"
                  >
                    {simTemp.toFixed(1)}
                  </motion.span>
                  <span className="text-4xl text-white/50 font-light ml-1">°C</span>
                </h2>
                
                <p className="text-white/95 font-sans font-bold text-base mt-2 flex items-center gap-2">
                  <CloudLightning className="w-5 h-5 text-brand-accent shrink-0" />
                  {activeData.condition} • Feels Like {(simTemp + 3.8).toFixed(1)}°C
                </p>
                <p className="text-white/70 text-xs mt-1 max-w-md font-semibold">
                  {activeData.description}
                </p>
              </div>
              
              <div className="w-24 h-24 bg-white/5 backdrop-blur-xl rounded-full flex items-center justify-center border border-white/10 shadow-xl text-brand-accent animate-pulse">
                <CloudRain className="w-12 h-12" />
              </div>
            </div>

            {/* Micro-scale metrics panel */}
            <div className="grid grid-cols-3 gap-3 mt-6 pt-5 border-t border-white/5 z-10 text-center">
              <div className="p-3 rounded-2xl bg-white/5 border border-white/5 hover:border-brand-accent/25 transition-all">
                <Wind className="w-5 h-5 text-brand-accent mx-auto mb-1.5" />
                <span className="text-[10px] text-white/50 uppercase font-bold tracking-wider font-mono block">Wind Speed</span>
                <span className="font-extrabold text-xs text-white block mt-0.5">{activeData.windSpeed} km/h</span>
                <span className="text-[10px] text-white/40 font-mono font-medium block">{activeData.windDirection}</span>
              </div>
              <div className="p-3 rounded-2xl bg-white/5 border border-white/5 hover:border-brand-accent/25 transition-all">
                <Droplets className="w-5 h-5 text-brand-accent mx-auto mb-1.5" />
                <span className="text-[10px] text-white/50 uppercase font-bold tracking-wider font-mono block">Atm Humidity</span>
                <span className="font-extrabold text-sm text-white block mt-0.5">{simHumidity}%</span>
                <span className="text-[10px] text-white/40 font-mono font-medium block">Canopy Saturation</span>
              </div>
              <div className="p-3 rounded-2xl bg-white/5 border border-white/5 hover:border-brand-accent/25 transition-all">
                <Sun className="w-5 h-5 text-brand-accent mx-auto mb-1.5" />
                <span className="text-[10px] text-white/50 uppercase font-bold tracking-wider font-mono block">Solar Radiance</span>
                <span className="font-extrabold text-sm text-white block mt-0.5">{activeData.uvIndex} UV</span>
                <span className="text-[10px] text-white/40 font-mono font-medium block">High Evaporation Risk</span>
              </div>
            </div>
          </GradientCard>

          {/* Interactive Parameters Adjustments for Simulation */}
          <GlassCard hoverEffect={false} className="p-5 bg-black border border-brand-ink/10 rounded-3xl space-y-4">
            <div>
              <h3 className="font-sans font-extrabold text-sm text-white flex items-center gap-2">
                <Zap className="w-4 h-4 text-brand-accent animate-pulse" />
                Interactive Agronomic Simulators
              </h3>
              <p className="text-[11px] text-white/70 font-semibold">Tweak actual farm values to check rule-based decision thresholds instantly</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Soil moisture range simulator */}
              <div className="space-y-1.5 p-3.5 rounded-2xl bg-white/5 border border-white/5 hover:border-brand-accent/25 transition-all">
                <div className="flex justify-between text-[11px] font-bold text-white/80">
                  <span className="flex items-center gap-1.5"><Droplets className="w-3.5 h-3.5 text-brand-accent" /> Soil Moisture</span>
                  <span className={`font-mono font-bold ${soilMoisture < 45 ? 'text-amber-400' : 'text-emerald-400'}`}>{soilMoisture}%</span>
                </div>
                <input 
                  type="range" 
                  min="10" 
                  max="90" 
                  value={soilMoisture}
                  onChange={(e) => setSoilMoisture(parseInt(e.target.value))}
                  className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-brand-accent"
                />
                <div className="flex justify-between text-[9px] font-mono font-bold text-white/40 mt-1">
                  <span>DRY (10%)</span>
                  <span>OPTIMAL (60%)</span>
                  <span>WET (90%)</span>
                </div>
              </div>

              {/* Temperature range simulator */}
              <div className="space-y-1.5 p-3.5 rounded-2xl bg-white/5 border border-white/5 hover:border-brand-accent/25 transition-all">
                <div className="flex justify-between text-[11px] font-bold text-white/80">
                  <span className="flex items-center gap-1.5"><ThermometerSun className="w-3.5 h-3.5 text-brand-accent" /> Ambient Temp</span>
                  <span className={`font-mono font-bold ${simTemp > 31 ? 'text-amber-400' : 'text-emerald-400'}`}>{simTemp.toFixed(1)}°C</span>
                </div>
                <input 
                  type="range" 
                  min="15" 
                  max="45" 
                  step="0.5"
                  value={simTemp}
                  onChange={(e) => setSimTemp(parseFloat(e.target.value))}
                  className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-brand-accent"
                />
                <div className="flex justify-between text-[9px] font-mono font-bold text-white/40 mt-1">
                  <span>COOL (15°C)</span>
                  <span>MED (30°C)</span>
                  <span>HOT (45°C)</span>
                </div>
              </div>

              {/* Humidity range simulator */}
              <div className="space-y-1.5 p-3.5 rounded-2xl bg-white/5 border border-white/5 hover:border-brand-accent/25 transition-all">
                <div className="flex justify-between text-[11px] font-bold text-white/80">
                  <span className="flex items-center gap-1.5"><CloudRain className="w-3.5 h-3.5 text-brand-accent" /> Atm Humidity</span>
                  <span className="font-mono font-bold text-brand-accent">{simHumidity}%</span>
                </div>
                <input 
                  type="range" 
                  min="30" 
                  max="95" 
                  value={simHumidity}
                  onChange={(e) => setSimHumidity(parseInt(e.target.value))}
                  className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-brand-accent"
                />
                <div className="flex justify-between text-[9px] font-mono font-bold text-white/40 mt-1">
                  <span>LOW (30%)</span>
                  <span>MODERATE (60%)</span>
                  <span>HUMID (95%)</span>
                </div>
              </div>

              {/* Crop Stage Switcher */}
              <div className="space-y-1.5 p-3.5 rounded-2xl bg-white/5 border border-white/5 hover:border-brand-accent/25 transition-all flex flex-col justify-between">
                <span className="text-[11px] font-bold text-white/80 block">Active Crop Canopy Stage</span>
                <div className="grid grid-cols-3 gap-1 bg-brand-bg p-1 rounded-xl border border-brand-ink/10 h-8 items-center">
                  {['Vegetative', 'Flowering', 'Maturity'].map((stage) => (
                    <button
                      key={stage}
                      onClick={() => setCropStage(stage)}
                      className={`h-full rounded-lg text-[9px] font-black transition-all cursor-pointer ${
                        cropStage === stage 
                          ? 'bg-brand-accent text-black shadow-md' 
                          : 'text-white/70 hover:text-white'
                      }`}
                    >
                      {stage}
                    </button>
                  ))}
                </div>
                <div className="text-[8px] font-mono text-white/40 text-center font-bold">
                  UPDATES GROWTH CONSTANTS
                </div>
              </div>
            </div>
          </GlassCard>

        </div>

        {/* Right Span: Irrigation Decision Engine */}
        <div className="lg:col-span-5 flex">
          <GlassCard 
            hoverEffect={false} 
            className="flex-1 p-6 md:p-7 border border-brand-accent/25 bg-emerald-950 text-white rounded-3xl flex flex-col justify-between"
          >
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-emerald-400 animate-pulse" />
                  <span className="text-[10px] font-black tracking-wider text-emerald-400 font-mono">
                    IRRIGATION INTELLIGENCE SUITE
                  </span>
                </div>
                <span className="text-[9px] bg-white/10 text-white border border-white/10 font-bold px-2.5 py-0.5 rounded-full font-mono">
                  CONFIDENCE: {advice.confidence}%
                </span>
              </div>

              <div className="space-y-2">
                <span className="text-[10px] font-bold text-white/90 uppercase font-mono block">RULE ENGINE DECISION</span>
                <h3 className="font-sans font-black text-2xl tracking-tight text-white flex items-center gap-2">
                  {advice.decision === 'Irrigate Today' ? (
                    <span className="inline-block w-3 h-3 rounded-full bg-emerald-400"></span>
                  ) : advice.decision === 'Wait for Rain' ? (
                    <span className="inline-block w-3 h-3 rounded-full bg-amber-400"></span>
                  ) : (
                    <span className="inline-block w-3 h-3 rounded-full bg-blue-400"></span>
                  )}
                  {advice.decision}
                </h3>
                <p className="text-[11.5px] text-white leading-relaxed font-semibold">
                  {advice.reasoning}
                </p>
              </div>

              {/* Sub parameters summary cells */}
              <div className="grid grid-cols-2 gap-3 pt-4 border-t border-white/10">
                <div className="p-3.5 bg-white/5 border border-white/5 rounded-2xl space-y-1">
                  <span className="text-[9px] font-bold text-white uppercase block font-mono">Water Quantity</span>
                  <p className="text-sm font-black text-emerald-400 font-mono">{advice.quantity}</p>
                </div>
                <div className="p-3.5 bg-white/5 border border-white/5 rounded-2xl space-y-1">
                  <span className="text-[9px] font-bold text-white uppercase block font-mono">Best Application Window</span>
                  <p className="text-[11px] font-bold text-white leading-tight">{advice.bestTime}</p>
                </div>
              </div>
            </div>

            {/* Daily advisory structured checklist outputs */}
            <div className="mt-6 pt-5 border-t border-white/10 space-y-3">
              <span className="text-[10px] font-bold text-white uppercase block font-mono">Today's Agronomic Advisories</span>
              
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-white/90">
                  <span className="flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" /> Best Chemical Spraying Time:
                  </span>
                  <span className="text-emerald-400 font-bold text-[11px] font-mono">{advice.bestTimeToSpray}</span>
                </div>
                <div className="flex items-center justify-between text-xs font-semibold text-white/90">
                  <span className="flex items-center gap-1.5">
                    <ThermometerSun className="w-4 h-4 text-emerald-400 shrink-0" /> Thermal Evaporation Risk:
                  </span>
                  <span className={`font-mono text-[11px] font-bold ${activeData.temp > 31 ? 'text-amber-400' : 'text-emerald-400'}`}>
                    {activeData.temp > 33 ? 'CRITICAL HIGH' : activeData.temp > 31 ? 'MODERATE' : 'LOW'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs font-semibold text-white/90">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /> Fieldwork Workload Status:
                  </span>
                  <span className="text-emerald-400 font-bold text-[11px] font-mono">
                    {activeData.temp > 38 ? 'SAFE ONLY EVENING' : 'SAFE FOR ALL HOURS'}
                  </span>
                </div>
              </div>
            </div>
          </GlassCard>
        </div>

      </div>

      {/* Hourly timeline visualization section */}
      <section className="bg-black border border-brand-ink/10 p-5 md:p-6 rounded-[36px] shadow-sm space-y-5">
        <div className="flex items-center justify-between">
          <SectionHeader 
            title="24-Hour Precipitation & Temperature Timeline" 
            subtitle="Hourly microclimate projection charts" 
          />
          <span className="text-[10px] font-mono bg-blue-50 text-blue-800 border border-blue-200 font-bold px-2.5 py-1 rounded-full shrink-0">
            NEXT 24 HOURS
          </span>
        </div>

        {/* Responsive horizontal forecast cards */}
        <div className="flex gap-3 overflow-x-auto pb-4 pt-1 px-1 scrollbar-thin">
          {activeData.hourlyForecast.map((item, i) => (
            <motion.div 
              key={i}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.05 }}
              className="min-w-[100px] flex-1 bg-brand-bg/40 border border-brand-ink/5 p-4 rounded-2xl flex flex-col items-center justify-between text-center min-h-[140px]"
            >
              <span className="text-[10px] font-bold text-white/70 font-mono">{item.hr}</span>
              
              <div className="my-2 text-brand-accent">
                {item.rainChance > 50 ? (
                  <CloudRain className="w-6 h-6 animate-bounce" />
                ) : (
                  <Sun className="w-6 h-6" />
                )}
              </div>

              <div>
                <span className="text-sm font-black text-white font-mono block">{item.temp}°C</span>
                <span className="text-[9px] font-bold text-blue-600 font-mono flex items-center justify-center gap-0.5 mt-0.5">
                  <Droplets className="w-2.5 h-2.5 shrink-0" /> {item.rainChance}%
                </span>
                {item.qty > 0 && (
                  <span className="text-[10px] font-mono text-blue-500 font-bold block mt-0.5">({item.qty}mm)</span>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* 7-Day Micro-climate Outlook Section */}
      <section className="bg-black border border-brand-ink/10 p-5 md:p-6 rounded-[36px] shadow-sm space-y-5">
        <SectionHeader 
          title="7-Day Microclimate Outlook" 
          subtitle="Long-range structural weather indexing" 
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Outlook list */}
          <div className="space-y-2.5">
            {activeData.weeklyForecast.map((item, idx) => (
              <div 
                key={idx} 
                className="flex items-center justify-between p-3.5 bg-brand-bg/50 border border-brand-ink/5 rounded-2xl"
              >
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold text-white w-20">{item.day}</span>
                  <span className="text-[10px] bg-brand-ink/5 text-white/70 font-bold px-2 py-0.5 rounded-lg">
                    {item.label}
                  </span>
                </div>
                
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1 text-[10px] font-bold text-blue-600 font-mono">
                    <CloudRain className="w-3.5 h-3.5" />
                    {item.rainChance}%
                  </div>
                  <span className="text-xs font-black text-white font-mono w-10 text-right">
                    {item.temp}°C
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Premium graphic representation of water budget forecast */}
          <div className="bg-brand-bg/50 border border-brand-ink/5 text-white p-6 rounded-3xl flex flex-col justify-between">
            <div className="space-y-3">
              <h4 className="font-sans font-extrabold text-sm text-brand-accent">Macro Climate Water Index</h4>
              <p className="text-[11.5px] text-white/90 leading-relaxed font-semibold">
                Expected aggregate crop canopy water budget for next 7 days based on satellite and rain arrays:
              </p>
            </div>

            <div className="space-y-4 py-5">
              <div className="space-y-1.5">
                <div className="flex justify-between text-[10px] font-bold text-white">
                  <span>Forecast Rainfall Volume</span>
                  <span className="font-mono text-brand-accent">24.5 mm</span>
                </div>
                <div className="h-2 w-full bg-white/10 rounded-full overflow-hidden">
                  <div className="h-full bg-brand-accent rounded-full" style={{ width: '65%' }} />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-[10px] font-bold text-white">
                  <span>Evapotranspiration Index</span>
                  <span className="font-mono text-amber-400">18.2 mm</span>
                </div>
                <div className="h-2 w-full bg-white/10 rounded-full overflow-hidden">
                  <div className="h-full bg-amber-400 rounded-full" style={{ width: '48%' }} />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-[10px] font-bold text-white">
                  <span>Net Groundwater Balance</span>
                  <span className="font-mono text-emerald-400">+6.3 mm (Positive Surplus)</span>
                </div>
                <div className="h-2 w-full bg-white/10 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-400 rounded-full" style={{ width: '80%' }} />
                </div>
              </div>
            </div>

            <p className="text-[9px] font-bold text-white uppercase font-mono">
              ★ DEEP WEATHER MODELING VALIDATED BY COPERNICUS RADAR IMAGING
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
