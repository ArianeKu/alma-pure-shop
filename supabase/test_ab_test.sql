-- =====================================================================
-- supabase/test_ab_test.sql  –  Test: Spalte variante und ab_test_auswerten()
-- =====================================================================
-- So benutzen:
--   Erst schema.sql ausführen (enthält Spalte, Prüfregel und Funktion,
--   Teile 1h, 5 und 9c). Dann im SQL Editor ein NEUES Abfragefenster
--   öffnen ("New query"), den ganzen Inhalt dieser Datei einfügen, "Run".
--
-- Was passiert:
--   Teil A: Besucher ohne Login
--           - darf die Auswertung nicht abrufen,
--           - kann keine falsche Variante eintragen (c, B, langer Text),
--           - kann Variante a eintragen und Ereignisse ohne Variante auch,
--           - kann die Variante nicht nachträglich ändern.
--   Teil B: angemeldete Kundin (erfundene ID) darf die Auswertung nicht abrufen.
--   Teil C: Admin (nimmt ein vorhandenes Admin-Konto; gibt es keins,
--           wird Teil C übersprungen):
--           - leert die Tabelle (nur im Test!) und prüft die leere Auswertung,
--           - trägt die Testrechnung aus ab-test.md ein und prüft alle Zahlen,
--           - prüft, dass statistik_auswerten() weiter ALLE Ereignisse zählt.
--
-- Testrechnung (erfundene Besuche):
--   Variante A: 50 Besuche, 40 mit Produktseite, davon 8 mit Warenkorb (20,0 %),
--               4 mit Bestellung (10,0 %); 2 von 8 entfernen wieder (25,0 %);
--               Bestellungen je 2990 Cent -> Ø 2990.
--   Variante B: 50 Besuche, 40 mit Produktseite, davon 11 mit Warenkorb (27,5 %),
--               5 mit Bestellung (12,5 %); 1 von 11 entfernt wieder (9,1 %);
--               Bestellungen 8980 + 4 × 2990 = 20 940 Cent -> Ø 4188.
--   Unterschied: 27,5 − 20,0 = +7,5 Prozentpunkte.
--   95-%-Intervall: Standardfehler = √(0,2·0,8/40 + 0,275·0,725/40) = 0,0948;
--               7,5 ± 1,96 × 9,48 = −11,1 bis +26,1 Prozentpunkte
--               (also KEIN Nachweis: das Intervall schließt 0 ein).
--   Dazu: 1 Besuch mit beiden Varianten (uneinheitlich, zählt nicht mit)
--         und 1 Besuch ohne Variante (zählt nur in statistik_auswerten).
--
-- Das Ergebnis erscheint als ROTE MELDUNG. Das ist hier gewollt:
--   Am Ende löst der Test absichtlich einen Fehler aus. Dadurch nimmt die
--   Datenbank ALLES zurück: Die gelöschten Ereignisse sind wieder da, die
--   Test-Ereignisse verschwinden.
--
-- In der roten Meldung sollte bei jedem Punkt "ok" stehen.
-- Alle Daten sind erfunden (Sitzungsnummern 00000000-0000-4000-8000-…).
-- =====================================================================

do $$
declare
  ergebnis  text    := 'TESTERGEBNIS A/B-Test (alles wurde zurückgenommen):';
  kunde_id  uuid    := gen_random_uuid();     -- erfundene ID, gehört zu keinem Konto
  admin_id  uuid;
  r         jsonb;                            -- Ergebnis der Funktion
  ra        jsonb;                            -- Zahlen Variante A
  rb        jsonb;                            -- Zahlen Variante B
  s         jsonb;                            -- Ergebnis von statistik_auswerten
  falsch    text;
  anzahl    integer;
  -- Sitzungsnummer für Besuch Nr. i (gültiges Format, 12 Stellen am Ende)
  vorne     constant text := '00000000-0000-4000-8000-';
begin
  -- Vorbereitung (als Datenbank-Besitzer): ein vorhandenes Admin-Konto suchen
  select id into admin_id from public.profiles where rolle = 'admin' limit 1;

  -- ===================================================================
  -- TEIL A: Besucher ohne Login
  -- ===================================================================
  set local role anon;

  -- Test 1: Auswertung abrufen (darf nicht gehen)
  begin
    r := public.ab_test_auswerten();
    ergebnis := ergebnis || E'\n 1 FEHLER: Besucher konnte die Auswertung abrufen!';
  exception
    when insufficient_privilege then
      ergebnis := ergebnis || E'\n 1 ok: Besucher darf die Auswertung nicht abrufen';
    when others then
      ergebnis := ergebnis || E'\n 1 FEHLER: unerwartete Meldung: ' || sqlerrm;
  end;

  -- Test 2: falsche Varianten eintragen (alle müssen an der Prüfregel scheitern)
  anzahl := 0;
  foreach falsch in array array['c', 'B', 'ab', '', 'Erika Mustermann', repeat('a', 300)] loop
    begin
      insert into public.ereignisse (ereignis, seite, sitzung, variante)
        values ('page_view', '/index.html', vorne || '000000009001', falsch);
      ergebnis := ergebnis || E'\n 2 FEHLER: Variante „' || left(falsch, 20) || E'“ wurde angenommen!';
    exception
      when check_violation then
        anzahl := anzahl + 1;
      when others then
        ergebnis := ergebnis || E'\n 2 FEHLER: unerwartete Meldung bei „' || left(falsch, 20) || E'“: ' || sqlerrm;
    end;
  end loop;
  if anzahl = 6 then
    ergebnis := ergebnis || E'\n 2 ok: falsche Varianten (c, B, ab, leer, Name, 300 Zeichen) abgelehnt';
  end if;

  -- Test 3: richtige Variante und Ereignis ohne Variante (beides muss gehen)
  begin
    insert into public.ereignisse (ereignis, seite, sitzung, variante)
      values ('page_view', '/index.html', vorne || '000000009002', 'a');
    insert into public.ereignisse (ereignis, seite, sitzung)
      values ('page_view', '/index.html', vorne || '000000009003');
    ergebnis := ergebnis || E'\n 3 ok: Besucher kann Variante a und Ereignisse ohne Variante eintragen';
  exception when others then
    ergebnis := ergebnis || E'\n 3 FEHLER: Eintrag abgelehnt: ' || sqlerrm;
  end;

  -- Test 4: Variante nachträglich ändern (darf niemand)
  begin
    update public.ereignisse set variante = 'b' where sitzung = vorne || '000000009002';
    ergebnis := ergebnis || E'\n 4 FEHLER: Besucher konnte die Variante ändern!';
  exception
    when insufficient_privilege then
      ergebnis := ergebnis || E'\n 4 ok: Besucher darf die Variante nicht ändern';
    when others then
      ergebnis := ergebnis || E'\n 4 FEHLER: unerwartete Meldung: ' || sqlerrm;
  end;

  -- ===================================================================
  -- TEIL B: angemeldete Kundin (erfundene ID)
  -- ===================================================================
  reset role;
  perform set_config('request.jwt.claims',
                     json_build_object('sub', kunde_id, 'role', 'authenticated')::text, true);
  set local role authenticated;

  -- Test 5: Auswertung abrufen (die Funktion muss selbst ablehnen)
  begin
    r := public.ab_test_auswerten();
    ergebnis := ergebnis || E'\n 5 FEHLER: Kundin konnte die Auswertung abrufen!';
  exception
    when insufficient_privilege then
      if sqlerrm = 'Nur für Admins.' then
        ergebnis := ergebnis || E'\n 5 ok: Kundin abgelehnt („Nur für Admins.“)';
      else
        ergebnis := ergebnis || E'\n 5 FEHLER: abgelehnt, aber mit anderer Meldung: ' || sqlerrm;
      end if;
    when others then
      ergebnis := ergebnis || E'\n 5 FEHLER: unerwartete Meldung: ' || sqlerrm;
  end;

  -- ===================================================================
  -- TEIL C: Admin (nur wenn es ein Admin-Konto gibt)
  -- ===================================================================
  reset role;
  if admin_id is null then
    ergebnis := ergebnis || E'\n 6–11 übersprungen: kein Admin-Konto gefunden (Rolle vergeben: schema.sql, Teil 8)';
  else
    perform set_config('request.jwt.claims',
                       json_build_object('sub', admin_id, 'role', 'authenticated')::text, true);
    set local role authenticated;

    -- Tabelle leeren (nur in diesem Test; am Ende wird alles zurückgenommen)
    delete from public.ereignisse;

    -- Test 6: leere Tabelle -> 0 Besuche, alle Quoten leer, kein Fehler durch Teilen durch 0
    begin
      r := public.ab_test_auswerten();
      if (r->>'sitzungen_a')::int = 0 and (r->>'sitzungen_b')::int = 0
         and r->>'anteil_b' is null
         and (r->>'uneinheitlich')::int = 0
         and r->'a'->>'warenkorb_quote' is null and r->'b'->>'warenkorb_quote' is null
         and r->'a'->>'warenwert_cent' is null
         and r->>'unterschied' is null and r->>'intervall_unten' is null and r->>'intervall_oben' is null then
        ergebnis := ergebnis || E'\n 6 ok: leere Tabelle ergibt 0 Besuche und leere Quoten';
      else
        ergebnis := ergebnis || E'\n 6 FEHLER: leere Auswertung sieht so aus: ' || r::text;
      end if;
    exception when others then
      ergebnis := ergebnis || E'\n 6 FEHLER: unerwartete Meldung: ' || sqlerrm;
    end;

    -- Testrechnung als BESUCHER eintragen
    -- Variante A: Besuche 1 bis 50, Variante B: Besuche 101 bis 150
    reset role;
    perform set_config('request.jwt.claims', '', true);
    set local role anon;
    begin
      -- Variante A
      insert into public.ereignisse (ereignis, seite, sitzung, variante)
        select 'page_view', '/index.html', vorne || lpad(i::text, 12, '0'), 'a'
        from generate_series(1, 50) as i;                                   -- 50 Besuche
      insert into public.ereignisse (ereignis, seite, sitzung, produkt_id, wert_cent, variante)
        select 'view_item', '/produkt.html', vorne || lpad(i::text, 12, '0'), 1, 2990, 'a'
        from generate_series(1, 40) as i;                                   -- 40 sehen eine Produktseite
      insert into public.ereignisse (ereignis, seite, sitzung, produkt_id, menge, wert_cent, variante)
        select 'add_to_cart', '/produkt.html', vorne || lpad(i::text, 12, '0'), 1, 1, 2990, 'a'
        from generate_series(1, 8) as i;                                    -- 8 legen in den Warenkorb
      insert into public.ereignisse (ereignis, seite, sitzung, produkt_id, menge, variante)
        select 'remove_from_cart', '/warenkorb.html', vorne || lpad(i::text, 12, '0'), 1, 1, 'a'
        from generate_series(1, 2) as i;                                    -- 2 nehmen wieder heraus
      insert into public.ereignisse (ereignis, seite, sitzung, wert_cent, anzahl_artikel, variante)
        select 'purchase', '/kasse.html', vorne || lpad(i::text, 12, '0'), 2990, 1, 'a'
        from generate_series(1, 4) as i;                                    -- 4 bestellen (je 2990)

      -- Variante B
      insert into public.ereignisse (ereignis, seite, sitzung, variante)
        select 'page_view', '/index.html', vorne || lpad(i::text, 12, '0'), 'b'
        from generate_series(101, 150) as i;                                -- 50 Besuche
      insert into public.ereignisse (ereignis, seite, sitzung, produkt_id, wert_cent, variante)
        select 'view_item', '/produkt.html', vorne || lpad(i::text, 12, '0'), 1, 2990, 'b'
        from generate_series(101, 140) as i;                                -- 40 sehen eine Produktseite
      insert into public.ereignisse (ereignis, seite, sitzung, produkt_id, menge, wert_cent, variante)
        select 'add_to_cart', '/produkt.html', vorne || lpad(i::text, 12, '0'), 1, 1, 2990, 'b'
        from generate_series(101, 111) as i;                                -- 11 legen in den Warenkorb
      insert into public.ereignisse (ereignis, seite, sitzung, produkt_id, menge, variante)
        values ('remove_from_cart', '/warenkorb.html', vorne || '000000000101', 1, 1, 'b');  -- 1 nimmt heraus
      insert into public.ereignisse (ereignis, seite, sitzung, wert_cent, anzahl_artikel, variante)
        values ('purchase', '/kasse.html', vorne || '000000000101', 8980, 3, 'b');           -- 1 große Bestellung
      insert into public.ereignisse (ereignis, seite, sitzung, wert_cent, anzahl_artikel, variante)
        select 'purchase', '/kasse.html', vorne || lpad(i::text, 12, '0'), 2990, 1, 'b'
        from generate_series(102, 105) as i;                                -- 4 weitere bestellen (je 2990)

      -- Besuch 200: beide Varianten (darf nicht vorkommen, zählt als "uneinheitlich")
      insert into public.ereignisse (ereignis, seite, sitzung, variante)
        values ('page_view', '/index.html', vorne || '000000000200', 'a');
      insert into public.ereignisse (ereignis, seite, sitzung, produkt_id, wert_cent, variante)
        values ('view_item', '/produkt.html', vorne || '000000000200', 1, 2990, 'b');

      -- Besuch 300: ohne Variante (vor dem Test oder ohne Test)
      insert into public.ereignisse (ereignis, seite, sitzung)
        values ('page_view', '/index.html', vorne || '000000000300');
      insert into public.ereignisse (ereignis, seite, sitzung, produkt_id, wert_cent)
        values ('view_item', '/produkt.html', vorne || '000000000300', 1, 2990);
    exception when others then
      ergebnis := ergebnis || E'\n    Hinweis: Testdaten konnten nicht eingetragen werden: ' || sqlerrm;
    end;

    -- Zurück zum Admin
    reset role;
    perform set_config('request.jwt.claims',
                       json_build_object('sub', admin_id, 'role', 'authenticated')::text, true);
    set local role authenticated;

    begin
      r  := public.ab_test_auswerten();
      ra := r->'a';
      rb := r->'b';

      -- Test 7: Zuteilung (50 : 50) und uneinheitliche Besuche
      if (r->>'sitzungen_a')::int = 50 and (r->>'sitzungen_b')::int = 50
         and (r->>'anteil_b')::numeric = 50.0
         and (r->>'uneinheitlich')::int = 1 then
        ergebnis := ergebnis || E'\n 7 ok: 50 Besuche A, 50 Besuche B (Anteil B 50,0 %), 1 uneinheitlicher Besuch erkannt';
      else
        ergebnis := ergebnis || E'\n 7 FEHLER: A ' || coalesce(r->>'sitzungen_a', 'leer')
          || ', B ' || coalesce(r->>'sitzungen_b', 'leer')
          || ', Anteil B ' || coalesce(r->>'anteil_b', 'leer')
          || ', uneinheitlich ' || coalesce(r->>'uneinheitlich', 'leer') || ' (erwartet 50, 50, 50.0, 1)';
      end if;

      -- Test 8: Hauptkennzahl je Variante
      if (ra->>'produktbesuche')::int = 40 and (ra->>'mit_warenkorb')::int = 8
         and (ra->>'warenkorb_quote')::numeric = 20.0
         and (rb->>'produktbesuche')::int = 40 and (rb->>'mit_warenkorb')::int = 11
         and (rb->>'warenkorb_quote')::numeric = 27.5 then
        ergebnis := ergebnis || E'\n 8 ok: Warenkorb-Quote A 20,0 % (8 von 40), B 27,5 % (11 von 40)';
      else
        ergebnis := ergebnis || E'\n 8 FEHLER: A ' || ra::text || ' / B ' || rb::text;
      end if;

      -- Test 9: Leitplanken und Nebenkennzahl
      if (ra->>'bestellquote')::numeric = 10.0 and (rb->>'bestellquote')::numeric = 12.5
         and (ra->>'entfernen_quote')::numeric = 25.0 and (rb->>'entfernen_quote')::numeric = 9.1
         and (ra->>'bestellungen')::int = 4 and (rb->>'bestellungen')::int = 5
         and (ra->>'warenwert_cent')::numeric = 2990 and (rb->>'warenwert_cent')::numeric = 4188 then
        ergebnis := ergebnis || E'\n 9 ok: Bestellquote 10,0 / 12,5 %, Entfernen 25,0 / 9,1 %, Ø Warenwert 2990 / 4188 Cent';
      else
        ergebnis := ergebnis || E'\n 9 FEHLER: A ' || ra::text || ' / B ' || rb::text;
      end if;

      -- Test 10: Unterschied und 95-%-Vertrauensintervall
      if (r->>'unterschied')::numeric = 7.5
         and (r->>'intervall_unten')::numeric = -11.1
         and (r->>'intervall_oben')::numeric = 26.1 then
        ergebnis := ergebnis || E'\n10 ok: Unterschied +7,5 Prozentpunkte, Intervall −11,1 bis +26,1 (kein Nachweis)';
      else
        ergebnis := ergebnis || E'\n10 FEHLER: Unterschied ' || coalesce(r->>'unterschied', 'leer')
          || ', Intervall ' || coalesce(r->>'intervall_unten', 'leer') || ' bis ' || coalesce(r->>'intervall_oben', 'leer')
          || ' (erwartet 7.5, -11.1, 26.1)';
      end if;

      -- Test 11: statistik_auswerten() zählt weiter ALLE Ereignisse
      -- A: 50 + 40 + 8 + 2 + 4 = 104, B: 50 + 40 + 11 + 1 + 5 = 107, Besuch 200: 2, Besuch 300: 2
      -- = 215 Einträge in 50 + 50 + 1 + 1 = 102 Besuchen
      s := public.statistik_auswerten();
      if (s->>'eintraege')::int = 215 and (s->>'sitzungen')::int = 102 then
        ergebnis := ergebnis || E'\n11 ok: statistik_auswerten zählt weiter alles (215 Einträge, 102 Besuche)';
      else
        ergebnis := ergebnis || E'\n11 FEHLER: statistik_auswerten zeigt ' || (s->>'eintraege') || ' Einträge, '
          || (s->>'sitzungen') || ' Besuche (erwartet 215 und 102)';
      end if;
    exception when others then
      ergebnis := ergebnis || E'\n 7–11 FEHLER: unerwartete Meldung: ' || sqlerrm;
    end;
  end if;

  -- Absichtlicher Fehler am Ende: nimmt ALLES zurück und zeigt das Ergebnis
  reset role;
  raise exception '%', ergebnis;
end;
$$;
