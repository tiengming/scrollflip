export type Translate = (key: string, substitutions?: string | string[]) => string;

export function createTranslator(
  getMessage: (key: string, substitutions?: string | string[]) => string | null | undefined,
): Translate {
  return (key, substitutions) => getMessage(key, substitutions) || key;
}

export function formatPercent(progress: number, locale: string): string {
  return new Intl.NumberFormat(locale, {
    style: 'percent',
    maximumFractionDigits: 0,
  }).format(progress);
}
