import { browserLocale, browserTranslate } from '@src/core/browserI18n';
import { browserStorage, browserStorageChanges } from '@src/core/browserStorage';
import { createSettingsStore } from '@src/core/settings/store';
import { render } from 'preact';
import { browser } from 'wxt/browser';
import '@src/styles/ui.css';
import { App } from './App';

const store = createSettingsStore(browserStorage, browserStorageChanges);

render(
  <App
    store={store}
    translate={browserTranslate}
    locale={browserLocale()}
    version={browser.runtime.getManifest().version}
  />,
  document.getElementById('app') as HTMLElement,
);
