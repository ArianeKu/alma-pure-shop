-- =====================================================================
-- supabase/test_statistik.sql  –  Test: Auswertung statistik_auswerten() (nur prüfen)
-- =====================================================================
-- So benutzen:
--   Erst schema.sql ausführen (enthält die Funktion, Teil 9b). Dann im
--   SQL Editor ein NEUES Abfragefenster öffnen ("New query"), den ganzen
--   Inhalt dieser Datei einfügen, "Run".
--
-- Was passiert:
--   Teil A: Besucher ohne Login darf die Auswertung nicht abrufen.
--   Teil B: angemeldete Kundin (erfundene ID) darf sie nicht abrufen.
--   Teil C: Admin (nimmt ein vorhandenes Admin-Konto; gibt es keins,
--           wird Teil C übersprungen):
--           - leert die Tabelle (nur im Test!) und prüft die leere Auswertung,
--           - trägt die Testrechnung von Folie 11 ein (50 Besuche,
--             12 mit Warenkorb, 3 mit Bestellung) und prüft alle Zahlen.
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
  ergebnis  text    := 'TESTERGEBNIS Auswertung (alles wurde zurückgenommen):';
  kunde_id  uuid    := gen_random_uuid();     -- erfundene ID, gehört zu keinem Konto
  admin_id  uuid;
  r         jsonb;                            -- Ergebnis der Funktion
  t         jsonb;                            -- Trichter
  p         jsonb;                            -- erstes Produkt
  anzahl    integer;
begin
  -- Vorbereitung (als Datenbank-Besitzer): ein vorhandenes Admin-Konto suchen
  select id into admin_id from public.profiles where rolle = 'admin' limit 1;

  -- ===================================================================
  -- TEIL A: Besucher ohne Login
  -- ===================================================================
  set local role anon;

  -- Test 1: Auswertung abrufen (darf nicht gehen)
  begin
    r := public.statistik_auswerten();
    ergebnis := ergebnis || E'\n 1 FEHLER: Besucher konnte die Auswertung abrufen!';
  exception
    when insufficient_privilege then
      ergebnis := ergebnis || E'\n 1 ok: Besucher darf die Auswertung nicht abrufen';
    when others then
      ergebnis := ergebnis || E'\n 1 FEHLER: unerwartete Meldung: ' || sqlerrm;
  end;

  -- ===================================================================
  -- TEIL B: angemeldete Kundin (erfundene ID)
  -- ===================================================================
  reset role;
  perform set_config('request.jwt.claims',
                     json_build_object('sub', kunde_id, 'role', 'authenticated')::text, true);
  set local role authenticated;

  -- Test 2: Auswertung abrufen (die Funktion muss selbst ablehnen)
  begin
    r := public.statistik_auswerten();
    ergebnis := ergebnis || E'\n 2 FEHLER: Kundin konnte die Auswertung abrufen!';
  exception
    when insufficient_privilege then
      if sqlerrm = 'Nur für Admins.' then
        ergebnis := ergebnis || E'\n 2 ok: Kundin abgelehnt („Nur für Admins.“)';
      else
        ergebnis := ergebnis || E'\n 2 FEHLER: abgelehnt, aber mit anderer Meldung: ' || sqlerrm;
      end if;
    when others then
      ergebnis := ergebnis || E'\n 2 FEHLER: unerwartete Meldung: ' || sqlerrm;
  end;

  -- ===================================================================
  -- TEIL C: Admin (nur wenn es ein Admin-Konto gibt)
  -- ===================================================================
  reset role;
  if admin_id is null then
    ergebnis := ergebnis || E'\n 3–7 übersprungen: kein Admin-Konto gefunden (Rolle vergeben: schema.sql, Teil 8)';
  else
    perform set_config('request.jwt.claims',
                       json_build_object('sub', admin_id, 'role', 'authenticated')::text, true);
    set local role authenticated;

    -- Tabelle leeren (nur in diesem Test; am Ende wird alles zurückgenommen)
    delete from public.ereignisse;

    -- Test 3: leere Tabelle -> 0 Sitzungen, Quoten leer, kein Fehler durch Teilen durch 0
    begin
      r := public.statistik_auswerten();
      if (r->>'sitzungen')::int = 0
         and r->>'warenkorb_quote' is null
         and r->>'bestellquote' is null
         and r->>'abbruch_quote' is null
         and r->'produkte' = '[]'::jsonb then
        ergebnis := ergebnis || E'\n 3 ok: leere Tabelle ergibt 0 Sitzungen und leere Quoten';
      else
        ergebnis := ergebnis || E'\n 3 FEHLER: leere Auswertung sieht so aus: ' || r::text;
      end if;
    exception when others then
      ergebnis := ergebnis || E'\n 3 FEHLER: unerwartete Meldung: ' || sqlerrm;
    end;

    -- Testrechnung von Folie 11 als BESUCHER eintragen
    -- Besuch Nr. i hat die Sitzungsnummer 00000000-0000-4000-8000-00000000000i (12 Stellen)
    reset role;
    perform set_config('request.jwt.claims', '', true);
    set local role anon;
    begin
      insert into public.ereignisse (ereignis, seite, sitzung)
        select 'page_view', '/index.html', '00000000-0000-4000-8000-' || lpad(i::text, 12, '0')
        from generate_series(1, 50) as i;                                   -- 50 Besuche
      insert into public.ereignisse (ereignis, seite, sitzung, produkt_id, wert_cent)
        select 'view_item', '/produkt.html', '00000000-0000-4000-8000-' || lpad(i::text, 12, '0'), 1, 2990
        from generate_series(1, 20) as i;                                   -- 20 sehen Produkt 1 an
      insert into public.ereignisse (ereignis, seite, sitzung, produkt_id, menge, wert_cent)
        select 'add_to_cart', '/produkt.html', '00000000-0000-4000-8000-' || lpad(i::text, 12, '0'), 1, 1, 2990
        from generate_series(1, 12) as i;                                   -- 12 legen es in den Warenkorb
      insert into public.ereignisse (ereignis, seite, sitzung, produkt_id, menge)
        select 'remove_from_cart', '/warenkorb.html', '00000000-0000-4000-8000-' || lpad(i::text, 12, '0'), 1, 1
        from generate_series(1, 2) as i;                                    -- 2 nehmen es wieder heraus
      insert into public.ereignisse (ereignis, seite, sitzung, wert_cent, anzahl_artikel)
        select 'view_cart', '/warenkorb.html', '00000000-0000-4000-8000-' || lpad(i::text, 12, '0'), 2990, 1
        from generate_series(1, 10) as i;                                   -- 10 sehen den Warenkorb an
      insert into public.ereignisse (ereignis, seite, sitzung, wert_cent, anzahl_artikel)
        select 'begin_checkout', '/kasse.html', '00000000-0000-4000-8000-' || lpad(i::text, 12, '0'), 2990, 1
        from generate_series(1, 5) as i;                                    -- 5 öffnen die Kasse (Bonus)
      insert into public.ereignisse (ereignis, seite, sitzung, wert_cent, anzahl_artikel)
        select 'purchase', '/kasse.html', '00000000-0000-4000-8000-' || lpad(i::text, 12, '0'), 2990, 1
        from generate_series(1, 3) as i;                                    -- 3 bestellen
    exception when others then
      ergebnis := ergebnis || E'\n    Hinweis: Testdaten konnten nicht eingetragen werden: ' || sqlerrm;
    end;

    -- Zurück zum Admin
    reset role;
    perform set_config('request.jwt.claims',
                       json_build_object('sub', admin_id, 'role', 'authenticated')::text, true);
    set local role authenticated;

    begin
      r := public.statistik_auswerten();
      t := r->'trichter';
      p := r->'produkte'->0;

      -- Test 4: Zahl der Einträge und Besuche (50 + 20 + 12 + 2 + 10 + 5 + 3 = 102 Einträge)
      if (r->>'eintraege')::int = 102 and (r->>'sitzungen')::int = 50 then
        ergebnis := ergebnis || E'\n 4 ok: 102 Einträge, 50 Sitzungen';
      else
        ergebnis := ergebnis || E'\n 4 FEHLER: ' || (r->>'eintraege') || ' Einträge, ' || (r->>'sitzungen') || ' Sitzungen (erwartet 102 und 50)';
      end if;

      -- Test 5: Kennzahlen wie in der Testrechnung (Folie 11)
      if (r->>'warenkorb_quote')::numeric = 24.0
         and (r->>'bestellquote')::numeric = 6.0
         and (r->>'abbruch_quote')::numeric = 75.0
         and (r->>'abgebrochen')::int = 9 then
        ergebnis := ergebnis || E'\n 5 ok: Warenkorb-Quote 24,0 %, Bestellquote 6,0 %, Abbruch 75,0 % (9 von 12)';
      else
        ergebnis := ergebnis || E'\n 5 FEHLER: Warenkorb-Quote ' || coalesce(r->>'warenkorb_quote', 'leer')
          || ', Bestellquote ' || coalesce(r->>'bestellquote', 'leer')
          || ', Abbruch ' || coalesce(r->>'abbruch_quote', 'leer') || ' (erwartet 24.0, 6.0, 75.0)';
      end if;

      -- Test 6: Trichter 50 → 20 → 12 → 10 → 5 → 3 mit Anteilen 100 / 40 / 24 / 20 / 10 / 6 %
      if (t->0->>'anzahl')::int = 50 and (t->0->>'anteil')::numeric = 100.0
         and t->1->>'schritt' = 'view_item'      and (t->1->>'anzahl')::int = 20 and (t->1->>'anteil')::numeric = 40.0
         and t->2->>'schritt' = 'add_to_cart'    and (t->2->>'anzahl')::int = 12 and (t->2->>'anteil')::numeric = 24.0
         and t->3->>'schritt' = 'view_cart'      and (t->3->>'anzahl')::int = 10 and (t->3->>'anteil')::numeric = 20.0
         and t->4->>'schritt' = 'begin_checkout' and (t->4->>'anzahl')::int = 5  and (t->4->>'anteil')::numeric = 10.0
         and t->5->>'schritt' = 'purchase'       and (t->5->>'anzahl')::int = 3  and (t->5->>'anteil')::numeric = 6.0 then
        ergebnis := ergebnis || E'\n 6 ok: Trichter 50 → 20 → 12 → 10 → 5 → 3 (100 / 40 / 24 / 20 / 10 / 6 %)';
      else
        ergebnis := ergebnis || E'\n 6 FEHLER: Trichter sieht so aus: ' || t::text;
      end if;

      -- Test 7: Zahlen je Produkt (nur Produkt 1 kommt vor)
      if jsonb_array_length(r->'produkte') = 1
         and (p->>'id')::int = 1 and p->>'name' is not null
         and (p->>'angesehen')::int = 20
         and (p->>'hineingelegt')::int = 12
         and (p->>'entfernt')::int = 2 then
        ergebnis := ergebnis || E'\n 7 ok: Produkt 1 („' || (p->>'name') || E'“): 20 angesehen, 12 hineingelegt, 2 entfernt';
      else
        ergebnis := ergebnis || E'\n 7 FEHLER: Zahlen je Produkt sehen so aus: ' || (r->'produkte')::text;
      end if;
    exception when others then
      ergebnis := ergebnis || E'\n 4–7 FEHLER: unerwartete Meldung: ' || sqlerrm;
    end;
  end if;

  -- Absichtlicher Fehler am Ende: nimmt ALLES zurück und zeigt das Ergebnis
  reset role;
  raise exception '%', ergebnis;
end;
$$;
