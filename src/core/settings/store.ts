import { DEFAULT_SETTINGS, type PartialDeep, parseSettings, type Settings } from './schema';

export const SETTINGS_KEY = 'settings';

export interface StorageAreaLike {
  get(keys?: string | string[] | null): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
}

export interface StorageChangeLike {
  newValue?: unknown;
  oldValue?: unknown;
}

export interface StorageChangesSource {
  onChange(listener: (changes: Record<string, StorageChangeLike>) => void): () => void;
}

export interface SettingsStore {
  get(): Settings;
  subscribe(listener: (settings: Settings) => void): () => void;
  update(patch: PartialDeep<Settings>): Promise<Settings>;
  whenReady(): Promise<Settings>;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function mergePatch<T>(base: T, patch: PartialDeep<T>): T {
  if (!isPlainObject(base) || !isPlainObject(patch)) {
    return (patch === undefined ? base : patch) as T;
  }
  const merged: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue;
    merged[key] =
      isPlainObject(value) && isPlainObject(base[key]) ? mergePatch(base[key], value) : value;
  }
  return merged as T;
}

export function createSettingsStore(
  storage: StorageAreaLike,
  changes: StorageChangesSource,
  key = SETTINGS_KEY,
): SettingsStore {
  let current: Settings = DEFAULT_SETTINGS;
  let raw: Record<string, unknown> = {};
  const listeners = new Set<(settings: Settings) => void>();

  const notify = (settings: Settings): void => {
    for (const listener of listeners) listener(settings);
  };

  const apply = (settings: Settings): void => {
    if (JSON.stringify(settings) === JSON.stringify(current)) return;
    current = settings;
    notify(settings);
  };

  const ready = storage.get(key).then((items) => {
    const stored = items[key];
    raw = isPlainObject(stored) ? stored : {};
    current = parseSettings(stored);
    return current;
  });

  changes.onChange((incoming) => {
    const change = incoming[key];
    if (!change) return;
    raw = isPlainObject(change.newValue) ? change.newValue : {};
    apply(parseSettings(change.newValue));
  });

  let queue: Promise<unknown> = Promise.resolve();

  const update = (patch: PartialDeep<Settings>): Promise<Settings> => {
    const run = queue.then(async () => {
      await ready;
      const next = parseSettings(mergePatch(current, patch));
      raw = { ...raw, ...next };
      await storage.set({ [key]: raw });
      apply(next);
      return next;
    });
    queue = run.catch(() => undefined);
    return run;
  };

  return {
    get: () => current,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    update,
    whenReady: () => ready,
  };
}
