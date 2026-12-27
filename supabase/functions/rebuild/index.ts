// Rebuilds the website after an admin presses "Update website".
// The Render deploy address is a secret, so it stays here and never reaches the browser.
import { createClient } from 'npm:@supabase/supabase-js@2';

const headers = {
  'Access-Control-Allow-Origin': 'https://ariyaarth.in',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
};
const reply = (status: number, body: object) =>
  new Response(JSON.stringify(body), { status, headers: { ...headers, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers });
  if (req.method !== 'POST') return reply(405, { error: 'Use POST' });

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  });
  const { data: admin } = await db.rpc('is_admin');
  if (admin !== true) return reply(403, { error: 'Not allowed' });

  const hook = Deno.env.get('RENDER_DEPLOY_HOOK');
  if (!hook) return reply(500, { error: 'RENDER_DEPLOY_HOOK is not set' });
  const res = await fetch(hook, { method: 'POST' });
  return res.ok ? reply(200, { ok: true }) : reply(502, { error: `Render answered ${res.status}` });
});
