import { isSiteInfoRequest, requestSiteInfo, type TabsPort } from '@src/core/messaging';
import { afterEach, describe, expect, it, vi } from 'vitest';

describe('isSiteInfoRequest', () => {
  it('recognizes the request shape', () => {
    expect(isSiteInfoRequest({ type: 'scrollflip:site-info' })).toBe(true);
    expect(isSiteInfoRequest({ type: 'other' })).toBe(false);
    expect(isSiteInfoRequest(null)).toBe(false);
    expect(isSiteInfoRequest('scrollflip:site-info')).toBe(false);
  });
});

describe('requestSiteInfo', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns the response from the active tab', async () => {
    const port: TabsPort = {
      queryActiveTab: async () => ({ id: 7 }),
      sendMessage: async (tabId, message) => {
        expect(tabId).toBe(7);
        expect(message).toEqual({ type: 'scrollflip:site-info' });
        return { host: 'a.com', mode: 'off' };
      },
    };
    await expect(requestSiteInfo(port)).resolves.toEqual({ host: 'a.com', mode: 'off' });
  });

  it('returns null without a tab id', async () => {
    const sendMessage = vi.fn();
    await expect(
      requestSiteInfo({ queryActiveTab: async () => ({}), sendMessage }),
    ).resolves.toBeNull();
    expect(sendMessage).not.toHaveBeenCalled();
  });

  it('returns null for failures and malformed responses', async () => {
    await expect(
      requestSiteInfo({
        queryActiveTab: async () => ({ id: 1 }),
        sendMessage: async () => {
          throw new Error('no listener');
        },
      }),
    ).resolves.toBeNull();

    await expect(
      requestSiteInfo({
        queryActiveTab: async () => ({ id: 1 }),
        sendMessage: async () => ({ nope: true }),
      }),
    ).resolves.toBeNull();

    await expect(
      requestSiteInfo({
        queryActiveTab: async () => {
          throw new Error('query failed');
        },
        sendMessage: vi.fn(),
      }),
    ).resolves.toBeNull();
  });

  it('times out when the content script does not answer', async () => {
    vi.useFakeTimers();
    const pending = requestSiteInfo({
      queryActiveTab: async () => ({ id: 1 }),
      sendMessage: () => new Promise(() => {}),
    });
    await vi.advanceTimersByTimeAsync(300);
    await expect(pending).resolves.toBeNull();
  });
});
