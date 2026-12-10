-- =====================================================================
-- chat_auswertung.sql – Kosten und Zahlen des Chat-Assistenten (Tag 54, Teil C, 10.12.2026)
--
-- So benutzt du die Datei: Supabase > SQL Editor > New query, den ganzen
-- Inhalt einfügen, Run. Die Datei darf mehrfach laufen.
--
-- Was hier passiert:
--   1) Funktion chat_auswerten(): rechnet aus dem Chat-Protokoll Kosten,
--      Tokens, Fehler, Seiten, Geräte und Versionen. Die Verwaltungsseite
--      (Karte "Chat-Assistent") zeigt das Ergebnis nur an.
--   2) Rechte: nur Angemeldete dürfen aufrufen, die Funktion lässt nur den
--      Admin durch (ist_admin()).
--   3) Prüfabfrage
--
-- Seit 10.12.2026 (Bonus 2): Antwortvorschläge (art = 'vorschlag') zählen bei
-- den Kosten mit, aber nicht als Gespräch. Vorher chat_protokoll.sql laufen lassen
-- (Spalte art).
--
-- Wichtig zum Schutz:
--   - chat_protokoll bleibt ohne Rechte für die Website. Die Funktion liest
--     es mit erweiterten Rechten ("security definer"), prüft aber in der
--     ERSTEN Zeile, ob ein Admin fragt. Sonst Abbruch.
--   - Heraus kommen NUR Summen und Durchschnitte. Keine Fragen, keine
--     Antworten, keine Texte. Gesprächsnummern nur gekürzt (8 Zeichen).
--   - Tage zählen nach UTC, wie die Tagesgrenze der Funktion chat und die
--     Abrechnung in der Claude Console (in Deutschland 1 Stunde später).
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1) FUNKTION chat_auswerten()
-- ---------------------------------------------------------------------
create or replace function public.chat_auswerten()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  budget_usd   constant numeric := 5;          -- Monatsbudget (abgestimmt 10.12.2026)
  jetzt        timestamptz := now();
  heute_start  timestamptz := date_trunc('day',   jetzt at time zone 'UTC') at time zone 'UTC';
  monat_start  timestamptz := date_trunc('month', jetzt at time zone 'UTC') at time zone 'UTC';
  tage_monat   integer;
  tage_bisher  numeric;
  ergebnis     jsonb;
begin
  -- Schutz: nur der Admin
  if not coalesce((select public.ist_admin()), false) then
    raise exception 'Nur für Admins.' using errcode = '42501';
  end if;

  -- Für die Hochrechnung: Tage im Monat und wie viel davon schon vorbei ist
  tage_monat  := extract(day from (monat_start + interval '1 month' - interval '1 day') at time zone 'UTC');
  tage_bisher := greatest(extract(epoch from (jetzt - monat_start)) / 86400.0, 1.0 / 24);

  with p as (
    select erstellt_am, gespraech_id, art, modell, anweisung_version, status, fehlercode,
           coalesce(tokens_ein, 0) as tokens_ein,
           coalesce(tokens_aus, 0) as tokens_aus,
           coalesce(kosten_usd, 0) as kosten_usd,
           antwortzeit_ms, seite, geraet
    from public.chat_protokoll
  ),
  monat as (
    select coalesce(sum(kosten_usd), 0) as kosten,
           count(*)                     as antworten,
           count(distinct gespraech_id) filter (where art = 'chat') as gespraeche
    from p where erstellt_am >= monat_start
  ),
  je_gespraech as (
    select gespraech_id, count(*) as antworten, sum(kosten_usd) as kosten, min(erstellt_am) as beginn
    from p where art = 'chat' group by gespraech_id
  )
  select jsonb_build_object(
    'stand',          jetzt,
    'von',            (select min(erstellt_am) from p),
    'budget_usd',     budget_usd,

    'heute', (select jsonb_build_object(
                'antworten', count(*),
                'kosten',    round(coalesce(sum(kosten_usd), 0), 4),
                'tokens_ein', coalesce(sum(tokens_ein), 0),
                'tokens_aus', coalesce(sum(tokens_aus), 0))
              from p where erstellt_am >= heute_start),

    'monat', (select jsonb_build_object(
                'antworten',     m.antworten,
                'gespraeche',    m.gespraeche,
                'kosten',        round(m.kosten, 4),
                'hochrechnung',  round(m.kosten / tage_bisher * tage_monat, 4),
                'budget_anteil', round(100.0 * m.kosten / budget_usd, 1))
              from monat m),

    'gesamt', (select jsonb_build_object(
                'antworten',      count(*),
                'gespraeche',     count(distinct gespraech_id) filter (where art = 'chat'),
                'vorschlaege',    count(*) filter (where art = 'vorschlag'),
                'kosten_vorschlaege', round(coalesce(sum(kosten_usd) filter (where art = 'vorschlag'), 0), 4),
                'kosten',         round(coalesce(sum(kosten_usd), 0), 4),
                'tokens_ein',     coalesce(sum(tokens_ein), 0),
                'tokens_aus',     coalesce(sum(tokens_aus), 0),
                'schnitt_tokens_ein', round(avg(tokens_ein) filter (where status <> 'fehler')),
                'schnitt_tokens_aus', round(avg(tokens_aus) filter (where status <> 'fehler')),
                'kosten_je_antwort',  round(avg(kosten_usd) filter (where status <> 'fehler'), 6),
                'kosten_je_gespraech', round(coalesce(sum(kosten_usd) filter (where art = 'chat'), 0)
                                           / nullif(count(distinct gespraech_id) filter (where art = 'chat'), 0), 6),
                'schnitt_antwortzeit_ms', round(avg(antwortzeit_ms) filter (where status <> 'fehler')),
                'fehler',         count(*) filter (where status = 'fehler'),
                'abgeschnitten',  count(*) filter (where status = 'abgeschnitten'),
                'fehler_quote',   round(100.0 * count(*) filter (where status = 'fehler') / nullif(count(*), 0), 1))
              from p),

    -- Die letzten 14 Tage (auch Tage ohne Fragen, damit Lücken sichtbar sind)
    'je_tag', (select coalesce(jsonb_agg(jsonb_build_object(
                  'tag', t.tag::date, 'antworten', coalesce(z.antworten, 0),
                  'kosten', round(coalesce(z.kosten, 0), 4), 'fehler', coalesce(z.fehler, 0))
                order by t.tag desc), '[]'::jsonb)
               from generate_series((jetzt at time zone 'UTC')::date - 13, (jetzt at time zone 'UTC')::date, interval '1 day') as t(tag)
               left join (
                 select (erstellt_am at time zone 'UTC')::date as tag, count(*) as antworten,
                        sum(kosten_usd) as kosten, count(*) filter (where status = 'fehler') as fehler
                 from p group by 1
               ) z on z.tag = t.tag::date),

    'fehlercodes', (select coalesce(jsonb_agg(jsonb_build_object('code', fehlercode, 'anzahl', anzahl)
                      order by anzahl desc, fehlercode), '[]'::jsonb)
                    from (select fehlercode, count(*) as anzahl from p
                          where status = 'fehler' group by fehlercode) f),

    'je_version', (select coalesce(jsonb_agg(jsonb_build_object(
                     'art', art, 'version', anweisung_version, 'modell', modell, 'antworten', antworten,
                     'kosten', round(kosten, 4), 'schnitt_tokens_ein', schnitt_ein, 'schnitt_tokens_aus', schnitt_aus)
                   order by art, anweisung_version desc, modell), '[]'::jsonb)
                   from (select art, anweisung_version, modell, count(*) as antworten, sum(kosten_usd) as kosten,
                                round(avg(tokens_ein) filter (where status <> 'fehler')) as schnitt_ein,
                                round(avg(tokens_aus) filter (where status <> 'fehler')) as schnitt_aus
                         from p group by art, anweisung_version, modell) v),

    'seiten', (select coalesce(jsonb_agg(jsonb_build_object('seite', seite, 'antworten', antworten)
                 order by antworten desc, seite), '[]'::jsonb)
               from (select coalesce(seite, '(unbekannt)') as seite, count(*) as antworten
                     from p where art = 'chat' group by 1) s),

    'geraete', (select coalesce(jsonb_agg(jsonb_build_object('geraet', geraet, 'antworten', antworten)
                  order by antworten desc, geraet), '[]'::jsonb)
                from (select coalesce(geraet, 'unbekannt') as geraet, count(*) as antworten
                      from p where art = 'chat' group by 1) g),

    -- Die 5 teuersten Gespräche, Nummer nur gekürzt
    'teuerste_gespraeche', (select coalesce(jsonb_agg(jsonb_build_object(
                              'kurz', left(gespraech_id, 8), 'beginn', beginn,
                              'antworten', antworten, 'kosten', round(kosten, 6))
                            order by kosten desc), '[]'::jsonb)
                            from (select * from je_gespraech order by kosten desc, beginn desc limit 5) t)
  )
  into ergebnis;

  return ergebnis;
end;
$$;

comment on function public.chat_auswerten() is
  'Kosten und Zahlen des Chat-Assistenten für die Verwaltung. Nur Summen, keine Texte. Nur für Admins.';


-- ---------------------------------------------------------------------
-- 2) RECHTE: erst allen wegnehmen, dann nur Angemeldeten das Aufrufen
--    erlauben (die Funktion selbst lässt dann nur den Admin durch)
-- ---------------------------------------------------------------------
revoke all on function public.chat_auswerten() from public, anon, authenticated;
grant execute on function public.chat_auswerten() to authenticated;

-- Schema-Cache neu laden, damit die Website die Funktion sofort findet
notify pgrst, 'reload schema';


-- ---------------------------------------------------------------------
-- 3) PRÜFABFRAGE
--    Unter "Results": In der Spalte "ergebnis" muss überall "ok" stehen.
--    Ob die Funktion Nicht-Admins wirklich abweist, prüfen wir danach auf
--    der Verwaltungsseite (als Kunde und ohne Anmeldung).
-- ---------------------------------------------------------------------

select pruefung, ergebnis from (
  select 1 as nr, 'Funktion chat_auswerten vorhanden' as pruefung,
         case when to_regprocedure('public.chat_auswerten()') is not null then 'ok'
              else 'PRÜFEN: Funktion fehlt' end as ergebnis
  union all
  select 2, 'Besucher (anon) dürfen sie nicht aufrufen',
         case when not has_function_privilege('anon', 'public.chat_auswerten()', 'execute')
              then 'ok' else 'PRÜFEN: anon darf aufrufen' end
  union all
  select 3, 'Angemeldete dürfen aufrufen (Admin-Prüfung in der Funktion)',
         case when has_function_privilege('authenticated', 'public.chat_auswerten()', 'execute')
              then 'ok' else 'PRÜFEN: authenticated fehlt' end
  union all
  select 4, 'Funktion prüft ist_admin() in der ersten Zeile',
         case when (select prosrc from pg_proc where oid = 'public.chat_auswerten()'::regprocedure)
                   like '%public.ist_admin()%'
              then 'ok' else 'PRÜFEN: Admin-Prüfung fehlt' end
  union all
  select 5, 'chat_protokoll weiter ohne Rechte für die Website',
         case when not has_table_privilege('anon', 'public.chat_protokoll', 'select')
               and not has_table_privilege('authenticated', 'public.chat_protokoll', 'select')
              then 'ok' else 'PRÜFEN: chat_protokoll ist lesbar' end
) as kontrolle
order by nr;
