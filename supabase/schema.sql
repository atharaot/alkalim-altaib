-- مرجع فقط: هذا ما تم تنفيذه على مشروع alkalim-altayyib (الأحاديث الأولية موجودة في القاعدة).
create table public.profiles(id uuid primary key references auth.users on delete cascade, email text,
  role text not null default 'user' check (role in ('user','admin')), created_at timestamptz default now());
create table public.content(id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('hadith','sunnah','quran','tafsir','science','article','azkar')),
  title text not null, body text not null, source text, grade text, category text,
  status text not null default 'draft' check (status in ('draft','published')),
  featured boolean default false, search_text text, created_at timestamptz default now());
create index content_type_status_idx on public.content(type,status);
alter table public.profiles enable row level security; alter table public.content enable row level security;
create function public.is_admin() returns boolean language sql security definer stable set search_path=public as
$$ select exists(select 1 from public.profiles where id=auth.uid() and role='admin') $$;
create function public.ar_strip(t text) returns text language sql immutable set search_path=public as
$$ select translate(regexp_replace(coalesce(t,''), '[\u064B-\u065F\u0670\u0640\u06D6-\u06ED]', '', 'g'), 'إأآٱىة', 'اااايه') $$;
create function public.content_search() returns trigger language plpgsql set search_path=public as
$$ begin new.search_text := public.ar_strip(coalesce(new.title,'')||' '||coalesce(new.body,'')||' '||coalesce(new.source,'')||' '||coalesce(new.category,'')); return new; end $$;
create trigger content_search_trg before insert or update on public.content for each row execute function public.content_search();
create function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as
$$ begin insert into public.profiles(id,email) values(new.id,new.email); return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
revoke execute on function public.handle_new_user() from public, anon, authenticated;
create policy "own profile" on public.profiles for select using (id = (select auth.uid()));
create policy "read published" on public.content for select using (status='published' or public.is_admin());
create policy "admin writes" on public.content for all using (public.is_admin()) with check (public.is_admin());
