import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { forceTheme } from '@carbon/react-native';

export type ThemePreference = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

export interface AppColors {
  background: string;
  surface: string;
  surfaceElevated: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textInverse: string;
  primary: string;
  primarySoft: string;
  primaryHover: string;
  border: string;
  borderStrong: string;
  danger: string;
  warning: string;
  success: string;
  surfaceHover: string;
  headerBackground: string;
  headerTint: string;
  shadow: string;
}

interface AppThemeContextValue {
  preference: ThemePreference;
  resolvedTheme: ResolvedTheme;
  colors: AppColors;
  setPreference: (preference: ThemePreference) => void;
  cyclePreference: () => void;
}

const THEME_PREFERENCE_STORAGE_KEY = '@vedop_theme_preference_v1';

const lightColors: AppColors = {
  background: '#f4f4f4',
  surface: '#ffffff',
  surfaceElevated: '#ffffff',
  textPrimary: '#161616',
  textSecondary: '#525252',
  textMuted: '#8d8d8d',
  textInverse: '#ffffff',
  primary: '#0f62fe',
  primarySoft: '#edf5ff',
  primaryHover: '#0353e9',
  border: '#e0e0e0',
  borderStrong: '#c6c6c6',
  danger: '#da1e28',
  warning: '#f1c21b',
  success: '#198038',
  surfaceHover: '#e8e8e8',
  headerBackground: '#161616',
  headerTint: '#ffffff',
  shadow: '#000000',
};

const darkColors: AppColors = {
  background: '#161616',
  surface: '#262626',
  surfaceElevated: '#393939',
  textPrimary: '#f4f4f4',
  textSecondary: '#c6c6c6',
  textMuted: '#a8a8a8',
  textInverse: '#161616',
  primary: '#78a9ff',
  primarySoft: '#1f2a44',
  primaryHover: '#5b8def',
  border: '#393939',
  borderStrong: '#525252',
  danger: '#ff8389',
  warning: '#f1c21b',
  success: '#42be65',
  surfaceHover: '#353535',
  headerBackground: '#262626',
  headerTint: '#f4f4f4',
  shadow: '#000000',
};

const AppThemeContext = createContext<AppThemeContextValue | undefined>(undefined);

const parsePreference = (value: string | null): ThemePreference => {
  if (value === 'light' || value === 'dark' || value === 'system') {
    return value;
  }
  return 'system';
};

export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>('system');

  useEffect(() => {
    async function loadThemePreference() {
      try {
        const savedPreference = await AsyncStorage.getItem(THEME_PREFERENCE_STORAGE_KEY);
        setPreferenceState(parsePreference(savedPreference));
      } catch (error) {
        console.warn('Failed to load theme preference', error);
      }
    }

    loadThemePreference();
  }, []);

  const resolvedTheme: ResolvedTheme =
    preference === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : preference;

  useEffect(() => {
    forceTheme(resolvedTheme);
  }, [resolvedTheme]);

  const setPreference = useCallback((nextPreference: ThemePreference) => {
    setPreferenceState(nextPreference);
    AsyncStorage.setItem(THEME_PREFERENCE_STORAGE_KEY, nextPreference).catch(error => {
      console.warn('Failed to persist theme preference', error);
    });
  }, []);

  const cyclePreference = useCallback(() => {
    const nextPreference: ThemePreference =
      preference === 'system' ? 'light' : preference === 'light' ? 'dark' : 'system';
    setPreference(nextPreference);
  }, [preference, setPreference]);

  const colors = resolvedTheme === 'dark' ? darkColors : lightColors;

  const contextValue = useMemo<AppThemeContextValue>(
    () => ({
      preference,
      resolvedTheme,
      colors,
      setPreference,
      cyclePreference,
    }),
    [preference, resolvedTheme, colors, setPreference, cyclePreference],
  );

  return <AppThemeContext.Provider value={contextValue}>{children}</AppThemeContext.Provider>;
}

export function useAppTheme() {
  const context = useContext(AppThemeContext);
  if (!context) {
    throw new Error('useAppTheme must be used within AppThemeProvider');
  }
  return context;
}
