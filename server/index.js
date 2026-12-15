import { serve } from "@hono/node-server";
import app from "./app.js";
import { env } from "./env.js";
import { pool } from "./db.js";

const server = serve(
  {
    fetch: app.fetch,
    port: env.port,
    hostname: process.env.HOST || "127.0.0.1",
  },
  (info) => {
    console.log(`MANN Care API listening on http://127.0.0.1:${info.port} (${env.isProduction ? "production" : "development"})`);
  }
);

let shuttingDown = false;
async function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  server.close(async () => {
    try {
      await pool.end();
    } catch {
      // Ignore pool shutdown errors.
    }
    process.exit(0);
  });
  setTimeout(() => process.exit(0), 5000).unref();
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
