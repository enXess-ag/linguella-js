/** For the build plugins: no browser code. */

export interface Connection {
  /** The 64-character client id from the project's settings on Linguella. */
  clientId: string;
  /** Where Linguella runs, e.g. `https://app.linguella.li`. */
  url: string;
}

/** Fails a build on a mistyped connection, instead of a 404 when signing in. */
export function checkConnection({ clientId, url }: Connection): void {
  if (!/^[\da-f]{64}$/iu.test(clientId)) {
    throw new Error(
      `linguella: connection.clientId must be the 64-character client id from your project's settings on Linguella, got "${clientId}".`,
    );
  }
  if (!URL.canParse(url)) {
    throw new Error(`linguella: connection.url is not a URL: "${url}".`);
  }
}
