import AsyncStorage from '@react-native-async-storage/async-storage';
import { I18nManager } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type AppLanguage = 'en' | 'ar';
export type AppCurrency = 'USD' | 'QAR';

type SettingsState = {
  language: AppLanguage;
  currency: AppCurrency;
  searchQuery: string;
  hydrated: boolean;
  /** True once the first-launch welcome flow has been completed or skipped. */
  onboarded: boolean;
  setOnboarded: (onboarded: boolean) => void;
  setLanguage: (language: AppLanguage) => void;
  setCurrency: (currency: AppCurrency) => void;
  setSearchQuery: (query: string) => void;
  setHydrated: (hydrated: boolean) => void;
};

function applyRtl(language: AppLanguage): void {
  const rtl = language === 'ar';
  if (I18nManager.isRTL !== rtl) {
    I18nManager.allowRTL(rtl);
    I18nManager.forceRTL(rtl);
  }
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      language: 'en',
      currency: 'USD',
      searchQuery: '',
      hydrated: false,
      onboarded: false,
      setOnboarded: (onboarded) => set({ onboarded }),
      setLanguage: (language) => {
        applyRtl(language);
        set({ language });
      },
      setCurrency: (currency) => set({ currency }),
      setSearchQuery: (searchQuery) => set({ searchQuery }),
      setHydrated: (hydrated) => set({ hydrated }),
    }),
    {
      name: 'masa-settings',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        language: state.language,
        currency: state.currency,
        onboarded: state.onboarded,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          applyRtl(state.language);
          state.setHydrated(true);
        } else {
          // Storage read failed: fall back to defaults instead of leaving the
          // root navigator waiting on `hydrated` forever.
          setTimeout(() => useSettingsStore.setState({ hydrated: true }), 0);
        }
      },
    },
  ),
);
