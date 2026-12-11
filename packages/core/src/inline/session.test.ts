import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Session } from './oauth';
import { createSession } from './session';

const connection = { clientId: 'a'.repeat(64), url: 'https://linguella.test' };
const storageKey = `linguella:session:${connection.clientId}`;
const HOUR = 60 * 60 * 1000;

function storeSession(expiresAt: number): void {
  const session: Session = {
    accessToken: 'old',
    refreshToken: 'refresh',
    expiresAt,
    name: 'Ada',
    scope: 'draft:create',
    user: 'ada',
  };
  sessionStorage.setItem(storageKey, JSON.stringify(session));
}

const respond = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status });

// A JWT whose payload is `{ "sub": "ada" }`; signature and header unchecked.
const NEW_TOKEN = `x.${btoa(JSON.stringify({ sub: 'ada' }))}.x`;

const tokens = {
  access_token: NEW_TOKEN,
  refresh_token: 'refresh-2',
  expires_in: 3600,
  name: 'Ada',
  scope: 'draft:create',
};

function stubFetch(implementation: (input: URL) => Promise<Response>) {
  const fetch = vi.fn(implementation);
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

beforeEach(() => sessionStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe('getAccessToken', () => {
  it('is null while signed out', async () => {
    expect(await createSession(connection).getAccessToken()).toBeNull();
  });

  it('returns a valid token without refreshing', async () => {
    const fetch = stubFetch(() => Promise.resolve(respond(200, tokens)));
    storeSession(Date.now() + HOUR);
    expect(await createSession(connection).getAccessToken()).toBe('old');
    expect(fetch).not.toHaveBeenCalled();
  });

  it('refreshes an expired token once for concurrent callers', async () => {
    const fetch = stubFetch((input) =>
      Promise.resolve(
        input.href === 'https://linguella.test/api/v1/oauth/token'
          ? respond(200, tokens)
          : respond(404, {}),
      ),
    );
    storeSession(Date.now() - 1);
    const session = createSession(connection);

    const results = await Promise.all([
      session.getAccessToken(),
      session.getAccessToken(),
    ]);

    expect(results).toEqual([NEW_TOKEN, NEW_TOKEN]);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(session.store.get().session?.refreshToken).toBe('refresh-2');
    expect(sessionStorage.getItem(storageKey)).toContain(
      `"accessToken":"${NEW_TOKEN}"`,
    );
    // The user's id, read from the token, tells their drafts apart.
    expect(sessionStorage.getItem(storageKey)).toContain('"user":"ada"');
  });

  it('signs out when the refresh token is rejected', async () => {
    stubFetch(() => Promise.resolve(respond(400, { error: 'invalid_grant' })));
    storeSession(Date.now() - 1);
    const session = createSession(connection);

    expect(await session.getAccessToken()).toBeNull();
    expect(session.store.get().session).toBeNull();
    expect(sessionStorage.getItem(storageKey)).toBeNull();
  });

  it("signs out when a rejection isn't JSON, like a proxy's error page", async () => {
    stubFetch(() =>
      Promise.resolve(new Response('<h1>Unauthorized</h1>', { status: 401 })),
    );
    storeSession(Date.now() - 1);
    const session = createSession(connection);

    expect(await session.getAccessToken()).toBeNull();
    expect(session.store.get().session).toBeNull();
  });

  it.each([
    [
      'the network fails',
      () => Promise.reject(new TypeError('Failed to fetch')),
    ],
    ['the server is down', () => Promise.resolve(respond(503, {}))],
  ])('keeps the session when %s', async (_, implementation) => {
    stubFetch(implementation);
    storeSession(Date.now() - 1);
    const session = createSession(connection);

    await expect(session.getAccessToken()).rejects.toThrow();
    expect(session.store.get().session?.accessToken).toBe('old');

    // The next call tries again.
    stubFetch(() => Promise.resolve(respond(200, tokens)));
    expect(await session.getAccessToken()).toBe(NEW_TOKEN);
  });

  it('stays signed out when signing out during a refresh', async () => {
    let finish: ((response: Response) => void) | undefined;
    stubFetch(
      () =>
        new Promise<Response>((resolve) => {
          finish = resolve;
        }),
    );
    storeSession(Date.now() - 1);
    const session = createSession(connection);

    const token = session.getAccessToken();
    session.logout();
    finish?.(respond(200, tokens));

    expect(await token).toBeNull();
    expect(session.store.get().session).toBeNull();
  });

  it('rejects tokens that name no user, keeping the session', async () => {
    stubFetch(() =>
      Promise.resolve(respond(200, { ...tokens, access_token: 'opaque' })),
    );
    storeSession(Date.now() - HOUR);
    const session = createSession(connection);

    await expect(session.getAccessToken()).rejects.toThrow(/unexpected/iu);
    expect(session.store.get().session?.accessToken).toBe('old');
  });
});
