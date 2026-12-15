import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate, useParams } from "react-router-dom";
import AdminLogin from "./AdminLogin";
import Dashboard from "./Dashboard";
import Activity from "./Activity";
import SectionEditor from "./SectionEditor";
import { adminApi } from "./api";
import { getSection, sectionsByGroup } from "../shared/sections";

function Splash() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f3efea]">
      <div className="flex flex-col items-center gap-3">
        <img src="/logo.png" alt="MANN CARE FOUNDATION" className="h-14 w-auto object-contain" />
        <i className="fas fa-circle-notch fa-spin text-pink-brand" aria-label="Loading admin panel"></i>
      </div>
    </div>
  );
}

function SidebarContent({ sections, user, activePath, onNavigate, onLogout }) {
  const groups = sectionsByGroup();
  const brand = sections.find((row) => row.section_key === "global.brand")?.content;
  const logoUrl = brand?.logo?.url || "/logo.png";
  const initial = (user?.username || "A").slice(0, 1).toUpperCase();

  return (
    <div className="flex h-full flex-col bg-admin-side text-white">
      <div className="flex items-center gap-3 px-5 pb-5 pt-6">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white/95 p-1">
          <img src={logoUrl} alt="" className="h-full w-full object-contain" />
        </span>
        <span className="min-w-0">
          <span className="block truncate font-display text-[17px] font-bold leading-tight">MANN Care</span>
          <span className="mt-0.5 block text-[9.5px] font-semibold uppercase tracking-[0.2em] text-white/45">
            Content Studio
          </span>
        </span>
      </div>

      <div className="mx-5 h-px bg-white/8" aria-hidden="true"></div>

      <nav className="min-h-0 flex-1 overflow-y-auto px-3.5 pb-5 pt-4 admin-scrollbar" aria-label="Admin sections">
        <button
          type="button"
          onClick={() => onNavigate("/admin")}
          className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13px] font-semibold transition ${
            activePath === "/admin" ? "bg-white/12 text-white" : "text-white/65 hover:bg-white/6 hover:text-white"
          }`}
        >
          <i className="fas fa-gauge-high w-4 text-center text-[12px]" aria-hidden="true"></i>
          Dashboard
        </button>
        <button
          type="button"
          onClick={() => onNavigate("/admin/activity")}
          className={`mt-0.5 flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13px] font-semibold transition ${
            activePath === "/admin/activity" ? "bg-white/12 text-white" : "text-white/65 hover:bg-white/6 hover:text-white"
          }`}
        >
          <i className="fas fa-clock-rotate-left w-4 text-center text-[12px]" aria-hidden="true"></i>
          Activity
        </button>

        <div className="mt-5 space-y-5">
          {groups.map((group) => (
            <div key={group.id}>
              <p className="mb-1.5 flex items-center gap-2 px-3 text-[9.5px] font-semibold uppercase tracking-[0.17em] text-white/35">
                <i className={`fas ${group.icon} text-[9px]`} aria-hidden="true"></i>
                {group.label}
              </p>
              <div className="space-y-0.5">
                {group.sections.map((section) => {
                  const path = `/admin/content/${section.key}`;
                  const active = activePath === path;
                  return (
                    <button
                      key={section.key}
                      type="button"
                      onClick={() => onNavigate(path)}
                      aria-current={active ? "page" : undefined}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg py-2 pl-3 pr-2 text-left text-[12.5px] transition ${
                        active
                          ? "bg-pink-brand font-semibold text-white shadow-[0_6px_16px_rgba(233,30,140,0.3)]"
                          : "text-white/60 hover:bg-white/6 hover:text-white"
                      }`}
                    >
                      <span className="truncate">{section.label}</span>
                      {active && <i className="fas fa-circle text-[4px]" aria-hidden="true"></i>}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </nav>

      <div className="border-t border-white/8 p-4">
        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-between gap-2 rounded-xl bg-white/6 px-3 py-2.5 text-[12px] font-semibold text-white/75 hover:bg-white/10 hover:text-white transition"
        >
          <span className="flex items-center gap-2">
            <i className="fas fa-arrow-up-right-from-square text-[10px]" aria-hidden="true"></i>
            View live website
          </span>
          <i className="fas fa-chevron-right text-[9px] text-white/35" aria-hidden="true"></i>
        </a>

        <div className="mt-3 flex items-center gap-3 px-1">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-pink-brand/90 text-[12px] font-bold text-white">
            {initial}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] font-semibold text-white">{user?.username || "Admin"}</p>
            <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-white/40">Administrator</p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            title="Sign out"
            aria-label="Sign out"
            className="flex h-9 w-9 items-center justify-center rounded-full text-white/55 hover:bg-white/10 hover:text-white transition"
          >
            <i className="fas fa-arrow-right-from-bracket text-[12px]" aria-hidden="true"></i>
          </button>
        </div>
      </div>
    </div>
  );
}

function SectionEditorRoute({ sections, onSaved, onRefreshSections, notify, setDirty, go }) {
  const { sectionKey } = useParams();
  const section = getSection(sectionKey);
  const row = sections.find((item) => item.section_key === sectionKey);

  if (!section) {
    return (
      <div className="mx-auto max-w-lg px-6 py-20 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-admin-sand text-admin-muted">
          <i className="fas fa-compass" aria-hidden="true"></i>
        </span>
        <h1 className="mt-4 font-display text-2xl font-bold text-admin-ink">Section not found</h1>
        <p className="mt-2 text-[13px] text-admin-muted">Pick a page section from the sidebar to start editing.</p>
        <button
          type="button"
          onClick={() => go("/admin")}
          className="mt-5 rounded-full bg-admin-ink px-5 py-2.5 text-[12.5px] font-semibold text-white hover:bg-[#33252d] transition"
        >
          Back to dashboard
        </button>
      </div>
    );
  }

  if (!row) {
    return (
      <div className="mx-auto max-w-lg px-6 py-20 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700">
          <i className="fas fa-database" aria-hidden="true"></i>
        </span>
        <h1 className="mt-4 font-display text-2xl font-bold text-admin-ink">This section is not seeded yet</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-admin-muted">
          Run <code className="rounded bg-admin-sand px-1.5 py-0.5 text-[12px]">npm run db:seed</code> to add
          its starting content to Neon, then reload this page.
        </p>
      </div>
    );
  }

  return (
    <SectionEditor
      key={section.key}
      section={section}
      row={row}
      rows={sections}
      onSaved={onSaved}
      onRefreshSections={onRefreshSections}
      notify={notify}
      setDirty={setDirty}
    />
  );
}

function AdminWorkspace({ user, onSignedOut }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [sections, setSections] = useState([]);
  const [revisions, setRevisions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [dirty, setDirty] = useState(false);
  const [pendingPath, setPendingPath] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  const notify = useCallback((message, tone = "success") => {
    setToast({ message, tone, id: Date.now() });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3800);
  }, []);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const refreshRevisions = useCallback(async () => {
    try {
      const result = await adminApi.revisions({ limit: 30 });
      setRevisions(result.revisions || []);
    } catch {
      // Keep the previous list if refreshing the log fails.
    }
  }, []);

  const refreshSections = useCallback(async () => {
    const result = await adminApi.sections();
    const next = result.sections || [];
    setSections(next);
    return next;
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const [sectionResult, revisionResult] = await Promise.all([
        adminApi.sections(),
        adminApi.revisions({ limit: 30 }),
      ]);
      setSections(sectionResult.sections || []);
      setRevisions(revisionResult.revisions || []);
    } catch (error) {
      if (error.status !== 401) setLoadError(error.message || "Could not load content.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const onSaved = useCallback(
    (savedRow) => {
      setSections((previous) =>
        previous.some((item) => item.section_key === savedRow.section_key)
          ? previous.map((item) => (item.section_key === savedRow.section_key ? savedRow : item))
          : [...previous, savedRow]
      );
      refreshRevisions();
    },
    [refreshRevisions]
  );

  const go = useCallback(
    (path) => {
      setMobileOpen(false);
      if (path === location.pathname) return;
      if (dirty) {
        setPendingPath(path);
        return;
      }
      navigate(path);
    },
    [dirty, location.pathname, navigate]
  );

  const confirmLeave = () => {
    const path = pendingPath;
    setPendingPath(null);
    setDirty(false);
    if (path) navigate(path);
  };

  async function handleLogout() {
    try {
      await adminApi.logout();
    } catch {
      // Sign out locally even if the session already expired.
    }
    setDirty(false);
    onSignedOut();
  }

  const activePath = useMemo(() => {
    if (location.pathname.startsWith("/admin/content/")) return location.pathname;
    if (location.pathname.startsWith("/admin/activity")) return "/admin/activity";
    return "/admin";
  }, [location.pathname]);

  const toastTone =
    toast?.tone === "error"
      ? "border-red-200 bg-red-50 text-red-800"
      : toast?.tone === "info"
        ? "border-admin-line bg-white text-admin-ink"
        : "border-emerald-200 bg-emerald-50 text-emerald-900";

  return (
    <div className="flex min-h-screen bg-admin-bg text-admin-ink">
      <aside className="sticky top-0 hidden h-screen w-[268px] shrink-0 lg:block">
        <SidebarContent
          sections={sections}
          user={user}
          activePath={activePath}
          onNavigate={go}
          onLogout={handleLogout}
        />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar */}
        <div className="flex items-center justify-between gap-3 border-b border-admin-line bg-admin-bg px-4 py-3 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open admin menu"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-admin-line bg-white text-admin-ink"
          >
            <i className="fas fa-bars" aria-hidden="true"></i>
          </button>
          <div className="flex items-center gap-2">
            <img src="/logo.png" alt="" className="h-7 w-auto object-contain" />
            <span className="text-[12px] font-semibold tracking-wide text-admin-ink">Content Studio</span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Sign out"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-admin-line bg-white text-admin-muted"
          >
            <i className="fas fa-arrow-right-from-bracket text-[12px]" aria-hidden="true"></i>
          </button>
        </div>

        <main className="min-w-0 flex-1">
          {loadError && (
            <div className="mx-4 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[12.5px] font-medium text-red-700 sm:mx-6 lg:mx-8" role="alert">
              <span>
                <i className="fas fa-circle-exclamation mr-2" aria-hidden="true"></i>
                {loadError}
              </span>
              <button
                type="button"
                onClick={loadAll}
                className="rounded-full bg-red-700 px-3.5 py-1.5 text-[11.5px] font-semibold text-white hover:bg-red-800 transition"
              >
                Try again
              </button>
            </div>
          )}

          <Routes>
            <Route
              index
              element={<Dashboard sections={sections} revisions={revisions} loading={loading} go={go} />}
            />
            <Route
              path="content/:sectionKey"
              element={
                <SectionEditorRoute
                  sections={sections}
                  onSaved={onSaved}
                  onRefreshSections={refreshSections}
                  notify={notify}
                  setDirty={setDirty}
                  go={go}
                />
              }
            />
            <Route
              path="activity"
              element={<Activity revisions={revisions} loading={loading} go={go} />}
            />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Routes>
        </main>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Admin menu">
          <button
            type="button"
            className="absolute inset-0 bg-admin-ink/55"
            onClick={() => setMobileOpen(false)}
            aria-label="Close admin menu"
          />
          <div className="absolute inset-y-0 left-0 w-[286px] max-w-[86vw] shadow-2xl">
            <SidebarContent
              sections={sections}
              user={user}
              activePath={activePath}
              onNavigate={go}
              onLogout={handleLogout}
            />
          </div>
        </div>
      )}

      {/* Leave confirmation when there are unsaved changes */}
      {pendingPath && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-admin-ink/55 p-4" role="dialog" aria-modal="true" aria-label="Unsaved changes">
          <div className="w-full max-w-sm rounded-[22px] bg-white p-6 shadow-2xl">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-amber-100 text-amber-700">
              <i className="fas fa-triangle-exclamation" aria-hidden="true"></i>
            </span>
            <h3 className="mt-4 font-display text-xl font-bold text-admin-ink">Discard unsaved changes?</h3>
            <p className="mt-2 text-[13px] leading-relaxed text-admin-muted">
              You have edits on this section that haven&apos;t been published. If you leave now, they will be lost.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingPath(null)}
                className="rounded-full border border-admin-line bg-white px-4 py-2.5 text-[12.5px] font-semibold text-admin-ink hover:border-admin-ink/30 transition"
              >
                Keep editing
              </button>
              <button
                type="button"
                onClick={confirmLeave}
                className="rounded-full bg-[#b42318] px-4 py-2.5 text-[12.5px] font-semibold text-white hover:bg-[#912018] transition"
              >
                Discard &amp; leave
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-4 z-[70] flex max-w-[min(360px,calc(100vw-2rem))] items-start gap-2.5 rounded-2xl border px-4 py-3 text-[12.5px] font-semibold shadow-[0_16px_44px_rgba(35,26,31,0.18)] sm:right-6 ${toastTone}`}
        >
          <i
            className={`fas mt-0.5 ${
              toast.tone === "error" ? "fa-circle-exclamation" : toast.tone === "info" ? "fa-circle-info" : "fa-circle-check"
            }`}
            aria-hidden="true"
          ></i>
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}

export default function AdminApp() {
  const [auth, setAuth] = useState({ loading: true, user: null });

  useEffect(() => {
    let cancelled = false;
    adminApi
      .me()
      .then((result) => {
        if (!cancelled) setAuth({ loading: false, user: result.user });
      })
      .catch(() => {
        if (!cancelled) setAuth({ loading: false, user: null });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const onUnauthorized = () => setAuth({ loading: false, user: null });
    window.addEventListener("mcf-admin-unauthorized", onUnauthorized);
    return () => window.removeEventListener("mcf-admin-unauthorized", onUnauthorized);
  }, []);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Content Studio · MANN Care Foundation";
    let meta = document.querySelector('meta[name="robots"]');
    let created = false;
    let previousRobots = null;
    if (!meta) {
      meta = document.createElement("meta");
      meta.setAttribute("name", "robots");
      meta.setAttribute("content", "noindex, nofollow");
      document.head.appendChild(meta);
      created = true;
    } else {
      previousRobots = meta.getAttribute("content");
      meta.setAttribute("content", "noindex, nofollow");
    }
    return () => {
      document.title = previousTitle;
      if (created) meta.remove();
      else if (previousRobots !== null) meta.setAttribute("content", previousRobots);
    };
  }, []);

  if (auth.loading) return <Splash />;
  if (!auth.user) {
    return <AdminLogin onLoggedIn={(user) => setAuth({ loading: false, user })} />;
  }
  return <AdminWorkspace user={auth.user} onSignedOut={() => setAuth({ loading: false, user: null })} />;
}
