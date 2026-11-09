import type { ReactNode } from 'react';

import { Demo } from './demo';

/** A Server Component; the translated parts are client components. */
export default function Page(): ReactNode {
  return (
    <>
      <h1>Next 16</h1>
      <Demo />
    </>
  );
}
