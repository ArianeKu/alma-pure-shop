-- =====================================================================
-- chat_fragen.sql – Kundenfragen aus dem Chat für die Verwaltung (15.12.2026)
-- Plan: chat-fragen-plan.md · Datenmodell: datenmodell.md, offene Frage 20
--
-- So benutzt du die Datei: Supabase > SQL Editor > New query, den ganzen
-- Inhalt einfügen, Run. Die Datei darf mehrfach laufen.
-- Voraussetzung: chat_protokoll.sql ist gelaufen (Spalte art, Teil 1b).
--
-- Was hier passiert:
--   1) Funktion chat_fragen_lesen(): gibt die Fragen der letzten 30 Tage an
--      die Verwaltungsseite (Karte "Chat: Fragen der letzten 30 Tage").
--   2) Rechte: nur Angemeldete dürfen aufrufen, die Funktion lässt nur den
--      Admin durch (ist_admin()).
--   3) Prüfabfrage
--
-- Wichtig zum Schutz (gleiches Muster wie chat_auswerten()):
--   - chat_protokoll bleibt OHNE Rechte für die Website. An der Tabelle
--     ändert diese Datei nichts. Die Funktion liest sie mit erweiterten
--     Rechten ("security definer"), prüft aber in der ERSTEN Zeile, ob ein
--     Admin fragt. Sonst Abbruch.
--   - Heraus kommen NUR: Zeitpunkt, Gesprächsnummer (gekürzt auf 8 Zeichen),
--     Nummer der Frage, Seite, Gerät, Status und die Frage.
--     NICHT: Antwort, Kosten, Tokens, Modell, Fehlercode, volle Gesprächsnummer.
--   - Nur echte Kundenfragen (art = 'chat'), nur die letzten 30 Tage,
--     höchstens 50, neueste zuerst.
--   - Die Funktion liest nur. Sie ändert und löscht nichts.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1) FUNKTION chat_fragen_lesen()
-- ---------------------------------------------------------------------
create or replace function public.chat_fragen_lesen()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  max_zeilen constant integer := 50;   -- höchstens 50 Fragen (Entscheidung E2)
  ergebnis   jsonb;
begin
  -- Schutz: nur der Admin
  if not coalesce((select public.ist_admin()), false) then
    raise exception 'Nur für Admins.' using errcode = '42501';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
           'erstellt_am', f.erstellt_am,
           'gespraech',   left(f.gespraech_id, 8),   -- gekürzt (Entscheidung E5)
           'frage_nr',    f.frage_nr,
           'seite',       f.seite,
           'geraet',      f.geraet,
           'status',      f.status,
           'frage',       f.frage_text)
         order by f.erstellt_am desc, f.id desc), '[]'::jsonb)
  into ergebnis
  from (
    select id, erstellt_am, gespraech_id, frage_nr, seite, geraet, status, frage_text
    from public.chat_protokoll
    where art = 'chat'                                  -- keine Antwortvorschläge
      and frage_text is not null
      and frage_text <> ''
      -- 30 Tage auch dann, wenn der stündliche Lösch-Job noch nicht gelaufen ist
      and erstellt_am >= now() - interval '30 days'
    order by erstellt_am desc, id desc
    limit max_zeilen
  ) as f;

  return ergebnis;
end;
$$;

comment on function public.chat_fragen_lesen() is
  'Kundenfragen der letzten 30 Tage für die Verwaltung (höchstens 50, ohne Antworten und Kosten). Nur für Admins, nur lesen.';


-- ---------------------------------------------------------------------
-- 2) RECHTE: erst allen wegnehmen, dann nur Angemeldeten das Aufrufen
--    erlauben (die Funktion selbst lässt dann nur den Admin durch)
-- ---------------------------------------------------------------------
revoke all on function public.chat_fragen_lesen() from public, anon, authenticated;
grant execute on function public.chat_fragen_lesen() to authenticated;

-- Schema-Cache neu laden, damit die Website die Funktion sofort findet
notify pgrst, 'reload schema';


-- ---------------------------------------------------------------------
-- 3) PRÜFABFRAGE
--    Unter "Results": In der Spalte "ergebnis" muss überall "ok" stehen.
--    Ob die Funktion Nicht-Admins wirklich abweist, prüfen wir danach auf
--    der Website (als Kundin und ohne Anmeldung, Tests T3 und T4).
-- ---------------------------------------------------------------------

select pruefung, ergebnis from (
  select 1 as nr, 'Funktion chat_fragen_lesen vorhanden' as pruefung,
         case when to_regprocedure('public.chat_fragen_lesen()') is not null then 'ok'
              else 'PRÜFEN: Funktion fehlt' end as ergebnis
  union all
  select 2, 'Besucher (anon) dürfen sie nicht aufrufen',
         case when not has_function_privilege('anon', 'public.chat_fragen_lesen()', 'execute')
              then 'ok' else 'PRÜFEN: anon darf aufrufen' end
  union all
  select 3, 'Angemeldete dürfen aufrufen (Admin-Prüfung in der Funktion)',
         case when has_function_privilege('authenticated', 'public.chat_fragen_lesen()', 'execute')
              then 'ok' else 'PRÜFEN: authenticated fehlt' end
  union all
  select 4, 'Funktion prüft ist_admin()',
         case when (select prosrc from pg_proc where oid = 'public.chat_fragen_lesen()'::regprocedure)
                   like '%public.ist_admin()%'
              then 'ok' else 'PRÜFEN: Admin-Prüfung fehlt' end
  union all
  select 5, 'Funktion gibt keine Antworten heraus (kein antwort_text)',
         case when (select prosrc from pg_proc where oid = 'public.chat_fragen_lesen()'::regprocedure)
                   not like '%antwort_text%'
              then 'ok' else 'PRÜFEN: antwort_text in der Funktion' end
  union all
  select 6, 'Läuft mit festem Suchpfad (search_path) und security definer',
         case when (select prosecdef and proconfig::text like '%search_path=%'
                    from pg_proc where oid = 'public.chat_fragen_lesen()'::regprocedure)
              then 'ok' else 'PRÜFEN: security definer oder search_path fehlt' end
  union all
  select 7, 'chat_protokoll weiter ohne Rechte für die Website',
         case when not has_table_privilege('anon', 'public.chat_protokoll', 'select')
               and not has_table_privilege('authenticated', 'public.chat_protokoll', 'select')
              then 'ok' else 'PRÜFEN: chat_protokoll ist lesbar' end
) as kontrolle
order by nr;
