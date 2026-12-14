import type { Connection } from '../config';
import { isRecord } from '../guards';

/** Locale → key → saved value, with the user's pending drafts applied. */
export type Files = Record<string, Record<string, unknown>>;

/** Locale → key → value: the changes a draft makes. */
export type Changes = Record<string, Record<string, unknown>>;

/** One of the user's drafts, saved at Linguella but not pushed yet. */
export interface PendingDraft {
  id: string;
  locales: string[];
}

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

function isDraft(value: unknown): value is {
  id: string;
  creator: string;
  created_at: string;
  changes: Record<string, { messages: Record<string, unknown> }>;
} {
  return (
    isRecord(value) &&
    typeof value['id'] === 'string' &&
    typeof value['creator'] === 'string' &&
    typeof value['created_at'] === 'string' &&
    isRecord(value['changes']) &&
    Object.values(value['changes']).every(
      (translations) =>
        isRecord(translations) && isRecord(translations['messages']),
    )
  );
}

/**
 * The project's texts, with the user's own pending drafts applied, oldest
 * first. Other people's drafts wait for review, so they don't show.
 */
export async function fetchFiles(
  connection: Connection,
  token: string,
  user: string,
): Promise<{ files: Files; pending: PendingDraft[] }> {
  const project = await request(projectUrl(connection), token);
  const catalog = isRecord(project) ? project['catalog'] : null;
  const drafts = isRecord(project) ? project['drafts'] : null;
  if (
    !isRecord(catalog) ||
    !isRecord(catalog['languages']) ||
    !Array.isArray(drafts)
  ) {
    throw new Error('Unexpected response for the project');
  }
  const files: Files = {};
  // Each locale is `{ kind: 'ok', data: { messages } }` or
  // `{ kind: 'err', data }`; failed ones are left out.
  for (const [locale, result] of Object.entries(catalog['languages'])) {
    if (
      isRecord(result) &&
      result['kind'] === 'ok' &&
      isRecord(result['data']) &&
      isRecord(result['data']['messages'])
    ) {
      files[locale] = { ...result['data']['messages'] };
    }
  }
  const own = drafts
    .filter((draft) => isDraft(draft))
    .filter((draft) => draft.creator === user)
    .toSorted((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
  for (const draft of own) {
    for (const [locale, { messages }] of Object.entries(draft.changes)) {
      const file = files[locale];
      if (file) Object.assign(file, messages);
    }
  }
  return {
    files,
    pending: own.map(({ id, changes }) => ({
      id,
      locales: Object.keys(changes),
    })),
  };
}

/** Saves the changes as a new draft. */
export async function createDraft(
  connection: Connection,
  token: string,
  changes: Changes,
): Promise<void> {
  await request(projectUrl(connection, '/drafts'), token, {
    method: 'POST',
    body: JSON.stringify({
      immediate_push: false,
      // Empty metadata: the edits leave the files' metadata as it is.
      changes: Object.fromEntries(
        Object.entries(changes).map(([locale, messages]) => [
          locale,
          { messages, metadata: {} },
        ]),
      ),
    }),
  });
}

/** Pushes the drafts to the provider, together as one change. */
export async function pushDrafts(
  connection: Connection,
  token: string,
  ids: string[],
): Promise<void> {
  await request(projectUrl(connection, '/:push'), token, {
    method: 'POST',
    body: JSON.stringify({ drafts: ids }),
  });
}
