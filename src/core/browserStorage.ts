import { browser } from 'wxt/browser';
import type { StorageAreaLike, StorageChangeLike, StorageChangesSource } from './settings/store';

export const browserStorage: StorageAreaLike = browser.storage.sync;

export const browserStorageChanges: StorageChangesSource = {
  onChange(listener) {
    const handler = (incoming: Record<string, StorageChangeLike>, area: string) => {
      if (area === 'sync') listener(incoming);
    };
    browser.storage.onChanged.addListener(handler);
    return () => browser.storage.onChanged.removeListener(handler);
  },
};
