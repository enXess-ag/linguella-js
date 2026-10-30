'use client';

import type { ReactNode } from 'react';
import type { AnyMessage } from '@linguella/core';

import type { MessageImplProps, MessageProps, Mode } from './types';

function PlainMessage<F extends AnyMessage>(props: MessageProps<F>): ReactNode;
function PlainMessage({ message, data }: MessageImplProps): ReactNode {
  return message(data);
}

export const mode: Mode = { Message: PlainMessage, mount: undefined };
