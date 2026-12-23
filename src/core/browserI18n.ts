import { browser } from 'wxt/browser';
import { createTranslator, type Translate } from './i18n';

// WXT types getMessage() with the known message names; the translator is generic by design.
const getMessage = browser.i18n.getMessage as (
  key: string,
  substitutions?: string | string[],
) => string;

export const browserTranslate: Translate = createTranslator(getMessage);

export function browserLocale(): string {
  return browser.i18n.getUILanguage();
}
