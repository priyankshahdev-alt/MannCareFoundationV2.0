import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { createRealtimeClient } from "@neon/realtime/client";
import { RealtimeProvider, useLiveQuery } from "@neon/realtime-react";

const ContentContext = createContext(null);

let realtimeClient = null;
let realtimeClientUrl = null;

function getRealtimeClient(url) {
  if (!url) throw new Error("Realtime URL is not configured.");
  if (!realtimeClient || realtimeClientUrl !== url) {
    realtimeClient = createRealtimeClient({
      url,
      logLevel: import.meta.env.DEV ? "warn" : "error",
    });
    realtimeClientUrl = url;
  }
  return realtimeClient;
}

function rowsToSections(rows) {
  const map = {};
  for (const row of rows || []) {
    if (row && typeof row.section_key === "string") {
      map[row.section_key] = { content: row.content };
    }
  }
  return map;
}

function useFavicon(logoUrl) {
  useEffect(() => {
    if (!logoUrl) return;
    let link = document.querySelector('link[rel="icon"]');
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    const previous = link.getAttribute("href");
    link.setAttribute("href", logoUrl);
    return () => {
      if (previous) link.setAttribute("href", previous);
    };
  }, [logoUrl]);
}

function LoadingScreen() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-off-white px-6 text-center">
      <img src="/logo.png" alt="MANN CARE FOUNDATION" className="h-16 w-auto object-contain" />
      <div className="h-1 w-28 overflow-hidden rounded-full bg-pink-light" aria-hidden="true">
        <div className="h-full w-1/2 animate-pulse rounded-full bg-pink-brand" />
      </div>
      <p className="text-sm text-ink-soft" role="status">
        Loading MANN Care Foundation…
      </p>
    </div>
  );
}

function ErrorScreen({ message, onRetry }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-off-white px-6 text-center">
      <img src="/logo.png" alt="MANN CARE FOUNDATION" className="h-16 w-auto object-contain" />
      <h1 className="font-display text-2xl font-bold">We couldn&apos;t load the website content</h1>
      <p className="max-w-md text-sm text-ink-soft" role="alert">
        {message || "Please check your connection and try again."}
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="rounded-full bg-pink-brand px-6 py-3 text-sm font-semibold text-white shadow-pink-md hover:bg-pink-mid transition"
      >
        Try again
      </button>
    </div>
  );
}

function LiveSubscription({ bootstrap, onFatal, children }) {
  const refreshQuery = useCallback(async () => {
    const response = await fetch("/api/realtime/content-query", { method: "POST" });
    if (!response.ok) throw new Error(`Could not renew live updates (${response.status})`);
    return response.json();
  }, []);

  const { data, status } = useLiveQuery(bootstrap.sealed, {
    refreshQuery,
    initialData: bootstrap.rows,
  });

  const fatalHandled = useRef(false);
  useEffect(() => {
    if (status !== "error" || fatalHandled.current) return undefined;
    fatalHandled.current = true;
    const timer = setTimeout(() => onFatal(), 1500);
    return () => clearTimeout(timer);
  }, [status, onFatal]);

  const sections = useMemo(() => rowsToSections(data ?? bootstrap.rows), [data, bootstrap.rows]);
  const logoUrl = sections["global.brand"]?.content?.logo?.url;
  useFavicon(logoUrl);

  const value = useMemo(() => ({ sections, status }), [sections, status]);
  return <ContentContext.Provider value={value}>{children}</ContentContext.Provider>;
}

/**
 * Loads the initial content + sealed live query from the server, then keeps the
 * whole site in sync through Neon Realtime. If the subscription fails, it fetches
 * a fresh sealed query and resubscribes while the last good content stays visible.
 */
export function LiveContentProvider({ children }) {
  const [bootstrap, setBootstrap] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const retryTimer = useRef(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const response = await fetch("/api/content", { cache: "no-store" });
        if (!response.ok) throw new Error(`Could not load content (${response.status})`);
        const payload = await response.json();
        if (!Array.isArray(payload.rows) || !payload.sealed) {
          throw new Error("The content response was incomplete.");
        }
        if (cancelled) return;
        setLoadError("");
        setBootstrap({
          rows: payload.rows,
          sealed: payload.sealed,
          realtimeUrl: payload.realtimeUrl || import.meta.env.VITE_NEON_REALTIME_URL || "",
        });
      } catch (error) {
        if (cancelled) return;
        setLoadError(error?.message || "Could not load content.");
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setBootstrap(null);
    setLoadError("");
    setAttempt((value) => value + 1);
  }, []);

  const recover = useCallback(() => {
    if (retryTimer.current) return;
    retryTimer.current = setTimeout(async () => {
      retryTimer.current = null;
      try {
        const response = await fetch("/api/content", { cache: "no-store" });
        if (!response.ok) throw new Error("offline");
        const payload = await response.json();
        if (!Array.isArray(payload.rows) || !payload.sealed) throw new Error("incomplete");
        setBootstrap({
          rows: payload.rows,
          sealed: payload.sealed,
          realtimeUrl: payload.realtimeUrl || import.meta.env.VITE_NEON_REALTIME_URL || "",
        });
        setAttempt((value) => value + 1);
      } catch {
        // Keep the last good content and try again shortly.
        retryTimer.current = setTimeout(() => {
          retryTimer.current = null;
          recover();
        }, 4000);
      }
    }, 0);
  }, []);

  useEffect(() => () => clearTimeout(retryTimer.current), []);

  if (!bootstrap) {
    if (loadError) return <ErrorScreen message={loadError} onRetry={retry} />;
    return <LoadingScreen />;
  }

  let client;
  try {
    client = getRealtimeClient(bootstrap.realtimeUrl);
  } catch (error) {
    return <ErrorScreen message={error.message} onRetry={retry} />;
  }

  return (
    <RealtimeProvider client={client}>
      <LiveSubscription key={attempt} bootstrap={bootstrap} onFatal={recover}>
        {children}
      </LiveSubscription>
    </RealtimeProvider>
  );
}

/** Used by the admin preview iframe: renders draft content without opening a live subscription. */
export function StaticContentProvider({ sections, children }) {
  const map = useMemo(() => {
    const out = {};
    for (const [key, value] of Object.entries(sections || {})) {
      out[key] = { content: value && value.content ? value.content : value };
    }
    return out;
  }, [sections]);
  const value = useMemo(() => ({ sections: map, status: "preview" }), [map]);
  const logoUrl = map["global.brand"]?.content?.logo?.url;
  useFavicon(logoUrl);
  return <ContentContext.Provider value={value}>{children}</ContentContext.Provider>;
}

export function useContent() {
  return useContext(ContentContext);
}

export function useSection(key, fallback = null) {
  const context = useContext(ContentContext);
  const content = context?.sections?.[key]?.content;
  return content ?? fallback;
}
