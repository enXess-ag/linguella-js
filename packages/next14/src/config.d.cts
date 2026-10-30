export interface LinguellaOptions {
  /**
   * Builds the browser bundle with the inspector and editor overlay. Off,
   * none of their code ends up in the bundle. On, production builds are not
   * minified.
   */
  inline?: boolean | undefined;
  /** The Linguella project to sign in to and edit; without it, inspect only. */
  connection?:
    | {
        /** From the project's settings on Linguella. */
        clientId: string;
        /** Where Linguella runs, e.g. `https://app.linguella.com`. */
        url: string;
      }
    | undefined;
}

/** Wraps your Next 14 config to add Linguella. */
export function withLinguella<C extends object>(
  nextConfig: C,
  options?: LinguellaOptions,
): C;
