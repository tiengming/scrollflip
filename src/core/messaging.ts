import type { SiteMode } from './settings/sites';

export interface SiteInfoRequest {
  type: 'scrollflip:site-info';
}

export interface SiteInfoResponse {
  host: string;
  mode: SiteMode;
}

export function isSiteInfoRequest(value: unknown): value is SiteInfoRequest {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { type?: unknown }).type === 'scrollflip:site-info'
  );
}

function isSiteInfoResponse(value: unknown): value is SiteInfoResponse {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.host === 'string' &&
    (record.mode === 'default' || record.mode === 'off' || record.mode === 'always')
  );
}

export interface TabsPort {
  queryActiveTab(): Promise<{ id?: number }>;
  sendMessage(tabId: number, message: unknown): Promise<unknown>;
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      () => {
        clearTimeout(timer);
        resolve(null);
      },
    );
  });
}

export async function requestSiteInfo(
  port: TabsPort,
  timeoutMs = 300,
): Promise<SiteInfoResponse | null> {
  try {
    const tab = await port.queryActiveTab();
    if (tab.id === undefined) return null;
    const request: SiteInfoRequest = { type: 'scrollflip:site-info' };
    const response = await withTimeout(port.sendMessage(tab.id, request), timeoutMs);
    return isSiteInfoResponse(response) ? response : null;
  } catch {
    return null;
  }
}
