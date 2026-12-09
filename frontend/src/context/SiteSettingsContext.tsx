import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';

interface SiteSettingsContextValue {
  settings: Record<string, string>;
  reloadSettings: () => Promise<void>;
}

const SiteSettingsContext = createContext<SiteSettingsContextValue>({
  settings: {},
  reloadSettings: async () => {},
});

export const SiteSettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<Record<string, string>>({
    site_name: 'Creative Editor Academy',
    site_tagline: 'Luxury Post-Production Studio & Film Editing Academy',
    whatsapp_number: '919876543210',
  });

  const reloadSettings = async () => {
    try {
      const data = await apiRequest<{ settings: Record<string, string> }>('/public/settings');
      if (data.settings) setSettings((prev) => ({ ...prev, ...data.settings }));
    } catch {
      // fallback defaults
    }
  };

  useEffect(() => {
    reloadSettings();
  }, []);

  return (
    <SiteSettingsContext.Provider value={{ settings, reloadSettings }}>
      {children}
    </SiteSettingsContext.Provider>
  );
};

export function useSiteSettings() {
  return useContext(SiteSettingsContext);
}
