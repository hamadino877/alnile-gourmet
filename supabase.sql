-- ════════════════════════════════════════════════════════════════
--  النيل جورمية - إعداد قاعدة البيانات (نفّذه مرة واحدة)
--  Supabase → SQL Editor → New query → الصق الملف كله → Run
-- ════════════════════════════════════════════════════════════════

-- المنتجات
create table if not exists public.products (
  id         text primary key,
  cid        text not null,
  name_ar    text not null,
  name_en    text not null default '',
  price      numeric(10,2) not null default 0,
  variants   jsonb,
  image_url  text,
  available  boolean not null default true,
  featured   boolean not null default false,
  sort       int not null default 0,
  created_at timestamptz not null default now()
);

-- إعدادات الموقع (صورة الغلاف والشعار)
create table if not exists public.settings (
  key   text primary key,
  value text
);

alter table public.products enable row level security;
alter table public.settings enable row level security;

-- الجميع يقرأ، والمسؤول المسجّل فقط يعدّل
drop policy if exists "public read products"  on public.products;
drop policy if exists "admin write products"  on public.products;
drop policy if exists "public read settings"  on public.settings;
drop policy if exists "admin write settings"  on public.settings;

create policy "public read products" on public.products for select using (true);
create policy "admin write products" on public.products for all to authenticated using (true) with check (true);
create policy "public read settings" on public.settings for select using (true);
create policy "admin write settings" on public.settings for all to authenticated using (true) with check (true);

-- مخزن الصور (عام للقراءة)
insert into storage.buckets (id, name, public)
values ('menu-images', 'menu-images', true)
on conflict (id) do update set public = true;

drop policy if exists "admin upload images" on storage.objects;
drop policy if exists "admin update images" on storage.objects;
drop policy if exists "admin delete images" on storage.objects;

create policy "admin upload images" on storage.objects for insert to authenticated with check (bucket_id = 'menu-images');
create policy "admin update images" on storage.objects for update to authenticated using (bucket_id = 'menu-images');
create policy "admin delete images" on storage.objects for delete to authenticated using (bucket_id = 'menu-images');
