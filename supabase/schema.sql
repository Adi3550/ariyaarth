-- Run once in the Supabase SQL editor of a new project.
-- Visitors may read published products and add an action count. Only people listed in `admins` may change anything.

create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.admins enable row level security;
create policy "admins see their own row" on public.admins for select to authenticated using (user_id = auth.uid());

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 2 and 120),
  category text not null check (category in ('t-shirts','trackpants','joggers','shorts','innerwear','sportswear','socks','handkerchiefs')),
  brand text check (char_length(brand) <= 60),
  gender text check (gender in ('Men','Women','Unisex')),
  colours text[] not null default '{}',
  sizes text[] not null default '{}',
  pack_quantity integer check (pack_quantity between 1 and 10000),
  minimum_order text check (char_length(minimum_order) <= 80),
  stock text not null default 'available' check (stock in ('available','limited','out')),
  is_new boolean not null default false,
  description text not null default '' check (char_length(description) <= 1000),
  photos jsonb not null default '[]' check (jsonb_typeof(photos) = 'array' and jsonb_array_length(photos) <= 8),
  published boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.products enable row level security;
create policy "anyone reads published products" on public.products for select using (published or public.is_admin());
create policy "admins add products" on public.products for insert to authenticated with check (public.is_admin());
create policy "admins change products" on public.products for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins delete products" on public.products for delete to authenticated using (public.is_admin());

create table public.events (
  id bigint generated always as identity primary key,
  action text not null check (action in ('whatsapp_click','call_click','form_sent','catalogue_download')),
  page text not null check (char_length(page) <= 200),
  at timestamptz not null default now()
);
create index events_at on public.events (at);
alter table public.events enable row level security;
create policy "anyone adds a count" on public.events for insert to anon, authenticated with check (true);
create policy "admins read counts" on public.events for select to authenticated using (public.is_admin());

grant select on public.products to anon;
grant select, insert, update, delete on public.products to authenticated;
grant select on public.admins to authenticated;
revoke all on public.events from anon, authenticated;
grant insert (action, page) on public.events to anon, authenticated;
grant select on public.events to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('products', 'products', true, 3145728, array['image/webp', 'image/jpeg']);
create policy "admins add photos" on storage.objects for insert to authenticated with check (bucket_id = 'products' and public.is_admin());
create policy "admins see photos" on storage.objects for select to authenticated using (bucket_id = 'products' and public.is_admin());
create policy "admins delete photos" on storage.objects for delete to authenticated using (bucket_id = 'products' and public.is_admin());
