-- =====================================================================
-- supabase/test_faq_cms.sql  –  Test: CMS für die häufigen Fragen (Tag 56)
-- =====================================================================
-- So benutzen:
--   Erst faq.sql ausführen (Teil 1b und 2b). Dann im SQL Editor ein NEUES
--   Abfragefenster öffnen ("New query"), den ganzen Inhalt dieser Datei
--   einfügen, "Run".
--
-- Was passiert:
--   Vorbereitung: zwei Testfragen im Bereich demo_shop, Position 900
--           (Entwurf, aktiv = false) und 901 (veröffentlicht).
--   Teil A: Besucher ohne Login
--           - sieht den Entwurf nicht, die veröffentlichte Frage schon,
--           - kann nichts eintragen und nichts ändern.
--   Teil B: angemeldete Kundin (erfundene ID)
--           - sieht den Entwurf nicht,
--           - kann nichts eintragen; Ändern trifft keine Zeile.
--   Teil C: Admin (nimmt ein vorhandenes Admin-Konto; gibt es keins,
--           wird Teil C übersprungen):
--           - sieht den Entwurf, legt eine Frage an, veröffentlicht den Entwurf,
--           - Links: eigene Seite ok, fremde Adresse und halber Link abgelehnt,
--           - doppelte Position abgelehnt, Löschen und id ändern verboten.
--
-- Das Ergebnis erscheint als ROTE MELDUNG. Das ist hier gewollt:
--   Am Ende löst der Test absichtlich einen Fehler aus. Dadurch nimmt die
--   Datenbank ALLES zurück: Die Testfragen verschwinden wieder.
--
-- In der roten Meldung sollte bei jedem Punkt "ok" stehen.
-- Alle Texte sind erfunden.
-- =====================================================================

do $$
declare
  ergebnis  text    := 'TESTERGEBNIS FAQ-CMS (alles wurde zurückgenommen):';
  kunde_id  uuid    := gen_random_uuid();     -- erfundene ID, gehört zu keinem Konto
  admin_id  uuid;
  anzahl    integer;
  text_vorher text;
begin
  -- Vorbereitung (als Datenbank-Besitzer, für den gilt RLS nicht)
  select id into admin_id from public.profiles where rolle = 'admin' limit 1;

  insert into public.faq (bereich, position, frage, antwort, aktiv) values
    ('demo_shop', 900, 'Testfrage Entwurf?', 'Testantwort Entwurf.', false),
    ('demo_shop', 901, 'Testfrage veröffentlicht?', 'Testantwort veröffentlicht.', true);

  -- ===================================================================
  -- TEIL A: Besucher ohne Login
  -- ===================================================================
  set local role anon;

  -- Test 1: nur veröffentlichte Fragen sichtbar
  select count(*) into anzahl from public.faq where bereich = 'demo_shop' and position in (900, 901);
  if anzahl = 1 and exists (select 1 from public.faq where position = 901) then
    ergebnis := ergebnis || E'\n 1 ok: Besucher sieht die veröffentlichte Frage, den Entwurf nicht';
  else
    ergebnis := ergebnis || E'\n 1 FEHLER: Besucher sieht ' || anzahl || ' von 2 Testfragen (erwartet 1)';
  end if;

  -- Test 2: eintragen (darf nicht gehen)
  begin
    insert into public.faq (bereich, position, frage, antwort)
      values ('demo_shop', 950, 'Besucherfrage?', 'Besucherantwort.');
    ergebnis := ergebnis || E'\n 2 FEHLER: Besucher konnte eine Frage eintragen!';
  exception
    when insufficient_privilege then
      ergebnis := ergebnis || E'\n 2 ok: Besucher darf keine Frage eintragen';
    when others then
      ergebnis := ergebnis || E'\n 2 FEHLER: unerwartete Meldung: ' || sqlerrm;
  end;

  -- Test 3: ändern (darf nicht gehen)
  begin
    update public.faq set antwort = 'Geändert vom Besucher.' where position = 901;
    ergebnis := ergebnis || E'\n 3 FEHLER: Besucher konnte eine Antwort ändern!';
  exception
    when insufficient_privilege then
      ergebnis := ergebnis || E'\n 3 ok: Besucher darf keine Antwort ändern';
    when others then
      ergebnis := ergebnis || E'\n 3 FEHLER: unerwartete Meldung: ' || sqlerrm;
  end;

  -- ===================================================================
  -- TEIL B: angemeldete Kundin (erfundene ID)
  -- ===================================================================
  reset role;
  perform set_config('request.jwt.claims',
                     json_build_object('sub', kunde_id, 'role', 'authenticated')::text, true);
  set local role authenticated;

  -- Test 4: Entwurf nicht sichtbar
  select count(*) into anzahl from public.faq where bereich = 'demo_shop' and position = 900;
  if anzahl = 0 then
    ergebnis := ergebnis || E'\n 4 ok: Kundin sieht den Entwurf nicht';
  else
    ergebnis := ergebnis || E'\n 4 FEHLER: Kundin sieht den Entwurf!';
  end if;

  -- Test 5: eintragen (die Regel muss ablehnen)
  begin
    insert into public.faq (bereich, position, frage, antwort)
      values ('demo_shop', 951, 'Kundinnenfrage?', 'Kundinnenantwort.');
    ergebnis := ergebnis || E'\n 5 FEHLER: Kundin konnte eine Frage eintragen!';
  exception
    when insufficient_privilege then
      ergebnis := ergebnis || E'\n 5 ok: Kundin darf keine Frage eintragen (Regel lehnt ab)';
    when others then
      ergebnis := ergebnis || E'\n 5 FEHLER: unerwartete Meldung: ' || sqlerrm;
  end;

  -- Test 6: ändern (trifft keine Zeile, weil die Regel nur den Admin durchlässt)
  begin
    update public.faq set antwort = 'Geändert von der Kundin.' where position = 901;
    get diagnostics anzahl = row_count;
    if anzahl = 0 then
      ergebnis := ergebnis || E'\n 6 ok: Änderung der Kundin trifft keine Zeile';
    else
      ergebnis := ergebnis || E'\n 6 FEHLER: Kundin hat ' || anzahl || ' Zeile(n) geändert!';
    end if;
  exception when others then
    ergebnis := ergebnis || E'\n 6 ok: Kundin darf nicht ändern (' || sqlerrm || ')';
  end;

  -- ===================================================================
  -- TEIL C: Admin (nur wenn es ein Admin-Konto gibt)
  -- ===================================================================
  reset role;
  if admin_id is null then
    ergebnis := ergebnis || E'\n 7–14 übersprungen: kein Admin-Konto gefunden (Rolle vergeben: schema.sql, Teil 8)';
  else
    perform set_config('request.jwt.claims',
                       json_build_object('sub', admin_id, 'role', 'authenticated')::text, true);
    set local role authenticated;

    -- Test 7: Admin sieht auch den Entwurf
    select count(*) into anzahl from public.faq where bereich = 'demo_shop' and position in (900, 901);
    if anzahl = 2 then
      ergebnis := ergebnis || E'\n 7 ok: Admin sieht Entwurf und veröffentlichte Frage';
    else
      ergebnis := ergebnis || E'\n 7 FEHLER: Admin sieht ' || anzahl || ' von 2 Testfragen';
    end if;

    -- Test 8: neue Frage als Entwurf anlegen, mit Link auf eine Produktseite
    begin
      insert into public.faq (bereich, position, frage, antwort, aktiv, link_ziel, link_text)
        values ('demo_shop', 902, 'Neue Testfrage?', 'Neue Testantwort.', false,
                'produkt.html?id=7', 'Set „Basis-Routine“');
      ergebnis := ergebnis || E'\n 8 ok: Admin legt eine Frage mit Link auf eine Produktseite an';
    exception when others then
      ergebnis := ergebnis || E'\n 8 FEHLER: Anlegen abgelehnt: ' || sqlerrm;
    end;

    -- Test 9: Entwurf ändern und veröffentlichen
    begin
      update public.faq set antwort = 'Geänderte Testantwort.', aktiv = true
        where bereich = 'demo_shop' and position = 900;
      get diagnostics anzahl = row_count;
      if anzahl = 1 then
        ergebnis := ergebnis || E'\n 9 ok: Admin ändert und veröffentlicht den Entwurf';
      else
        ergebnis := ergebnis || E'\n 9 FEHLER: ' || anzahl || ' Zeilen geändert (erwartet 1)';
      end if;
    exception when others then
      ergebnis := ergebnis || E'\n 9 FEHLER: Ändern abgelehnt: ' || sqlerrm;
    end;

    -- Test 10: fremde Adresse als Link (Prüfregel muss ablehnen)
    begin
      update public.faq set link_ziel = 'https://example.com', link_text = 'Fremde Seite'
        where position = 901 and bereich = 'demo_shop';
      ergebnis := ergebnis || E'\n10 FEHLER: fremde Adresse wurde angenommen!';
    exception
      when check_violation then
        ergebnis := ergebnis || E'\n10 ok: fremde Adresse als Link abgelehnt';
      when others then
        ergebnis := ergebnis || E'\n10 FEHLER: unerwartete Meldung: ' || sqlerrm;
    end;

    -- Test 11: halber Link (Ziel ohne Text) muss abgelehnt werden
    begin
      update public.faq set link_ziel = 'kontakt.html', link_text = null
        where position = 901 and bereich = 'demo_shop';
      ergebnis := ergebnis || E'\n11 FEHLER: Link ohne Text wurde angenommen!';
    exception
      when check_violation then
        ergebnis := ergebnis || E'\n11 ok: Link ohne Text abgelehnt';
      when others then
        ergebnis := ergebnis || E'\n11 FEHLER: unerwartete Meldung: ' || sqlerrm;
    end;

    -- Test 12: doppelte Position im selben Bereich (muss abgelehnt werden)
    begin
      insert into public.faq (bereich, position, frage, antwort)
        values ('demo_shop', 901, 'Doppelte Position?', 'Sollte nicht gehen.');
      ergebnis := ergebnis || E'\n12 FEHLER: doppelte Position wurde angenommen!';
    exception
      when unique_violation then
        ergebnis := ergebnis || E'\n12 ok: doppelte Position abgelehnt (Code 23505)';
      when others then
        ergebnis := ergebnis || E'\n12 FEHLER: unerwartete Meldung: ' || sqlerrm;
    end;

    -- Test 13: löschen (darf auch der Admin nicht)
    begin
      delete from public.faq where position = 901 and bereich = 'demo_shop';
      ergebnis := ergebnis || E'\n13 FEHLER: Admin konnte eine Frage löschen!';
    exception
      when insufficient_privilege then
        ergebnis := ergebnis || E'\n13 ok: Löschen verboten (stattdessen ausblenden)';
      when others then
        ergebnis := ergebnis || E'\n13 FEHLER: unerwartete Meldung: ' || sqlerrm;
    end;

    -- Test 14: id oder erstellt_am ändern (darf niemand)
    begin
      update public.faq set erstellt_am = now() - interval '1 year'
        where position = 901 and bereich = 'demo_shop';
      ergebnis := ergebnis || E'\n14 FEHLER: Admin konnte erstellt_am ändern!';
    exception
      when insufficient_privilege then
        ergebnis := ergebnis || E'\n14 ok: erstellt_am kann nicht geändert werden';
      when others then
        ergebnis := ergebnis || E'\n14 FEHLER: unerwartete Meldung: ' || sqlerrm;
    end;

    reset role;
  end if;

  -- Nachkontrolle als Besitzer: Die Kundin hat nichts verändert
  reset role;
  select antwort into text_vorher from public.faq where bereich = 'demo_shop' and position = 901;
  if text_vorher = 'Testantwort veröffentlicht.' then
    ergebnis := ergebnis || E'\n15 ok: Antwort der veröffentlichten Testfrage ist unverändert';
  else
    ergebnis := ergebnis || E'\n15 FEHLER: Antwort wurde verändert: ' || coalesce(text_vorher, '(leer)');
  end if;

  -- Absichtlicher Fehler: nimmt ALLES zurück und zeigt das Ergebnis
  raise exception '%', ergebnis;
end;
$$;
