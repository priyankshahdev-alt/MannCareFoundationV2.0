// End-to-end verification with a real admin change:
//   - opens the public site in one browser context and keeps it open (no reload)
//   - signs in at /admin in another context
//   - uploads a generated test image to the "Intro Image" section (Cloudinary)
//   - checks the draft appears in the live preview iframe
//   - saves & publishes, then verifies the public page updates through Neon Realtime
//   - restores the original image from version history and verifies the public page reverts
//   - checks unauthenticated admin API requests are rejected
//
// Run the API + web dev servers first (`npm run dev`), then: npm run test:e2e
// Admin credentials are read from .env.local and never printed.

import fs from "node:fs/promises";
import path from "node:path";
import dotenv from "dotenv";
import sharp from "sharp";
import { chromium } from "playwright";
import { pool } from "../server/db.js";
import { cloudinary } from "../server/cloudinary.js";

dotenv.config({ path: path.resolve(".env.local"), quiet: true });

const BASE = (process.env.E2E_BASE_URL || "http://localhost:5173").replace(/\/+$/, "");
const ADMIN_USERNAME = process.env.ADMIN_USERNAME;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const OUT_DIR = path.resolve("test-results");
const FIXTURE = path.join(OUT_DIR, "fixtures", "realtime-test-image.jpg");
const SECTION_KEY = "home.intro";
const SECTION_SELECTOR = '[data-section-key="home.intro"] img';

if (!ADMIN_USERNAME || !ADMIN_PASSWORD) {
  console.error("ADMIN_USERNAME / ADMIN_PASSWORD missing from .env.local");
  process.exit(1);
}

function log(step, message) {
  console.log(`\n[${step}] ${message}`);
}

async function makeFixture() {
  await fs.mkdir(path.dirname(FIXTURE), { recursive: true });
  const svg = `
    <svg width="1200" height="900" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#0f766e"/>
          <stop offset="1" stop-color="#f472b6"/>
        </linearGradient>
      </defs>
      <rect width="1200" height="900" fill="url(#g)"/>
      <circle cx="950" cy="180" r="140" fill="#ffffff" fill-opacity="0.14"/>
      <circle cx="180" cy="760" r="190" fill="#ffffff" fill-opacity="0.10"/>
      <text x="80" y="400" font-family="Arial, sans-serif" font-size="82" font-weight="700" fill="#ffffff">Live update test</text>
      <text x="84" y="480" font-family="Arial, sans-serif" font-size="40" fill="#ffffff" fill-opacity="0.9">Cloudinary → Neon → website</text>
    </svg>`;
  await sharp(Buffer.from(svg)).jpeg({ quality: 86 }).toFile(FIXTURE);
}

async function waitForImageSrc(page, selector, predicate, label, timeout = 25000) {
  const start = Date.now();
  let last = "";
  while (Date.now() - start < timeout) {
    const info = await page
      .locator(selector)
      .first()
      .evaluate((img) => ({ src: img.getAttribute("src") || "", loaded: img.complete && img.naturalWidth > 0 }))
      .catch(() => null);
    if (info) {
      last = info.src;
      if (predicate(info.src) && info.loaded) return info.src;
    }
    await page.waitForTimeout(250);
  }
  throw new Error(`Timed out waiting for ${label}. Last src: ${last.slice(0, 120)}`);
}

async function apiStatus(url, options) {
  const response = await fetch(`${BASE}${url}`, options);
  return response.status;
}

async function snapshotSection() {
  const row = (
    await pool.query(
      "SELECT content, version, updated_at, updated_by FROM site_sections WHERE section_key = $1",
      [SECTION_KEY]
    )
  ).rows[0];
  if (!row) throw new Error("The home.intro section is not seeded; run npm run db:seed first.");
  const maxId = Number(
    (await pool.query("SELECT COALESCE(MAX(id), 0)::bigint AS id FROM content_revisions")).rows[0].id
  );
  return {
    content: row.content,
    version: row.version,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
    maxId,
  };
}

// Leaves the database and Cloudinary exactly as they were before the test run:
// only revisions created by this run are removed and only test uploads are deleted.
async function restoreSection(snapshot) {
  const created = (
    await pool.query("SELECT content FROM content_revisions WHERE id > $1 AND section_key = $2", [
      snapshot.maxId,
      SECTION_KEY,
    ])
  ).rows;
  const testUploads = new Set();
  for (const revision of created) {
    const publicId = revision.content?.image?.publicId;
    if (typeof publicId === "string" && publicId.startsWith("mann-care-foundation/uploads/")) {
      testUploads.add(publicId);
    }
  }
  const current = (
    await pool.query("SELECT content FROM site_sections WHERE section_key = $1", [SECTION_KEY])
  ).rows[0];
  const currentPublicId = current?.content?.image?.publicId;
  if (
    typeof currentPublicId === "string" &&
    currentPublicId !== snapshot.content?.image?.publicId &&
    currentPublicId.startsWith("mann-care-foundation/uploads/")
  ) {
    testUploads.add(currentPublicId);
  }

  await pool.query("DELETE FROM content_revisions WHERE id > $1 AND section_key = $2", [
    snapshot.maxId,
    SECTION_KEY,
  ]);
  await pool.query(
    `UPDATE site_sections
        SET content = $2::jsonb, version = $3, updated_at = $4, updated_by = $5
      WHERE section_key = $1`,
    [SECTION_KEY, JSON.stringify(snapshot.content), snapshot.version, snapshot.updatedAt, snapshot.updatedBy]
  );
  for (const publicId of testUploads) {
    try {
      await cloudinary.uploader.destroy(publicId, { resource_type: "image", invalidate: true });
    } catch {
      // The test result is already decided; an orphaned test asset is not fatal.
    }
  }
  return testUploads.size;
}

async function main() {
  await makeFixture();
  const snapshot = await snapshotSection();

  log("1/7", "Checking admin API rejects unauthenticated requests");
  const unauthSave = await apiStatus(`/api/admin/sections/${SECTION_KEY}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", "X-Requested-With": "mcf-admin" },
    body: JSON.stringify({ content: {}, expectedVersion: 1 }),
  });
  const noCsrfHeader = await apiStatus("/api/admin/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: ADMIN_USERNAME, password: ADMIN_PASSWORD }),
  });
  if (unauthSave !== 401) throw new Error(`Expected 401 for unauthenticated save, got ${unauthSave}`);
  if (noCsrfHeader !== 403) throw new Error(`Expected 403 without admin request header, got ${noCsrfHeader}`);
  console.log("  unauthenticated save → 401, login without request header → 403");

  const browser = await chromium.launch({ headless: true });
  const publicContext = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const adminContext = await browser.newContext({ viewport: { width: 1512, height: 982 } });

  const errors = [];
  const watch = (page, name) => {
    page.on("pageerror", (error) => errors.push(`${name} pageerror: ${error.message}`));
    page.on("console", (message) => {
      if (message.type() === "error" && !message.text().includes("401")) {
        errors.push(`${name} console: ${message.text()}`);
      }
    });
  };

  try {
    log("2/7", "Opening the public homepage and waiting for live content");
    const publicPage = await publicContext.newPage();
    watch(publicPage, "public");
    await publicPage.goto(`${BASE}/`, { waitUntil: "domcontentloaded", timeout: 45000 });
    await publicPage.waitForSelector(`${SECTION_SELECTOR}`, { timeout: 30000 });
    await publicPage.evaluate(() => {
      window.__mcfNoReloadMarker = "live-update-proof";
    });
    const initialSrc = await publicPage.locator(SECTION_SELECTOR).first().getAttribute("src");
    if (!initialSrc || !initialSrc.includes("res.cloudinary.com")) {
      throw new Error("The homepage intro image is not a Cloudinary URL.");
    }
    console.log("  homepage rendered; intro image is a Cloudinary URL (src hidden)");

    log("3/7", "Signing in to /admin");
    const adminPage = await adminContext.newPage();
    watch(adminPage, "admin");
    await adminPage.goto(`${BASE}/admin`, { waitUntil: "domcontentloaded", timeout: 45000 });
    await adminPage.waitForSelector("#admin-username", { timeout: 20000 });
    await adminPage.fill("#admin-username", ADMIN_USERNAME);
    await adminPage.fill("#admin-password", ADMIN_PASSWORD);
    await adminPage.click('button[type="submit"]');
    await adminPage.waitForSelector("text=Content overview", { timeout: 30000 });
    console.log("  signed in; dashboard loaded");

    log("4/7", "Editing Home → Intro Image and uploading the test image to Cloudinary");
    await adminPage.goto(`${BASE}/admin/content/${SECTION_KEY}`, { waitUntil: "domcontentloaded" });
    await adminPage.waitForSelector("h1:has-text('Intro Image')", { timeout: 20000 });
    await adminPage.waitForSelector("iframe", { timeout: 15000 });
    await adminPage.waitForTimeout(1200);

    await adminPage.setInputFiles('input[aria-label="Upload Intro image"]', FIXTURE);
    await adminPage.waitForSelector("img[src*='/mann-care-foundation/uploads/']", { timeout: 90000 });
    await adminPage.waitForSelector("text=Unsaved changes", { timeout: 10000 });
    console.log("  upload finished; draft shows Cloudinary /uploads asset and is marked unsaved");

    log("5/7", "Checking the draft preview in the real website iframe");
    let previewFrame = null;
    for (let attempt = 0; attempt < 40 && !previewFrame; attempt += 1) {
      previewFrame = adminPage.frames().find((frame) => frame.url().includes("/preview")) || null;
      if (!previewFrame) await adminPage.waitForTimeout(250);
    }
    if (!previewFrame) throw new Error("Preview iframe did not load.");
    await previewFrame.waitForFunction(
      () => {
        const img = document.querySelector('[data-section-key="home.intro"] img');
        return Boolean(
          img &&
            img.getAttribute("src")?.includes("/mann-care-foundation/uploads/") &&
            img.complete &&
            img.naturalWidth > 0
        );
      },
      { timeout: 15000 }
    );
    console.log("  preview iframe shows the new draft image before saving");
    await adminPage.screenshot({ path: path.join(OUT_DIR, "admin-draft-preview.png"), fullPage: false });

    log("6/7", "Saving & publishing, then watching the public page update without reload");
    const beforeSave = Date.now();
    await adminPage.getByRole("button", { name: "Save & publish" }).first().click();
    await adminPage.waitForSelector("text=Published live", { timeout: 20000 });
    const uploadedSrc = await waitForImageSrc(
      publicPage,
      SECTION_SELECTOR,
      (src) => src.includes("/mann-care-foundation/uploads/"),
      "public homepage to show the uploaded image"
    );
    const elapsed = Date.now() - beforeSave;
    const marker = await publicPage.evaluate(() => window.__mcfNoReloadMarker);
    if (marker !== "live-update-proof") throw new Error("Public page reloaded; live update was not proven.");
    if (uploadedSrc === initialSrc) throw new Error("Public page image did not change.");
    console.log(`  public page updated in ~${elapsed} ms without a reload (page marker intact)`);
    await publicPage.screenshot({ path: path.join(OUT_DIR, "public-after-live-update.png"), fullPage: false });
    await adminPage.screenshot({ path: path.join(OUT_DIR, "admin-after-publish.png"), fullPage: false });

    log("7/7", "Restoring the original image from Version history and verifying the public page reverts live");
    await adminPage.waitForSelector("text=Version history", { timeout: 10000 });
    const restoreButton = adminPage.getByRole("button", { name: "Restore" }).first();
    await restoreButton.scrollIntoViewIfNeeded();
    await restoreButton.click();
    await adminPage.getByRole("button", { name: "Restore & publish" }).click();
    await adminPage.waitForSelector("text=Previous version restored and published live.", { timeout: 20000 });
    await waitForImageSrc(
      publicPage,
      SECTION_SELECTOR,
      (src) => src === initialSrc,
      "public homepage to revert to the original image"
    );
    const markerAfterRestore = await publicPage.evaluate(() => window.__mcfNoReloadMarker);
    if (markerAfterRestore !== "live-update-proof") throw new Error("Public page reloaded during restore.");
    console.log("  original image restored; public page reverted without a reload");

    if (errors.length) {
      throw new Error(`Browser errors were reported:\n${errors.join("\n")}`);
    }
    console.log("\nE2E SUCCESS: Cloudinary upload → Neon DB → Realtime update → public page verified.");
    console.log(`Screenshots saved in ${OUT_DIR}`);
  } finally {
    await browser.close();
    try {
      const removed = await restoreSection(snapshot);
      console.log(`[cleanup] Original section state restored; ${removed} test Cloudinary asset(s) deleted.`);
    } catch (cleanupError) {
      console.error("[cleanup] Could not restore test state:", cleanupError.message);
    }
    await pool.end();
  }
}

main().catch((error) => {
  console.error("\nE2E FAILED:", error.message);
  process.exitCode = 1;
});
