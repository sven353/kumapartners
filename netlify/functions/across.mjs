// Engagement poll API for Across Legal (Jungle Sessions, 17 Dec 2026). All routes live under /api/across/*.
// Same logic as the PPI poll (lib/poll-core.mjs), but a separate Blobs store and a fixed event definition
// (lib/across-event.mjs), so the two events cannot see each other's questions, votes or state.
//
// Environment variables: the same ones as the PPI poll. POLL_ADMIN_KEY (presenter passphrase, shared on purpose;
// the data of the two events stays separate because each has its own store) and optionally POLL_MOD_KEY.

import { getStore } from './lib/vendor/blobs.mjs';
import { handle } from './lib/poll-core.mjs';
import { STORE_NAME, OPTIONS } from './lib/across-event.mjs';

const HEAD = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' };
const reply = (status, body) => new Response(JSON.stringify(body), { status, headers: HEAD });

export default async (req) => {
  const url = new URL(req.url);
  const route = url.pathname.replace(/^\/api\/across\/?/, '').replace(/\/$/, '');
  let body = null;
  if (req.method === 'POST') {
    const text = await req.text();
    if (text.length > 70000) return reply(413, { error: 'too_large' });
    try {
      body = text ? JSON.parse(text) : {};
    } catch {
      return reply(400, { error: 'bad_json' });
    }
  }
  const store = getStore({ name: STORE_NAME, consistency: 'strong' });
  const env = { POLL_ADMIN_KEY: process.env.POLL_ADMIN_KEY, POLL_MOD_KEY: process.env.POLL_MOD_KEY };
  const out = await handle(
    { method: req.method, route, query: Object.fromEntries(url.searchParams), body, adminKey: req.headers.get('x-poll-key') || '' },
    store,
    env,
    OPTIONS
  );
  return reply(out.status, out.body);
};

export const config = { path: '/api/across/*' };
