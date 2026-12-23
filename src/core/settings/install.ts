import { DEFAULT_SETTINGS, migrateSettings, parseSettings, SETTINGS_VERSION } from './schema';
import { SETTINGS_KEY, type StorageAreaLike } from './store';

export async function ensureSettingsOnInstalled(
  storage: StorageAreaLike,
): Promise<'seeded' | 'migrated' | 'unchanged'> {
  const items = await storage.get(SETTINGS_KEY);
  const stored = items[SETTINGS_KEY];

  if (stored === undefined) {
    await storage.set({ [SETTINGS_KEY]: DEFAULT_SETTINGS });
    return 'seeded';
  }

  const migrated = migrateSettings(stored);
  const version =
    typeof migrated === 'object' && migrated !== null
      ? (migrated as { version?: unknown }).version
      : undefined;

  if (version !== SETTINGS_VERSION) {
    await storage.set({ [SETTINGS_KEY]: parseSettings(migrated) });
    return 'migrated';
  }

  return 'unchanged';
}
