// Scheduled function: deletes every Across Legal response (both modes) once PURGE_AFTER has passed.
// It touches only the Across Legal store. Questions and settings stay. It does nothing before that moment.

import { getStore } from './lib/vendor/blobs.mjs';
import { purgeResponses } from './lib/poll-core.mjs';
import { STORE_NAME, PURGE_AFTER } from './lib/across-event.mjs';

export default async () => {
  if (Date.now() < PURGE_AFTER) return new Response('not yet');
  const store = getStore({ name: STORE_NAME, consistency: 'strong' });
  const { removed } = await purgeResponses(store);
  console.log('across-legal cleanup removed', removed);
  return new Response('removed ' + removed);
};

export const config = { schedule: '@hourly' };
