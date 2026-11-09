import { describe, expectTypeOf, it } from 'vitest';

import { custom } from './adapters/custom';
import type { MessageId } from './adapters/messages';
import { plainT } from './runtime';
import type { MessageArgs, MessageData, MessageDataProp } from './types';

describe('message types', () => {
  it('reads a message function’s data', () => {
    expectTypeOf<MessageData<() => string>>().toEqualTypeOf<undefined>();
    expectTypeOf<MessageData<(data: { n: number }) => string>>().toEqualTypeOf<{
      n: number;
    }>();
    expectTypeOf<MessageData<(data?: { n: number }) => string>>().toEqualTypeOf<
      { n: number } | undefined
    >();
    // Paraglide's messages without inputs take `{}`.
    expectTypeOf<
      MessageData<(inputs: {}, options?: object) => string>
    >().toEqualTypeOf<undefined>();
  });

  it('makes data required, optional or absent', () => {
    expectTypeOf<MessageArgs<undefined>>().toEqualTypeOf<[]>();
    expectTypeOf<MessageArgs<{ n: number }>>().toEqualTypeOf<
      [data: { n: number }]
    >();
    expectTypeOf<MessageArgs<{ n: number } | undefined>>().toEqualTypeOf<
      [data?: { n: number }]
    >();
    expectTypeOf<MessageArgs<{ n?: number }>>().toEqualTypeOf<
      [data?: { n?: number }]
    >();
  });

  it('turns the arguments into a component prop', () => {
    expectTypeOf<MessageDataProp<undefined>>().toEqualTypeOf<{
      data?: never;
    }>();
    expectTypeOf<MessageDataProp<{ n: number }>>().toEqualTypeOf<{
      data: { n: number };
    }>();
    expectTypeOf<MessageDataProp<{ n: number } | undefined>>().toEqualTypeOf<{
      data?: { n: number };
    }>();
    // oxlint-disable-next-line typescript/no-explicit-any -- untyped messages
    expectTypeOf<MessageDataProp<any>>().toEqualTypeOf<{ data?: unknown }>();
  });

  it('checks t() calls against the message', () => {
    const { messages: m } = custom<{
      none: undefined;
      required: { n: number };
      optional: { n: number } | undefined;
    }>({
      translate: () => '',
      locales: [],
      getLocale: () => '',
      setLocale() {},
    });

    plainT(m.none);
    plainT(m.required, { n: 1 });
    plainT(m.optional);
    plainT(m.optional, { n: 1 });
    // @ts-expect-error -- data is required
    plainT(m.required);
    // @ts-expect-error -- no data allowed
    plainT(m.none, { n: 1 });
  });

  it('leaves out keys that can’t be messages', () => {
    expectTypeOf<
      MessageId<{ ok: undefined; then: undefined; constructor: undefined }>
    >().toEqualTypeOf<'ok'>();
  });
});
