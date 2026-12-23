import type { Settings } from '@src/core/settings/schema';
import type { SettingsStore } from '@src/core/settings/store';
import { useEffect, useState } from 'preact/hooks';

export function useSettings(store: SettingsStore): Settings {
  const [settings, setSettings] = useState<Settings>(() => store.get());

  useEffect(() => {
    let alive = true;
    void store.whenReady().then(() => {
      if (alive) setSettings(store.get());
    });
    const unsubscribe = store.subscribe((next) => setSettings(next));
    return () => {
      alive = false;
      unsubscribe();
    };
  }, [store]);

  return settings;
}
