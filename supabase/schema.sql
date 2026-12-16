-- =====================================================================
-- Abi Lernapp – Datenbankschema für den Geräte-Sync (Supabase)
--
-- Einmal im SQL-Editor des Supabase-Projekts ausführen
-- (Dashboard → SQL Editor → New query → einfügen → Run).
-- Das Skript ist wiederholbar.
--
-- Pro Konto gibt es genau eine Zeile mit dem gesamten Lernstand.
-- Row-Level-Security lässt jedes Konto nur an die eigene Zeile, deshalb
-- darf der anon-Key öffentlich im Browser stehen.
-- =====================================================================

create table if not exists public.lernapp_zustand (
  user_id    uuid        primary key references auth.users (id) on delete cascade,
  daten      jsonb       not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.lernapp_zustand enable row level security;

drop policy if exists eigene_zeile on public.lernapp_zustand;
create policy eigene_zeile on public.lernapp_zustand
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Zugriff nur für angemeldete Konten (nicht für anon)
grant select, insert, update, delete on public.lernapp_zustand to authenticated;
