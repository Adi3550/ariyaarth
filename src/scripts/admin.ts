import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Product } from '../lib/catalogue';

type Row = Product & { id: string; published: boolean };
type Photo = { src: string; small: string };

const url = import.meta.env.PUBLIC_SUPABASE_URL;
const key = import.meta.env.PUBLIC_SUPABASE_ANON_KEY;
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const screens = ['setup', 'login', 'home', 'edit'];
const show = (id: string) => {
  screens.forEach((s) => ($(s).hidden = s !== id));
  $('logout').hidden = id === 'setup' || id === 'login';
  window.scrollTo(0, 0);
};
const say = (text: string, bad = false) => {
  const el = $('say');
  el.textContent = text;
  el.classList.toggle('bad', bad);
  el.hidden = !text;
  if (text) el.focus();
};

if (!url || !key) show('setup');
else start(createClient(url, key));

function start(db: SupabaseClient) {
  const form = $<HTMLFormElement>('edit');
  let rows: Row[] = [];
  let current: Row | null = null;
  let photos: Photo[] = [];

  const busy = async (button: HTMLButtonElement, work: () => Promise<void>) => {
    button.disabled = true;
    try {
      await work();
    } catch (e) {
      say(e instanceof Error ? e.message : (e as { message?: string }).message ?? 'Something went wrong. Nothing was saved.', true);
    } finally {
      button.disabled = false;
    }
  };

  async function enter() {
    const { data: admin, error } = await db.rpc('is_admin');
    if (error) throw error;
    if (admin !== true) {
      await db.auth.signOut();
      show('login');
      return say('This login is not allowed to manage the website.', true);
    }
    await load();
    show('home');
  }

  async function load() {
    const { data, error } = await db.from('products').select('*').order('name');
    if (error) throw error;
    rows = data as Row[];
    $('rows').replaceChildren(...rows.map(line));
    if (!rows.length) $('rows').append(Object.assign(document.createElement('li'), { textContent: 'No products yet.', style: 'display:block' }));
    const since = new Date(Date.now() - 30 * 864e5).toISOString();
    const names = { whatsapp_click: 'WhatsApp clicks', call_click: 'Calls', form_sent: 'Forms sent', catalogue_download: 'Catalogue downloads' };
    const counts = await Promise.all(
      Object.entries(names).map(async ([action, label]) => {
        const { count, error } = await db.from('events').select('id', { count: 'exact', head: true }).eq('action', action).gte('at', since);
        return [label, error ? 'Not available' : String(count ?? 0)];
      }),
    );
    $('counts').replaceChildren(
      ...counts.map(([label, n]) => {
        const div = document.createElement('div');
        div.append(Object.assign(document.createElement('dt'), { textContent: label }), Object.assign(document.createElement('dd'), { textContent: n }));
        return div;
      }),
    );
  }

  function line(p: Row) {
    const li = document.createElement('li');
    const pic = document.createElement(p.photos[0] ? 'img' : 'span');
    pic.className = 'pic';
    if (pic instanceof HTMLImageElement) Object.assign(pic, { src: p.photos[0].small, alt: '' });
    const text = document.createElement('div');
    text.append(Object.assign(document.createElement('strong'), { textContent: p.name }), document.createElement('br'), p.published ? 'On the website' : 'Hidden');
    const stock = $<HTMLSelectElement>('stock').cloneNode(true) as HTMLSelectElement;
    stock.removeAttribute('id');
    stock.removeAttribute('name');
    stock.value = p.stock;
    stock.setAttribute('aria-label', `Stock for ${p.name}`);
    stock.addEventListener('change', async () => {
      stock.disabled = true;
      const { error } = await db.from('products').update({ stock: stock.value, updated_at: new Date().toISOString() }).eq('id', p.id);
      stock.disabled = false;
      if (error) {
        stock.value = p.stock;
        return say(`Stock was not saved: ${error.message}`, true);
      }
      p.stock = stock.value as Row['stock'];
      say(`Stock saved for ${p.name}.`);
    });
    const edit = Object.assign(document.createElement('button'), { className: 'btn', textContent: 'Edit', type: 'button' });
    edit.setAttribute('aria-label', `Edit ${p.name}`);
    edit.addEventListener('click', () => open(p));
    li.append(pic, text, stock, edit);
    return li;
  }

  function open(p: Row | null) {
    say('');
    current = p;
    form.reset();
    photos = p ? [...p.photos] : [];
    $('edit-title').textContent = p ? 'Edit product' : 'Add product';
    $('remove').hidden = !p;
    $('sure').hidden = true;
    if (p) {
      for (const k of ['name', 'category', 'brand', 'gender', 'stock', 'pack_quantity', 'minimum_order', 'description'] as const) (form.elements.namedItem(k) as HTMLInputElement).value = String(p[k] ?? '');
      for (const k of ['colours', 'sizes'] as const) (form.elements.namedItem(k) as HTMLInputElement).value = p[k].join(', ');
      for (const k of ['is_new', 'published'] as const) (form.elements.namedItem(k) as HTMLInputElement).checked = p[k];
    }
    drawPhotos();
    show('edit');
  }

  function drawPhotos() {
    $('photos').replaceChildren(
      ...photos.map((ph, i) => {
        const li = document.createElement('li');
        const drop = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Remove' });
        drop.setAttribute('aria-label', `Remove photo ${i + 1}`);
        drop.addEventListener('click', () => { photos.splice(i, 1); drawPhotos(); });
        li.append(Object.assign(document.createElement('img'), { src: ph.small, alt: `Photo ${i + 1}` }), drop);
        return li;
      }),
    );
  }

  /** Shrinks a phone photo before upload, which also strips its location data. */
  async function shrink(file: File, width: number): Promise<Blob> {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const scale = Math.min(1, width / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * scale);
    c.height = Math.round(bmp.height * scale);
    c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.8));
    if (!blob) throw new Error(`Could not read ${file.name}.`);
    return blob;
  }

  $('files').addEventListener('change', async (e) => {
    const input = e.target as HTMLInputElement;
    const save = form.querySelector<HTMLButtonElement>('[type=submit]')!;
    await busy(save, async () => {
      for (const file of input.files ?? []) {
        if (photos.length >= 8) throw new Error('A product can have 8 photos at most.');
        say(`Uploading ${file.name}…`);
        const id = crypto.randomUUID();
        const put = async (name: string, width: number) => {
          const { error } = await db.storage.from('products').upload(name, await shrink(file, width), { contentType: 'image/jpeg', cacheControl: '31536000' });
          if (error) throw error;
          return db.storage.from('products').getPublicUrl(name).data.publicUrl;
        };
        photos.push({ src: await put(`${id}-1024.jpg`, 1024), small: await put(`${id}-480.jpg`, 480) });
        drawPhotos();
      }
      say('Photos uploaded. Press “Save product” to keep them.');
    });
    input.value = '';
  });

  const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const split = (v: unknown) => [...new Set(String(v ?? '').split(',').map((s) => s.trim()).filter(Boolean))];

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    busy(form.querySelector<HTMLButtonElement>('[type=submit]')!, async () => {
      const d = new FormData(form);
      const text = (k: string) => String(d.get(k) ?? '').trim();
      const name = text('name');
      const base = slugify(name) || 'product';
      let slug = current?.slug ?? base;
      if (!current) for (let n = 2; rows.some((r) => r.slug === slug); n++) slug = `${base}-${n}`;
      const values = {
        slug, name, category: text('category'), brand: text('brand') || null, gender: text('gender') || null,
        colours: split(d.get('colours')), sizes: split(d.get('sizes')), pack_quantity: Number(text('pack_quantity')) || null,
        minimum_order: text('minimum_order') || null, stock: text('stock'), description: text('description'), photos,
        is_new: d.has('is_new'), published: d.has('published'), updated_at: new Date().toISOString(),
      };
      // select() proves a row was written: without it a refused update looks like success
      const q = current ? db.from('products').update(values).eq('id', current.id) : db.from('products').insert(values);
      const { data, error } = await q.select('id');
      if (error) throw error;
      if (!data?.length) throw new Error('Nothing was saved. Please log in again.');
      await load();
      show('home');
      say(`${name} saved.`);
    });
  });

  $('new').addEventListener('click', () => open(null));
  $('cancel').addEventListener('click', () => { say(''); show('home'); });
  $('remove').addEventListener('click', () => { $('sure').hidden = false; $('no').focus(); });
  $('no').addEventListener('click', () => ($('sure').hidden = true));
  $('yes').addEventListener('click', (e) =>
    busy(e.currentTarget as HTMLButtonElement, async () => {
      const { data, error } = await db.from('products').delete().eq('id', current!.id).select('id');
      if (error) throw error;
      if (!data?.length) throw new Error('Nothing was deleted. Please log in again.');
      const gone = current!.name;
      await load();
      show('home');
      say(`${gone} deleted.`);
    }),
  );
  $('publish').addEventListener('click', (e) =>
    busy(e.currentTarget as HTMLButtonElement, async () => {
      const { error } = await db.functions.invoke('rebuild', { method: 'POST' });
      if (error) throw new Error('The website was not updated. Your changes are still saved here. Try again in a minute.');
      say('Website update started. Visitors will see the changes in a few minutes.');
    }),
  );
  $<HTMLFormElement>('login').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.currentTarget as HTMLFormElement;
    busy(f.querySelector('button')!, async () => {
      const d = new FormData(f);
      const { error } = await db.auth.signInWithPassword({ email: String(d.get('email')), password: String(d.get('password')) });
      if (error) throw new Error('Login failed. Check the email and password.');
      f.reset();
      say('');
      await enter();
    });
  });
  $('logout').addEventListener('click', async () => { await db.auth.signOut(); say(''); show('login'); });

  db.auth.getSession().then(({ data }) => (data.session ? enter() : show('login'))).catch(() => { show('login'); say('Could not connect. Check your internet and reload.', true); });
}
