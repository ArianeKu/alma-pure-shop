// js/supabase-config.js
// Adresse und öffentlicher Schlüssel der Supabase-Datenbank von Alma Pure.
//
// Der Publishable Key (beginnt mit sb_publishable_) DARF in die Website:
// Er ist dafür gedacht, öffentlich im Browser zu stehen. Geschützt werden die
// Daten durch die Regeln in der Datenbank (RLS, siehe supabase/schema.sql).
//
// NIE in diese Datei und nie in die Website: den Secret Key (beginnt mit sb_secret_),
// das Datenbank-Passwort oder andere Zugangsdaten. Die gehören in eine .env-Datei,
// die in .gitignore steht.
//
// Ändert sich die Adresse, auch die Content-Security-Policy in ALLEN HTML-Seiten
// anpassen (dort steht sie bei "connect-src").

const SUPABASE_URL = "https://yxcaqhcbugavmklsafku.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_E4TGq2gcZrCPdND31aMd5w_ofeBiHeO";
