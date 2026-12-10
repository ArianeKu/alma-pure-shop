-- =====================================================================
-- faq.sql – Häufige Fragen als Wissen für den Chat-Assistenten (Tag 54, 10.12.2026)
-- Bauplan: datenmodell.md, Abschnitt "faq" (abgestimmt 10.12.2026)
--
-- So benutzt du die Datei: Supabase > SQL Editor > New query, den ganzen
-- Inhalt einfügen, Run. Die Datei darf mehrfach laufen (nichts wird doppelt
-- angelegt; Fragen und Antworten werden auf diesen Stand gebracht).
--
-- Was hier passiert:
--   1) Tabelle faq mit Prüfregeln
--   2) Rechte: Besucher und Angemeldete dürfen nur AKTIVE Zeilen LESEN.
--      Schreiben darf über die Website niemand, auch der Admin nicht.
--      Pflegen nur hier im Dashboard (Table Editor oder SQL Editor).
--   3) Inhalt: die 11 Fragen von fragen.html (ohne Links)
--   4) Prüfabfrage: zeigt, ob alles angekommen ist
--
-- WICHTIG: fragen.html zeigt dieselben Fragen als festen Text.
-- Ändert sich eine Antwort, BEIDE Stellen anpassen.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1) TABELLE
-- ---------------------------------------------------------------------
create table if not exists public.faq (
  id           integer     generated always as identity primary key,
  bereich      text        not null
               constraint faq_bereich_pruefen
               check (bereich in ('produkte', 'bestellung', 'demo_shop')),
  position     integer     not null
               constraint faq_position_pruefen check (position >= 1),
  frage        text        not null
               constraint faq_frage_pruefen check (char_length(frage) between 1 and 200),
  antwort      text        not null
               constraint faq_antwort_pruefen check (char_length(antwort) between 1 and 1000),
  aktiv        boolean     not null default true,        -- "löschen" = aktiv auf false setzen
  erstellt_am  timestamptz not null default now(),
  constraint faq_bereich_position_eindeutig unique (bereich, position)
);

comment on table public.faq is
  'Häufige Fragen und Antworten (wie fragen.html). Wissen für den Chat-Assistenten. Pflege nur im Dashboard.';


-- ---------------------------------------------------------------------
-- 2) RECHTE
--    Erst alle Standardrechte weg, dann nur Lesen für anon und
--    authenticated. Die Regel lässt nur aktive Zeilen durch.
-- ---------------------------------------------------------------------
alter table public.faq enable row level security;

revoke all on table public.faq from public, anon, authenticated;
grant select on table public.faq to anon, authenticated;

drop policy if exists faq_aktive_lesen on public.faq;
create policy faq_aktive_lesen on public.faq
  for select to anon, authenticated
  using (aktiv = true);


-- ---------------------------------------------------------------------
-- 3) INHALT (wörtlich wie fragen.html, Links als normaler Text)
--    "on conflict": Gibt es Bereich + Position schon, werden nur Frage
--    und Antwort aktualisiert. Ein ausgeblendeter Eintrag (aktiv = false)
--    bleibt dabei ausgeblendet.
-- ---------------------------------------------------------------------
insert into public.faq (bereich, position, frage, antwort) values
  ('produkte', 1, 'Für wen sind die Produkte von Alma Pure gedacht?',
   'Unsere Pflege ist für Haut ab 40 gedacht. Bei jedem Produkt findest du unter „Produktdetails“, für welchen Hauttyp es sich eignet, zum Beispiel „alle Hauttypen“ oder „normale bis trockene Haut“.'),
  ('produkte', 2, 'Sind die Produkte vegan?',
   'Ja. Alle Produkte kommen ohne tierische Inhaltsstoffe aus.'),
  ('produkte', 3, 'Worauf verzichtet ihr bei den Inhaltsstoffen?',
   'Unsere Produkte sind ohne Mikroplastik, Parabene und synthetische Duftstoffe. Bei jedem Produkt nennen wir alle Inhaltsstoffe und erklären kurz, wofür sie da sind. Mehr dazu liest du auf der Seite „Unsere Philosophie“.'),
  ('produkte', 4, 'Womit fange ich am besten an?',
   'Wenn du Alma Pure in Ruhe kennenlernen möchtest, eignet sich das Set „Basis-Routine“: Reinigung, Tagespflege und Nachtpflege, aufeinander abgestimmt.'),
  ('bestellung', 1, 'Was kostet der Versand?',
   'Der Versand kostet 4,90 € pro Bestellung. Ab einem Bestellwert von 79,00 € liefern wir versandkostenfrei.'),
  ('bestellung', 2, 'Wie lange dauert die Lieferung?',
   'Innerhalb Deutschlands dauert die Lieferung 2 bis 4 Werktage.'),
  ('bestellung', 3, 'Wie kann ich bezahlen?',
   'An der Kasse kannst du zwischen Rechnung und Vorkasse (Überweisung) wählen. Im Demo-Shop wird nichts bezahlt.'),
  ('bestellung', 4, 'Kann ich etwas zurückgeben?',
   'Ja. Du hast ein Widerrufsrecht von 14 Tagen ab Erhalt der Ware.'),
  ('bestellung', 5, 'Brauche ich ein Kundenkonto?',
   'Nein. Du kannst auch als Gast bestellen. Mit einem Kundenkonto sind dein Name und deine Adresse bei der nächsten Bestellung schon ausgefüllt.'),
  ('demo_shop', 1, 'Wird meine Bestellung wirklich verschickt?',
   'Nein. Alma Pure ist ein Übungsprojekt. Es werden keine Waren verschickt und keine Zahlungen verarbeitet. Alle Preise, Versandkosten und Lieferzeiten auf dieser Seite sind Beispielangaben.'),
  ('demo_shop', 2, 'Wie erreiche ich euch?',
   'Schreibe uns gern über das Kontaktformular. In diesem Demo-Shop wird deine Nachricht allerdings nicht verschickt.')
on conflict (bereich, position) do update
  set frage = excluded.frage,
      antwort = excluded.antwort;


-- ---------------------------------------------------------------------
-- 4) PRÜFABFRAGE
--    Nach dem Run unten unter "Results" ansehen: In der Spalte
--    "ergebnis" muss überall "ok" stehen.
-- ---------------------------------------------------------------------
select pruefung, ergebnis from (
  select 1 as nr, 'Tabelle faq vorhanden' as pruefung,
         case when to_regclass('public.faq') is not null then 'ok'
              else 'PRÜFEN: Tabelle fehlt' end as ergebnis
  union all
  select 2, 'RLS eingeschaltet',
         case when (select relrowsecurity from pg_class where oid = 'public.faq'::regclass)
              then 'ok' else 'PRÜFEN: RLS ist aus' end
  union all
  select 3, 'genau eine Regel: faq_aktive_lesen (nur lesen)',
         case when (select count(*) from pg_policies
                    where schemaname = 'public' and tablename = 'faq') = 1
               and exists (select 1 from pg_policies
                           where schemaname = 'public' and tablename = 'faq'
                             and policyname = 'faq_aktive_lesen' and cmd = 'SELECT')
              then 'ok' else 'PRÜFEN: Regeln stimmen nicht' end
  union all
  select 4, 'Besucher (anon) dürfen lesen, aber nicht schreiben',
         case when has_table_privilege('anon', 'public.faq', 'select')
               and not has_table_privilege('anon', 'public.faq', 'insert, update, delete')
              then 'ok' else 'PRÜFEN: Rechte von anon' end
  union all
  select 5, 'Angemeldete (authenticated) dürfen lesen, aber nicht schreiben',
         case when has_table_privilege('authenticated', 'public.faq', 'select')
               and not has_table_privilege('authenticated', 'public.faq', 'insert, update, delete')
              then 'ok' else 'PRÜFEN: Rechte von authenticated' end
  union all
  select 6, '11 aktive Fragen eingetragen',
         case when (select count(*) from public.faq where aktiv) = 11
              then 'ok' else 'PRÜFEN: Anzahl ist ' || (select count(*) from public.faq where aktiv) end
) as kontrolle
order by nr;
