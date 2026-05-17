import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    })
  : null;

export function subscribeToTable(table, onPayload) {
  if (!supabase) return () => {};

  const channel = supabase
    .channel(`duitku:${table}`)
    .on("postgres_changes", { event: "*", schema: "public", table }, onPayload)
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
