-- =====================================================================
-- supabase/test_ereignisse.sql  –  Test: Statistik-Tabelle "ereignisse" (nur prüfen)
-- =====================================================================
-- So benutzen:
--   Erst schema.sql und seed.sql ausführen. Dann im SQL Editor ein NEUES
--   Abfragefenster öffnen ("New query"), den ganzen Inhalt dieser Datei
--   einfügen, "Run".
--
-- Was passiert:
--   Der Test schlüpft nacheinander in drei Rollen und probiert aus,
--   was erlaubt ist und was nicht:
--     Teil A: Besucher ohne Login (Rolle "anon")
--     Teil B: angemeldete Kundin (erfundene ID, kein echtes Konto)
--     Teil C: Admin (nimmt ein vorhandenes Admin-Konto; gibt es keins,
--             wird Teil C übersprungen)
--     Bonus:  begin_checkout („Kasse geöffnet“, Test 23, steht vor Teil D)
--     Teil D: Zeit auf volle Stunde? Greift die Tagesgrenze (10 000)?
--             Ist der Lösch-Job für 30 Tage eingerichtet?
--
-- Das Ergebnis erscheint als ROTE MELDUNG. Das ist hier gewollt:
--   Am Ende löst der Test absichtlich einen Fehler aus. Dadurch nimmt die
--   Datenbank ALLES zurück, was der Test eingetragen hat. Es bleiben keine
--   Test-Ereignisse übrig. (Nur die laufenden Nummern, die der Test kurz
--   benutzt hat, sind danach verbraucht.)
--
-- In der roten Meldung sollte bei jedem Punkt "ok" stehen.
-- Alle Daten sind erfunden (example.org).
-- =====================================================================

do $$
declare
  ergebnis    text    := 'TESTERGEBNIS Statistik (alles wurde zurückgenommen):';
  kunde_id    uuid    := gen_random_uuid();     -- erfundene ID, gehört zu keinem Konto
  admin_id    uuid;
  anzahl      integer;
  abgelehnt   integer := 0;
  sitzung_nr  text    := '00000000-0000-4000-8000-000000000001';   -- erfundene Sitzungsnummer im Format von crypto.randomUUID()
  fehlend     integer;
  zeit        timestamptz;
begin
  -- Vorbereitung (als Datenbank-Besitzer): ein vorhandenes Admin-Konto suchen
  select id into admin_id from public.profiles where rolle = 'admin' limit 1;

  -- ===================================================================
  -- TEIL A: Besucher ohne Login
  -- ===================================================================
  set local role anon;

  -- Test 1: ein gültiges Ereignis eintragen
  begin
    insert into public.ereignisse (ereignis, seite, sitzung)
    values ('page_view', '/index.html', sitzung_nr);
    ergebnis := ergebnis || E'\n 1 ok: Besucher kann ein gültiges Ereignis eintragen';
  exception when others then
    ergebnis := ergebnis || E'\n 1 FEHLER: gültiges Ereignis abgelehnt: ' || sqlerrm;
  end;

  -- Test 2: unbekannter Ereignisname
  begin
    insert into public.ereignisse (ereignis, seite, sitzung)
    values ('hack', '/index.html', sitzung_nr);
    ergebnis := ergebnis || E'\n 2 FEHLER: unbekannter Name „hack“ wurde angenommen!';
  exception
    when check_violation then
      ergebnis := ergebnis || E'\n 2 ok: unbekannter Name abgelehnt';
    when others then
      ergebnis := ergebnis || E'\n 2 FEHLER: unerwartete Meldung: ' || sqlerrm;
  end;

  -- Test 3: Seite mit 201 Zeichen
  begin
    insert into public.ereignisse (ereignis, seite, sitzung)
    values ('page_view', '/' || repeat('a', 200), sitzung_nr);
    ergebnis := ergebnis || E'\n 3 FEHLER: Seite mit 201 Zeichen wurde angenommen!';
  exception
    when check_violation then
      ergebnis := ergebnis || E'\n 3 ok: zu lange Seite abgelehnt';
    when others then
      ergebnis := ergebnis || E'\n 3 FEHLER: unerwartete Meldung: ' || sqlerrm;
  end;

  -- Test 4: Seite mit Adresszusatz, E-Mail-Adresse oder Schadcode (drei Versuche, alle müssen scheitern)
  abgelehnt := 0;
  begin
    insert into public.ereignisse (ereignis, seite, sitzung)
    values ('page_view', '/kasse.html?email=erika@example.org', sitzung_nr);
  exception
    when check_violation then abgelehnt := abgelehnt + 1;
    when others then null;
  end;
  begin
    insert into public.ereignisse (ereignis, seite, sitzung)
    values ('page_view', '/erika.beispiel@example.org', sitzung_nr);
  exception
    when check_violation then abgelehnt := abgelehnt + 1;
    when others then null;
  end;
  begin
    insert into public.ereignisse (ereignis, seite, sitzung)
    values ('page_view', '/<img/src=x/onerror=alert(1)>', sitzung_nr);
  exception
    when check_violation then abgelehnt := abgelehnt + 1;
    when others then null;
  end;
  if abgelehnt = 3 then
    ergebnis := ergebnis || E'\n 4 ok: Seite mit ?-Zusatz, E-Mail-Adresse und Schadcode abgelehnt';
  else
    ergebnis := ergebnis || E'\n 4 FEHLER: nur ' || abgelehnt || ' von 3 falschen Seiten abgelehnt!';
  end if;

  -- Test 5: Name statt Sitzungsnummer
  begin
    insert into public.ereignisse (ereignis, seite, sitzung)
    values ('page_view', '/index.html', 'Erika-Beispiel-1975');
    ergebnis := ergebnis || E'\n 5 FEHLER: Name als Sitzungsnummer wurde angenommen!';
  exception
    when check_violation then
      ergebnis := ergebnis || E'\n 5 ok: Name als Sitzungsnummer abgelehnt';
    when others then
      ergebnis := ergebnis || E'\n 5 FEHLER: unerwartete Meldung: ' || sqlerrm;
  end;

  -- Test 6: Menge 11 und negativer Wert (zwei Versuche, beide müssen scheitern)
  abgelehnt := 0;
  begin
    insert into public.ereignisse (ereignis, seite, sitzung, produkt_id, menge, wert_cent)
    values ('add_to_cart', '/produkt.html', sitzung_nr, 5, 11, 2990);
  exception
    when check_violation then abgelehnt := abgelehnt + 1;
    when others then null;   -- anderer Grund: zählt nicht als "richtig abgelehnt"
  end;
  begin
    insert into public.ereignisse (ereignis, seite, sitzung, produkt_id, wert_cent)
    values ('view_item', '/produkt.html', sitzung_nr, 5, -1);
  exception
    when check_violation then abgelehnt := abgelehnt + 1;
    when others then null;
  end;
  if abgelehnt = 2 then
    ergebnis := ergebnis || E'\n 6 ok: Menge 11 und negativer Wert abgelehnt';
  else
    ergebnis := ergebnis || E'\n 6 FEHLER: Menge 11 oder negativer Wert wurde angenommen!';
  end if;

  -- Test 7: falsche Spalten (page_view mit Produkt)
  begin
    insert into public.ereignisse (ereignis, seite, sitzung, produkt_id)
    values ('page_view', '/index.html', sitzung_nr, 5);
    ergebnis := ergebnis || E'\n 7 FEHLER: page_view mit Produkt wurde angenommen!';
  exception
    when check_violation then
      ergebnis := ergebnis || E'\n 7 ok: falsche Spalten abgelehnt';
    when others then
      ergebnis := ergebnis || E'\n 7 FEHLER: unerwartete Meldung: ' || sqlerrm;
  end;

  -- Test 8: eigenen Zeitpunkt mitschicken ("in die Vergangenheit")
  begin
    insert into public.ereignisse (zeitpunkt, ereignis, seite, sitzung)
    values (now() - interval '40 days', 'page_view', '/index.html', sitzung_nr);
    ergebnis := ergebnis || E'\n 8 FEHLER: Besucher konnte den Zeitpunkt selbst setzen!';
  exception
    when insufficient_privilege then
      ergebnis := ergebnis || E'\n 8 ok: eigener Zeitpunkt verweigert';
    when others then
      ergebnis := ergebnis || E'\n 8 FEHLER: unerwartete Meldung: ' || sqlerrm;
  end;

  -- Test 9: lesen
  begin
    perform count(*) from public.ereignisse;
    ergebnis := ergebnis || E'\n 9 FEHLER: Besucher kann die Statistik lesen!';
  exception when insufficient_privilege then
    ergebnis := ergebnis || E'\n 9 ok: Lesen verweigert';
  when others then
    ergebnis := ergebnis || E'\n 9 FEHLER: unerwartete Meldung: ' || sqlerrm;
  end;

  -- Test 10: ändern
  begin
    update public.ereignisse set seite = '/gefaelscht.html';
    ergebnis := ergebnis || E'\n10 FEHLER: Besucher kann Ereignisse ändern!';
  exception when insufficient_privilege then
    ergebnis := ergebnis || E'\n10 ok: Ändern verweigert';
  when others then
    ergebnis := ergebnis || E'\n10 FEHLER: unerwartete Meldung: ' || sqlerrm;
  end;

  -- Test 11: löschen
  begin
    delete from public.ereignisse;
    ergebnis := ergebnis || E'\n11 FEHLER: Besucher kann Ereignisse löschen!';
  exception when insufficient_privilege then
    ergebnis := ergebnis || E'\n11 ok: Löschen verweigert';
  when others then
    ergebnis := ergebnis || E'\n11 FEHLER: unerwartete Meldung: ' || sqlerrm;
  end;

  -- ===================================================================
  -- TEIL B: angemeldete Kundin (erfundene ID)
  -- ===================================================================
  reset role;
  perform set_config('request.jwt.claims',
                     json_build_object('sub', kunde_id, 'role', 'authenticated')::text, true);
  set local role authenticated;

  -- Test 12: ein gültiges Ereignis eintragen
  begin
    insert into public.ereignisse (ereignis, seite, sitzung, produkt_id, menge, wert_cent)
    values ('add_to_cart', '/produkt.html', sitzung_nr, 5, 1, 2990);
    ergebnis := ergebnis || E'\n12 ok: Kundin kann ein gültiges Ereignis eintragen';
  exception when others then
    ergebnis := ergebnis || E'\n12 FEHLER: gültiges Ereignis abgelehnt: ' || sqlerrm;
  end;

  -- Test 13: lesen (es gibt jetzt mindestens 2 Zeilen, sie darf keine sehen)
  begin
    select count(*) into anzahl from public.ereignisse;
    if anzahl = 0 then
      ergebnis := ergebnis || E'\n13 ok: Kundin sieht keine Ereignisse (0 Zeilen)';
    else
      ergebnis := ergebnis || E'\n13 FEHLER: Kundin sieht ' || anzahl || ' Ereignisse!';
    end if;
  exception when insufficient_privilege then
    ergebnis := ergebnis || E'\n13 ok: Lesen verweigert';
  when others then
    ergebnis := ergebnis || E'\n13 FEHLER: unerwartete Meldung: ' || sqlerrm;
  end;

  -- Test 14: löschen (darf nichts löschen)
  begin
    delete from public.ereignisse;
    get diagnostics anzahl = row_count;
    if anzahl = 0 then
      ergebnis := ergebnis || E'\n14 ok: Kundin konnte nichts löschen (0 Zeilen)';
    else
      ergebnis := ergebnis || E'\n14 FEHLER: Kundin hat ' || anzahl || ' Ereignisse gelöscht!';
    end if;
  exception when insufficient_privilege then
    ergebnis := ergebnis || E'\n14 ok: Löschen verweigert';
  when others then
    ergebnis := ergebnis || E'\n14 FEHLER: unerwartete Meldung: ' || sqlerrm;
  end;

  -- Test 15: ändern
  begin
    update public.ereignisse set seite = '/gefaelscht.html';
    ergebnis := ergebnis || E'\n15 FEHLER: Kundin kann Ereignisse ändern!';
  exception when insufficient_privilege then
    ergebnis := ergebnis || E'\n15 ok: Ändern verweigert';
  when others then
    ergebnis := ergebnis || E'\n15 FEHLER: unerwartete Meldung: ' || sqlerrm;
  end;

  -- ===================================================================
  -- TEIL C: Admin (nur wenn es ein Admin-Konto gibt)
  -- ===================================================================
  reset role;
  if admin_id is null then
    ergebnis := ergebnis || E'\n16–19 übersprungen: kein Admin-Konto gefunden (Rolle vergeben: schema.sql, Teil 8)';
  else
    perform set_config('request.jwt.claims',
                       json_build_object('sub', admin_id, 'role', 'authenticated')::text, true);
    set local role authenticated;

    -- Test 16: lesen (sieht die beiden Test-Ereignisse aus Test 1 und 12)
    begin
      select count(*) into anzahl from public.ereignisse where sitzung = sitzung_nr;
      if anzahl = 2 then
        ergebnis := ergebnis || E'\n16 ok: Admin sieht die Test-Ereignisse (2 Zeilen)';
      else
        ergebnis := ergebnis || E'\n16 FEHLER: Admin sieht ' || anzahl || ' statt 2 Test-Ereignisse';
      end if;
    exception when others then
      ergebnis := ergebnis || E'\n16 FEHLER: unerwartete Meldung: ' || sqlerrm;
    end;

    -- Test 17: eintragen (Admin zählt sich nicht selbst)
    begin
      insert into public.ereignisse (ereignis, seite, sitzung)
      values ('page_view', '/verwaltung.html', sitzung_nr);
      ergebnis := ergebnis || E'\n17 FEHLER: Admin konnte ein Ereignis eintragen!';
    exception
      when insufficient_privilege then
        ergebnis := ergebnis || E'\n17 ok: Admin kann nicht eintragen (zählt sich nicht selbst)';
      when others then
        ergebnis := ergebnis || E'\n17 FEHLER: unerwartete Meldung: ' || sqlerrm;
    end;

    -- Test 18: ändern
    begin
      update public.ereignisse set seite = '/gefaelscht.html' where sitzung = sitzung_nr;
      ergebnis := ergebnis || E'\n18 FEHLER: Admin kann Ereignisse ändern!';
    exception when insufficient_privilege then
      ergebnis := ergebnis || E'\n18 ok: Ändern verweigert (auch für den Admin)';
    when others then
      ergebnis := ergebnis || E'\n18 FEHLER: unerwartete Meldung: ' || sqlerrm;
    end;

    -- Test 19: löschen (Testdaten aufräumen ist erlaubt)
    begin
      delete from public.ereignisse where sitzung = sitzung_nr;
      get diagnostics anzahl = row_count;
      if anzahl = 2 then
        ergebnis := ergebnis || E'\n19 ok: Admin kann Ereignisse löschen (2 Zeilen)';
      else
        ergebnis := ergebnis || E'\n19 FEHLER: Admin hat ' || anzahl || ' statt 2 Zeilen gelöscht';
      end if;
    exception when others then
      ergebnis := ergebnis || E'\n19 FEHLER: unerwartete Meldung: ' || sqlerrm;
    end;

    reset role;
  end if;

  -- ===================================================================
  -- BONUS (Schritt 12): begin_checkout = „Kasse geöffnet“, als Besucher
  -- Steht vor Teil D, weil Test 21 den Tag bis zur Tagesgrenze füllt;
  -- danach ginge kein Eintrag mehr durch.
  -- ===================================================================
  perform set_config('request.jwt.claims', '', true);   -- Admin-Kennung aus Teil C entfernen
  set local role anon;

  -- Test 23: begin_checkout richtig (Warenwert und Anzahl) wird angenommen,
  --          begin_checkout mit Produkt wird abgelehnt (falsche Spalten)
  begin
    insert into public.ereignisse (ereignis, seite, sitzung, wert_cent, anzahl_artikel)
    values ('begin_checkout', '/kasse.html', sitzung_nr, 2990, 1);
    begin
      insert into public.ereignisse (ereignis, seite, sitzung, produkt_id, wert_cent, anzahl_artikel)
      values ('begin_checkout', '/kasse.html', sitzung_nr, 5, 2990, 1);
      ergebnis := ergebnis || E'\n23 FEHLER: begin_checkout mit Produkt wurde angenommen!';
    exception
      when check_violation then
        ergebnis := ergebnis || E'\n23 ok: begin_checkout angenommen, mit Produkt abgelehnt';
      when others then
        ergebnis := ergebnis || E'\n23 FEHLER: unerwartete Meldung: ' || sqlerrm;
    end;
  exception when others then
    ergebnis := ergebnis || E'\n23 FEHLER: gültiges begin_checkout abgelehnt: ' || sqlerrm;
  end;

  reset role;

  -- ===================================================================
  -- TEIL D: Zeit, Tagesgrenze und Lösch-Job (als Datenbank-Besitzer)
  -- ===================================================================

  -- Test 20: Zeit wird auf die volle Stunde abgerundet (ein neues Ereignis eintragen und nachsehen)
  begin
    insert into public.ereignisse (ereignis, seite, sitzung)
    values ('page_view', '/index.html', sitzung_nr)
    returning zeitpunkt into zeit;
    if zeit = date_trunc('hour', now(), 'UTC') then
      ergebnis := ergebnis || E'\n20 ok: Zeit steht auf der vollen Stunde (' || to_char(zeit at time zone 'UTC', 'HH24:MI') || ' Uhr UTC)';
    else
      ergebnis := ergebnis || E'\n20 FEHLER: Zeit ' || zeit || ' ist nicht auf die volle Stunde gerundet';
    end if;
  exception when others then
    ergebnis := ergebnis || E'\n20 FEHLER: unerwartete Meldung: ' || sqlerrm;
  end;

  -- Test 21: Tagesgrenze 10 000
  --   Der Test füllt den heutigen Tag bis zur Grenze auf (die Prüfung wird dafür kurz
  --   ausgeschaltet, sonst dauert es lange) und versucht dann als Besucher einen
  --   weiteren Eintrag. Alles wird am Ende zurückgenommen.
  begin
    select 10000 - count(*) into fehlend from public.ereignisse
    where zeitpunkt >= date_trunc('day', now(), 'UTC');
    if fehlend > 0 then
      alter table public.ereignisse disable trigger ereignisse_tagesgrenze_pruefen;
      insert into public.ereignisse (ereignis, seite, sitzung)
      select 'page_view', '/index.html', sitzung_nr from generate_series(1, fehlend);
      alter table public.ereignisse enable trigger ereignisse_tagesgrenze_pruefen;
    end if;

    set local role anon;
    begin
      insert into public.ereignisse (ereignis, seite, sitzung)
      values ('page_view', '/index.html', sitzung_nr);
      ergebnis := ergebnis || E'\n21 FEHLER: Eintrag über der Tagesgrenze wurde angenommen!';
    exception when others then
      if sqlerrm like '%genug Einträge%' then
        ergebnis := ergebnis || E'\n21 ok: Tagesgrenze greift („' || sqlerrm || '“)';
      else
        ergebnis := ergebnis || E'\n21 FEHLER: unerwartete Meldung: ' || sqlerrm;
      end if;
    end;
    reset role;
  exception when others then
    ergebnis := ergebnis || E'\n21 FEHLER: Tagesgrenze nicht prüfbar: ' || sqlerrm;
  end;

  -- Test 22: Lösch-Job nach 30 Tagen
  begin
    select count(*) into anzahl from cron.job
    where jobname = 'ereignisse-aufraeumen' and schedule = '0 * * * *' and active;
    if anzahl = 1 then
      ergebnis := ergebnis || E'\n22 ok: Lösch-Job „ereignisse-aufraeumen“ ist eingerichtet (stündlich, eingeschaltet)';
    else
      ergebnis := ergebnis || E'\n22 FEHLER: Lösch-Job ' || anzahl || '-mal gefunden statt genau 1-mal (schema.sql, Teil 9)';
    end if;
  exception when others then
    ergebnis := ergebnis || E'\n22 FEHLER: Lösch-Job nicht prüfbar: ' || sqlerrm;
  end;

  -- Absichtlicher Fehler am Ende: zeigt das Ergebnis und nimmt alles zurück
  raise exception '%', ergebnis;
end;
$$;
