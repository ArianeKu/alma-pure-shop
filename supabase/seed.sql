-- =====================================================================
-- supabase/seed.sql  –  Startdaten für Alma Pure (Demo-Shop)
-- =====================================================================
-- Inhalt: die 7 Produkte aus website/js/produkte.js mit allem, was die
-- Produktseite (produkt.html) zeigt: Texte, Bild, Set-Inhalt, Inhaltsstoffe.
-- Alle Angaben sind erfundene Testdaten.
--
-- So benutzen: ERST supabase/schema.sql ausführen, dann diese Datei
-- im SQL Editor einfügen und auf "Run" klicken.
--
-- Darf MEHRFACH laufen: "on conflict" heißt "gibt es die Zeile schon,
-- dann aktualisieren statt doppelt anlegen".
--
-- Keine Profile und Bestellungen: Ein Profil entsteht nur über ein
-- Login-Konto (Supabase > Authentication), nur mit erfundenen Daten.
--
-- Umrechnung aus produkte.js:
--   preis 29.90      -> preis_cent 2990 (Geld in Cent)
--   groesse "50 ml"  -> inhalt_ml 50 (beim Set leer)
--   kategorie        -> klein und ohne Umlaut (Körper -> koerper)
--   bild / alt       -> bild_pfad / bild_alt (Pfad vom Ordner website/ aus)
--   altPreis         -> wird nicht gespeichert, sondern aus set_inhalte berechnet
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1) PRODUKTE
-- ---------------------------------------------------------------------
insert into public.produkte
  (id, name, kategorie, inhalt_ml, preis_cent, hauttyp, duftfrei, vegan,
   kurztext, beschreibung, anwendung, bild_pfad, bild_alt)
values
  (1, 'Sanftes Reinigungsöl', 'gesicht', 100, 2990, 'alle Hauttypen', true, true,
   'Mildes Öl zur täglichen Reinigung des Gesichts.',
   'Das Reinigungsöl löst Make-up, Sonnenschutz und Pflegereste mild und gründlich. Die Mischung aus Sonnenblumen-, Jojoba- und Mandelöl hinterlässt ein weiches, geschmeidiges Hautgefühl. Ein ruhiger Einstieg in die Abendroutine – ohne Mikroplastik, Parabene und synthetische Duftstoffe.',
   'Auf die trockene Haut geben, sanft einmassieren und mit lauwarmem Wasser abspülen.',
   'bilder/produkte/reinigungsoel.webp',
   'Sanftes Reinigungsöl, 100 ml, in Glasflasche mit Holzpipette'),

  (2, 'Tagescreme „Morgenlicht“', 'gesicht', 50, 4490, 'normale bis trockene Haut', true, true,
   'Leichte Creme für den Morgen, die die Haut mit Feuchtigkeit versorgt.',
   'Eine leichte Creme für den Start in den Tag. Glycerin und Aloe vera spenden Feuchtigkeit, Sheabutter und Squalan pflegen die Haut geschmeidig. Die Creme zieht rasch ein und eignet sich gut als Grundlage unter Make-up.',
   'Morgens nach der Reinigung auf Gesicht und Hals auftragen.',
   'bilder/produkte/tagescreme-morgenlicht.webp',
   'Tagescreme „Morgenlicht“, 50 ml, im Glastiegel mit Holzdeckel'),

  (3, 'Nachtcreme „Ruhe“', 'gesicht', 50, 4890, 'normale bis trockene Haut', true, true,
   'Reichhaltige Creme für den Abend, die die Haut über Nacht pflegt.',
   'Eine reichhaltigere Pflege für den Abend. Sheabutter und Mandelöl pflegen die Haut über Nacht, Glycerin bindet Feuchtigkeit. Die Textur ist cremig und angenehm – gut für Haut, die abends etwas mehr Pflege mag.',
   'Abends nach der Reinigung auf Gesicht und Hals auftragen.',
   'bilder/produkte/nachtcreme-ruhe.webp',
   'Nachtcreme „Ruhe“, 50 ml, im Glastiegel mit salbeigrünem Deckel'),

  (4, 'Serum „Feuchtigkeitsquelle“', 'gesicht', 30, 4290, 'alle Hauttypen', true, true,
   'Leichtes Serum, das Feuchtigkeit spendet.',
   'Ein leichtes, wässriges Serum als zusätzliche Feuchtigkeitsschicht unter der Creme. Hyaluronsäure und Glycerin halten Feuchtigkeit in der Haut, Panthenol pflegt. Wenige Tropfen genügen, und das Serum lässt sich gut mit Tages- und Nachtcreme kombinieren.',
   'Morgens und abends einige Tropfen auf das gereinigte Gesicht geben und sanft einklopfen, danach die Creme auftragen.',
   'bilder/produkte/serum-feuchtigkeitsquelle.webp',
   'Serum „Feuchtigkeitsquelle“, 30 ml, in kleiner Glasflasche mit goldener Pipette'),

  (5, 'Augenpflege „Klarblick“', 'augen', 15, 2990, 'alle Hauttypen', true, true,
   'Sanfte Pflege für die empfindliche Haut rund um die Augen.',
   'Die Haut rund um die Augen ist dünner als im übrigen Gesicht und mag eine besonders sanfte Pflege. Die leichte Textur mit Jojobaöl und Gurkenextrakt spendet Feuchtigkeit und fühlt sich angenehm frisch an. Bewusst ohne Duftstoffe.',
   'Morgens und abends mit dem Ringfinger sanft um die Augen auftupfen.',
   'bilder/produkte/augenpflege-klarblick.webp',
   'Augenpflege „Klarblick“, 15 ml, in cremefarbener Tube mit salbeigrüner Kappe'),

  (6, 'Körperöl „Sanft“', 'koerper', 100, 3290, 'trockene Haut', true, true,
   'Duftfreies Öl, das die Haut geschmeidig pflegt.',
   'Ein duftfreies Pflegeöl für den ganzen Körper. Auf die noch feuchte Haut gegeben, verteilt es sich leicht und hinterlässt ein weiches, geschmeidiges Hautgefühl. Besonders angenehm für trockene Haut, etwa in den Wintermonaten.',
   'Nach dem Duschen auf die leicht feuchte Haut geben und einmassieren.',
   'bilder/produkte/koerperoel-sanft.webp',
   'Körperöl „Sanft“, 100 ml, in Glasflasche mit Pumpspender'),

  (7, 'Set „Basis-Routine“', 'sets', null, 9999, 'normale bis trockene Haut', true, true,
   'Reinigungsöl, Tagescreme und Nachtcreme als Einstieg in eine einfache Pflegeroutine.',
   'Drei aufeinander abgestimmte Produkte für eine einfache Routine: am Abend reinigen und reichhaltig pflegen, am Morgen leicht pflegen. Das Set eignet sich gut, wenn Sie Alma Pure in Ruhe kennenlernen möchten. Alle drei Produkte sind vegan und ohne Duftstoffe.',
   'Reinigungsöl und Nachtcreme am Abend, Tagescreme am Morgen verwenden.',
   'bilder/produkte/set-basis-routine.webp',
   'Set „Basis-Routine“: Reinigungsöl, Tagescreme und Nachtcreme mit Set-Karte')

-- Gibt es das Produkt schon, werden die Angaben aus produkte.js übernommen.
-- "aktiv" bleibt dabei unverändert: Hat der Admin ein Produkt ausgeblendet,
-- holt dieses Skript es nicht wieder zurück.
on conflict (id) do update set
  name         = excluded.name,
  kategorie    = excluded.kategorie,
  inhalt_ml    = excluded.inhalt_ml,
  preis_cent   = excluded.preis_cent,
  hauttyp      = excluded.hauttyp,
  duftfrei     = excluded.duftfrei,
  vegan        = excluded.vegan,
  kurztext     = excluded.kurztext,
  beschreibung = excluded.beschreibung,
  anwendung    = excluded.anwendung,
  bild_pfad    = excluded.bild_pfad,
  bild_alt     = excluded.bild_alt;


-- ---------------------------------------------------------------------
-- 2) SET-INHALTE: Set 7 enthält die Produkte 1, 2 und 3
--    Einzelpreise zusammen: 2990 + 4490 + 4890 = 12370 Cent (123,70 €)
-- ---------------------------------------------------------------------
insert into public.set_inhalte (set_id, produkt_id)
values
  (7, 1),
  (7, 2),
  (7, 3)
on conflict (set_id, produkt_id) do nothing;


-- ---------------------------------------------------------------------
-- 3) INHALTSSTOFFE (28 Einträge, Reihenfolge wie in produkte.js)
--    Vereinfachte Testdaten, keine echten INCI-Angaben.
-- ---------------------------------------------------------------------
insert into public.produkt_inhaltsstoffe (produkt_id, position, name, wofuer)
values
  -- 1 Sanftes Reinigungsöl
  (1, 1, 'Sonnenblumenöl',          'mildes Pflanzenöl, das Make-up und Pflegereste löst'),
  (1, 2, 'Jojobaöl',                'macht die Haut geschmeidig'),
  (1, 3, 'Mandelöl',                'pflanzliches Öl für ein weiches Hautgefühl'),
  (1, 4, 'Vitamin E (Tocopherol)',  'hält die Öle länger frisch'),

  -- 2 Tagescreme „Morgenlicht“
  (2, 1, 'Wasser',                  'Grundlage der Creme'),
  (2, 2, 'Sheabutter',              'pflegt und macht die Haut geschmeidig'),
  (2, 3, 'Glycerin',                'bindet Feuchtigkeit'),
  (2, 4, 'Aloe-vera-Saft',          'spendet Feuchtigkeit'),
  (2, 5, 'Squalan',                 'pflanzliches Pflegeöl für ein glattes Hautgefühl'),

  -- 3 Nachtcreme „Ruhe“
  (3, 1, 'Wasser',                  'Grundlage der Creme'),
  (3, 2, 'Sheabutter',              'pflegt und macht die Haut geschmeidig'),
  (3, 3, 'Mandelöl',                'pflanzliches Öl für ein weiches Hautgefühl'),
  (3, 4, 'Glycerin',                'bindet Feuchtigkeit'),
  (3, 5, 'Candelillawachs',         'pflanzliches Wachs, das der Creme ihre Konsistenz gibt'),

  -- 4 Serum „Feuchtigkeitsquelle“
  (4, 1, 'Wasser',                  'Grundlage des Serums'),
  (4, 2, 'Glycerin',                'bindet Feuchtigkeit'),
  (4, 3, 'Hyaluronsäure',           'hält Feuchtigkeit in der Haut'),
  (4, 4, 'Aloe-vera-Saft',          'spendet Feuchtigkeit'),
  (4, 5, 'Panthenol (Vitamin B5)',  'pflegt die Haut'),

  -- 5 Augenpflege „Klarblick“
  (5, 1, 'Wasser',                  'Grundlage der Pflege'),
  (5, 2, 'Jojobaöl',                'macht die Haut geschmeidig'),
  (5, 3, 'Glycerin',                'bindet Feuchtigkeit'),
  (5, 4, 'Gurkenextrakt',           'spendet Feuchtigkeit und fühlt sich frisch an'),
  (5, 5, 'Squalan',                 'pflanzliches Pflegeöl für ein glattes Hautgefühl'),

  -- 6 Körperöl „Sanft“
  (6, 1, 'Sonnenblumenöl',          'mildes Pflanzenöl, das die Haut geschmeidig pflegt'),
  (6, 2, 'Mandelöl',                'pflanzliches Öl für ein weiches Hautgefühl'),
  (6, 3, 'Jojobaöl',                'macht die Haut geschmeidig'),
  (6, 4, 'Vitamin E (Tocopherol)',  'hält die Öle länger frisch')

on conflict (produkt_id, position) do update set
  name   = excluded.name,
  wofuer = excluded.wofuer;


-- ---------------------------------------------------------------------
-- 4) KONTROLLE (nur lesen): Was steht jetzt drin?
--    Erwartet: 7 Produkte, 3 Set-Einträge, 28 Inhaltsstoffe.
-- ---------------------------------------------------------------------
select
  (select count(*) from public.produkte)              as produkte,
  (select count(*) from public.set_inhalte)           as set_eintraege,
  (select count(*) from public.produkt_inhaltsstoffe) as inhaltsstoffe;
