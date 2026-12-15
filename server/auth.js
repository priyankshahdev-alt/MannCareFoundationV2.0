import crypto from "node:crypto";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import { env } from "./env.js";
import { pool, query } from "./db.js";

export const SESSION_COOKIE = "mcf_admin";
export const SESSION_TTL_SECONDS = 12 * 60 * 60;

const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 };

export function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const derived = crypto.scryptSync(String(password), salt, SCRYPT.keylen, {
    N: SCRYPT.N,
    r: SCRYPT.r,
    p: SCRYPT.p,
  });
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString("base64")}$${derived.toString("base64")}`;
}

export function verifyPassword(password, stored) {
  try {
    const [scheme, n, r, p, saltB64, hashB64] = String(stored).split("$");
    if (scheme !== "scrypt") return false;
    const salt = Buffer.from(saltB64, "base64");
    const expected = Buffer.from(hashB64, "base64");
    const derived = crypto.scryptSync(String(password), salt, expected.length, {
      N: Number(n),
      r: Number(r),
      p: Number(p),
    });
    return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

// Used to keep login timing similar when the username does not exist.
const DUMMY_HASH = hashPassword(crypto.randomBytes(12).toString("hex"));

export function tokenHash(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function ensureFirstAdmin(db = pool) {
  const { rows } = await db.query("SELECT count(*)::int AS count FROM admin_users");
  if (rows[0].count > 0) return false;

  const username = (process.env.ADMIN_USERNAME || "").trim();
  const password = process.env.ADMIN_PASSWORD || "";
  if (!username || !password) {
    throw new Error("No admin user exists. Set ADMIN_USERNAME and ADMIN_PASSWORD before seeding.");
  }
  if (password.length < 8) {
    throw new Error("ADMIN_PASSWORD must be at least 8 characters long.");
  }

  await db.query(
    "INSERT INTO admin_users (id, username, password_hash) VALUES ($1, $2, $3)",
    [crypto.randomUUID(), username, hashPassword(password)]
  );
  return true;
}

async function findUserByUsername(username) {
  const { rows } = await query(
    "SELECT id, username, password_hash FROM admin_users WHERE username = $1",
    [username]
  );
  return rows[0] || null;
}

/**
 * Verify credentials and create a session. Returns the raw token once; only its
 * hash is stored in the database.
 */
export async function login(username, password) {
  const user = await findUserByUsername(username);
  const storedHash = user?.password_hash || DUMMY_HASH;
  const passwordOk = verifyPassword(password, storedHash);
  if (!user || !passwordOk) return null;

  const token = crypto.randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000);
  await query("DELETE FROM admin_sessions WHERE expires_at <= now()");
  await query(
    "INSERT INTO admin_sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)",
    [tokenHash(token), user.id, expiresAt]
  );
  return { token, user: { id: user.id, username: user.username }, expiresAt };
}

export function setSessionCookie(c, token) {
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "Lax",
    secure: env.appOrigin.startsWith("https://") || env.isProduction,
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearSessionCookie(c) {
  deleteCookie(c, SESSION_COOKIE, {
    httpOnly: true,
    sameSite: "Lax",
    secure: env.appOrigin.startsWith("https://") || env.isProduction,
    path: "/",
  });
}

export async function getAdminFromRequest(c) {
  const token = getCookie(c, SESSION_COOKIE);
  if (!token || token.length > 200) return null;

  const { rows } = await query(
    `SELECT u.id, u.username, s.expires_at
       FROM admin_sessions s
       JOIN admin_users u ON u.id = s.user_id
      WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [tokenHash(token)]
  );
  return rows[0] || null;
}

export async function logout(c) {
  const token = getCookie(c, SESSION_COOKIE);
  if (token) {
    await query("DELETE FROM admin_sessions WHERE token_hash = $1", [tokenHash(token)]);
  }
  clearSessionCookie(c);
}

export async function requireAdmin(c, next) {
  const admin = await getAdminFromRequest(c);
  if (!admin) {
    return c.json({ error: "Please sign in to continue." }, 401);
  }
  c.set("admin", { id: admin.id, username: admin.username });
  await next();
}
