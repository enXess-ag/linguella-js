# Linguella for JavaScript

Inline editing for your app's translations.

Linguella for JavaScript connects your i18n library (Paraglide, i18next, FormatJS or a custom one) to [Linguella](https://app.linguella.li). Your app keeps translating with its i18n library. In builds with inline editing, translators can click a text on the page, edit it in place and submit the change to your Linguella project.

## Packages

| Package                                  | Description                                                                         |
| ---------------------------------------- | ----------------------------------------------------------------------------------- |
| [`@linguella/core`](packages/core)       | `createLinguella()` and the adapters for Paraglide, i18next, FormatJS and others.   |
| [`@linguella/react`](packages/react)     | `LinguellaProvider`, `useI18n()` and `<Message>` for React 19.                      |
| [`@linguella/vite`](packages/vite)       | Vite plugin that enables inline editing.                                            |
| [`@linguella/next`](packages/next)       | Linguella for Next.js 16: config wrapper and React bindings.                        |
| [`@linguella/next14`](packages/next14)   | Linguella for Next.js 14: config wrapper and React 18 bindings.                     |
| [`@linguella/overlay`](packages/overlay) | The inline editing UI. Loaded by the framework packages; don't install it yourself. |

## Getting started

Follow the guide for your framework:

- React with Vite: [`@linguella/react`](packages/react) and [`@linguella/vite`](packages/vite)
- Next.js 16: [`@linguella/next`](packages/next)
- Next.js 14: [`@linguella/next14`](packages/next14)

Then set up the adapter for your i18n library, as described in [`@linguella/core`](packages/core#adapters).

## Inline editing

Inline editing is enabled per build, with the `inline` option of [`@linguella/vite`](packages/vite) or of `withLinguella()` in [`@linguella/next`](packages/next) and [`@linguella/next14`](packages/next14). Builds without it contain none of the inline editing code.

What translators can do in such a build is described in [`@linguella/overlay`](packages/overlay).

## Contributing

pnpm workspace with the packages in `packages/` and three demos in `examples/`: a Vite + React app using Paraglide, i18next and FormatJS, and a Next 16 and a Next 14 App Router app using i18next.

```sh
pnpm install
pnpm dev        # run the React example
pnpm build      # type-check + build the React example
pnpm typecheck  # type-check all packages
pnpm test       # run the unit tests
pnpm lint
pnpm format
```

Set `LINGUELLA_ENABLE_INLINE_EDITING=1` to enable inline editing in the examples. Add `LINGUELLA_CLIENT_ID` (and optionally `LINGUELLA_URL`) to sign in and edit against a Linguella project. Run the Next examples with `pnpm --filter linguella-example-next16 dev` or `pnpm --filter linguella-example-next14 dev`.

Inside the workspace, the packages resolve to their TypeScript source. Published packages ship the build in `dist/` (`pnpm build:packages`; `publishConfig` points `exports` and `imports` there).

`@linguella/core/internal` is what the framework and overlay packages share, including the headless inline editing runtime. It is not a stable API.

### Releasing

Run `pnpm changeset` to describe a change. On merge to `main`, the release workflow opens a "Version Packages" pull request; merging that publishes all `@linguella/*` packages to npm, at one shared version.

### Writing a framework package

A framework package only wires the runtime into the framework:

1. Take the `linguella` from `createLinguella()` and provide it through the framework's DI.
2. Re-render on `linguella.subscribe`, reading `linguella.getSnapshot()` (it follows the `useSyncExternalStore` contract).
3. Expose `t = linguella.t`, and render messages as `message(data)`.

Inline editing goes in a second entry, picked by the `linguella-inline` condition through a subpath import (see `#linguella-mode` in `packages/react/package.json`), so builds without it don't ship it:

1. Narrow the runtime with `isInlineRuntime()` from `@linguella/core/internal`.
2. With server rendering, render plain `message(data)` until hydration has finished, so the first browser render matches the server's HTML. The server only has the plain runtime.
3. Render each message as `runtime.textOf(message, data).text`:
   - wrap it in `<span data-linguella-message>`, adding `data-linguella-edited` when `edited`
   - register the element with `runtime.track(element, { message, data })`; it returns its cleanup
4. On mount, call `mountOverlay(runtime)` from a dynamic `import('@linguella/overlay')`, and call what it returns on unmount.

## License

[MIT](LICENSE)
