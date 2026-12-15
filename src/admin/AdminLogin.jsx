import { useState } from "react";
import { adminApi } from "./api";

export default function AdminLogin({ onLoggedIn }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event) {
    event.preventDefault();
    if (!username.trim() || !password) {
      setError("Enter your username and password.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      const result = await adminApi.login(username.trim(), password);
      onLoggedIn(result.user);
    } catch (loginError) {
      setError(loginError.message || "Sign in failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f3efea] px-4 py-10">
      <div
        className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-pink-light/70 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-40 -right-24 h-[28rem] w-[28rem] rounded-full bg-[#eadfd4] blur-3xl"
        aria-hidden="true"
      />

      <div className="relative w-full max-w-[420px]">
        <div className="mb-7 flex flex-col items-center text-center">
          <img src="/logo.png" alt="MANN CARE FOUNDATION" className="h-16 w-auto object-contain" />
          <span className="mt-4 inline-flex items-center gap-2 rounded-full border border-admin-line bg-white/70 px-3 py-1 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-admin-muted">
            <i className="fas fa-lock text-[9px] text-pink-brand" aria-hidden="true"></i>
            Admin access
          </span>
        </div>

        <div className="rounded-[26px] border border-white/80 bg-white/95 p-6 shadow-[0_24px_70px_rgba(35,26,31,0.12)] sm:p-8">
          <h1 className="font-display text-[28px] font-bold leading-tight text-admin-ink">Content Studio</h1>
          <p className="mt-2 text-[13.5px] leading-relaxed text-admin-muted">
            Sign in to update photos and content on the live MANN Care Foundation website.
          </p>

          <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
            <div className="space-y-1.5">
              <label htmlFor="admin-username" className="block text-[12.5px] font-semibold text-admin-ink">
                Username
              </label>
              <div className="relative">
                <i
                  className="fas fa-user pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[12px] text-admin-muted"
                  aria-hidden="true"
                ></i>
                <input
                  id="admin-username"
                  type="text"
                  autoComplete="username"
                  autoFocus
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  placeholder="Your admin username"
                  className="w-full rounded-xl border border-admin-line bg-admin-bg/40 py-3 pl-10 pr-3.5 text-[14px] text-admin-ink placeholder:text-admin-muted/60 focus:border-pink-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-pink-light"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="admin-password" className="block text-[12.5px] font-semibold text-admin-ink">
                Password
              </label>
              <div className="relative">
                <i
                  className="fas fa-key pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[12px] text-admin-muted"
                  aria-hidden="true"
                ></i>
                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Your password"
                  className="w-full rounded-xl border border-admin-line bg-admin-bg/40 py-3 pl-10 pr-12 text-[14px] text-admin-ink placeholder:text-admin-muted/60 focus:border-pink-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-pink-light"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-admin-muted hover:bg-admin-sand hover:text-admin-ink transition"
                >
                  <i className={`fas ${showPassword ? "fa-eye-slash" : "fa-eye"} text-[13px]`} aria-hidden="true"></i>
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-[12.5px] font-medium text-red-700"
              >
                <i className="fas fa-circle-exclamation mt-0.5" aria-hidden="true"></i>
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-admin-ink px-5 py-3.5 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(35,26,31,0.22)] hover:bg-[#33252d] disabled:cursor-not-allowed disabled:opacity-60 transition"
            >
              {busy ? (
                <>
                  <i className="fas fa-circle-notch fa-spin" aria-hidden="true"></i>
                  Signing in…
                </>
              ) : (
                <>
                  Sign in
                  <i className="fas fa-arrow-right text-[12px]" aria-hidden="true"></i>
                </>
              )}
            </button>
          </form>
        </div>

        <div className="mt-5 flex items-center justify-between px-2 text-[11.5px] text-admin-muted">
          <span>Private area · not linked on the public site</span>
          <a href="/" className="font-semibold text-admin-ink hover:text-pink-brand transition">
            View website <i className="fas fa-arrow-up-right-from-square ml-1 text-[9px]" aria-hidden="true"></i>
          </a>
        </div>
      </div>
    </div>
  );
}
