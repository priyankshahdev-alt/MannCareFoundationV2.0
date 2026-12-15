// Proof that Neon Realtime works with the sealed server query:
//   1. fetch a server-sealed query for site_sections (the same query the website uses)
//   2. subscribe with Neon's browser SDK
//   3. wait for the initial snapshot
//   4. insert a temporary probe row with RETURNING txid
//   5. print the change the subscriber receives
//   6. remove the probe row again
//
// Run the API first (`npm run dev:api`), then: npm run realtime:proof
// No secrets or sealed capabilities are printed.

import { WebSocket as NodeWebSocket } from "ws";
import { pool } from "../server/db.js";

if (!globalThis.WebSocket) globalThis.WebSocket = NodeWebSocket;

const { createRealtimeClient } = await import("@neon/realtime/client");

const API_URL = (process.env.PROOF_API_URL || "http://127.0.0.1:8787").replace(/\/+$/, "");
const PROBE_KEY = "demo.live_probe";
const TIMEOUT_MS = 20_000;

function withTimeout(promise, label) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Timed out waiting for ${label}`)), TIMEOUT_MS);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

const realtimeUrl = process.env.NEON_REALTIME_URL;
if (!realtimeUrl) throw new Error("NEON_REALTIME_URL is missing from .env.local");

await pool.query("DELETE FROM site_sections WHERE section_key = $1", [PROBE_KEY]);

const response = await fetch(`${API_URL}/api/realtime/content-query`, { method: "POST" });
if (!response.ok) throw new Error(`Could not fetch sealed query (${response.status}). Is the API server running?`);
const sealed = await response.json();
if (!sealed?.capability || !sealed?.queryFingerprint) throw new Error("Server did not return a valid sealed query.");
console.log("[proof] Received a server-sealed query (capability hidden).");

const client = createRealtimeClient({ url: realtimeUrl, logLevel: "error" });
const subscription = client.subscribe(sealed);
let initialCount = 0;
let sawInitialSnapshot = false;
let initialResolve;
const initialPromise = new Promise((resolve) => {
  initialResolve = resolve;
});
let changeResolve;
const changePromise = new Promise((resolve) => {
  changeResolve = resolve;
});

const statePromise = new Promise((resolve, reject) => {
  subscription.onStateChange((state) => {
    if (state.status === "error") reject(new Error(`Subscription error: ${state.error?.message || "unknown"}`));
    if (state.status === "live") resolve(state.status);
  });
});

subscription.onUpdate((update) => {
  if (update.type === "rows") {
    if (!sawInitialSnapshot) {
      sawInitialSnapshot = true;
      initialCount = update.rows.length;
      initialResolve();
      return;
    }
    // Without ORDER BY this should be a changes batch, but if the engine sends a
    // fresh snapshot, the inserted probe row arriving here still proves live sync.
    const probe = update.rows.find((entry) => entry.row?.section_key === PROBE_KEY);
    if (probe) changeResolve({ via: "rows (fresh snapshot)", txid: null, row: probe.row });
    return;
  }
  if (update.type === "changes") {
    for (const change of update.changes) {
      if (change.type === "upsert" && change.row?.section_key === PROBE_KEY) {
        changeResolve({
          via: "changes (incremental upsert)",
          txid: update.batch.txids?.[0] || null,
          row: change.row,
        });
      }
    }
  }
});

await withTimeout(statePromise, "subscription to become live");
await withTimeout(initialPromise, "initial snapshot");
console.log(`[subscriber] Initial snapshot received: ${initialCount} section rows.`);

try {
  const inserted = await pool.query(
    `INSERT INTO site_sections (section_key, content, version, updated_at, updated_by)
     VALUES ($1, $2::jsonb, 1, now(), 'proof-script')
     RETURNING section_key, content, pg_current_xact_id()::text AS txid`,
    [PROBE_KEY, JSON.stringify({ message: "Live from Neon Realtime", receivedAt: new Date().toISOString() })]
  );
  const insertedTxid = inserted.rows[0].txid;
  console.log(`[writer] Inserted row "${PROBE_KEY}" (txid ${insertedTxid}).`);

  const received = await withTimeout(changePromise, "change event");
  console.log(`[subscriber] Live update received via ${received.via}:`);
  console.log(
    JSON.stringify(
      {
        type: "upsert",
        section_key: received.row.section_key,
        content: received.row.content,
        writerTxid: insertedTxid,
        batchTxid: received.txid,
      },
      null,
      2
    )
  );
  if (received.txid && insertedTxid && received.txid !== insertedTxid) {
    console.log(`[proof] Note: batch txid ${received.txid} differs from writer txid ${insertedTxid}.`);
  }
  console.log("[proof] SUCCESS — subscriber received the newly inserted row.");
} finally {
  subscription.unsubscribe();
  client.close();
  await pool.query("DELETE FROM site_sections WHERE section_key = $1", [PROBE_KEY]);
  console.log("[cleanup] Temporary probe row removed.");
  await pool.end();
}
