import type { Connection } from '../config';
import { isRecord } from '../guards';

/** Locale → key → saved value, with the saved draft's keys applied. */
export type Files = Record<string, Record<string, unknown>>;

/** Locale → the draft saved at Linguella, not pushed yet. */
export type SavedDrafts = Record<
  string,
  { messages: Record<string, unknown>; version: string }
>;

function uuid(hex: string): string {
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join('-');
}

// The client id is the organization's id followed by the project's.
function projectUrl({ clientId, url }: Connection, path = ''): URL {
  const organization = uuid(clientId.slice(0, 32));
  const project = uuid(clientId.slice(32));
  return new URL(
    `/api/v1/orgs/${organization}/projects/${project}${path}`,
    url,
  );
}

export class RequestError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = 'RequestError';
  }
}

async function request(
  input: URL,
  token: string,
  init: { method?: string; body?: string } = {},
): Promise<unknown> {
  const response = await fetch(input, {
    ...init,
    headers: {
      ...(init.body === undefined
        ? {}
        : { 'Content-Type': 'application/json' }),
      Authorization: `Bearer ${token}`,
    },
  });
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    throw new RequestError(
      response.status,
      isRecord(body) && typeof body['message'] === 'string'
        ? body['message']
        : `Request failed: ${response.status}`,
    );
  }
  return response.json();
}

export async function fetchFiles(
  connection: Connection,
  token: string,
): Promise<{ files: Files; saved: SavedDrafts }> {
  const project = await request(projectUrl(connection), token);
  const catalog = isRecord(project) ? project['catalog'] : null;
  if (!isRecord(catalog) || !isRecord(catalog['languages'])) {
    throw new Error('Unexpected response for the project');
  }
  const files: Files = {};
  const saved: SavedDrafts = {};
  // Each locale is `{ kind: 'ok', data: { messages, draft } }` or
  // `{ kind: 'err', data }`; failed ones are left out.
  // A draft is saved but not pushed yet; it shows as the saved text.
  for (const [locale, result] of Object.entries(catalog['languages'])) {
    if (
      isRecord(result) &&
      result['kind'] === 'ok' &&
      isRecord(result['data']) &&
      isRecord(result['data']['messages'])
    ) {
      const draft = result['data']['draft'];
      if (
        isRecord(draft) &&
        isRecord(draft['messages']) &&
        typeof draft['version'] === 'string'
      ) {
        saved[locale] = {
          messages: draft['messages'],
          version: draft['version'],
        };
      }
      files[locale] = {
        ...result['data']['messages'],
        ...saved[locale]?.messages,
      };
    }
  }
  return { files, saved };
}

/**
 * Saves whole drafts, each with the version of the saved draft it replaces
 * (`null` for none), so one saved in the meantime is a 409 instead of lost.
 */
export async function submitDrafts(
  connection: Connection,
  token: string,
  drafts: Record<
    string,
    { messages: Record<string, unknown>; version: string | null }
  >,
  push: boolean,
): Promise<void> {
  await request(projectUrl(connection, '/catalog'), token, {
    method: 'POST',
    body: JSON.stringify({ immediate_push: push, drafts }),
  });
}
