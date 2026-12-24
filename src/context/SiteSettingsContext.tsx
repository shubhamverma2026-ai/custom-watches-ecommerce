import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { DEFAULT_SITE_SETTINGS } from '../lib/defaults';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { SiteSettings } from '../types';

interface SiteSettingsContextValue {
  settings: SiteSettings;
  isLoading: boolean;
  refreshSettings: () => Promise<void>;
}

const SiteSettingsContext = createContext<SiteSettingsContextValue | undefined>(undefined);

export function SiteSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [isLoading, setIsLoading] = useState<boolean>(isSupabaseConfigured);

  const fetchSiteSettings = useCallback(async (): Promise<SiteSettings | null> => {
    if (!supabase) return null;
    const { data, error } = await supabase
      .from('site_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle();
    if (!error && data) {
      return { ...DEFAULT_SITE_SETTINGS, ...data };
    }
    return null;
  }, []);

  const refreshSettings = useCallback(async () => {
    if (!supabase) {
      setIsLoading(false);
      return;
    }
    try {
      setIsLoading(true);
      const next = await fetchSiteSettings();
      if (next) setSettings(next);
    } catch {
      // Keep default settings if database has not been seeded yet
    } finally {
      setIsLoading(false);
    }
  }, [fetchSiteSettings]);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    fetchSiteSettings()
      .then((next) => {
        if (active && next) setSettings(next);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchSiteSettings]);

  useEffect(() => {
    if (settings.seo_title) {
      document.title = settings.seo_title;
    }
  }, [settings.seo_title]);

  return (
    <SiteSettingsContext.Provider value={{ settings, isLoading, refreshSettings }}>
      {children}
    </SiteSettingsContext.Provider>
  );
}

export function useSiteSettings(): SiteSettingsContextValue {
  const ctx = useContext(SiteSettingsContext);
  if (!ctx) {
    throw new Error('useSiteSettings must be used within a SiteSettingsProvider');
  }
  return ctx;
}
