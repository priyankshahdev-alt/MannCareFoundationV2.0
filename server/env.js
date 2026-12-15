import path from "node:path";
import dotenv from "dotenv";

// Local secrets live in .env.local (git-ignored). Never print values from this file.
dotenv.config({ path: path.resolve(process.cwd(), ".env.local"), quiet: true });

const required = [
  "DATABASE_URL",
  "NEON_REALTIME_URL",
  "NEON_REALTIME_SECRET",
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
  "SESSION_SECRET",
];

export function assertEnv(keys = required) {
  const missing = keys.filter((key) => !process.env[key]);
  if (missing.length) {
    throw new Error(`Missing environment variables: ${missing.join(", ")}`);
  }
}

assertEnv();

function databaseName(connectionString) {
  try {
    const name = decodeURIComponent(new URL(connectionString).pathname.replace(/^\//, ""));
    return name || "neondb";
  } catch {
    return "neondb";
  }
}

export const env = {
  databaseUrl: process.env.DATABASE_URL,
  databaseName: databaseName(process.env.DATABASE_URL),
  realtimeUrl: process.env.NEON_REALTIME_URL,
  realtimeSecret: process.env.NEON_REALTIME_SECRET,
  realtimeDebug: process.env.REALTIME_DEBUG === "true",
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME,
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY,
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET,
  sessionSecret: process.env.SESSION_SECRET,
  port: Number(process.env.PORT || 8787),
  appOrigin: (process.env.APP_ORIGIN || "http://localhost:8787").replace(/\/+$/, ""),
  isProduction:
    process.env.NODE_ENV === "production" ||
    process.env.SERVE_STATIC === "1" ||
    process.argv.includes("--serve-static"),
};
