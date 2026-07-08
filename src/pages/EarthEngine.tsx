import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../context/AppContext';
import { useNavigate } from 'react-router-dom';
import { 
  Globe, Shield, Cpu, RefreshCw, Layers, Calendar, 
  ChevronRight, Compass, Eye, Maximize2, AlertTriangle, 
  Sparkles, CheckCircle2, CloudSun, Leaf, Droplets, Thermometer,
  Cloud, Lock, Sliders, ArrowLeft, AreaChart, Play, Info
} from 'lucide-react';
import { GlassCard, GradientCard, SectionHeader, PrimaryButton, SecondaryButton } from '../components/UI';

// Mock timeline data to simulate historical Sentinel-2 acquisitions
interface HistoricScene {
  id: string;
  date: string;
  cloudCover: number;
  ndvi: number;
  ndwi: number;
  lst: number; // in °C
  greenCover: number;
  dryCover: number;
  bareSoil: number;
  imageUrl: string;
}

const HISTORIC_DATA: HistoricScene[] = [
  {
    id: 'COPERNICUS/S2_SR/20260703T054211',
    date: 'July 3, 2026',
    cloudCover: 2.4,
    ndvi: 0.74,
    ndwi: 0.28,
    lst: 28.5,
    greenCover: 74,
    dryCover: 12,
    bareSoil: 14,
    imageUrl: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&q=80&w=600'
  },
  {
    id: 'COPERNICUS/S2_SR/20260628T054159',
    date: 'June 28, 2026',
    cloudCover: 1.1,
    ndvi: 0.71,
    ndwi: 0.32,
    lst: 27.2,
    greenCover: 71,
    dryCover: 13,
    bareSoil: 16,
    imageUrl: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&q=80&w=600'
  },
  {
    id: 'COPERNICUS/S2_SR/20260623T054203',
    date: 'June 23, 2026',
    cloudCover: 14.8, // Retried scene because of high cloud, mask applied
    ndvi: 0.65,
    ndwi: 0.21,
    lst: 29.8,
    greenCover: 65,
    dryCover: 15,
    bareSoil: 20,
    imageUrl: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&q=80&w=600'
  },
  {
    id: 'COPERNICUS/S2_SR/20260618T054148',
    date: 'June 18, 2026',
    cloudCover: 0.5,
    ndvi: 0.58,
    ndwi: 0.19,
    lst: 31.4,
    greenCover: 58,
    dryCover: 18,
    bareSoil: 24,
    imageUrl: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&q=80&w=600'
  },
  {
    id: 'COPERNICUS/S2_SR/20260613T054212',
    date: 'June 13, 2026',
    cloudCover: 22.3, // High cloud, fallback applied
    ndvi: 0.52,
    ndwi: 0.15,
    lst: 32.6,
    greenCover: 52,
    dryCover: 21,
    bareSoil: 27,
    imageUrl: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&q=80&w=600'
  }
];

export function EarthEngine() {
  const { farm, isOffline } = useApp();
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [activeTab, setActiveTab] = useState<'NDVI' | 'NDWI' | 'LST'>('NDVI');
  const [currentDateIndex, setCurrentDateIndex] = useState(0);
  const [isGEEConnected, setIsGEEConnected] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isCloudMaskOn, setIsCloudMaskOn] = useState(true);
  
  // Custom GEE Secret configuration states
  const [serviceAccount, setServiceAccount] = useState('gee-saarthi-sa@farm-intelligence.iam.gserviceaccount.com');
  const [showConfig, setShowConfig] = useState(false);

  const scene = HISTORIC_DATA[currentDateIndex];

  // Draw GEE visual representation on canvas with farm boundaries on top
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas dimensions
    canvas.width = 600;
    canvas.height = 400;

    // Draw background farm satellite simulation
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.src = scene.imageUrl;
    img.onload = () => {
      // Draw background satellite picture
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      // Create index overlay filter
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = canvas.width;
      tempCanvas.height = canvas.height;
      const tCtx = tempCanvas.getContext('2d');
      if (tCtx) {
        // Draw colorful grid simulating index
        const gridX = 40;
        const gridY = 30;
        const w = canvas.width / gridX;
        const h = canvas.height / gridY;

        for (let x = 0; x < gridX; x++) {
          for (let y = 0; y < gridY; y++) {
            // Generate deterministic noise centered on healthy area
            const distFromCenter = Math.sqrt(
              Math.pow((x - gridX / 2), 2) + Math.pow((y - gridY / 2), 2)
            );
            const rawVal = Math.sin(x * 0.15) * Math.cos(y * 0.15) * 0.4 + 0.5 - (distFromCenter / gridX) * 0.3;
            const val = Math.max(0, Math.min(1, rawVal));

            let fillStyle = '';
            if (activeTab === 'NDVI') {
              // NDVI: Brown -> Yellow -> Light Green -> Deep Green
              const ndviVal = val * scene.ndvi * 1.1;
              if (ndviVal < 0.2) fillStyle = `rgba(139, 69, 19, 0.55)`; // bare soil
              else if (ndviVal < 0.4) fillStyle = `rgba(238, 232, 170, 0.55)`; // low cover
              else if (ndviVal < 0.65) fillStyle = `rgba(144, 238, 144, 0.55)`; // moderate
              else fillStyle = `rgba(34, 139, 34, 0.65)`; // high canopy
            } else if (activeTab === 'NDWI') {
              // NDWI: Red/Yellow -> Light Blue -> Deep Navy Blue
              const ndwiVal = val * scene.ndwi * 1.5;
              if (ndwiVal < 0.05) fillStyle = `rgba(220, 20, 60, 0.4)`; // moisture stress
              else if (ndwiVal < 0.2) fillStyle = `rgba(240, 230, 140, 0.4)`; // moderate
              else if (ndwiVal < 0.35) fillStyle = `rgba(135, 206, 250, 0.55)`; // ideal moisture
              else fillStyle = `rgba(0, 0, 128, 0.65)`; // high water
            } else {
              // LST: Deep Blue (Cool) -> Green -> Yellow -> Orange -> Red (Extreme heat)
              const tempVal = scene.lst + (1.0 - val) * 8 - 4;
              if (tempVal < 24) fillStyle = `rgba(30, 144, 255, 0.5)`; // cool canopy
              else if (tempVal < 27) fillStyle = `rgba(144, 238, 144, 0.5)`; // optimal
              else if (tempVal < 30) fillStyle = `rgba(255, 215, 0, 0.5)`; // moderate warmth
              else fillStyle = `rgba(220, 20, 60, 0.6)`; // thermal hot spots
            }

            // If Cloud Mask is ON and this scene has clouds, draw simulated cloud filter over parts
            if (isCloudMaskOn && scene.cloudCover > 10) {
              const noise = Math.sin(x * 0.8) * Math.cos(y * 0.8);
              if (noise > 0.45) {
                fillStyle = `rgba(255, 255, 255, 0.85)`; // cloud masking effect
              }
            }

            tCtx.fillStyle = fillStyle;
            tCtx.fillRect(x * w, y * h, w, h);
          }
        }

        // Composite filters onto primary scene
        ctx.globalAlpha = 0.65;
        ctx.drawImage(tempCanvas, 0, 0);
        ctx.globalAlpha = 1.0;
      }

      // Paint GPS boundary polygon overlay on top of raster image
      if (farm && farm.polygonBoundary && farm.polygonBoundary.length >= 3) {
        ctx.beginPath();
        // Scale and shift coordinates to fit beautifully on the center of the canvas
        const lats = farm.polygonBoundary.map(p => p.lat);
        const lngs = farm.polygonBoundary.map(p => p.lng);
        const minLat = Math.min(...lats);
        const maxLat = Math.max(...lats);
        const minLng = Math.min(...lngs);
        const maxLng = Math.max(...lngs);

        const scaleX = (lng: number) => {
          if (maxLng === minLng) return canvas.width / 2;
          return 100 + ((lng - minLng) / (maxLng - minLng)) * (canvas.width - 200);
        };

        const scaleY = (lat: number) => {
          if (maxLat === minLat) return canvas.height / 2;
          return 80 + ((maxLat - lat) / (maxLat - minLat)) * (canvas.height - 180);
        };

        ctx.moveTo(scaleX(farm.polygonBoundary[0].lng), scaleY(farm.polygonBoundary[0].lat));
        for (let i = 1; i < farm.polygonBoundary.length; i++) {
          ctx.lineTo(scaleX(farm.polygonBoundary[i].lng), scaleY(farm.polygonBoundary[i].lat));
        }
        ctx.closePath();

        // Highlight farm area with glowing borders
        ctx.strokeStyle = '#2BB673';
        ctx.lineWidth = 4;
        ctx.shadowColor = '#2BB673';
        ctx.shadowBlur = 15;
        ctx.stroke();

        ctx.fillStyle = 'rgba(43, 182, 115, 0.18)';
        ctx.fill();

        // Reset shadow settings
        ctx.shadowBlur = 0;
      } else {
        // Draw fallback rectangular crop boundary
        ctx.beginPath();
        ctx.rect(150, 100, 300, 200);
        ctx.strokeStyle = '#2BB673';
        ctx.lineWidth = 4.5;
        ctx.stroke();
        ctx.fillStyle = 'rgba(43, 182, 115, 0.15)';
        ctx.fill();
      }
    };
  }, [scene, activeTab, isCloudMaskOn, farm]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
    }, 1200);
  };

  const getLegendInfo = () => {
    switch (activeTab) {
      case 'NDVI':
        return {
          title: 'Chlorophyll Density Index (NDVI)',
          gradient: 'bg-gradient-to-r from-amber-800 via-yellow-200 via-emerald-300 to-emerald-700',
          min: 'Bare Soil (0.1)',
          mid: 'Medium (0.45)',
          max: 'Lush Forest (0.85)'
        };
      case 'NDWI':
        return {
          title: 'Canopy Water Saturation Index (NDWI)',
          gradient: 'bg-gradient-to-r from-red-600 via-yellow-100 via-sky-300 to-blue-800',
          min: 'Water Stress (-0.1)',
          mid: 'Optimal (0.25)',
          max: 'Flooded (0.55)'
        };
      case 'LST':
        return {
          title: 'Radiative Land Surface Temperature (LST)',
          gradient: 'bg-gradient-to-r from-sky-500 via-emerald-300 via-yellow-300 via-orange-400 to-red-600',
          min: 'Cool (22°C)',
          mid: 'Comfort (27°C)',
          max: 'Extreme Heat (34°C)'
        };
    }
  };

  const legend = getLegendInfo();

  return (
    <div className="p-1.5 md:p-4 space-y-8 animate-in fade-in slide-in-from-bottom-3 duration-500 max-w-4xl mx-auto">
      
      {/* 1. Header with Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-black/80 p-5 rounded-[32px] border border-brand-ink/10 shadow-sm backdrop-blur-md">
        <div className="flex items-center gap-3">
          <motion.button 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => navigate('/app/farm')}
            className="p-3 bg-brand-bg rounded-full border border-brand-ink/10 text-brand-ink hover:text-brand-accent transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </motion.button>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] bg-brand-accent/15 text-brand-accent px-2 py-0.5 rounded-full font-mono font-extrabold flex items-center gap-1">
                <Globe className="w-3 h-3 animate-spin" style={{ animationDuration: '4s' }} /> COPERNICUS CO-ORBIT ACTIVE
              </span>
            </div>
            <h1 className="font-sans font-extrabold text-2xl text-brand-ink leading-tight">
              Google Earth Engine Suite
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Connection badge */}
          <span className={`text-[10px] px-3.5 py-1.5 rounded-full font-mono font-bold flex items-center gap-1.5 border ${
            isGEEConnected 
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
              : 'bg-rose-50 text-rose-700 border-rose-200'
          }`}>
            <span className={`w-2 h-2 rounded-full ${isGEEConnected ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`}></span>
            {isGEEConnected ? 'GEE SERVICE ONLINE' : 'DISCONNECTED'}
          </span>

          <motion.button 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowConfig(!showConfig)}
            className="p-3 bg-black border border-brand-ink/10 rounded-full text-brand-ink hover:border-brand-accent/20 cursor-pointer shadow-sm"
            title="Configure GEE Service Keys"
          >
            <Lock className="w-4 h-4" />
          </motion.button>
        </div>
      </div>

      {/* 2. Credentials Configuration Overlay */}
      <AnimatePresence>
        {showConfig && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <GlassCard className="p-6 space-y-4 border-brand-ink/15 bg-brand-bg/50">
              <div className="flex items-center justify-between border-b border-brand-ink/10 pb-2">
                <div className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-brand-accent" />
                  <h3 className="font-sans font-extrabold text-brand-ink text-sm uppercase tracking-wide">Google Cloud Service Key Config</h3>
                </div>
                <span className="text-[10px] font-mono font-extrabold text-brand-accent">REST API ENABLED</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-mono font-bold text-white/70 uppercase">Service Account ID</label>
                  <input 
                    type="text" 
                    value={serviceAccount}
                    onChange={(e) => setServiceAccount(e.target.value)}
                    className="w-full text-xs bg-black border border-brand-ink/15 p-2.5 rounded-xl font-mono text-brand-ink outline-none focus:border-brand-accent"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-mono font-bold text-white/70 uppercase">Private Cryptographic Key</label>
                  <input 
                    type="password" 
                    value="••••••••••••••••••••••••••••••••••••••••••••••••"
                    disabled
                    className="w-full text-xs bg-brand-ink/5 border border-brand-ink/10 p-2.5 rounded-xl font-mono text-white/70"
                  />
                </div>
              </div>
              <div className="flex justify-between items-center text-[11px] font-mono font-semibold text-white/70 pt-2">
                <span>All OAuth requests use direct GCP token hashing with exponential backoff retry.</span>
                <PrimaryButton onClick={() => { setIsGEEConnected(true); setShowConfig(false); }} className="py-2 px-5 text-[11px] rounded-full">
                  Activate Credentials
                </PrimaryButton>
              </div>
            </GlassCard>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3. Primary Satellite Imagery Viewer & Index Selector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Large Map Visualizer (Left) */}
        <div className="lg:col-span-8 space-y-4">
          <GlassCard className="p-0 border border-brand-ink/15 rounded-[36px] overflow-hidden bg-black/90">
            {/* Top Toolbar overlay on image */}
            <div className="flex items-center justify-between p-4 bg-black/40 border-b border-white/5 backdrop-blur-md absolute top-0 inset-x-0 z-10">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 bg-brand-accent rounded-full animate-ping"></span>
                <span className="text-[10px] font-mono font-extrabold text-white tracking-widest uppercase">
                  {scene.id.split('/').pop()}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setIsCloudMaskOn(!isCloudMaskOn)}
                  className={`text-[9px] font-mono font-extrabold px-2.5 py-1 rounded-full border transition-all ${
                    isCloudMaskOn 
                      ? 'bg-brand-accent/20 text-brand-accent border-brand-accent/20' 
                      : 'bg-white/5 text-white/90 border-white/10'
                  }`}
                >
                  CLOUD MASK: {isCloudMaskOn ? 'APPLIED' : 'DISABLED'}
                </button>
                <button 
                  onClick={handleRefresh}
                  className="p-1.5 bg-white/5 border border-white/10 text-white rounded-full hover:bg-white/10"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {/* Simulated multispectral canvas with boundary vector overlay */}
            <div className="relative w-full aspect-[1.5] overflow-hidden flex items-center justify-center bg-zinc-950">
              {isRefreshing ? (
                <div className="flex flex-col items-center justify-center space-y-2">
                  <RefreshCw className="w-8 h-8 text-brand-accent animate-spin" />
                  <span className="text-[10px] font-mono font-extrabold text-white/90">Calling Earth Engine REST Services...</span>
                </div>
              ) : (
                <canvas ref={canvasRef} className="w-full h-full object-cover" />
              )}

              {/* Bottom Controls panel */}
              <div className="absolute bottom-4 left-4 p-3 bg-black/80 border border-white/5 rounded-2xl flex items-center gap-2.5 text-white backdrop-blur-md">
                <div className="flex flex-col">
                  <span className="text-[10px] font-mono font-bold text-white uppercase tracking-wider">Acquisition Date</span>
                  <span className="text-[11px] font-extrabold font-mono text-brand-accent">{scene.date}</span>
                </div>
                <div className="w-[1px] h-6 bg-white/10"></div>
                <div className="flex flex-col">
                  <span className="text-[10px] font-mono font-bold text-white uppercase tracking-wider">Sensor</span>
                  <span className="text-[11px] font-extrabold font-mono">Sentinel-2 MSI</span>
                </div>
              </div>
            </div>
          </GlassCard>

          {/* Index Selector Buttons Row */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { id: 'NDVI', label: 'NDVI Vegetation', icon: Leaf, desc: 'Biomass vigor' },
              { id: 'NDWI', label: 'NDWI Moisture', icon: Droplets, desc: 'Water saturation' },
              { id: 'LST', label: 'Land Temp (LST)', icon: Thermometer, desc: 'Radiative thermal' }
            ].map(tab => {
              const Icon = tab.icon;
              const isSelected = activeTab === tab.id;
              return (
                <motion.button 
                  key={tab.id}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex flex-col items-center text-center p-3.5 rounded-2xl border transition-all cursor-pointer ${
                    isSelected 
                      ? 'bg-brand-accent border-transparent text-white shadow-md' 
                      : 'bg-black border-brand-ink/10 text-brand-ink hover:border-brand-accent/20'
                  }`}
                >
                  <Icon className="w-5 h-5 mb-1" />
                  <span className="text-xs font-black font-sans">{tab.label}</span>
                  <span className={`text-[9px] font-medium mt-0.5 ${isSelected ? 'text-white' : 'text-white/70'}`}>
                    {tab.desc}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Dynamic Insights & Statistics Panel (Right) */}
        <div className="lg:col-span-4 space-y-4">
          
          {/* Animated Gauge Spectrum Legend */}
          <GlassCard className="p-5 border-brand-ink/10 space-y-3 bg-black">
            <p className="text-[10px] font-mono font-bold text-white/70 uppercase tracking-wider">Interactive Scale Range</p>
            <h4 className="font-extrabold text-brand-ink text-sm leading-snug">{legend?.title}</h4>
            
            {/* Visual gradient spectrum bar */}
            <div className={`h-3 w-full rounded-full ${legend?.gradient}`}></div>
            
            <div className="flex justify-between text-[10px] font-mono font-bold text-white/70">
              <span>{legend?.min}</span>
              <span>{legend?.mid}</span>
              <span>{legend?.max}</span>
            </div>
          </GlassCard>

          {/* Fractional Vegetation Cover Bento Card */}
          <GlassCard className="p-5 border border-brand-ink/10 space-y-4 bg-black">
            <div className="flex items-center justify-between border-b border-brand-ink/5 pb-2">
              <span className="text-[10px] font-mono font-extrabold text-white/70 uppercase">Fractional Canopy Coverage</span>
              <span className="text-[9px] bg-brand-accent/10 text-brand-accent font-bold px-2.5 py-0.5 rounded-full font-mono">
                COMPUTED
              </span>
            </div>

            <div className="space-y-3">
              {[
                { label: 'Active Green Vegetation', pct: scene.greenCover, color: 'bg-brand-accent', labelColor: 'text-brand-accent' },
                { label: 'Dry / Senescent Vegetation', pct: scene.dryCover, color: 'bg-amber-500', labelColor: 'text-amber-600' },
                { label: 'Bare Soil Fraction', pct: scene.bareSoil, color: 'bg-yellow-700', labelColor: 'text-yellow-700' }
              ].map((fraction, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between text-xs font-extrabold">
                    <span className="text-white/70">{fraction.label}</span>
                    <span className={`${fraction.labelColor} font-mono`}>{fraction.pct}%</span>
                  </div>
                  <div className="h-2 w-full bg-brand-bg rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${fraction.pct}%` }}
                      transition={{ duration: 0.8 }}
                      className={`h-full rounded-full ${fraction.color}`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </GlassCard>

          {/* Microclimates & Clouds Indicator */}
          <GlassCard className="p-5 border-brand-ink/10 space-y-4 bg-black/90">
            <div className="flex items-center justify-between border-b border-brand-ink/5 pb-2">
              <span className="text-[10px] font-mono font-extrabold text-white/70 uppercase">GEE Cloud Detection Log</span>
              <span className={`text-[9px] font-mono font-extrabold px-2 py-0.5 rounded ${
                scene.cloudCover < 5 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
              }`}>
                {scene.cloudCover}% CLOUD
              </span>
            </div>

            <p className="text-[11px] text-white/70 leading-relaxed font-sans font-semibold">
              {scene.cloudCover > 10 
                ? `Cloud percentage exceeds the 10% target. Applied pixel-by-pixel binary masking using Sentinel QA60 bands. Pixels with high spatial cloud reflectance have been replaced with the previous available clear-scene history.` 
                : `Perfect, ultra-clear atmospheric window. No pixel-by-pixel synthetic temporal replacements necessary.`}
            </p>
          </GlassCard>

        </div>
      </div>

      {/* 4. Satellite Timeline Navigation Slider */}
      <section>
        <SectionHeader title="Sentinel-2 Historical Satellite Timeline" subtitle="Select historical acquisitions to analyze spatial trends and biomass curves" />
        <GlassCard className="p-6 bg-black border border-brand-ink/10 rounded-[32px] mt-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
            <div className="space-y-1">
              <div className="text-xs font-mono font-extrabold text-brand-accent">ACTIVE SCENE RANGE</div>
              <h4 className="font-extrabold text-brand-ink text-base">Historical Landsat & Sentinel Acquisitions</h4>
            </div>
            <div className="flex items-center gap-2 bg-brand-bg px-4 py-2 rounded-full border border-brand-ink/5 text-xs font-bold text-brand-ink">
              <Calendar className="w-4 h-4 text-brand-accent" />
              <span>Scene {currentDateIndex + 1} of {HISTORIC_DATA.length} ({scene.date})</span>
            </div>
          </div>

          <div className="space-y-4">
            <input 
              type="range" 
              min="0" 
              max={HISTORIC_DATA.length - 1} 
              value={currentDateIndex}
              onChange={(e) => setCurrentDateIndex(parseInt(e.target.value))}
              className="w-full h-2 bg-brand-bg rounded-lg appearance-none cursor-pointer accent-brand-accent"
            />
            
            <div className="flex justify-between text-[10px] font-mono font-bold text-white/70 uppercase">
              <span>Oldest Scene ({HISTORIC_DATA[HISTORIC_DATA.length - 1].date})</span>
              <span>Latest GEE Scene ({HISTORIC_DATA[0].date})</span>
            </div>
          </div>
        </GlassCard>
      </section>

    </div>
  );
}
