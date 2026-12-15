import { useEffect, useRef, useState } from "react";

const DEVICES = [
  { id: "desktop", label: "Desktop", icon: "fa-desktop", width: 1280 },
  { id: "tablet", label: "Tablet", icon: "fa-tablet-screen-button", width: 820 },
  { id: "mobile", label: "Mobile", icon: "fa-mobile-screen-button", width: 390 },
];

/**
 * Renders the real public site inside an iframe and streams the admin draft into it.
 * The iframe loads /preview, which renders the shared public page components with
 * StaticContentProvider (no Realtime connection).
 */
export default function PreviewFrame({ content, previewPath, activeKey, className = "" }) {
  const [device, setDevice] = useState("desktop");
  const [ready, setReady] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [stage, setStage] = useState({ width: 720, height: 600 });
  const stageRef = useRef(null);
  const iframeRef = useRef(null);

  useEffect(() => {
    const node = stageRef.current;
    if (!node) return undefined;
    const measure = () => {
      const rect = node.getBoundingClientRect();
      setStage({ width: Math.max(240, rect.width), height: Math.max(240, rect.height) });
    };
    measure();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onMessage = (event) => {
      if (event.origin !== window.location.origin) return;
      if (event.source !== iframeRef.current?.contentWindow) return;
      if (event.data?.type === "mcf-preview-ready") setReady(true);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    if (!ready) return undefined;
    const timer = setTimeout(() => {
      const target = iframeRef.current?.contentWindow;
      if (!target) return;
      target.postMessage(
        {
          type: "mcf-preview-state",
          sections: content,
          path: previewPath,
          activeKey,
        },
        window.location.origin
      );
    }, 120);
    return () => clearTimeout(timer);
  }, [ready, content, previewPath, activeKey]);

  const current = DEVICES.find((item) => item.id === device) || DEVICES[0];
  const padding = 24;
  const availableWidth = Math.max(120, stage.width - padding);
  const availableHeight = Math.max(180, stage.height - padding);
  const scale = Math.min(1, Math.max(0.2, availableWidth / current.width));
  const outerWidth = Math.round(Math.min(availableWidth, current.width * scale));
  const frameHeight = Math.max(480, Math.round(availableHeight / scale));

  return (
    <div className={`flex min-h-0 flex-col ${className}`}>
      <div className="flex items-center justify-between gap-3 border-b border-admin-line bg-white px-3.5 py-2.5">
        <div className="flex items-center gap-1 rounded-full bg-admin-sand p-1">
          {DEVICES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setDevice(item.id)}
              aria-label={`${item.label} preview`}
              aria-pressed={device === item.id}
              title={`${item.label} preview`}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11.5px] font-semibold transition ${
                device === item.id
                  ? "bg-white text-admin-ink shadow-sm"
                  : "text-admin-muted hover:text-admin-ink"
              }`}
            >
              <i className={`fas ${item.icon}`} aria-hidden="true"></i>
              <span className="hidden sm:inline">{item.label}</span>
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden items-center gap-1.5 text-[11px] font-medium text-admin-muted md:inline-flex">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true"></span>
            Draft preview
          </span>
          <button
            type="button"
            onClick={() => {
              setReady(false);
              setReloadKey((value) => value + 1);
            }}
            className="flex h-8 w-8 items-center justify-center rounded-full text-admin-muted hover:bg-admin-sand hover:text-admin-ink transition"
            aria-label="Reload preview"
            title="Reload preview"
          >
            <i className="fas fa-rotate-right text-[12px]" aria-hidden="true"></i>
          </button>
        </div>
      </div>

      <div ref={stageRef} className="preview-stage relative min-h-0 flex-1 overflow-hidden bg-[#ece7e1] p-3">
        <div
          className="mx-auto overflow-hidden rounded-xl bg-white shadow-[0_18px_45px_rgba(35,26,31,0.16)] ring-1 ring-black/5"
          style={{ width: outerWidth, height: availableHeight }}
        >
          <iframe
            key={reloadKey}
            ref={iframeRef}
            src="/preview"
            title="Live website preview"
            className="block border-0 bg-white"
            style={{
              width: current.width,
              height: frameHeight,
              transform: `scale(${scale})`,
              transformOrigin: "top left",
            }}
          />
        </div>
        {!ready && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#ece7e1]/90 text-xs font-medium text-admin-muted">
            <i className="fas fa-circle-notch fa-spin mr-2 text-pink-brand" aria-hidden="true"></i>
            Loading live preview…
          </div>
        )}
      </div>
    </div>
  );
}
