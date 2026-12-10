import React, { createContext, useContext, useEffect, useState } from 'react';
import { SupportedLanguage } from '../utils/safetyData';

export interface UserSettingsState {
  preferred_language: SupportedLanguage;
  font_size: 'normal' | 'large';
  high_contrast: boolean;
  reduced_motion: boolean;
  theme: 'light' | 'dark';
  notify_emergency_alerts: boolean;
  notify_weather_alerts: boolean;
  notify_flood_alerts: boolean;
  notify_earthquake_alerts: boolean;
  notify_request_updates: boolean;
  notify_delivery_updates: boolean;
  location_sharing_consent: boolean;
}

const STORAGE_KEY = 'em_user_settings_v1';

const DEFAULT_SETTINGS: UserSettingsState = {
  preferred_language: 'en',
  font_size: 'normal',
  high_contrast: false,
  reduced_motion: false,
  theme: 'light',
  notify_emergency_alerts: true,
  notify_weather_alerts: true,
  notify_flood_alerts: true,
  notify_earthquake_alerts: true,
  notify_request_updates: true,
  notify_delivery_updates: true,
  location_sharing_consent: false,
};

const TRANSLATIONS: Record<string, { en: string; te: string }> = {
  appName: { en: 'EMERGENCY MANAGEMENT', te: 'అత్యవసర నిర్వహణ' },
  quickEmergency: { en: 'Quick Emergency Safety', te: 'తక్షణ భద్రతా సూచనలు' },
  getAssistance: { en: 'Get Emergency Assistance', te: 'అత్యవసర సహాయం పొందండి' },
  commandCenter: { en: 'Access Command Center', te: 'కమాండ్ సెంటర్' },
  safetyGuide: { en: 'Safety Guide & AI Help', te: 'భద్రతా మార్గదర్శి & AI సహాయం' },
  shelters: { en: 'Verified Shelters', te: 'ఆశ్రయ కేంద్రాలు' },
  sosTitle: { en: 'Instant Emergency SOS', te: 'తక్షణ అత్యవసర SOS' },
  submitSos: { en: 'SEND EMERGENCY SOS', te: 'అత్యవసర SOS పంపండి' },
  settings: { en: 'Settings & Accessibility', te: 'సెట్టింగ్‌లు & భాష' },
  openDashboard: { en: 'Open Dashboard', te: 'డాష్‌బోర్డ్ తెరవండి' },
};

interface SettingsContextValue {
  settings: UserSettingsState;
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => Promise<void>;
  updateSettings: (partial: Partial<UserSettingsState>) => Promise<void>;
  t: (key: string) => string;
}

const SettingsContext = createContext<SettingsContextValue | undefined>(undefined);

function loadStoredSettings(): UserSettingsState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    // ignore storage errors
  }
  return DEFAULT_SETTINGS;
}

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<UserSettingsState>(loadStoredSettings);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', settings.theme === 'dark');
    root.classList.toggle('high-contrast', settings.high_contrast);
    root.style.fontSize = settings.font_size === 'large' ? '18px' : '16px';
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings]);

  const updateSettings = async (partial: Partial<UserSettingsState>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  };

  const setLanguage = async (lang: SupportedLanguage) => {
    await updateSettings({ preferred_language: lang });
  };

  const t = (key: string) => {
    const entry = TRANSLATIONS[key];
    if (!entry) return key;
    return entry[settings.preferred_language] || entry.en;
  };

  return (
    <SettingsContext.Provider
      value={{
        settings,
        language: settings.preferred_language,
        setLanguage,
        updateSettings,
        t,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
};

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider');
  return ctx;
}
