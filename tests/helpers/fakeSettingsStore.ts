import type { PartialDeep, Settings } from '@src/core/settings/schema';
import { DEFAULT_SETTINGS, parseSettings } from '@src/core/settings/schema';
import type { SettingsStore } from '@src/core/settings/store';

export class FakeSettingsStore implements SettingsStore {
  readonly updates: PartialDeep<Settings>[] = [];
  private value: Settings;
  private readonly listeners = new Set<(settings: Settings) => void>();

  constructor(initial: Settings = DEFAULT_SETTINGS) {
    this.value = initial;
  }

  get(): Settings {
    return this.value;
  }

  subscribe(listener: (settings: Settings) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  async update(patch: PartialDeep<Settings>): Promise<Settings> {
    this.updates.push(patch);
    this.value = parseSettings({ ...this.value, ...patch });
    for (const listener of [...this.listeners]) listener(this.value);
    return this.value;
  }

  whenReady(): Promise<Settings> {
    return Promise.resolve(this.value);
  }

  setLocal(next: Settings): void {
    this.value = next;
  }
}
