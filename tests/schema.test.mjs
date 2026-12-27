// Runs the real schema in an in-memory Postgres and checks who can do what.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const ADMIN = '00000000-0000-0000-0000-000000000001';
const OTHER = '00000000-0000-0000-0000-000000000002';
const db = new PGlite();
await db.exec(`
  create role anon; create role authenticated;
  create schema auth; create schema storage;
  grant usage on schema public, auth, storage to anon, authenticated;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.uid', true), '')::uuid $$;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id serial primary key, bucket_id text, name text);
  alter table storage.objects enable row level security;
  grant all on storage.objects to anon, authenticated; grant usage on sequence storage.objects_id_seq to anon, authenticated;
  -- Supabase grants every new public table to both roles, so the schema must be safe with that too
  alter default privileges in schema public grant all on tables to anon, authenticated;
`);
await db.exec(readFileSync(new URL('../supabase/schema.sql', import.meta.url), 'utf8'));
await db.exec(`insert into auth.users values ('${ADMIN}'), ('${OTHER}'); insert into public.admins values ('${ADMIN}');
  insert into public.products (slug, name, category, published) values ('shown', 'Shown', 'socks', true), ('draft', 'Draft', 'socks', false);`);

const as = (role, uid, sql) => db.transaction(async (tx) => {
  await tx.exec(`set local role ${role}; set local app.uid = '${uid ?? ''}';`);
  return tx.query(sql);
});
const add = "insert into public.products (slug, name, category) values ('x', 'New one', 'socks')";

test('visitors read published products only', async () => {
  assert.deepEqual((await as('anon', null, 'select slug from public.products')).rows, [{ slug: 'shown' }]);
});
test('visitors cannot add, change or delete products', async () => {
  await assert.rejects(as('anon', null, add));
  for (const sql of ["update public.products set stock = 'out'", 'delete from public.products']) {
    const n = await as('anon', null, sql).then((r) => r.affectedRows, () => 0);
    assert.equal(n, 0, sql);
  }
});
test('a login that is not an admin can change nothing', async () => {
  await assert.rejects(as('authenticated', OTHER, add));
  assert.equal((await as('authenticated', OTHER, "update public.products set stock = 'out'")).affectedRows, 0);
  await assert.rejects(as('authenticated', OTHER, `insert into public.admins values ('${OTHER}')`));
  await assert.rejects(as('authenticated', OTHER, "insert into storage.objects (bucket_id, name) values ('products', 'a.jpg')"));
});
test('an admin can add, change stock and see drafts', async () => {
  await as('authenticated', ADMIN, add);
  assert.equal((await as('authenticated', ADMIN, "update public.products set stock = 'limited' where slug = 'x'")).affectedRows, 1);
  assert.equal((await as('authenticated', ADMIN, 'select * from public.products')).rows.length, 3);
  await as('authenticated', ADMIN, "insert into storage.objects (bucket_id, name) values ('products', 'a.jpg')");
});
test('visitors add counts but cannot read or backdate them', async () => {
  await as('anon', null, "insert into public.events (action, page) values ('call_click', '/')");
  await assert.rejects(as('anon', null, "insert into public.events (action, page) values ('anything', '/')"));
  await assert.rejects(as('anon', null, "insert into public.events (action, page, at) values ('call_click', '/', '2020-01-01')"));
  assert.equal((await as('anon', null, 'select * from public.events').catch(() => ({ rows: [] }))).rows.length, 0);
  assert.equal((await as('authenticated', ADMIN, 'select * from public.events')).rows.length, 1);
});
