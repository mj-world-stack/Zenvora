import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { BubbleConfig } from '../shared/types';

interface ConfigStore {
  config: BubbleConfig;
  isInitialized: boolean;
  initialize: () => Promise<void>;
  updateConfig: (config: Partial<BubbleConfig>) => Promise<void>;
  resetConfig: () => Promise<void>;
}

const defaultConfig: BubbleConfig = {
  x: 100,
  y: 100,
  size: 64,
  alwaysOnTop: true,
  clickThrough: false,
  reducedMotion: false,
  theme: 'system',
  language: 'en',
  voiceEnabled: true,
  proactiveEnabled: true,
};

export const useConfigStore = create<ConfigStore>()(
  persist(
    (set, get) => ({
      config: defaultConfig,
      isInitialized: false,

      initialize: async () => {
        try {
          const storedConfig = await window.electronAPI?.getConfig();
          if (storedConfig) {
            set({ config: { ...defaultConfig, ...storedConfig }, isInitialized: true });
          } else {
            set({ config: defaultConfig, isInitialized: true });
          }
        } catch (error) {
          console.error('Failed to initialize config:', error);
          set({ config: defaultConfig, isInitialized: true });
        }
      },

      updateConfig: async (newConfig) => {
        const updatedConfig = { ...get().config, ...newConfig };
        try {
          await window.electronAPI?.setConfig(newConfig);
          set({ config: updatedConfig });
        } catch (error) {
          console.error('Failed to update config:', error);
        }
      },

      resetConfig: async () => {
        try {
          await window.electronAPI?.setConfig(defaultConfig);
          set({ config: defaultConfig });
        } catch (error) {
          console.error('Failed to reset config:', error);
        }
      },
    }),
    {
      name: 'config-store',
      partialize: (state) => ({
        config: state.config,
      }),
    }
  )
);