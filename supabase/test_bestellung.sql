-- =====================================================================
-- supabase/test_bestellung.sql  –  Test: Bestellen als Gast (nur prüfen)
-- =====================================================================
-- So benutzen:
--   Erst schema.sql und seed.sql ausführen. Dann im SQL Editor ein NEUES
--   Abfragefenster öffnen, den ganzen Inhalt dieser Datei einfügen, "Run".
--
-- Was passiert:
--   Der Test tut so, als wäre er ein Besucher ohne Login (Rolle "anon"),
--   und probiert aus, was ein Gast darf und was nicht.
--
-- Das Ergebnis erscheint als ROTE MELDUNG. Das ist hier gewollt:
--   Am Ende löst der Test absichtlich einen Fehler aus. Dadurch nimmt die
--   Datenbank ALLES zurück, was der Test angelegt hat. Es bleibt keine
--   Test-Bestellung übrig. (Nur die Bestellnummer, die der Test kurz benutzt
--   hat, ist danach verbraucht. Die nächste echte Nummer überspringt sie.)
--
-- In der roten Meldung sollte bei jedem Punkt "ok" stehen.
-- Alle Daten sind erfunden (example.org, Musterstadt).
-- =====================================================================

do $$
declare
  ergebnis   text := 'TESTERGEBNIS (alles wurde zurückgenommen):';
  antwort    jsonb;
  erwartet   integer;
  gespeichert record;
  adresse    jsonb := '{"vorname": "Paula", "nachname": "Probe", "strasse": "Probeweg",
                        "hausnummer": "5", "plz": "12345", "ort": "Musterstadt"}';
begin
  -- Ab hier: so tun, als wäre ein Besucher ohne Login am Werk
  set local role anon;

  -- Test 1: Darf ein Gast direkt in die Tabelle schreiben, mit eigenem Preis?
  begin
    insert into public.bestellungen (
      email, zahlungsart,
      rechnung_vorname, rechnung_nachname, rechnung_strasse, rechnung_hausnummer, rechnung_plz, rechnung_ort,
      liefer_vorname,   liefer_nachname,   liefer_strasse,   liefer_hausnummer,   liefer_plz,   liefer_ort,
      versand_cent, gesamt_cent
    ) values (
      'gast@example.org', 'rechnung',
      'Paula', 'Probe', 'Probeweg', '5', '12345', 'Musterstadt',
      'Paula', 'Probe', 'Probeweg', '5', '12345', 'Musterstadt',
      0, 1                                       -- 1 Cent: ein selbst gewählter "Preis"
    );
    ergebnis := ergebnis || E'\n1 FEHLER: Ein Gast konnte direkt in "bestellungen" schreiben!';
  exception when insufficient_privilege then
    ergebnis := ergebnis || E'\n1 ok: direktes Schreiben in "bestellungen" verweigert';
  end;

  -- Test 2: Darf ein Gast Bestellungen lesen?
  begin
    perform count(*) from public.bestellungen;
    ergebnis := ergebnis || E'\n2 FEHLER: Ein Gast kann Bestellungen lesen!';
  exception when insufficient_privilege then
    ergebnis := ergebnis || E'\n2 ok: Lesen von "bestellungen" verweigert';
  end;

  -- Test 3: Menge 11 (erlaubt sind 1 bis 10)
  begin
    perform public.bestellung_anlegen(
      '[{"produkt_id": 5, "menge": 11}]', 'gast@example.org', adresse, null, 'rechnung');
    ergebnis := ergebnis || E'\n3 FEHLER: Menge 11 wurde angenommen!';
  exception when others then
    if sqlerrm like '%Menge%' then
      ergebnis := ergebnis || E'\n3 ok: Menge 11 abgelehnt („' || sqlerrm || '“)';
    else
      ergebnis := ergebnis || E'\n3 FEHLER: unerwartete Meldung: ' || sqlerrm;
    end if;
  end;

  -- Test 4: falsche E-Mail
  begin
    perform public.bestellung_anlegen(
      '[{"produkt_id": 5, "menge": 1}]', 'keine-email', adresse, null, 'rechnung');
    ergebnis := ergebnis || E'\n4 FEHLER: falsche E-Mail wurde angenommen!';
  exception when others then
    if sqlerrm like '%E-Mail%' then
      ergebnis := ergebnis || E'\n4 ok: falsche E-Mail abgelehnt';
    else
      ergebnis := ergebnis || E'\n4 FEHLER: unerwartete Meldung: ' || sqlerrm;
    end if;
  end;

  -- Test 5: Hilfsfunktion darf ein Gast nicht direkt aufrufen
  begin
    perform public.bestellangabe('x', 'Test');
    ergebnis := ergebnis || E'\n5 FEHLER: Hilfsfunktion direkt aufrufbar!';
  exception when insufficient_privilege then
    ergebnis := ergebnis || E'\n5 ok: Hilfsfunktion nicht direkt aufrufbar';
  end;

  -- Test 6: richtige Gastbestellung, der Browser schickt einen falschen Preis mit (1 Cent)
  antwort := public.bestellung_anlegen(
    '[{"produkt_id": 5, "menge": 1, "preis_cent": 1}]', 'gast@example.org', adresse, null, 'rechnung');

  -- Erwartet: Preis aus der Datenbank, plus 4,90 € Versand unter 79 €
  select preis_cent + case when preis_cent >= 7900 then 0 else 490 end
  into erwartet
  from public.produkte where id = 5;

  if (antwort ->> 'gesamt_cent')::integer = erwartet then
    ergebnis := ergebnis || E'\n6 ok: Gastbestellung Nr. ' || (antwort ->> 'bestellnummer')
                || ' angelegt, Summe ' || erwartet || ' Cent (falscher Preis ignoriert)';
  else
    ergebnis := ergebnis || E'\n6 FEHLER: Summe ' || (antwort ->> 'gesamt_cent')
                || ' Cent, erwartet ' || erwartet;
  end if;

  -- Test 7: Was steht wirklich in der Datenbank? (wieder als Datenbank-Besitzer nachsehen)
  reset role;
  select b.kunden_id, b.rechnung_ort, b.liefer_ort, p.einzelpreis_cent
  into gespeichert
  from public.bestellungen b
  join public.bestellpositionen p on p.bestellung_id = b.id
  where b.id = (antwort ->> 'bestellnummer')::bigint;

  if gespeichert.kunden_id is null and gespeichert.liefer_ort = 'Musterstadt'
     and gespeichert.einzelpreis_cent <> 1 then
    ergebnis := ergebnis || E'\n7 ok: gespeichert ohne Kundennummer (Gast), Lieferadresse = Rechnungsadresse, Einzelpreis '
                || gespeichert.einzelpreis_cent || ' Cent';
  else
    ergebnis := ergebnis || E'\n7 FEHLER: gespeicherte Bestellung sieht anders aus als erwartet';
  end if;

  -- Absichtlicher Fehler am Ende: zeigt das Ergebnis und nimmt alles zurück
  raise exception '%', ergebnis;
end;
$$;
