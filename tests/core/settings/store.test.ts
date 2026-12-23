import { DEFAULT_SETTINGS } from '@src/core/settings/schema';
import {
  createSettingsStore,
  SETTINGS_KEY,
  type StorageAreaLike,
  type StorageChangeLike,
  type StorageChangesSource,
} from '@src/core/settings/store';
import { describe, expect, it, vi } from 'vitest';

class FakeStorage implements StorageAreaLike {
  data: Record<string, unknown> = {};

  async get(): Promise<Record<string, unknown>> {
    return { ...this.data };
  }

  async set(items: Record<string, unknown>): Promise<void> {
    Object.assign(this.data, items);
  }
}

class FakeChanges implements StorageChangesSource {
  private readonly listeners = new Set<(changes: Record<string, StorageChangeLike>) => void>();

  onChange(listener: (changes: Record<string, StorageChangeLike>) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  emit(changes: Record<string, StorageChangeLike>): void {
    for (const listener of this.listeners) listener(changes);
  }
}

describe('createSettingsStore', () => {
  it('loads defaults, persists updates and notifies once', async () => {
    const storage = new FakeStorage();
    const changes = new FakeChanges();
    const store = createSettingsStore(storage, changes);
    const listener = vi.fn();
    store.subscribe(listener);

    await expect(store.whenReady()).resolves.toEqual(DEFAULT_SETTINGS);
    await store.update({ theme: 'ink' });

    expect(storage.data[SETTINGS_KEY]).toMatchObject({ theme: 'ink' });
    expect(listener).toHaveBeenCalledTimes(1);

    // 真实的 storage.onChanged 会随后到达，不能重复通知。
    changes.emit({ [SETTINGS_KEY]: { newValue: storage.data[SETTINGS_KEY] } });
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('serializes concurrent updates without losing a patch', async () => {
    const storage = new FakeStorage();
    const store = createSettingsStore(storage, new FakeChanges());
    await store.whenReady();

    await Promise.all([store.update({ theme: 'ink' }), store.update({ intensity: 'vivid' })]);

    expect(store.get()).toMatchObject({ theme: 'ink', intensity: 'vivid' });
    expect(storage.data[SETTINGS_KEY]).toMatchObject({ theme: 'ink', intensity: 'vivid' });
  });

  it('preserves unknown keys already stored', async () => {
    const storage = new FakeStorage();
    storage.data[SETTINGS_KEY] = { unknownKey: 'keep', theme: 'mint' };
    const store = createSettingsStore(storage, new FakeChanges());

    await store.whenReady();
    await store.update({ intensity: 'vivid' });

    expect(storage.data[SETTINGS_KEY]).toMatchObject({
      unknownKey: 'keep',
      theme: 'mint',
      intensity: 'vivid',
    });
  });

  it('applies external changes and stops after unsubscribe', async () => {
    const changes = new FakeChanges();
    const store = createSettingsStore(new FakeStorage(), changes);
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    await store.whenReady();

    changes.emit({
      [SETTINGS_KEY]: { newValue: { ...DEFAULT_SETTINGS, intensity: 'vivid' } },
    });
    expect(store.get().intensity).toBe('vivid');
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
    changes.emit({ [SETTINGS_KEY]: { newValue: { ...DEFAULT_SETTINGS, intensity: 'calm' } } });
    // store 自身仍与 storage 同步，只是不再通知已取消的订阅者。
    expect(store.get().intensity).toBe('calm');
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
