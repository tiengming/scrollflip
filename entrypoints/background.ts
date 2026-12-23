import { ensureSettingsOnInstalled } from '@src/core/settings/install';
import { browser } from 'wxt/browser';

export default defineBackground(() => {
  browser.runtime.onInstalled.addListener(() => {
    void ensureSettingsOnInstalled(browser.storage.sync);
  });
});
