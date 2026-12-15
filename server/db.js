import pg from "pg";
import { env } from "./env.js";

const { Pool } = pg;

// Neon URLs often say sslmode=require. Asking pg for verify-full keeps today's
// certificate checks while avoiding pg's SSL-mode warning.
const connectionString = env.databaseUrl.replace("sslmode=require", "sslmode=verify-full");

export const pool = new Pool({ connectionString, max: 10, idleTimeoutMillis: 30_000 });

pool.on("error", (error) => {
  // An idle connection can be dropped when Neon scales to zero; don't crash the API.
  console.error("[db] idle client error:", error.message);
});

export function query(text, params) {
  return pool.query(text, params);
}

export async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch {
      // Ignore rollback failures and surface the original error.
    }
    throw error;
  } finally {
    client.release();
  }
}
