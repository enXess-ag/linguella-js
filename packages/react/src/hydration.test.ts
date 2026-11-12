import { act, createElement } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { custom } from '@linguella/core/adapters/custom';
import { createInlineLinguella } from '@linguella/core/internal';
import { expect, it, vi } from 'vitest';

import { LinguellaProvider, Message } from './react';

// The inline build, as the `linguella-inline` condition would pick it.
vi.mock('#linguella-mode', () => import('./inline'));

it('hydrates the server HTML, then switches to inline editing', async () => {
  const { messages: m, config } = custom<{ hi: undefined }>({
    translate: () => 'Hi',
    locales: ['en'],
    getLocale: () => 'en',
    setLocale: () => {},
  });
  const linguella = createInlineLinguella(config);
  const app = () =>
    createElement(
      LinguellaProvider,
      { linguella },
      createElement(Message, { message: m.hi }),
    );

  const container = document.createElement('div');
  container.innerHTML = renderToString(app());
  expect(container.innerHTML).toBe('Hi');

  const onRecoverableError = vi.fn<(error: unknown) => void>();
  // React's flag for using act() outside of a test renderer.
  Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true);
  await act(async () => {
    hydrateRoot(container, app(), { onRecoverableError });
    await Promise.resolve();
  });

  expect(onRecoverableError).not.toHaveBeenCalled();
  expect(container.innerHTML).toBe('<span data-linguella-message="">Hi</span>');
});
