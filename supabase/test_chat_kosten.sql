-- =====================================================================
-- test_chat_kosten.sql – Kosten des Chat-Assistenten gegenprüfen (Tag 54, 10.12.2026)
--
-- So benutzt du die Datei: Supabase > SQL Editor > New query, den ganzen
-- Inhalt einfügen, Run. Die Abfrage LIEST NUR, sie ändert nichts.
--
-- Was geprüft wird:
--   1) Rechnet die Funktion chat richtig? Für jede Zeile wird der Preis aus
--      den Tokens neu berechnet und mit kosten_usd verglichen (Rundung bis
--      0,000001 $ erlaubt, weil JavaScript anders rundet als die Datenbank).
--      Preise Claude Haiku 5.5: 0,10 $ je 1 Mio. Eingabe-Tokens,
--      0,50 $ je 1 Mio. Ausgabe-Tokens (gilt bis 100 000 Tokens je Anfrage).
--   2) Stimmen die Summen mit der Karte "Chat-Assistent" in der Verwaltung?
--   3) Datenschutz: keine E-Mail-Adressen im Protokoll, Vorschläge ohne Texte.
--   4) Lohnt sich Prompt Caching? (Wie oft kommen Fragen kurz nacheinander?)
--
-- Unter "Results": Spalte "ergebnis". "ok" = alles gut; bei "Info" nur ablesen.
-- =====================================================================

with p as (
  select *,
         round(coalesce(tokens_ein, 0) * 0.10 / 1000000
             + coalesce(tokens_aus, 0) * 0.50 / 1000000, 6) as nachgerechnet
  from public.chat_protokoll
),
beispiel as (
  -- die neueste Antwort mit Tokens als Rechenbeispiel
  select * from p where tokens_ein is not null order by erstellt_am desc limit 1
),
abstaende as (
  -- Abstand jeder Anfrage zur vorherigen (alle Besucher zusammen)
  select erstellt_am - lag(erstellt_am) over (order by erstellt_am) as abstand
  from p where status <> 'fehler'
)
select pruefung, wert, ergebnis from (

  select 1 as nr, 'Rechenbeispiel (neueste Antwort)' as pruefung,
         b.tokens_ein || ' × 0,10 $ + ' || b.tokens_aus || ' × 0,50 $ (je Mio.) = '
           || to_char(b.nachgerechnet, 'FM0.000000') || ' $; gespeichert: '
           || to_char(b.kosten_usd, 'FM0.000000') || ' $' as wert,
         case when abs(b.nachgerechnet - b.kosten_usd) <= 0.000001 then 'ok' else 'PRÜFEN: weicht ab' end as ergebnis
  from beispiel b

  union all
  select 2, 'Alle Zeilen richtig berechnet',
         count(*) filter (where tokens_ein is not null) || ' Zeilen mit Tokens, davon abweichend: '
           || count(*) filter (where tokens_ein is not null and abs(kosten_usd - nachgerechnet) > 0.000001),
         case when count(*) filter (where tokens_ein is not null and abs(kosten_usd - nachgerechnet) > 0.000001) = 0
              then 'ok' else 'PRÜFEN: Abweichung' end
  from p

  union all
  select 3, 'Summe aller Kosten (mit Verwaltung vergleichen)',
         to_char(sum(kosten_usd), 'FM0.0000') || ' $ aus ' || count(*) || ' Zeilen ('
           || count(*) filter (where art = 'chat') || ' Chat, '
           || count(*) filter (where art = 'vorschlag') || ' Vorschläge)',
         'Info'
  from p

  union all
  select 4, 'Tokens gesamt',
         sum(tokens_ein) || ' ein, ' || sum(tokens_aus) || ' aus', 'Info'
  from p

  union all
  select 5, 'Größte Eingabe einer Anfrage (Preisstufe bis 100 000 Tokens)',
         max(tokens_ein) || ' Tokens',
         case when max(tokens_ein) <= 100000 then 'ok' else 'PRÜFEN: höherer Preis' end
  from p

  union all
  select 6, 'Keine E-Mail-Adressen im Protokoll (maskiert)',
         count(*) filter (where frage_text ~* '[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}'
                             or antwort_text ~* '[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}') || ' Treffer; '
           || count(*) filter (where frage_text like '%[E-Mail]%') || ' Fragen mit Platzhalter [E-Mail]',
         case when count(*) filter (where frage_text ~* '[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}'
                                       or antwort_text ~* '[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}') = 0
              then 'ok' else 'PRÜFEN: E-Mail im Klartext' end
  from p

  union all
  select 7, 'Antwortvorschläge ohne Texte',
         count(*) filter (where art = 'vorschlag' and (frage_text is not null or antwort_text is not null))
           || ' Vorschläge mit Text',
         case when count(*) filter (where art = 'vorschlag' and (frage_text is not null or antwort_text is not null)) = 0
              then 'ok' else 'PRÜFEN: Text gespeichert' end
  from p

  union all
  select 8, 'Prompt Caching: Anfragen weniger als 5 Minuten nach der vorherigen',
         count(*) filter (where abstand < interval '5 minutes') || ' von ' || count(abstand)
           || ' (' || coalesce(round(100.0 * count(*) filter (where abstand < interval '5 minutes')
                                     / nullif(count(abstand), 0)), 0) || ' %)',
         'Info'
  from abstaende

) as kontrolle
order by nr;
