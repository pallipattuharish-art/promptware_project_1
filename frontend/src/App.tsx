import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { SessionProvider } from './contexts/SessionContext';
import { SettingsProvider, useSettings } from './contexts/SettingsContext';
import { LandingPage } from './pages/LandingPage';
import { SignInPage } from './pages/SignInPage';
import { PublicSafetyGuidePage } from './pages/PublicSafetyGuidePage';
import { SheltersPage } from './pages/SheltersPage';
import { DashboardPage } from './pages/DashboardPage';
import { CitizenSOSPage } from './pages/CitizenSOSPage';
import { ResponderDashboardPage } from './pages/ResponderDashboardPage';
import { CommandCenterPage } from './pages/CommandCenterPage';
import { AIAgentsPage } from './pages/AIAgentsPage';
import { ResourcesPage } from './pages/ResourcesPage';
import { SuppliersPage } from './pages/SuppliersPage';
import { LogisticsPage } from './pages/LogisticsPage';
import { SettingsPage } from './pages/SettingsPage';

const AppRoutes: React.FC = () => {
  const { settings } = useSettings();
  return (
    <MotionConfig reducedMotion={settings.reduced_motion ? 'always' : 'user'}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/signin" element={<SignInPage />} />
          <Route path="/safety-guide" element={<PublicSafetyGuidePage />} />
          <Route path="/shelters" element={<SheltersPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/citizen-sos" element={<CitizenSOSPage />} />
          <Route path="/responder" element={<ResponderDashboardPage />} />
          <Route path="/command-center" element={<CommandCenterPage />} />
          <Route path="/ai-agents" element={<AIAgentsPage />} />
          <Route path="/resources" element={<ResourcesPage />} />
          <Route path="/suppliers" element={<SuppliersPage />} />
          <Route path="/logistics" element={<LogisticsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </MotionConfig>
  );
};

export const App: React.FC = () => {
  return (
    <SessionProvider>
      <SettingsProvider>
        <AppRoutes />
      </SettingsProvider>
    </SessionProvider>
  );
};

export default App;
