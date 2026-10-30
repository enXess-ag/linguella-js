import { withLinguella } from '@linguella/next14/config';

const clientId = process.env.LINGUELLA_CLIENT_ID ?? '';
const url = process.env.LINGUELLA_URL ?? '';

export default withLinguella(
  { reactStrictMode: true },
  {
    inline: process.env.LINGUELLA_ENABLE_INLINE_EDITING === '1',
    // Optional: enables signing in and editing against a Linguella project.
    connection:
      clientId === ''
        ? undefined
        : { clientId, url: url === '' ? 'https://linguella.enxess.li' : url },
  },
);
