-- BiblioNexo Supabase Schema (profiles, books, RLS & book-covers storage)

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  display_name text default '',
  avatar_url text default '',
  theme_id text default 'nexo-editorial',
  decor jsonb default '{"candle":true,"plant":true,"fairyLights":true,"mug":true}'::jsonb,
  is_public boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  constraint username_format check (username ~ '^[a-z0-9_]{3,24}$')
);

create table if not exists public.books (
  id text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  author text default 'Autor desconocido',
  publisher text default '',
  synopsis text default '',
  page_count integer default 260,
  isbn text default '',
  cover_url text default '',
  spine_url text,
  back_cover_url text,
  spine_color text default '#2d221c',
  accent_color text default '#F5D000',
  text_color text default '#f5efe6',
  sprayed_edge_color text,
  reading_status text default 'unread',
  rating integer default 0,
  notes text default '',
  review text default '',
  shelf_index integer default 0,
  sort_order integer default 0,
  display_mode text default 'spine',
  nexo_id text,
  is_nexo_edition boolean default false,
  store_url text,
  genre text,
  created_at bigint default (extract(epoch from now()) * 1000)::bigint
);

create index if not exists books_user_id_idx on public.books(user_id);

alter table public.profiles enable row level security;
alter table public.books enable row level security;
