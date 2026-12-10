import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { MotionConfig } from 'framer-motion';
import type {
  AccessibilityPreferences,
  ContentDepthLevel,
  RestPreference,
  WalkingPace,
} from '@workspace/api-client-react';

export type TextSizeScale = 'standard' | 'large' | 'xlarge';

export interface ComfortPreferences {
  textSize: TextSizeScale;
  highContrast: boolean;
  reducedMotion: boolean;
  defaultContentDepth: ContentDepthLevel;
  walkingPace: WalkingPace;
  restPreference: RestPreference;
  audioFirst: boolean;
  wheelchairFriendly: boolean;
  avoidStairs: boolean;
  stepFreeRequired: boolean;
  reducedWalking: boolean;
  sensoryFriendly: boolean;
  lowStimulation: boolean;
  visualImpairmentSupport: boolean;
  hearingImpairmentSupport: boolean;
  childFriendly: boolean;
}

export const DEFAULT_COMFORT_PREFERENCES: ComfortPreferences = {
  textSize: 'standard',
  highContrast: false,
  reducedMotion: false,
  defaultContentDepth: 'explore',
  walkingPace: 'moderate',
  restPreference: 'regular',
  audioFirst: false,
  wheelchairFriendly: false,
  avoidStairs: false,
  stepFreeRequired: false,
  reducedWalking: false,
  sensoryFriendly: false,
  lowStimulation: false,
  visualImpairmentSupport: false,
  hearingImpairmentSupport: false,
  childFriendly: false,
};

const STORAGE_KEY = 'gem-mosaic-comfort-v1';

function loadInitialComfort(): ComfortPreferences {
  let systemReducedMotion = false;
  try {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      systemReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ComfortPreferences>;
      return {
        ...DEFAULT_COMFORT_PREFERENCES,
        reducedMotion: systemReducedMotion,
        ...parsed,
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    ...DEFAULT_COMFORT_PREFERENCES,
    reducedMotion: systemReducedMotion,
  };
}

export function comfortToAccessibility(prefs: ComfortPreferences): AccessibilityPreferences {
  return {
    wheelchairFriendly: prefs.wheelchairFriendly,
    avoidStairs: prefs.avoidStairs || prefs.stepFreeRequired || prefs.wheelchairFriendly,
    audioFirst: prefs.audioFirst || prefs.visualImpairmentSupport,
    sensoryFriendly: prefs.sensoryFriendly || prefs.lowStimulation,
    childFriendly: prefs.childFriendly,
    stepFreeRequired: prefs.stepFreeRequired || prefs.wheelchairFriendly,
    reducedWalking: prefs.reducedWalking,
    frequentRests: prefs.restPreference === 'frequent' || prefs.restPreference === 'essential',
    essentialRests: prefs.restPreference === 'essential',
    walkingPace: prefs.walkingPace,
    restPreference: prefs.restPreference,
    largeText: prefs.textSize !== 'standard',
    highContrast: prefs.highContrast,
    reducedMotion: prefs.reducedMotion,
    lowStimulation: prefs.lowStimulation || prefs.sensoryFriendly,
    visualImpairmentSupport: prefs.visualImpairmentSupport,
    hearingImpairmentSupport: prefs.hearingImpairmentSupport,
  };
}

export function countActiveComfortOverrides(prefs: ComfortPreferences): number {
  let count = 0;
  if (prefs.textSize !== 'standard') count += 1;
  if (prefs.highContrast) count += 1;
  if (prefs.reducedMotion) count += 1;
  if (prefs.defaultContentDepth !== 'explore') count += 1;
  if (prefs.walkingPace !== 'moderate') count += 1;
  if (prefs.restPreference !== 'regular') count += 1;
  if (prefs.audioFirst) count += 1;
  if (prefs.wheelchairFriendly || prefs.stepFreeRequired) count += 1;
  if (prefs.avoidStairs) count += 1;
  if (prefs.reducedWalking) count += 1;
  if (prefs.sensoryFriendly || prefs.lowStimulation) count += 1;
  if (prefs.visualImpairmentSupport) count += 1;
  if (prefs.hearingImpairmentSupport) count += 1;
  if (prefs.childFriendly) count += 1;
  return count;
}

interface ComfortContextValue {
  prefs: ComfortPreferences;
  updatePrefs: (patch: Partial<ComfortPreferences>) => void;
  togglePref: (
    key: {
      [K in keyof ComfortPreferences]: ComfortPreferences[K] extends boolean ? K : never;
    }[keyof ComfortPreferences],
  ) => void;
  resetPrefs: () => void;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  activeCount: number;
  accessibilityPayload: AccessibilityPreferences;
}

const ComfortContext = createContext<ComfortContextValue | null>(null);

export function ComfortProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<ComfortPreferences>(loadInitialComfort);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const persist = useCallback((next: ComfortPreferences) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }, []);

  const updatePrefs = useCallback(
    (patch: Partial<ComfortPreferences>) => {
      setPrefs((prev) => {
        const next = { ...prev, ...patch };
        persist(next);
        return next;
      });
    },
    [persist],
  );

  const togglePref = useCallback(
    (
      key: {
        [K in keyof ComfortPreferences]: ComfortPreferences[K] extends boolean ? K : never;
      }[keyof ComfortPreferences],
    ) => {
      setPrefs((prev) => {
        const next = { ...prev, [key]: !prev[key] };
        persist(next);
        return next;
      });
    },
    [persist],
  );

  const resetPrefs = useCallback(() => {
    const next = { ...DEFAULT_COMFORT_PREFERENCES };
    setPrefs(next);
    persist(next);
  }, [persist]);

  // Apply adaptive interface classes globally to <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('comfort-text-large', prefs.textSize === 'large');
    root.classList.toggle('comfort-text-xlarge', prefs.textSize === 'xlarge');
    root.classList.toggle('comfort-high-contrast', prefs.highContrast);
    root.classList.toggle('comfort-reduced-motion', prefs.reducedMotion);
    root.dataset.textSize = prefs.textSize;
    root.dataset.highContrast = String(prefs.highContrast);
    root.dataset.reducedMotion = String(prefs.reducedMotion);
  }, [prefs.textSize, prefs.highContrast, prefs.reducedMotion]);

  const activeCount = useMemo(() => countActiveComfortOverrides(prefs), [prefs]);
  const accessibilityPayload = useMemo(() => comfortToAccessibility(prefs), [prefs]);

  const value = useMemo<ComfortContextValue>(
    () => ({
      prefs,
      updatePrefs,
      togglePref,
      resetPrefs,
      drawerOpen,
      setDrawerOpen,
      activeCount,
      accessibilityPayload,
    }),
    [prefs, updatePrefs, togglePref, resetPrefs, drawerOpen, activeCount, accessibilityPayload],
  );

  return (
    <ComfortContext.Provider value={value}>
      <MotionConfig reducedMotion={prefs.reducedMotion ? 'always' : 'user'}>
        {children}
      </MotionConfig>
    </ComfortContext.Provider>
  );
}

export function useComfort() {
  const ctx = useContext(ComfortContext);
  if (!ctx) throw new Error('useComfort must be used inside ComfortProvider');
  return ctx;
}
