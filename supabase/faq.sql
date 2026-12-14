-- =====================================================================
-- faq.sql – Häufige Fragen: Wissen für den Chat-Assistenten (Tag 54, 10.12.2026)
--           und Inhalt der Seite fragen.html, gepflegt im CMS (Tag 56, 14.12.2026)
-- Bauplan: datenmodell.md, Abschnitt "faq" (abgestimmt 10.12.2026,
--          CMS-Erweiterung freigegeben 14.12.2026, offene Frage 19)
--
-- So benutzt du die Datei: Supabase > SQL Editor > New query, den ganzen
-- Inhalt einfügen, Run. Die Datei darf mehrfach laufen (nichts wird doppelt
-- angelegt, und Änderungen aus dem CMS werden NICHT überschrieben).
--
-- Was hier passiert:
--   1)  Tabelle faq mit Prüfregeln
--   1b) Neu (CMS): Spalten link_ziel und link_text für "Mehr dazu: …"
--   2)  Rechte: Besucher und Angemeldete dürfen nur AKTIVE Zeilen LESEN.
--   2b) Neu (CMS): Der Admin darf in verwaltung.html alle Zeilen lesen,
--       Fragen anlegen und ändern. Löschen darf niemand (stattdessen
--       aktiv = false, "ausblenden").
--   3)  Inhalt: die 11 Startfragen, nur wenn ihr Platz noch frei ist
--   4)  Prüfabfrage: zeigt, ob alles angekommen ist
--
-- Seit dem CMS ist die Tabelle die EINZIGE Stelle für die Fragen:
-- fragen.html und der Chat-Assistent lesen beide nur von hier.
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
  aktiv        boolean     not null default true,        -- true = veröffentlicht, false = Entwurf/ausgeblendet
  erstellt_am  timestamptz not null default now(),
  constraint faq_bereich_position_eindeutig unique (bereich, position)
);

comment on table public.faq is
  'Häufige Fragen und Antworten für fragen.html und den Chat-Assistenten. Pflege: Admin in verwaltung.html (CMS).';


-- ---------------------------------------------------------------------
-- 1b) NEU (CMS, 14.12.2026): optionaler Link "Mehr dazu: …"
--     link_ziel: nur eigene Seiten aus einer festen Liste, keine fremden
--     Adressen. link_text: 1 bis 60 Zeichen. Beide leer oder beide gefüllt.
--     "add column if not exists": Beim zweiten Lauf passiert nichts.
--     Die Regeln werden erst entfernt und dann neu angelegt (so dürfen
--     sie mehrfach laufen und sind immer auf dem Stand dieser Datei).
-- ---------------------------------------------------------------------
alter table public.faq add column if not exists link_ziel text;
alter table public.faq add column if not exists link_text text;

alter table public.faq drop constraint if exists faq_link_ziel_pruefen;
alter table public.faq add constraint faq_link_ziel_pruefen
  check (
    link_ziel is null
    or link_ziel in ('produkte.html', 'philosophie.html', 'kontakt.html', 'datenschutz.html')
    or link_ziel ~ '^produkt\.html\?id=[1-9][0-9]{0,3}$'
  );

alter table public.faq drop constraint if exists faq_link_text_pruefen;
alter table public.faq add constraint faq_link_text_pruefen
  check (link_text is null or char_length(link_text) between 1 and 60);

alter table public.faq drop constraint if exists faq_link_vollstaendig;
alter table public.faq add constraint faq_link_vollstaendig
  check ((link_ziel is null) = (link_text is null));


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
-- 2b) NEU (CMS, 14.12.2026): Pflege durch den Admin
--     Angemeldete bekommen das Recht, genau diese Spalten einzutragen und
--     zu ändern. Die Regeln unten lassen aber NUR den Admin durch
--     (ist_admin(), wie bei kontaktanfragen). id und erstellt_am setzt die
--     Datenbank. Kein delete: Ausblenden statt Löschen.
--     Besucher ohne Login (anon) bekommen hier nichts.
-- ---------------------------------------------------------------------
grant insert (bereich, position, frage, antwort, aktiv, link_ziel, link_text)
  on table public.faq to authenticated;
grant update (bereich, position, frage, antwort, aktiv, link_ziel, link_text)
  on table public.faq to authenticated;

-- Admin sieht ALLE Zeilen, auch Entwürfe (aktiv = false)
drop policy if exists faq_admin_lesen on public.faq;
create policy faq_admin_lesen on public.faq
  for select to authenticated
  using ((select public.ist_admin()));

drop policy if exists faq_admin_anlegen on public.faq;
create policy faq_admin_anlegen on public.faq
  for insert to authenticated
  with check ((select public.ist_admin()));

drop policy if exists faq_admin_aendern on public.faq;
create policy faq_admin_aendern on public.faq
  for update to authenticated
  using ((select public.ist_admin()))
  with check ((select public.ist_admin()));


-- ---------------------------------------------------------------------
-- 3) INHALT: die 11 Startfragen (wie bis 14.12.2026 auf fragen.html)
--    Seit dem CMS: "on conflict do nothing". Ist ein Platz (Bereich +
--    Position) schon belegt, bleibt die Zeile, wie sie ist. So überschreibt
--    ein erneuter Lauf KEINE Änderungen, die im CMS gemacht wurden.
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
on conflict (bereich, position) do nothing;

-- Die drei Links, die bis 14.12.2026 fest in fragen.html standen.
-- Nur bei der passenden Frage und nur, wenn dort noch kein Link steht.
-- (Hinweis: Wer einen dieser drei Links im CMS entfernt und die Datei
-- danach erneut laufen lässt, bekommt ihn zurück.)
update public.faq set link_ziel = 'philosophie.html', link_text = 'Unsere Philosophie'
  where frage = 'Worauf verzichtet ihr bei den Inhaltsstoffen?' and link_ziel is null;
update public.faq set link_ziel = 'produkt.html?id=7', link_text = 'Set „Basis-Routine“'
  where frage = 'Womit fange ich am besten an?' and link_ziel is null;
update public.faq set link_ziel = 'kontakt.html', link_text = 'Kontaktformular'
  where frage = 'Wie erreiche ich euch?' and link_ziel is null;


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
  select 3, 'genau 4 Regeln: aktive lesen, Admin lesen, anlegen, ändern (keine zum Löschen)',
         case when (select count(*) from pg_policies
                    where schemaname = 'public' and tablename = 'faq') = 4
               and (select count(*) from pg_policies
                    where schemaname = 'public' and tablename = 'faq'
                      and (policyname, cmd) in (('faq_aktive_lesen', 'SELECT'),
                                                ('faq_admin_lesen',  'SELECT'),
                                                ('faq_admin_anlegen','INSERT'),
                                                ('faq_admin_aendern','UPDATE'))) = 4
              then 'ok' else 'PRÜFEN: Regeln stimmen nicht' end
  union all
  select 4, 'Besucher (anon) dürfen lesen, aber nicht schreiben',
         case when has_table_privilege('anon', 'public.faq', 'select')
               and not has_table_privilege('anon', 'public.faq', 'insert, update, delete')
               and not has_any_column_privilege('anon', 'public.faq', 'insert, update')
              then 'ok' else 'PRÜFEN: Rechte von anon' end
  union all
  select 5, 'Angemeldete: lesen; Spalten eintragen/ändern (nur Admin per Regel); nie löschen',
         case when has_table_privilege('authenticated', 'public.faq', 'select')
               and not has_table_privilege('authenticated', 'public.faq', 'delete')
               and has_column_privilege('authenticated', 'public.faq', 'antwort', 'insert')
               and has_column_privilege('authenticated', 'public.faq', 'antwort', 'update')
               and has_column_privilege('authenticated', 'public.faq', 'link_ziel', 'update')
               and not has_column_privilege('authenticated', 'public.faq', 'id', 'update')
               and not has_column_privilege('authenticated', 'public.faq', 'erstellt_am', 'insert, update')
              then 'ok' else 'PRÜFEN: Rechte von authenticated' end
  union all
  select 6, 'Spalten link_ziel und link_text mit 3 Prüfregeln',
         case when (select count(*) from information_schema.columns
                    where table_schema = 'public' and table_name = 'faq'
                      and column_name in ('link_ziel', 'link_text')) = 2
               and (select count(*) from pg_constraint
                    where conrelid = 'public.faq'::regclass
                      and conname in ('faq_link_ziel_pruefen', 'faq_link_text_pruefen',
                                      'faq_link_vollstaendig')) = 3
              then 'ok' else 'PRÜFEN: Link-Spalten oder Regeln fehlen' end
  union all
  select 7, 'Veröffentlichte Fragen (aktiv): ' || (select count(*) from public.faq where aktiv)
            || ', davon mit Link: ' || (select count(*) from public.faq where aktiv and link_ziel is not null),
         case when (select count(*) from public.faq where aktiv) >= 1
              then 'ok' else 'PRÜFEN: keine veröffentlichte Frage (Chat und fragen.html leer)' end
) as kontrolle
order by nr;
