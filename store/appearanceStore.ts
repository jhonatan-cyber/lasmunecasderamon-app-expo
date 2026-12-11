import AsyncStorage from '@react-native-async-storage/async-storage';
import { Appearance, Platform } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type ThemeScheme = 'light' | 'dark';

interface AppearanceState {

    scheme: ThemeScheme | null;
    setScheme: (scheme: ThemeScheme) => void;
    toggleScheme: () => void;
}

function getSystemScheme(): ThemeScheme {
    if (Platform.OS !== 'web') {
        const scheme = Appearance.getColorScheme();
        return scheme === 'dark' ? 'dark' : 'light';
    } else {

        if (typeof window !== 'undefined' && window.matchMedia) {
            return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
        }
        return 'light';
    }
}

function applyWebScheme(scheme: ThemeScheme | null) {
    if (typeof document === 'undefined') return;

    const root = document.documentElement;

root.classList.remove('light', 'dark');

const effectiveScheme = scheme ?? getSystemScheme();
    root.classList.add(effectiveScheme);
    root.style.colorScheme = effectiveScheme;
}

export const useAppearanceStore = create<AppearanceState>()(
    persist(
        (set, get) => ({
            scheme: null,

            setScheme: (scheme) => {
                if (Platform.OS !== 'web') {
                    Appearance.setColorScheme(scheme);
                } else {
                    applyWebScheme(scheme);
                }
                set({ scheme });
            },

            toggleScheme: () => {
                const actual = get().scheme ?? getSystemScheme();
                get().setScheme(actual === 'dark' ? 'light' : 'dark');
            },
        }),
        {
            name: 'appearance-storage',
            storage: createJSONStorage(() => AsyncStorage),
            partialize: (state) => ({ scheme: state.scheme }),
            onRehydrateStorage: () => (state) => {
                if (state?.scheme) {
                    if (Platform.OS !== 'web') {
                        Appearance.setColorScheme(state.scheme);
                    } else {
                        applyWebScheme(state.scheme);
                    }
                }
            },
        },
    ),
);
