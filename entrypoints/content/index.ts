import { createContentApp, isTopFrame } from '@src/content/app';
import { browserLocale, browserTranslate } from '@src/core/browserI18n';
import { browserStorage, browserStorageChanges } from '@src/core/browserStorage';
import { isSiteInfoRequest } from '@src/core/messaging';
import { createSettingsStore } from '@src/core/settings/store';
import { browser } from 'wxt/browser';

export default defineContentScript({
  matches: ['<all_urls>'],
  runAt: 'document_idle',
  main() {
    if (!isTopFrame(window)) return;

    const store = createSettingsStore(browserStorage, browserStorageChanges);
    const app = createContentApp({
      doc: document,
      win: window,
      store,
      translate: browserTranslate,
      locale: browserLocale(),
    });

    browser.runtime.onMessage.addListener((message) => {
      if (isSiteInfoRequest(message)) return Promise.resolve(app.getSiteInfo());
    });

    void app.start();
  },
});
