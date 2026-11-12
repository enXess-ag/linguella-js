import type { Connection } from '../config';
import { isRecord } from '../guards';

/** Locale → key → saved value. */
export type Files = Record<string, Record<string, unknown>>;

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
): Promise<Files> {
  const project = await request(projectUrl(connection), token);
  const translations = isRecord(project) ? project['translations'] : null;
  if (!isRecord(translations) || !isRecord(translations['files'])) {
    throw new Error('Unexpected response for the project');
  }
  const files: Files = {};
  // Each locale is `{ kind: 'ok', data: { keys } }` or `{ kind: 'err', data }`;
  // failed ones are left out.
  for (const [locale, result] of Object.entries(translations['files'])) {
    if (
      isRecord(result) &&
      result['kind'] === 'ok' &&
      isRecord(result['data']) &&
      isRecord(result['data']['keys'])
    ) {
      files[locale] = result['data']['keys'];
    }
  }
  return files;
}

export async function submitFiles(
  connection: Connection,
  token: string,
  files: Files,
): Promise<void> {
  const body = Object.fromEntries(
    Object.entries(files).map(([locale, keys]) => [locale, { keys }]),
  );
  await request(projectUrl(connection, '/translations'), token, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}
