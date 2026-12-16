-- BiblioNexo Social Schema: Community Book Reviews & Likes

create table if not exists public.book_reviews (
  id uuid primary key default gen_random_uuid(),
  book_key text not null,
  book_id text,
  book_title text not null,
  book_author text default '',
  book_cover_url text default '',
  user_id uuid not null references public.profiles(id) on delete cascade,
  rating integer default 0 check (rating >= 0 and rating <= 5),
  review_text text not null,
  has_spoiler boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(book_key, user_id)
);

create index if not exists book_reviews_book_key_idx on public.book_reviews(book_key);
create index if not exists book_reviews_created_at_idx on public.book_reviews(created_at desc);

create table if not exists public.review_likes (
  review_id uuid not null references public.book_reviews(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (review_id, user_id)
);

alter table public.book_reviews enable row level security;
alter table public.review_likes enable row level security;

drop policy if exists "Public reviews are viewable" on public.book_reviews;
create policy "Public reviews are viewable" on public.book_reviews
  for select using (true);

drop policy if exists "Users insert own reviews" on public.book_reviews;
create policy "Users insert own reviews" on public.book_reviews
  for insert with check (auth.uid() = user_id);

drop policy if exists "Users update own reviews" on public.book_reviews;
create policy "Users update own reviews" on public.book_reviews
  for update using (auth.uid() = user_id);

drop policy if exists "Users delete own reviews" on public.book_reviews;
create policy "Users delete own reviews" on public.book_reviews
  for delete using (auth.uid() = user_id);

drop policy if exists "Likes viewable by everyone" on public.review_likes;
create policy "Likes viewable by everyone" on public.review_likes
  for select using (true);

drop policy if exists "Users insert own likes" on public.review_likes;
create policy "Users insert own likes" on public.review_likes
  for insert with check (auth.uid() = user_id);

drop policy if exists "Users delete own likes" on public.review_likes;
create policy "Users delete own likes" on public.review_likes
  for delete using (auth.uid() = user_id);
