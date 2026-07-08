import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Splash } from './pages/Splash';
import { Onboarding } from './pages/Onboarding';
import { Login } from './pages/Login';
import { CompleteProfile } from './pages/CompleteProfile';
import { Home } from './pages/Home';
import { Farm } from './pages/Farm';
import { EarthEngine } from './pages/EarthEngine';
import { WeatherSuite } from './pages/WeatherSuite';
import { Notifications } from './pages/Placeholders';
import { CropHealthSuite } from './pages/CropHealthSuite';
import { DecisionSuite } from './pages/DecisionSuite';
import { Profile } from './pages/Profile';
import { VillageIntelligence } from './pages/VillageIntelligence';
import { MemoryHub } from './pages/MemoryHub';
import { AIAgentHub } from './pages/AIAgentHub';
import { MarketIntelligence } from './pages/MarketIntelligence';
import { OfflineSyncHub } from './pages/OfflineSyncHub';
import { AppLayout } from './components/Layout';
import { AppProvider } from './context/AppContext';
import { LocalizationProvider } from './context/LocalizationContext';
import CropRecommendationDashboard from './pages/CropRecommendationDashboard';

export default function App() {
  return (
    <LocalizationProvider>
      <AppProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Splash />} />
            <Route path="/onboarding" element={<Onboarding />} />
            <Route path="/login" element={<Login />} />
            <Route path="/complete-profile" element={<CompleteProfile />} />
            
            {/* App Shell */}
            <Route path="/app" element={<AppLayout />}>
              <Route index element={<Home />} />
              <Route path="farm" element={<Farm />} />
              <Route path="market-intelligence" element={<MarketIntelligence />} />
              <Route path="offline-sync" element={<OfflineSyncHub />} />
              <Route path="earth-engine" element={<EarthEngine />} />
              <Route path="weather" element={<WeatherSuite />} />
              <Route path="disease-scanner" element={<CropHealthSuite />} />
              <Route path="recommendations" element={<CropRecommendationDashboard />} />
              <Route path="ai" element={<DecisionSuite />} />
              <Route path="ai-agent" element={<AIAgentHub />} />
              <Route path="village-network" element={<VillageIntelligence />} />
              <Route path="memory-hub" element={<MemoryHub />} />
              <Route path="profile" element={<Profile />} />
              <Route path="notifications" element={<Notifications />} />
            </Route>
            
            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AppProvider>
    </LocalizationProvider>
  );
}
