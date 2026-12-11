import type { Connection } from '../config';
import { isRecord } from '../guards';
import { RequestError } from './project';

export interface Session {
  accessToken: string;
  refreshToken: string;
  /** Epoch ms. */
  expiresAt: number;
  name: string;
  scope: string;
  /** The signed-in user's id, which tells their drafts from other people's. */
  user: string;
}

type CallbackMessage = {
  type: 'linguella:oauth-callback';
  state: string;
  code: string | null;
  error: string | null;
};

const SCOPE = 'draft:create draft:push:self';
const POPUP_NAME = 'linguella-login';

function base64Url(bytes: Uint8Array): string {
  return btoa(String.fromCodePoint(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/u, '');
}

function randomString(): string {
  return base64Url(crypto.getRandomValues(new Uint8Array(32)));
}

async function s256(input: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(input),
  );
  return base64Url(new Uint8Array(digest));
}

// Must be registered as a redirect uri on the project.
function redirectUri(): string {
  return `${window.location.origin}/`;
}

async function requestTokens(
  url: string,
  body: Record<string, string>,
): Promise<Session> {
  const response = await fetch(new URL('/api/v1/oauth/token', url), {
    method: 'POST',
    body: new URLSearchParams(body),
  });
  // A proxy's error page isn't JSON; the status still counts.
  const json: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const reason =
      isRecord(json) && typeof json['error'] === 'string'
        ? json['error']
        : response.status;
    throw new RequestError(response.status, `Token request failed: ${reason}`);
  }
  const user =
    isRecord(json) && typeof json['access_token'] === 'string'
      ? userOf(json['access_token'])
      : null;
  if (
    !isRecord(json) ||
    user === null ||
    typeof json['access_token'] !== 'string' ||
    typeof json['refresh_token'] !== 'string' ||
    typeof json['expires_in'] !== 'number' ||
    typeof json['name'] !== 'string' ||
    typeof json['scope'] !== 'string'
  ) {
    throw new Error('Token request returned an unexpected response');
  }
  return {
    accessToken: json['access_token'],
    refreshToken: json['refresh_token'],
    expiresAt: Date.now() + json['expires_in'] * 1000,
    name: json['name'],
    scope: json['scope'],
    user,
  };
}

/** The `sub` of a JWT access token; the token response has no user id of its own. */
function userOf(accessToken: string): string | null {
  try {
    const payload = accessToken.split('.')[1] ?? '';
    const claims: unknown = JSON.parse(
      atob(payload.replaceAll('-', '+').replaceAll('_', '/')),
    );
    return isRecord(claims) && typeof claims['sub'] === 'string'
      ? claims['sub']
      : null;
  } catch {
    return null;
  }
}

export function refreshSession(
  connection: Connection,
  session: Session,
): Promise<Session> {
  return requestTokens(connection.url, {
    grant_type: 'refresh_token',
    refresh_token: session.refreshToken,
    client_id: connection.clientId,
  });
}

function waitForCallback(popup: Window, state: string): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const onMessage = (event: MessageEvent<unknown>): void => {
      const { data } = event;
      if (
        event.source !== popup ||
        event.origin !== window.location.origin ||
        !isCallbackMessage(data) ||
        data.state !== state
      ) {
        return;
      }
      cleanup();
      if (data.code === null) {
        reject(new Error(`Sign-in failed: ${data.error ?? 'unknown error'}`));
      } else {
        resolve(data.code);
      }
    };
    const closedPoll = window.setInterval(() => {
      if (!popup.closed) return;
      cleanup();
      reject(new Error('Sign-in window was closed'));
    }, 500);
    const cleanup = () => {
      window.removeEventListener('message', onMessage);
      window.clearInterval(closedPoll);
    };
    window.addEventListener('message', onMessage);
  });
}

export async function login(connection: Connection): Promise<Session> {
  // Before any await, or browsers block it.
  const popup = window.open('', POPUP_NAME, 'popup,width=520,height=720');
  if (!popup) throw new Error('Sign-in window was blocked');

  try {
    const verifier = randomString();
    const state = randomString();
    const authorize = new URL('/oauth/authorize', connection.url);
    authorize.search = new URLSearchParams({
      client_id: connection.clientId,
      redirect_uri: redirectUri(),
      response_type: 'code',
      code_challenge: await s256(verifier),
      code_challenge_method: 'S256',
      scope: SCOPE,
      state,
    }).toString();
    popup.location.href = authorize.href;

    const code = await waitForCallback(popup, state);
    return await requestTokens(connection.url, {
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri(),
      client_id: connection.clientId,
      code_verifier: verifier,
    });
  } finally {
    popup.close();
  }
}

function isCallbackMessage(value: unknown): value is CallbackMessage {
  return (
    isRecord(value) &&
    value['type'] === 'linguella:oauth-callback' &&
    typeof value['state'] === 'string' &&
    (typeof value['code'] === 'string' || value['code'] === null) &&
    (typeof value['error'] === 'string' || value['error'] === null)
  );
}

function isMessageTarget(value: unknown): value is Pick<Window, 'postMessage'> {
  return isRecord(value) && typeof value['postMessage'] === 'function';
}

// Read at import, before the app's router rewrites the url.
const landing =
  typeof window === 'undefined' ? null : new URL(window.location.href);

/** In the sign-in popup: hands the result to the opener. */
export function completeLoginInPopup(): boolean {
  // `window.opener` is typed `any`; a cross-window `instanceof` would fail.
  const opener: unknown = window.opener;
  const params = landing?.searchParams;
  const state = params?.get('state') ?? null;
  const code = params?.get('code') ?? null;
  const error = params?.get('error') ?? null;
  if (
    !isMessageTarget(opener) ||
    // `redirectUri()`; other popups with `code` and `state` are the app's own.
    landing?.pathname !== '/' ||
    state === null ||
    (code === null && error === null)
  ) {
    return false;
  }

  opener.postMessage(
    {
      type: 'linguella:oauth-callback',
      state,
      code,
      error,
    } satisfies CallbackMessage,
    window.location.origin,
  );
  return true;
}
