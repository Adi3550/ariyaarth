// Counts four actions: WhatsApp clicks, calls, forms sent and catalogue downloads.
// No cookies, no visitor id and no typed details: only the action, the page and the time.

const url = import.meta.env.PUBLIC_SUPABASE_URL;
const key = import.meta.env.PUBLIC_SUPABASE_ANON_KEY;

export type Action = 'whatsapp_click' | 'call_click' | 'form_sent' | 'catalogue_download';

export function track(action: Action) {
  document.dispatchEvent(new CustomEvent('track', { detail: action }));
  if (!url || !key) return;
  fetch(`${url}/rest/v1/events`, {
    method: 'POST',
    keepalive: true,
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify({ action, page: location.pathname }),
  }).catch(() => {});
}

export function trackLinks() {
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest?.('a');
    if (!a) return;
    if (a.href.startsWith('https://wa.me/')) track('whatsapp_click');
    else if (a.href.startsWith('tel:')) track('call_click');
    else if (a.pathname.endsWith('/catalogue.pdf')) track('catalogue_download');
  });
}
