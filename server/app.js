import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { Hono } from "hono";
import { env } from "./env.js";
import { query, withTransaction } from "./db.js";
import { PUBLIC_CONTENT_SQL, sealPublicContent } from "./realtime.js";
import { uploadImageBuffer } from "./cloudinary.js";
import { login, logout, requireAdmin, setSessionCookie } from "./auth.js";
import { SECTIONS, SECTION_MAP, countImages, getSection } from "../src/shared/sections.js";
import { errorMessage, validateSectionContent } from "../src/shared/validate.js";

// 4 MB keeps uploads under Vercel's 4.5 MB serverless request-body limit, so the
// same limit works on Vercel, the Node server and local development.
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
const ALLOWED_FORMATS = new Set(["jpeg", "png", "webp", "gif", "avif"]);

const app = new Hono();

// ---------- security & headers ----------
app.use("*", async (c, next) => {
  await next();
  c.header("X-Content-Type-Options", "nosniff");
  c.header("Referrer-Policy", "strict-origin-when-cross-origin");
  if (c.req.path.startsWith("/admin")) {
    c.header("X-Robots-Tag", "noindex, nofollow");
  }
});

// Admin mutations must carry a custom header (and the session cookie is SameSite=Lax),
// which blocks cross-site form/fetch CSRF attempts.
app.use("/api/admin/*", async (c, next) => {
  if (!["GET", "HEAD", "OPTIONS"].includes(c.req.method) && c.req.header("x-requested-with") !== "mcf-admin") {
    return c.json({ error: "Invalid request origin." }, 403);
  }
  await next();
});

app.onError((error, c) => {
  console.error("[api] unhandled error:", error.message);
  if (env.realtimeDebug && error.stack) console.error(error.stack);
  return c.json({ error: "Something went wrong. Please try again." }, 500);
});

// ---------- public ----------
app.get("/api/health", async (c) => {
  await query("SELECT 1");
  return c.json({ ok: true });
});

// Initial content + a freshly sealed live-query capability in one response.
app.get("/api/content", async (c) => {
  c.header("Cache-Control", "no-store");
  const [{ rows }, sealed] = await Promise.all([query(PUBLIC_CONTENT_SQL), sealPublicContent()]);
  return c.json({ rows, sealed, realtimeUrl: env.realtimeUrl });
});

// Used by useLiveQuery's refreshQuery to renew the sealed capability before it expires.
app.post("/api/realtime/content-query", async (c) => {
  c.header("Cache-Control", "no-store");
  const sealed = await sealPublicContent();
  return c.json(sealed);
});

// ---------- admin auth ----------
const loginAttempts = new Map();
const LOGIN_WINDOW_MS = 10 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 12;

function clientKey(c) {
  const forwarded = c.req.header("x-forwarded-for");
  return (forwarded ? forwarded.split(",")[0].trim() : "") || "local";
}

function checkRateLimit(key) {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    loginAttempts.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
    return true;
  }
  entry.count += 1;
  return entry.count <= LOGIN_MAX_ATTEMPTS;
}

app.post("/api/admin/login", async (c) => {
  const key = clientKey(c);
  if (!checkRateLimit(key)) {
    c.header("Retry-After", "600");
    return c.json({ error: "Too many sign-in attempts. Please wait a few minutes and try again." }, 429);
  }

  let body;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Invalid request." }, 400);
  }
  const username = typeof body?.username === "string" ? body.username.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!username || !password || username.length > 120 || password.length > 300) {
    return c.json({ error: "Enter your username and password." }, 400);
  }

  const result = await login(username, password);
  if (!result) {
    return c.json({ error: "Invalid username or password." }, 401);
  }
  loginAttempts.delete(key);
  setSessionCookie(c, result.token);
  return c.json({ user: result.user });
});

// Everything below this line requires an admin session.
app.use("/api/admin/*", requireAdmin);

app.get("/api/admin/me", (c) => c.json({ user: c.get("admin") }));

app.post("/api/admin/logout", async (c) => {
  await logout(c);
  return c.json({ ok: true });
});

function toIso(value) {
  if (!value) return null;
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function adminRow(row) {
  return {
    section_key: row.section_key,
    content: row.content,
    version: row.version,
    updated_at: toIso(row.updated_at),
    updated_by: row.updated_by || null,
  };
}

app.get("/api/admin/sections", async (c) => {
  c.header("Cache-Control", "no-store");
  const { rows } = await query(
    "SELECT section_key, content, version, updated_at, updated_by FROM site_sections ORDER BY section_key"
  );
  return c.json({ sections: rows.map(adminRow) });
});

app.get("/api/admin/revisions", async (c) => {
  c.header("Cache-Control", "no-store");
  const sectionKey = c.req.query("sectionKey") || null;
  const rawLimit = Number(c.req.query("limit") || 12);
  const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.trunc(rawLimit), 1), 30) : 12;
  if (sectionKey && !getSection(sectionKey)) {
    return c.json({ error: "Unknown section." }, 400);
  }

  const { rows } = sectionKey
    ? await query(
        `SELECT id, section_key, version, replaced_at, replaced_by
           FROM content_revisions WHERE section_key = $1 ORDER BY id DESC LIMIT $2`,
        [sectionKey, limit]
      )
    : await query(
        `SELECT id, section_key, version, replaced_at, replaced_by
           FROM content_revisions ORDER BY id DESC LIMIT $1`,
        [limit]
      );

  return c.json({
    revisions: rows.map((row) => ({
      id: String(row.id),
      section_key: row.section_key,
      version: row.version,
      replaced_at: toIso(row.replaced_at),
      replaced_by: row.replaced_by || null,
    })),
  });
});

async function saveSection(sectionKey, rawContent, expectedVersion, username) {
  const section = getSection(sectionKey);
  if (!section) return { status: 404, body: { error: "Unknown section." } };

  if (!Number.isInteger(expectedVersion) || expectedVersion < 1) {
    return { status: 400, body: { error: "Missing section version. Reload and try again." } };
  }

  const validation = validateSectionContent(section, rawContent, { cloudName: env.cloudinaryCloudName });
  if (!validation.ok) {
    return {
      status: 400,
      body: { error: errorMessage(validation.errors), details: validation.errors },
    };
  }

  const saved = await withTransaction(async (client) => {
    const current = await client.query(
      "SELECT content, version FROM site_sections WHERE section_key = $1 FOR UPDATE",
      [sectionKey]
    );
    if (!current.rows[0]) return { missing: true };
    if (current.rows[0].version !== expectedVersion) {
      return { conflict: true, currentVersion: current.rows[0].version };
    }

    const updated = await client.query(
      `UPDATE site_sections
          SET content = $2::jsonb,
              version = version + 1,
              updated_at = now(),
              updated_by = $3
        WHERE section_key = $1
        RETURNING section_key, content, version, updated_at, updated_by,
                  pg_current_xact_id()::text AS txid`,
      [sectionKey, JSON.stringify(validation.value), username]
    );
    const row = updated.rows[0];

    await client.query(
      `INSERT INTO content_revisions (section_key, version, content, replaced_by)
       VALUES ($1, $2, $3::jsonb, $4)`,
      [sectionKey, current.rows[0].version, JSON.stringify(current.rows[0].content), username]
    );

    return { row };
  });

  if (saved.missing) return { status: 404, body: { error: "Section is not seeded yet. Run the database seed first." } };
  if (saved.conflict) {
    return {
      status: 409,
      body: {
        error: "This section was updated somewhere else. Reload the latest version before saving again.",
        currentVersion: saved.currentVersion,
      },
    };
  }

  return {
    status: 200,
    body: { section: adminRow(saved.row), txid: saved.row.txid },
  };
}

app.put("/api/admin/sections/:key", async (c) => {
  c.header("Cache-Control", "no-store");
  const sectionKey = c.req.param("key");
  let body;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Invalid request." }, 400);
  }
  const admin = c.get("admin");
  const result = await saveSection(sectionKey, body?.content, body?.expectedVersion, admin.username);
  return c.json(result.body, result.status);
});

app.post("/api/admin/revisions/:id/restore", async (c) => {
  c.header("Cache-Control", "no-store");
  const id = c.req.param("id");
  if (!/^\d{1,12}$/.test(id)) return c.json({ error: "Invalid revision." }, 400);

  let body;
  try {
    body = await c.req.json();
  } catch {
    body = {};
  }

  const revision = await query("SELECT section_key, content FROM content_revisions WHERE id = $1", [id]);
  if (!revision.rows[0]) return c.json({ error: "Revision not found." }, 404);

  const admin = c.get("admin");
  const result = await saveSection(
    revision.rows[0].section_key,
    revision.rows[0].content,
    body?.expectedVersion,
    admin.username
  );
  return c.json(result.body, result.status);
});

// ---------- uploads ----------
app.post("/api/admin/uploads", async (c) => {
  let form;
  try {
    form = await c.req.formData();
  } catch {
    return c.json({ error: "Upload an image file." }, 400);
  }
  const file = form.get("file");
  if (!file || typeof file === "string" || typeof file.arrayBuffer !== "function") {
    return c.json({ error: "Choose an image to upload." }, 400);
  }
  if (!file.size) return c.json({ error: "The selected file is empty." }, 400);
  if (file.size > MAX_UPLOAD_BYTES) {
    return c.json({ error: "Image is too large. Use a file under 4 MB." }, 413);
  }
  const mime = String(file.type || "").toLowerCase();
  if (mime && !mime.startsWith("image/")) {
    return c.json({ error: "Only JPG, PNG, WebP, GIF or AVIF images can be uploaded." }, 400);
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  let metadata;
  try {
    metadata = await sharp(buffer, { limitInputPixels: 50_000_000 }).metadata();
  } catch {
    return c.json({ error: "That file is not a valid image." }, 400);
  }
  if (!ALLOWED_FORMATS.has(metadata.format)) {
    return c.json({ error: "Only JPG, PNG, WebP, GIF or AVIF images can be uploaded." }, 400);
  }

  try {
    const asset = await uploadImageBuffer(buffer);
    return c.json({ asset: { ...asset, width: metadata.width || asset.width, height: metadata.height || asset.height } });
  } catch (error) {
    console.error("[cloudinary] upload failed:", error?.message || "unknown error");
    return c.json({ error: "Cloudinary could not store this image. Please try again." }, 502);
  }
});

// ---------- unmatched API + SPA static hosting in production ----------
app.all("/api/*", (c) => c.json({ error: "Not found." }, 404));

if (env.isProduction) {
  const distDir = path.resolve(process.cwd(), "dist");
  const MIME = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".ico": "image/x-icon",
    ".pdf": "application/pdf",
    ".woff2": "font/woff2",
  };

  app.get("*", async (c) => {
    let pathname;
    try {
      pathname = decodeURIComponent(c.req.path);
    } catch {
      return c.text("Bad request", 400);
    }

    const requested = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
    let filePath = path.resolve(distDir, requested);
    if (filePath !== distDir && !filePath.startsWith(distDir + path.sep)) {
      return c.text("Not found", 404);
    }

    let data = null;
    try {
      const stat = await fs.stat(filePath);
      if (stat.isFile()) data = await fs.readFile(filePath);
    } catch {
      data = null;
    }

    if (!data) {
      // Only built assets 404. Every other path is an SPA route — including
      // /admin/content/home.intro, whose last segment looks like a file extension.
      if (requested.startsWith("assets/")) return c.text("Not found", 404);
      filePath = path.join(distDir, "index.html");
      try {
        data = await fs.readFile(filePath);
      } catch {
        return c.text("Frontend build not found. Run npm run build first.", 503);
      }
    }

    const ext = path.extname(filePath).toLowerCase();
    const isAsset = pathname.startsWith("/assets/");
    c.header("Content-Type", MIME[ext] || "application/octet-stream");
    c.header("Cache-Control", isAsset ? "public, max-age=31536000, immutable" : "no-cache");
    return c.body(data);
  });
}

export { SECTIONS, SECTION_MAP, countImages };
export default app;
