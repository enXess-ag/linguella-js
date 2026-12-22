/* oxlint-disable unicorn/require-post-message-target-origin -- BroadcastChannel is same-origin and has no target origin */
import { afterEach, describe, expect, it, vi } from 'vitest';

const connection = { clientId: 'a'.repeat(64), url: 'https://linguella.test' };

const TOKEN = `x.${btoa(JSON.stringify({ sub: 'ada' }))}.x`;

const tokens = {
  access_token: TOKEN,
  refresh_token: 'refresh',
  expires_in: 3600,
  name: 'Ada',
  scope: 'draft:create',
};

function stubPopup() {
  const popup = { location: { href: '' }, closed: true, close: vi.fn() };
  vi.stubGlobal(
    'open',
    vi.fn(() => popup),
  );
  return popup;
}

async function stateOf(popup: { location: { href: string } }) {
  await vi.waitFor(() => expect(popup.location.href).not.toBe(''));
  return new URL(popup.location.href).searchParams.get('state') ?? '';
}

function popupChannel() {
  const channel = new BroadcastChannel('linguella:oauth');
  const acks: unknown[] = [];
  channel.addEventListener('message', (event: MessageEvent<unknown>) => {
    acks.push(event.data);
  });
  return { channel, acks };
}

let channels: BroadcastChannel[] = [];

const tick = () =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, 50);
  });

afterEach(() => {
  for (const channel of channels) channel.close();
  channels = [];
  vi.unstubAllGlobals();
  vi.resetModules();
  history.replaceState(null, '', '/');
});

describe('login', () => {
  it('takes the code over the channel, acks it and signs in', async () => {
    const { login } = await import('./oauth');
    const popup = stubPopup();
    const fetch = vi.fn((_input: URL, _init: RequestInit) =>
      Promise.resolve(new Response(JSON.stringify(tokens))),
    );
    vi.stubGlobal('fetch', fetch);
    const { channel, acks } = popupChannel();
    channels.push(channel);

    const session = login(connection, new AbortController().signal);
    const state = await stateOf(popup);
    channel.postMessage({
      type: 'linguella:oauth-callback',
      state: 'other',
      code: 'x',
      error: null,
    });
    channel.postMessage({
      type: 'linguella:oauth-callback',
      state,
      code: 'code',
      error: null,
    });

    await expect(session).resolves.toMatchObject({
      accessToken: TOKEN,
      user: 'ada',
    });
    const body = fetch.mock.calls[0]?.[1]?.body;
    expect(body instanceof URLSearchParams && body.get('code')).toBe('code');
    await vi.waitFor(() =>
      expect(acks).toEqual([{ type: 'linguella:oauth-ack', state }]),
    );
    expect(popup.close).toHaveBeenCalled();
  });

  it('rejects with the error the popup reports', async () => {
    const { login } = await import('./oauth');
    const popup = stubPopup();
    const { channel } = popupChannel();
    channels.push(channel);

    const session = login(connection, new AbortController().signal);
    const state = await stateOf(popup);
    channel.postMessage({
      type: 'linguella:oauth-callback',
      state,
      code: null,
      error: 'access_denied',
    });

    await expect(session).rejects.toThrow('Sign-in failed: access_denied');
  });

  it('keeps waiting while the popup reads as closed', async () => {
    const { login } = await import('./oauth');
    const popup = stubPopup();
    const controller = new AbortController();

    const session = login(connection, controller.signal);
    let settled = false;
    void session
      .catch(() => {})
      .finally(() => {
        settled = true;
      });
    await stateOf(popup);
    await tick();
    expect(settled).toBe(false);

    controller.abort();
    await expect(session).rejects.toThrow();
    // A restart reuses the popup.
    expect(popup.close).not.toHaveBeenCalled();
  });
});

describe('createSession', () => {
  it('signs in with a restarted login, without the first one erroring', async () => {
    const { createSession } = await import('./session');
    const popup = stubPopup();
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response(JSON.stringify(tokens)))),
    );
    const { channel } = popupChannel();
    channels.push(channel);
    const api = createSession(connection);

    api.login();
    const first = await stateOf(popup);
    popup.location.href = '';
    api.login();
    const second = await stateOf(popup);
    expect(second).not.toBe(first);
    channel.postMessage({
      type: 'linguella:oauth-callback',
      state: second,
      code: 'code',
      error: null,
    });

    await vi.waitFor(() => expect(api.store.get().session?.user).toBe('ada'));
    expect(api.store.get()).toMatchObject({ pending: false, error: null });
  });
});

async function land(search: string) {
  history.replaceState(null, '', `/${search}`);
  const close = vi.fn();
  vi.stubGlobal('close', close);
  const opener = new BroadcastChannel('linguella:oauth');
  channels.push(opener);
  const messages: unknown[] = [];
  opener.addEventListener('message', (event: MessageEvent<unknown>) => {
    messages.push(event.data);
  });
  const oauth = await import('./oauth');
  return { oauth, close, opener, messages };
}

describe('completeLoginInPopup', () => {
  it('closes once the waiting login acks its state', async () => {
    const { oauth, close, opener, messages } = await land('?state=s&code=c');
    expect(oauth.isLoginCallback()).toBe(true);

    oauth.completeLoginInPopup();
    await vi.waitFor(() =>
      expect(messages).toEqual([
        {
          type: 'linguella:oauth-callback',
          state: 's',
          code: 'c',
          error: null,
        },
      ]),
    );
    opener.postMessage({ type: 'linguella:oauth-ack', state: 'other' });
    await tick();
    expect(close).not.toHaveBeenCalled();

    opener.postMessage({ type: 'linguella:oauth-ack', state: 's' });
    await vi.waitFor(() => expect(close).toHaveBeenCalled());
  });

  it('ignores pages that are not a sign-in landing', async () => {
    const { oauth, messages } = await land('?code=c');
    expect(oauth.isLoginCallback()).toBe(false);

    oauth.completeLoginInPopup();
    await tick();
    expect(messages).toEqual([]);
  });
});
