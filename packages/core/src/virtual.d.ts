/** Served by the `@linguella/vite` plugin, only when inline editing is on. */
declare module 'virtual:linguella/options' {
  export const connection: { clientId: string; url: string } | null;
}
