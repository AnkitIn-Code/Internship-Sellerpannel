import { useSyncExternalStore } from 'react';
import { getSettings, subscribeSettings } from './settingsStore';
export function useSettings() {
  return useSyncExternalStore(subscribeSettings, getSettings, getSettings);
}
