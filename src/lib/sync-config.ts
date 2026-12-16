/** Zugangsdaten für den Geräte-Sync (Supabase). Beide Werte sind für den
 *  Browser gedacht: Geschützt sind die Daten durch Login und Row-Level-Security,
 *  nicht durch Geheimhaltung des anon-Keys. Leer lassen, dann fragt die App
 *  sie einmalig in den Einstellungen ab. */
export const STANDARD_SUPABASE = {
  url: '',
  anonKey: '',
}
