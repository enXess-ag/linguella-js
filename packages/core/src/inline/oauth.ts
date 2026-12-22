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

type AckMessage = { type: 'linguella:oauth-ack'; state: string };

type CallbackMessage = {
  type: 'linguella:oauth-callback';
  state: string;
  code: string | null;
  error: string | null;
};

const SCOPE = 'draft:create draft:push:self';
const POPUP_NAME = 'linguella-login';
const CHANNEL_NAME = 'linguella:oauth';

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

function waitForCallback(state: string, signal: AbortSignal): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    signal.throwIfAborted();
    // NOTE: Uses `BroadcastChannel` instead of `window.opener`:
    // COOP on the sign-in or redirect page moves the popup to another browsing
    // context group, cutting the `window.opener` link.
    const channel = new BroadcastChannel(CHANNEL_NAME);
    channel.addEventListener('message', (event: MessageEvent<unknown>) => {
      const { data } = event;
      if (!isCallbackMessage(data) || data.state !== state) return;
      const ack: AckMessage = { type: 'linguella:oauth-ack', state };
      // oxlint-disable-next-line unicorn/require-post-message-target-origin -- a BroadcastChannel is same-origin and has no target origin
      channel.postMessage(ack);
      channel.close();
      if (data.code === null) {
        reject(new Error(`Sign-in failed: ${data.error ?? 'unknown error'}`));
      } else {
        resolve(data.code);
      }
    });
    signal.addEventListener('abort', () => {
      channel.close();
      reject(new Error('Sign-in was restarted'));
    });
  });
}

/**
 * Waits until the popup lands on the redirect uri, however long the user takes.
 */
export async function login(
  connection: Connection,
  signal: AbortSignal,
): Promise<Session> {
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

    const code = await waitForCallback(state, signal);
    return await requestTokens(connection.url, {
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri(),
      client_id: connection.clientId,
      code_verifier: verifier,
    });
  } finally {
    if (!signal.aborted) popup.close();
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

function isAckMessage(value: unknown, state: string): boolean {
  return (
    isRecord(value) &&
    value['type'] === 'linguella:oauth-ack' &&
    value['state'] === state
  );
}

// Read at import, before the app's router rewrites the url.
const landing =
  typeof window === 'undefined' ? null : new URL(window.location.href);

function callbackParams(): CallbackMessage | null {
  const params = landing?.searchParams;
  const state = params?.get('state') ?? null;
  const code = params?.get('code') ?? null;
  const error = params?.get('error') ?? null;
  if (landing?.pathname !== '/' || state === null) return null;
  if (code === null && error === null) return null;
  return { type: 'linguella:oauth-callback', state, code, error };
}

/**
 * True on a page that may be the sign-in popup's landing 
 */
export function isLoginCallback(): boolean {
  return callbackParams() !== null;
}

/**
 * In the sign-in popup: hands the result to the waiting `login()` and closes
 * once it confirms. Without a confirmation it was the host app's own callback,
 * which stays open.
 */
export function completeLoginInPopup(): void {
  const message = callbackParams();
  if (!message) return;

  const channel = new BroadcastChannel(CHANNEL_NAME);
  channel.addEventListener('message', (event: MessageEvent<unknown>) => {
    if (!isAckMessage(event.data, message.state)) return;
    channel.close();
    window.close();
  });
  // oxlint-disable-next-line unicorn/require-post-message-target-origin -- a BroadcastChannel is same-origin and has no target origin
  channel.postMessage(message);
}
