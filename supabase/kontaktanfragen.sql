-- =====================================================================
-- kontaktanfragen.sql – Kontaktformular im Chatfenster (Tag 54, Teil B, 10.12.2026)
-- Bauplan: datenmodell.md, Abschnitt "kontaktanfragen" (abgestimmt 10.12.2026)
--
-- So benutzt du die Datei: Supabase > SQL Editor > New query, den ganzen
-- Inhalt einfügen, Run. Die Datei darf mehrfach laufen (nichts wird doppelt
-- angelegt, vorhandene Anfragen bleiben erhalten).
--
-- Was hier passiert:
--   1) Tabelle kontaktanfragen mit Prüfregeln
--   2) Rechte:
--      - Besucher und Kunden: NICHTS, auch nicht eintragen.
--      - Eintragen nur die Funktion "chat" (Server-Schlüssel, Rolle service_role).
--      - Admin (ist_admin()): alle lesen und NUR die Spalte status ändern.
--      - Seit 11.12.2026 (Bonus 3, Teil 2b): Die Funktion "chat" darf beim
--        Senden einer Antwort NUR antwort_text, beantwortet_am und status ändern.
--   3) Lösch-Job: Anfragen nach 90 Tagen löschen
--   4) Prüfabfrage: zeigt, ob alles angekommen ist
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1) TABELLE
-- ---------------------------------------------------------------------
create table if not exists public.kontaktanfragen (
  id              bigint      generated always as identity primary key,
  erstellt_am     timestamptz not null default now(),
  gespraech_id    text        not null
                  constraint kontaktanfragen_gespraech_pruefen
                  check (gespraech_id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'),
  name            text
                  constraint kontaktanfragen_name_pruefen
                  check (char_length(name) between 1 and 100),          -- freiwillig
  email           text        not null
                  constraint kontaktanfragen_email_pruefen
                  check (char_length(email) <= 254 and email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'),
  anliegen        text        not null
                  constraint kontaktanfragen_anliegen_pruefen
                  check (char_length(anliegen) between 1 and 1000),
  status          text        not null default 'neu'
                  constraint kontaktanfragen_status_pruefen
                  check (status in ('neu', 'erledigt')),
  antwort_text    text
                  constraint kontaktanfragen_antwort_pruefen
                  check (char_length(antwort_text) between 1 and 3000), -- Bonus 3
  beantwortet_am  timestamptz,                                          -- Bonus 3
  -- "beantwortet" nur zusammen mit einem Antworttext
  constraint kontaktanfragen_antwort_passt
    check (beantwortet_am is null or antwort_text is not null)
);

comment on table public.kontaktanfragen is
  'Anfragen aus dem Kontaktformular im Chatfenster. Eintragen nur über die Funktion chat, lesen und Status ändern nur der Admin. Löschen nach 90 Tagen.';

-- Für die Grenzen (3 je Gespräch, 50 pro Tag) und den Lösch-Job
create index if not exists kontaktanfragen_erstellt_am_idx on public.kontaktanfragen (erstellt_am);
create index if not exists kontaktanfragen_gespraech_idx   on public.kontaktanfragen (gespraech_id);

-- Seit 11.12.2026 (Bonus 3): Antworttext mindestens 1 Zeichen.
-- Die Tabelle gibt es schon, darum wird die alte Regel ersetzt
-- ("create table if not exists" oben ändert eine vorhandene Tabelle nicht).
alter table public.kontaktanfragen drop constraint if exists kontaktanfragen_antwort_pruefen;
alter table public.kontaktanfragen add constraint kontaktanfragen_antwort_pruefen
  check (char_length(antwort_text) between 1 and 3000);


-- ---------------------------------------------------------------------
-- 2) RECHTE
-- ---------------------------------------------------------------------
alter table public.kontaktanfragen enable row level security;

-- Erst alles weg (Supabase vergibt sonst automatisch Rechte)
revoke all on table public.kontaktanfragen from public, anon, authenticated;
revoke all on table public.kontaktanfragen from service_role;

-- Angemeldete: lesen und NUR status ändern. Die Regeln unten lassen nur den Admin durch.
grant select on table public.kontaktanfragen to authenticated;
grant update (status) on table public.kontaktanfragen to authenticated;

-- Funktion chat (Server-Schlüssel): lesen (zum Zählen der Grenzen) und eintragen
grant select, insert on table public.kontaktanfragen to service_role;

-- 2b) Seit 11.12.2026 (Bonus 3, Antwort per E-Mail):
--     Die Funktion chat trägt beim Senden die Antwort ein, NUR diese drei Spalten.
--     email, anliegen, name usw. kann sie nicht ändern. Der Admin im Browser
--     bekommt KEIN neues Recht (weiter nur status, siehe oben).
grant update (antwort_text, beantwortet_am, status) on table public.kontaktanfragen to service_role;

drop policy if exists kontaktanfragen_admin_lesen on public.kontaktanfragen;
create policy kontaktanfragen_admin_lesen on public.kontaktanfragen
  for select to authenticated
  using ((select public.ist_admin()));

drop policy if exists kontaktanfragen_admin_status on public.kontaktanfragen;
create policy kontaktanfragen_admin_status on public.kontaktanfragen
  for update to authenticated
  using ((select public.ist_admin()))
  with check ((select public.ist_admin()));


-- ---------------------------------------------------------------------
-- 3) LÖSCH-JOB (pg_cron, wie bei ereignisse und chat_protokoll)
--    Jede volle Stunde: Anfragen älter als 90 Tage löschen.
--    Gleicher Name = alter Job wird ersetzt, es entsteht kein zweiter.
-- ---------------------------------------------------------------------
create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule(
  'kontaktanfragen-aufraeumen',
  '0 * * * *',
  $$
    delete from public.kontaktanfragen
     where erstellt_am < now() - interval '90 days';
  $$
);


-- ---------------------------------------------------------------------
-- 4) PRÜFABFRAGE
--    Nach dem Run unten unter "Results" ansehen: In der Spalte
--    "ergebnis" muss überall "ok" stehen.
-- ---------------------------------------------------------------------
select pruefung, ergebnis from (
  select 1 as nr, 'Tabelle kontaktanfragen vorhanden' as pruefung,
         case when to_regclass('public.kontaktanfragen') is not null then 'ok'
              else 'PRÜFEN: Tabelle fehlt' end as ergebnis
  union all
  select 2, 'RLS eingeschaltet',
         case when (select relrowsecurity from pg_class where oid = 'public.kontaktanfragen'::regclass)
              then 'ok' else 'PRÜFEN: RLS ist aus' end
  union all
  select 3, 'genau zwei Regeln (Admin lesen, Admin Status ändern)',
         case when (select count(*) from pg_policies
                    where schemaname = 'public' and tablename = 'kontaktanfragen') = 2
              then 'ok' else 'PRÜFEN: Regeln stimmen nicht' end
  union all
  select 4, 'Besucher (anon) dürfen nichts',
         case when not has_table_privilege('anon', 'public.kontaktanfragen', 'select, insert, update, delete')
              then 'ok' else 'PRÜFEN: anon hat Rechte' end
  union all
  select 5, 'Angemeldete: lesen ja, eintragen und löschen nein',
         case when has_table_privilege('authenticated', 'public.kontaktanfragen', 'select')
               and not has_table_privilege('authenticated', 'public.kontaktanfragen', 'insert, delete')
              then 'ok' else 'PRÜFEN: Rechte von authenticated' end
  union all
  select 6, 'Angemeldete: nur status ändern, nicht email oder anliegen',
         case when has_column_privilege('authenticated', 'public.kontaktanfragen', 'status', 'update')
               and not has_column_privilege('authenticated', 'public.kontaktanfragen', 'email', 'update')
               and not has_column_privilege('authenticated', 'public.kontaktanfragen', 'anliegen', 'update')
              then 'ok' else 'PRÜFEN: Spaltenrechte' end
  union all
  select 7, 'Funktion chat darf lesen und eintragen',
         case when has_table_privilege('service_role', 'public.kontaktanfragen', 'select')
               and has_table_privilege('service_role', 'public.kontaktanfragen', 'insert')
              then 'ok' else 'PRÜFEN: service_role fehlt ein Recht' end
  union all
  select 8, 'Lösch-Job kontaktanfragen-aufraeumen (genau einmal, stündlich, an)',
         case when (select count(*) from cron.job
                    where jobname = 'kontaktanfragen-aufraeumen'
                      and schedule = '0 * * * *' and active) = 1
              then 'ok' else 'PRÜFEN: Lösch-Job fehlt oder ist doppelt' end
  union all
  select 9, 'Bonus 3: Funktion chat darf Antwort, Zeitpunkt und Status ändern',
         case when has_column_privilege('service_role', 'public.kontaktanfragen', 'antwort_text', 'update')
               and has_column_privilege('service_role', 'public.kontaktanfragen', 'beantwortet_am', 'update')
               and has_column_privilege('service_role', 'public.kontaktanfragen', 'status', 'update')
              then 'ok' else 'PRÜFEN: service_role fehlt ein Änderungsrecht' end
  union all
  select 10, 'Bonus 3: Funktion chat darf email, name und anliegen NICHT ändern',
         case when not has_column_privilege('service_role', 'public.kontaktanfragen', 'email', 'update')
               and not has_column_privilege('service_role', 'public.kontaktanfragen', 'name', 'update')
               and not has_column_privilege('service_role', 'public.kontaktanfragen', 'anliegen', 'update')
               and not has_table_privilege('service_role', 'public.kontaktanfragen', 'delete')
              then 'ok' else 'PRÜFEN: service_role darf zu viel' end
  union all
  select 11, 'Bonus 3: Admin im Browser darf Antwort und Zeitpunkt NICHT ändern',
         case when not has_column_privilege('authenticated', 'public.kontaktanfragen', 'antwort_text', 'update')
               and not has_column_privilege('authenticated', 'public.kontaktanfragen', 'beantwortet_am', 'update')
              then 'ok' else 'PRÜFEN: authenticated darf zu viel' end
  union all
  select 12, 'Bonus 3: Antworttext 1 bis 3000 Zeichen',
         case when (select pg_get_constraintdef(oid) from pg_constraint
                    where conname = 'kontaktanfragen_antwort_pruefen'
                      and conrelid = 'public.kontaktanfragen'::regclass) like '%>= 1%'
              then 'ok' else 'PRÜFEN: Regel für antwort_text ist noch die alte' end
) as kontrolle
order by nr;
