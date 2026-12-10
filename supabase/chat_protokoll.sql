-- =====================================================================
-- chat_protokoll.sql – Protokoll des Chat-Assistenten (Tag 53, 09.12.2026)
-- Bauplan: datenmodell.md, Abschnitt "chat_protokoll" (abgestimmt 09.12.2026)
--
-- So benutzt du die Datei: Supabase > SQL Editor > New query, den ganzen
-- Inhalt einfügen, Run. Die Datei darf mehrfach laufen (nichts wird doppelt
-- angelegt, vorhandene Zeilen bleiben erhalten).
--
-- Was hier passiert:
--   1) Tabelle chat_protokoll mit Prüfregeln
--   2) Rechte: Besucher, Kunden und Admin über die Website dürfen NICHTS.
--      Nur die Funktion "chat" (Edge Function) schreibt, mit dem Server-
--      Schlüssel, den Supabase ihr selbst gibt. Lesen nur im Dashboard.
--   3) Lösch-Job: Texte nach 30 Tagen leeren, Zeilen nach 12 Monaten löschen
--   4) Prüfabfrage: zeigt, ob alles angekommen ist
--   Seit 10.12.2026 (Bonus 2): Spalte art ("chat" oder "vorschlag"), siehe 1b)
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1) TABELLE
-- ---------------------------------------------------------------------
create table if not exists public.chat_protokoll (
  id                bigint generated always as identity primary key,
  erstellt_am       timestamptz not null default now(),
  gespraech_id      text        not null
                    check (gespraech_id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'),
  frage_nr          integer     not null check (frage_nr between 1 and 50),
  modell            text        not null check (char_length(modell) <= 50),
  anweisung_version integer     not null check (anweisung_version >= 1),
  tokens_ein        integer     check (tokens_ein >= 0),
  tokens_aus        integer     check (tokens_aus >= 0),
  kosten_usd        numeric(10,6) check (kosten_usd >= 0),
  status            text        not null check (status in ('ok', 'abgeschnitten', 'fehler')),
  fehlercode        text        check (char_length(fehlercode) <= 50),
  antwortzeit_ms    integer     not null check (antwortzeit_ms between 0 and 150000),
  -- nur der Pfad, gleiche Zeichenregel wie ereignisse.seite
  seite             text        check (char_length(seite) <= 200
                                       and seite ~ '^/[A-Za-z0-9._/-]*$'
                                       and seite !~ '//'),
  geraet            text        check (geraet in ('handy', 'desktop')),
  frage_text        text        check (char_length(frage_text) <= 500),
  antwort_text      text        check (char_length(antwort_text) <= 3000),
  -- Fehlercode nur bei Status "fehler"
  constraint chat_protokoll_fehlercode_passt
    check ((status = 'fehler') = (fehlercode is not null))
);

-- ---------------------------------------------------------------------
-- 1b) NEUE SPALTE art (10.12.2026, Bonus 2: Antwortvorschläge)
--     "chat" = Frage im Chatfenster, "vorschlag" = Antwortentwurf für eine
--     Kontaktanfrage in der Verwaltung. Vorhandene Zeilen bekommen "chat".
--     Bei "vorschlag" speichert die Funktion keine Texte.
-- ---------------------------------------------------------------------
alter table public.chat_protokoll
  add column if not exists art text not null default 'chat'
  constraint chat_protokoll_art_pruefen check (art in ('chat', 'vorschlag'));

comment on table public.chat_protokoll is
  'Eine Zeile je Antwort des Chat-Assistenten. Texte maskiert, nach 30 Tagen geleert; Zeilen nach 12 Monaten gelöscht. Nur im Dashboard lesbar.';

-- Für die Tagesgrenze (1 000 Antworten pro Tag) und den Lösch-Job
create index if not exists chat_protokoll_erstellt_am_idx
  on public.chat_protokoll (erstellt_am);


-- ---------------------------------------------------------------------
-- 2) RECHTE
--    RLS an und KEINE Regel (policy): Über die Website sieht und schreibt
--    niemand etwas, auch nicht der Admin. Zusätzlich alle Rechte weg.
--    Der Server-Schlüssel der Funktion (Rolle service_role) umgeht RLS;
--    er bekommt nur Lesen (für die Tagesgrenze) und Eintragen.
--    Das Dashboard (Table Editor) zeigt die Tabelle trotzdem an.
-- ---------------------------------------------------------------------
alter table public.chat_protokoll enable row level security;

revoke all on table public.chat_protokoll from public, anon, authenticated;
revoke all on table public.chat_protokoll from service_role;
grant select, insert on table public.chat_protokoll to service_role;


-- ---------------------------------------------------------------------
-- 3) LÖSCH-JOB (pg_cron, wie Teil 9 in schema.sql)
--    Jede volle Stunde:
--      - Texte von Fragen und Antworten älter als 30 Tage leeren
--      - ganze Zeilen älter als 12 Monate löschen
--    Gleicher Name = alter Job wird ersetzt, es entsteht kein zweiter.
-- ---------------------------------------------------------------------
create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule(
  'chat-protokoll-aufraeumen',
  '0 * * * *',
  $$
    update public.chat_protokoll
       set frage_text = null, antwort_text = null
     where erstellt_am < now() - interval '30 days'
       and (frage_text is not null or antwort_text is not null);
    delete from public.chat_protokoll
     where erstellt_am < now() - interval '12 months';
  $$
);


-- ---------------------------------------------------------------------
-- 4) PRÜFABFRAGE
--    Nach dem Run unten im Ergebnis ansehen: In der Spalte "ergebnis"
--    muss überall "ok" stehen.
-- ---------------------------------------------------------------------
select pruefung, ergebnis from (
  select 1 as nr, 'Tabelle chat_protokoll vorhanden' as pruefung,
         case when to_regclass('public.chat_protokoll') is not null then 'ok'
              else 'PRÜFEN: Tabelle fehlt' end as ergebnis
  union all
  select 2, 'RLS eingeschaltet',
         case when (select relrowsecurity from pg_class where oid = 'public.chat_protokoll'::regclass)
              then 'ok' else 'PRÜFEN: RLS ist aus' end
  union all
  select 3, 'keine Regeln (policies) für die Website',
         case when (select count(*) from pg_policies
                    where schemaname = 'public' and tablename = 'chat_protokoll') = 0
              then 'ok' else 'PRÜFEN: es gibt eine Regel' end
  union all
  select 4, 'Besucher (anon) dürfen nichts',
         case when not has_table_privilege('anon', 'public.chat_protokoll', 'select, insert, update, delete')
              then 'ok' else 'PRÜFEN: anon hat Rechte' end
  union all
  select 5, 'Angemeldete (authenticated) dürfen nichts',
         case when not has_table_privilege('authenticated', 'public.chat_protokoll', 'select, insert, update, delete')
              then 'ok' else 'PRÜFEN: authenticated hat Rechte' end
  union all
  select 6, 'Funktion chat darf lesen und eintragen',
         case when has_table_privilege('service_role', 'public.chat_protokoll', 'select')
               and has_table_privilege('service_role', 'public.chat_protokoll', 'insert')
              then 'ok' else 'PRÜFEN: service_role fehlt ein Recht' end
  union all
  select 7, 'Lösch-Job chat-protokoll-aufraeumen (genau einmal, stündlich, an)',
         case when (select count(*) from cron.job
                    where jobname = 'chat-protokoll-aufraeumen'
                      and schedule = '0 * * * *' and active) = 1
              then 'ok' else 'PRÜFEN: Lösch-Job fehlt oder ist doppelt' end
  union all
  select 8, 'Spalte art vorhanden (chat oder vorschlag, Standard chat)',
         case when exists (select 1 from information_schema.columns
                           where table_schema = 'public' and table_name = 'chat_protokoll'
                             and column_name = 'art' and is_nullable = 'NO'
                             and column_default like '''chat''%')
               and not exists (select 1 from public.chat_protokoll where art not in ('chat', 'vorschlag'))
              then 'ok' else 'PRÜFEN: Spalte art fehlt' end
) as kontrolle
order by nr;
