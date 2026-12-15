import { createRealtime, rawSql } from "@neon/realtime/server";
import { env } from "./env.js";

// Trusted server-side Realtime helper. The secret stays on the server; browsers
// only ever receive a short-lived sealed capability from /api/realtime/content-query.
export const realtime = createRealtime({
  secret: env.realtimeSecret,
  db: env.databaseName,
  debugMode: env.realtimeDebug,
});

// One tiny, public, read-only query feeds the whole website. site_sections has a
// primary key and RLS disabled, and the SQL is a single deterministic SELECT.
// Deliberately no ORDER BY: clients key rows by section_key, and an unordered
// query lets Realtime stream incremental changes instead of full resyncs.
export const PUBLIC_CONTENT_SQL = "SELECT section_key, content FROM site_sections";

export const publicContentQuery = rawSql(PUBLIC_CONTENT_SQL);

export async function sealPublicContent() {
  return realtime.seal({ query: publicContentQuery });
}
