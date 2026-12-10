import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AuthProvider } from './contexts/AuthContext';
import { SettingsProvider, useSettings } from './contexts/SettingsContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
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
import { ProfilePage } from './pages/ProfilePage';

const AppRoutes: React.FC = () => {
  const { settings } = useSettings();
  return (
    <MotionConfig reducedMotion={settings.reduced_motion ? 'always' : 'user'}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/safety-guide" element={<PublicSafetyGuidePage />} />
          <Route path="/shelters" element={<SheltersPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />

          <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="/citizen-sos" element={<ProtectedRoute><CitizenSOSPage /></ProtectedRoute>} />
          <Route path="/responder" element={<ProtectedRoute><ResponderDashboardPage /></ProtectedRoute>} />
          <Route path="/command-center" element={<ProtectedRoute><CommandCenterPage /></ProtectedRoute>} />
          <Route path="/ai-agents" element={<ProtectedRoute><AIAgentsPage /></ProtectedRoute>} />
          <Route path="/resources" element={<ProtectedRoute><ResourcesPage /></ProtectedRoute>} />
          <Route path="/suppliers" element={<ProtectedRoute><SuppliersPage /></ProtectedRoute>} />
          <Route path="/logistics" element={<ProtectedRoute><LogisticsPage /></ProtectedRoute>} />
          <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </MotionConfig>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <SettingsProvider>
        <AppRoutes />
      </SettingsProvider>
    </AuthProvider>
  );
};

export default App;
