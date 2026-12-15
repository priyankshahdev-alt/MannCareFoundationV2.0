// One-time (and safely re-runnable) setup:
//   1. applies database migrations
//   2. creates the first admin user from ADMIN_USERNAME / ADMIN_PASSWORD
//   3. uploads every image currently referenced by the website to Cloudinary
//   4. replaces local image names with Cloudinary assets and seeds site_sections
//
// Usage: npm run db:seed            (uploads/reuses cached assets, inserts missing rows)
//        npm run db:seed -- --force (replaces existing section rows with seed content)

import fs from "node:fs/promises";
import path from "node:path";
import { env } from "../server/env.js";
import { pool } from "../server/db.js";
import { runMigrations } from "../server/migrate.js";
import { cloudinary } from "../server/cloudinary.js";
import { ensureFirstAdmin } from "../server/auth.js";
import { SECTIONS, SECTION_MAP } from "../src/shared/sections.js";
import { buildSeedContent } from "../src/shared/seed-content.js";
import { errorMessage, validateSectionContent } from "../src/shared/validate.js";

const STATE_FILE = path.resolve(process.cwd(), ".seed-state.json");
const FORCE = process.argv.includes("--force");
const REFRESH_UPLOADS = process.argv.includes("--refresh-uploads");
const CONCURRENCY = 4;

function publicIdFor(local) {
  const slug = local
    .replace(/^\/+/, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
  return `mann-care-foundation/site/${slug}`;
}

async function sourceFileFor(local) {
  const optimized = path.resolve(process.cwd(), "src/assets/images/optimized" + local + ".webp");
  try {
    await fs.access(optimized);
    return optimized;
  } catch {
    const original = path.resolve(process.cwd(), "src/assets/images" + local);
    await fs.access(original);
    return original;
  }
}

function collectLocals(value, out = new Set()) {
  if (!value || typeof value !== "object") return out;
  if (typeof value.local === "string") {
    out.add(value.local);
    return out;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectLocals(item, out);
  } else {
    for (const item of Object.values(value)) collectLocals(item, out);
  }
  return out;
}

function resolveAssets(value, assets) {
  if (Array.isArray(value)) return value.map((item) => resolveAssets(item, assets));
  if (value && typeof value === "object") {
    if (typeof value.local === "string") {
      const asset = assets[value.local];
      if (!asset) throw new Error(`No Cloudinary asset found for ${value.local}`);
      return { ...asset, alt: typeof value.alt === "string" ? value.alt : "" };
    }
    const out = {};
    for (const [key, item] of Object.entries(value)) out[key] = resolveAssets(item, assets);
    return out;
  }
  return value;
}

function assetFromCloudinary(result) {
  return {
    url: result.secure_url,
    publicId: result.public_id,
    width: Number(result.width) || 0,
    height: Number(result.height) || 0,
  };
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function uploadOne(local) {
  const publicId = publicIdFor(local);
  const source = await sourceFileFor(local);
  let lastError;

  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const result = await cloudinary.uploader.upload(source, {
        public_id: publicId,
        resource_type: "image",
        overwrite: false,
        use_filename: false,
        unique_filename: false,
      });
      return assetFromCloudinary(result);
    } catch (error) {
      lastError = error;
      const message = String(error?.message || "");
      if (/already exists/i.test(message)) {
        const existing = await cloudinary.api.resource(publicId);
        return assetFromCloudinary(existing);
      }
      if (attempt < 3) await sleep(attempt * 1200);
    }
  }
  throw new Error(`Cloudinary upload failed for ${local}: ${lastError?.message || "unknown error"}`);
}

async function mapLimit(items, limit, worker) {
  let cursor = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      await worker(items[index], index);
    }
  });
  await Promise.all(runners);
}

async function readState() {
  try {
    const raw = await fs.readFile(STATE_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed.assets === "object" ? parsed : { assets: {} };
  } catch {
    return { assets: {} };
  }
}

async function writeState(state) {
  await fs.writeFile(STATE_FILE, JSON.stringify(state, null, 2));
}

function assertSeededContentShape(seed) {
  const seedKeys = Object.keys(seed);
  const registryKeys = SECTIONS.map((section) => section.key);
  const extra = seedKeys.filter((key) => !SECTION_MAP[key]);
  const missing = registryKeys.filter((key) => !seedKeys.includes(key));
  if (extra.length) throw new Error(`Seed has unknown sections: ${extra.join(", ")}`);
  if (missing.length) throw new Error(`Seed is missing sections: ${missing.join(", ")}`);
}

async function main() {
  console.log("Applying database migrations...");
  const applied = await runMigrations();
  console.log(applied.length ? `Applied: ${applied.join(", ")}` : "Schema already up to date.");

  const createdAdmin = await ensureFirstAdmin();
  console.log(createdAdmin ? "Created the first admin user (password stored as a scrypt hash)." : "Admin user already exists.");

  const seed = buildSeedContent();
  assertSeededContentShape(seed);

  const locals = [...collectLocals(seed)].sort();
  console.log(`Uploading ${locals.length} referenced images to Cloudinary...`);

  const state = await readState();
  const assets = {};
  let uploaded = 0;
  let reused = 0;
  let failed = null;

  try {
    await mapLimit(locals, CONCURRENCY, async (local, index) => {
      const cached = state.assets[local];
      if (!REFRESH_UPLOADS && cached?.url && cached?.publicId) {
        assets[local] = cached;
        reused += 1;
      } else {
        const asset = await uploadOne(local);
        assets[local] = asset;
        state.assets[local] = asset;
        uploaded += 1;
        if (uploaded % 10 === 0) await writeState(state);
      }
      if ((index + 1) % 20 === 0 || index === locals.length - 1) {
        console.log(`  progress: ${index + 1}/${locals.length}`);
      }
    });
  } catch (error) {
    failed = error;
  } finally {
    await writeState(state);
  }
  if (failed) throw failed;
  console.log(`Cloudinary assets ready (uploaded ${uploaded}, reused ${reused}).`);

  // Resolve local references to Cloudinary assets and validate every section.
  const resolvedSeed = resolveAssets(seed, assets);
  const validated = {};
  for (const section of SECTIONS) {
    const result = validateSectionContent(section, resolvedSeed[section.key], {
      cloudName: env.cloudinaryCloudName,
    });
    if (!result.ok) {
      throw new Error(`Seed content for ${section.key} is invalid: ${errorMessage(result.errors)}`);
    }
    validated[section.key] = result.value;
  }

  const existing = new Set(
    (await pool.query("SELECT section_key FROM site_sections")).rows.map((row) => row.section_key)
  );
  let inserted = 0;
  let replaced = 0;
  let skipped = 0;

  for (const section of SECTIONS) {
    const content = validated[section.key];
    if (!existing.has(section.key)) {
      await pool.query(
        `INSERT INTO site_sections (section_key, content, version, updated_at, updated_by)
         VALUES ($1, $2::jsonb, 1, now(), 'seed')`,
        [section.key, JSON.stringify(content)]
      );
      inserted += 1;
    } else if (FORCE) {
      await pool.query(
        `UPDATE site_sections
            SET content = $2::jsonb, version = version + 1, updated_at = now(), updated_by = 'seed'
          WHERE section_key = $1`,
        [section.key, JSON.stringify(content)]
      );
      replaced += 1;
    } else {
      skipped += 1;
    }
  }

  console.log(`Database seeded: ${inserted} inserted, ${replaced} replaced, ${skipped} kept unchanged.`);
  console.log("Cloudinary URLs and public IDs are now stored in Neon site_sections.content.");
}

try {
  await main();
} catch (error) {
  console.error("Seed failed:", error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
