-- 제주다실 가입자·추천 기록 (Supabase)
-- Supabase 대시보드 > SQL Editor 에 붙여 넣고 한 번 실행하면 표, 접근 규칙(RLS), 검사가 만들어져요.
-- 비밀번호는 Supabase Auth 가 bcrypt 해시로 auth.users 에 저장해요. 여기서는 다루지 않아요.
-- 아이디는 '아이디@jeju-dasil.invalid' 형태의 가짜 이메일로 Auth 에 넣어요(메일은 가지 않아요).

-- 1. 아이디 목록 -------------------------------------------------------------
create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  username   text not null unique check (username ~ '^[a-z0-9_]{4,20}$'),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
create policy "내 프로필만 읽기" on public.profiles
  for select to authenticated using (id = (select auth.uid()));

-- 가입하면 아이디를 profiles 에 자동으로 넣어요. 우리 형식의 가짜 이메일이 아니면 가입을 막아요.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.email is null or split_part(new.email, '@', 2) <> 'jeju-dasil.invalid' then
    raise exception 'bad_signup';
  end if;
  insert into public.profiles (id, username) values (new.id, split_part(new.email, '@', 1));
  return new;
end $$;
revoke all on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. 추천 기록 ---------------------------------------------------------------
create table public.records (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  source     text not null check (source in ('chat', 'today')),
  method     text not null check (method in ('ai', 'rule')),
  cond_move  text check (char_length(cond_move) <= 30),
  cond_time  text check (char_length(cond_time) <= 30),
  cond_who   text check (char_length(cond_who) <= 30),
  cond_area  text check (char_length(cond_area) <= 30),
  cond_extra text[] not null default '{}' check (cardinality(cond_extra) <= 8),
  places     jsonb not null check (jsonb_typeof(places) = 'array' and jsonb_array_length(places) between 1 and 3),
  memo       text check (char_length(memo) <= 300),
  chosen     boolean not null default false
);
create index records_user_time on public.records (user_id, created_at desc);
alter table public.records enable row level security;

-- 화면에서 쓸 수 있는 칸만 열어요. user_id·id·created_at 은 서버가 채우고, 고칠 수 있는 칸은 chosen 하나예요.
revoke all on public.records from anon, authenticated;
grant select, delete on public.records to authenticated;
grant insert (source, method, cond_move, cond_time, cond_who, cond_area, cond_extra, places, memo) on public.records to authenticated;
grant update (chosen) on public.records to authenticated;

create policy "내 기록만 읽기" on public.records
  for select to authenticated using (user_id = (select auth.uid()));
create policy "내 기록만 쓰기" on public.records
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "내 기록만 고치기" on public.records
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "내 기록만 지우기" on public.records
  for delete to authenticated using (user_id = (select auth.uid()));

-- 저장 전에 찻집 목록과 조건 글자를 검사하고, 한 사람당 100개까지만 받아요.
create function public.check_record() returns trigger
language plpgsql security definer set search_path = '' as $$
declare p jsonb; x text;
begin
  foreach x in array new.cond_extra loop
    if x is null or char_length(x) > 30 then raise exception 'bad_extra'; end if;
  end loop;
  for p in select * from jsonb_array_elements(new.places) loop
    if jsonb_typeof(p) <> 'object'
       or coalesce(p->>'order', '') !~ '^[1-3]$'
       or coalesce(p->>'id', '') !~ '^[a-z0-9-]{1,40}$'
       or char_length(coalesce(p->>'name', '')) not between 1 and 40
       or char_length(coalesce(p->>'reason', '')) > 200
       or (select count(*) from jsonb_object_keys(p) k where k not in ('order', 'id', 'name', 'reason')) > 0 then
      raise exception 'bad_place';
    end if;
  end loop;
  if (select count(*) from public.records where user_id = new.user_id) >= 100 then
    raise exception 'record_limit';
  end if;
  return new;
end $$;
revoke all on function public.check_record() from public, anon, authenticated;
create trigger check_record before insert on public.records
  for each row execute function public.check_record();

-- 3. 내 찻집 (찜, 다녀왔어요) --------------------------------------------------
-- 로그인한 사람만 씁니다. 로그인 없이 쓰면 브라우저(localStorage "mine")에만 남아요.
create table public.my_places (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  house_id   text not null check (house_id ~ '^[a-z0-9-]{1,40}$'),
  fav        boolean not null default false,
  been_on    date,
  updated_at timestamptz not null default now(),
  primary key (user_id, house_id),
  check (fav or been_on is not null)
);
alter table public.my_places enable row level security;
revoke all on public.my_places from anon, authenticated;
grant select, delete on public.my_places to authenticated;
grant insert (house_id, fav, been_on) on public.my_places to authenticated;
grant update (house_id, fav, been_on) on public.my_places to authenticated;

create policy "내 찻집만 읽기" on public.my_places
  for select to authenticated using (user_id = (select auth.uid()));
create policy "내 찻집만 넣기" on public.my_places
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "내 찻집만 고치기" on public.my_places
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "내 찻집만 지우기" on public.my_places
  for delete to authenticated using (user_id = (select auth.uid()));

-- 고친 때를 남기고, 한 사람당 200곳까지만 받아요.
create function public.check_my_place() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.updated_at := now();
  if new.been_on is not null and (new.been_on < date '2020-01-01' or new.been_on > current_date + 1) then
    raise exception 'bad_date';
  end if;
  if tg_op = 'INSERT' and (select count(*) from public.my_places where user_id = new.user_id) >= 200 then
    raise exception 'place_limit';
  end if;
  return new;
end $$;
revoke all on function public.check_my_place() from public, anon, authenticated;
create trigger check_my_place before insert or update on public.my_places
  for each row execute function public.check_my_place();
