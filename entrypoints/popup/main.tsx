import { browserTranslate } from '@src/core/browserI18n';
import { browserStorage, browserStorageChanges } from '@src/core/browserStorage';
import { requestSiteInfo, type TabsPort } from '@src/core/messaging';
import { createSettingsStore } from '@src/core/settings/store';
import { render } from 'preact';
import { browser } from 'wxt/browser';
import '@src/styles/popup.css';
import { PopupApp } from './App';

const tabsPort: TabsPort = {
  queryActiveTab: async () => {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    return { id: tab?.id };
  },
  sendMessage: (tabId, message) => browser.tabs.sendMessage(tabId, message),
};

const store = createSettingsStore(browserStorage, browserStorageChanges);

void requestSiteInfo(tabsPort).then((siteInfo) => {
  render(
    <PopupApp
      store={store}
      siteInfo={siteInfo}
      translate={browserTranslate}
      openOptions={() => void browser.runtime.openOptionsPage()}
    />,
    document.getElementById('app') as HTMLElement,
  );
});
