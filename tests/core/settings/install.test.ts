import { ensureSettingsOnInstalled } from '@src/core/settings/install';
import { DEFAULT_SETTINGS } from '@src/core/settings/schema';
import { SETTINGS_KEY, type StorageAreaLike } from '@src/core/settings/store';
import { describe, expect, it } from 'vitest';

class FakeStorage implements StorageAreaLike {
  data: Record<string, unknown> = {};
  writes = 0;

  async get(): Promise<Record<string, unknown>> {
    return { ...this.data };
  }

  async set(items: Record<string, unknown>): Promise<void> {
    this.writes++;
    Object.assign(this.data, items);
  }
}

describe('ensureSettingsOnInstalled', () => {
  it('seeds defaults on a fresh install', async () => {
    const storage = new FakeStorage();
    await expect(ensureSettingsOnInstalled(storage)).resolves.toBe('seeded');
    expect(storage.data[SETTINGS_KEY]).toEqual(DEFAULT_SETTINGS);
  });

  it('leaves existing settings alone', async () => {
    const storage = new FakeStorage();
    storage.data[SETTINGS_KEY] = { ...DEFAULT_SETTINGS };
    await expect(ensureSettingsOnInstalled(storage)).resolves.toBe('unchanged');
    expect(storage.writes).toBe(0);
  });

  it('migrates an older version and keeps recognizable fields', async () => {
    const storage = new FakeStorage();
    storage.data[SETTINGS_KEY] = { version: 0, theme: 'ink' };
    await expect(ensureSettingsOnInstalled(storage)).resolves.toBe('migrated');
    expect(storage.data[SETTINGS_KEY]).toMatchObject({ version: 1, theme: 'ink' });
  });
});
