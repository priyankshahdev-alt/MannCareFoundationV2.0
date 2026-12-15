import { useCallback, useEffect, useMemo, useState } from "react";
import { FieldRenderer } from "./Fields";
import PreviewFrame from "./PreviewFrame";
import { adminApi, deepClone, formatDateTime, formatRelativeTime } from "./api";
import { GROUP_MAP } from "../shared/sections";
import { errorMessage, validateSectionContent } from "../shared/validate";

function errorSummary(error) {
  if (Array.isArray(error?.details) && error.details.length) {
    const first = error.details.slice(0, 3).map((item) => (item.path ? `${item.path.split(".").join(" › ")}: ${item.message}` : item.message));
    return first.join(" · ");
  }
  return error?.message || "Something went wrong. Please try again.";
}

export default function SectionEditor({
  section,
  row,
  rows,
  onSaved,
  onRefreshSections,
  notify,
  setDirty,
}) {
  const group = GROUP_MAP[section.group];
  const [draft, setDraft] = useState(() => deepClone(row.content));
  const [baseVersion, setBaseVersion] = useState(row.version);
  const [saving, setSaving] = useState(false);
  const [uploadingCount, setUploadingCount] = useState(0);
  const [formError, setFormError] = useState("");
  const [conflict, setConflict] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [restoreTarget, setRestoreTarget] = useState(null);
  const [restoring, setRestoring] = useState(false);

  const rowJson = useMemo(() => JSON.stringify(row.content), [row.content]);
  const draftJson = useMemo(() => JSON.stringify(draft), [draft]);
  const dirty = draftJson !== rowJson;

  useEffect(() => {
    setDirty(dirty);
  }, [dirty, setDirty]);

  useEffect(() => () => setDirty(false), [setDirty]);

  useEffect(() => {
    if (!dirty) return undefined;
    const onBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    try {
      const result = await adminApi.revisions({ sectionKey: section.key, limit: 8 });
      setHistory(result.revisions || []);
    } catch {
      setHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  }, [section.key]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const previewBase = useMemo(() => {
    const map = {};
    for (const item of rows || []) map[item.section_key] = item.content;
    return map;
  }, [rows]);

  const previewContent = useMemo(
    () => ({ ...previewBase, [section.key]: draft }),
    [previewBase, section.key, draft]
  );

  function updateField(name, value) {
    setFormError("");
    setDraft((previous) => ({ ...previous, [name]: value }));
  }

  function handleUploading(delta) {
    setUploadingCount((count) => Math.max(0, count + delta));
  }

  function discard() {
    setDraft(deepClone(row.content));
    setBaseVersion(row.version);
    setFormError("");
    setConflict("");
    notify("Changes discarded.", "info");
  }

  async function loadLatest() {
    setFormError("");
    try {
      const latestRows = await onRefreshSections();
      const latest = latestRows.find((item) => item.section_key === section.key);
      if (!latest) {
        setFormError("This section no longer exists in the database.");
        return;
      }
      setDraft(deepClone(latest.content));
      setBaseVersion(latest.version);
      setConflict("");
      notify("Loaded the latest saved version.", "info");
    } catch (error) {
      setFormError(error.message || "Could not load the latest version.");
    }
  }

  async function save() {
    if (saving) return;
    setFormError("");
    setConflict("");

    const validation = validateSectionContent(section, draft);
    if (!validation.ok) {
      setFormError(errorMessage(validation.errors));
      return;
    }

    setSaving(true);
    try {
      const result = await adminApi.saveSection(section.key, validation.value, baseVersion);
      const saved = result.section;
      setDraft(deepClone(saved.content));
      setBaseVersion(saved.version);
      onSaved(saved);
      notify("Published live — open pages update instantly.");
      loadHistory();
    } catch (error) {
      if (error.status === 409) {
        setConflict(error.message);
      } else {
        setFormError(errorSummary(error));
      }
    } finally {
      setSaving(false);
    }
  }

  async function confirmRestore() {
    if (!restoreTarget || restoring) return;
    setRestoring(true);
    setFormError("");
    setConflict("");
    try {
      const result = await adminApi.restoreRevision(restoreTarget.id, baseVersion);
      const saved = result.section;
      setDraft(deepClone(saved.content));
      setBaseVersion(saved.version);
      onSaved(saved);
      setRestoreTarget(null);
      notify("Previous version restored and published live.");
      loadHistory();
    } catch (error) {
      setRestoreTarget(null);
      if (error.status === 409) setConflict(error.message);
      else setFormError(errorSummary(error));
    } finally {
      setRestoring(false);
    }
  }

  const saveLabel = saving ? "Publishing…" : "Save & publish";
  const sectionHistory = history.filter((item) => item.section_key === section.key);

  return (
    <>
      {/* Sticky action bar */}
      <div className="sticky top-0 z-30 border-b border-admin-line/80 bg-admin-bg/92 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-[1520px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.13em] text-admin-muted">
              <span>{group?.label || "Website"}</span>
              <i className="fas fa-chevron-right text-[8px]" aria-hidden="true"></i>
              <span className="truncate">{section.label}</span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
              <h1 className="font-display text-[22px] font-bold leading-tight text-admin-ink sm:text-[25px]">
                {section.label}
              </h1>
              {dirty ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-1 text-[10.5px] font-semibold text-amber-800">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true"></span>
                  Unsaved changes
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10.5px] font-semibold text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true"></span>
                  Published
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="inline-flex items-center gap-2 rounded-full border border-admin-line bg-white px-3.5 py-2.5 text-[12.5px] font-semibold text-admin-ink hover:border-pink-mid hover:text-pink-brand transition xl:hidden"
            >
              <i className="fas fa-eye text-[11px]" aria-hidden="true"></i>
              Preview
            </button>
            <button
              type="button"
              onClick={discard}
              disabled={!dirty || saving}
              className="hidden items-center gap-2 rounded-full border border-admin-line bg-white px-4 py-2.5 text-[12.5px] font-semibold text-admin-ink hover:border-admin-ink/30 disabled:cursor-not-allowed disabled:opacity-40 sm:inline-flex transition"
            >
              Discard
            </button>
            <button
              type="button"
              onClick={save}
              disabled={!dirty || saving || uploadingCount > 0}
              className="inline-flex items-center gap-2 rounded-full bg-pink-brand px-4 py-2.5 text-[12.5px] font-semibold text-white shadow-[0_8px_22px_rgba(233,30,140,0.28)] hover:bg-pink-mid disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none transition sm:px-5"
            >
              {saving ? (
                <i className="fas fa-circle-notch fa-spin text-[11px]" aria-hidden="true"></i>
              ) : uploadingCount > 0 ? (
                <i className="fas fa-circle-notch fa-spin text-[11px]" aria-hidden="true"></i>
              ) : (
                <i className="fas fa-bolt text-[11px]" aria-hidden="true"></i>
              )}
              {uploadingCount > 0 && !saving ? "Uploading…" : saveLabel}
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-[1520px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,500px)_minmax(0,1fr)] 2xl:grid-cols-[minmax(0,550px)_minmax(0,1fr)]">
          {/* Editing column */}
          <div className="min-w-0 space-y-5">
            <div className="rounded-[24px] border border-admin-line bg-admin-surface p-5 shadow-[0_6px_24px_rgba(35,26,31,0.04)] sm:p-6">
              <p className="mb-5 text-[13px] leading-relaxed text-admin-muted">{section.description}</p>

              {conflict && (
                <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 p-4" role="alert">
                  <p className="text-[12.5px] font-semibold text-amber-900">A newer version was saved elsewhere</p>
                  <p className="mt-1 text-[12px] leading-relaxed text-amber-800">{conflict}</p>
                  <button
                    type="button"
                    onClick={loadLatest}
                    className="mt-3 inline-flex items-center gap-2 rounded-full bg-amber-900 px-4 py-2 text-[11.5px] font-semibold text-white hover:bg-amber-950 transition"
                  >
                    <i className="fas fa-rotate-right text-[10px]" aria-hidden="true"></i>
                    Load latest version
                  </button>
                </div>
              )}

              {formError && (
                <div className="mb-5 flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[12.5px] font-medium text-red-700" role="alert">
                  <i className="fas fa-circle-exclamation mt-0.5" aria-hidden="true"></i>
                  <span>{formError}</span>
                </div>
              )}

              <div className="space-y-6">
                {section.fields.map((field) => (
                  <FieldRenderer
                    key={field.name}
                    field={field}
                    value={draft?.[field.name]}
                    onChange={(value) => updateField(field.name, value)}
                    onUploadingChange={handleUploading}
                  />
                ))}
              </div>

              <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-admin-line pt-5">
                <p className="text-[11.5px] leading-relaxed text-admin-muted">
                  Images upload straight to Cloudinary. Saving stores their links in Neon and publishes immediately.
                </p>
                <button
                  type="button"
                  onClick={save}
                  disabled={!dirty || saving || uploadingCount > 0}
                  className="inline-flex items-center gap-2 rounded-full bg-pink-brand px-5 py-2.5 text-[12.5px] font-semibold text-white shadow-[0_8px_22px_rgba(233,30,140,0.28)] hover:bg-pink-mid disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none transition"
                >
                  {saving ? (
                    <i className="fas fa-circle-notch fa-spin text-[11px]" aria-hidden="true"></i>
                  ) : (
                    <i className="fas fa-bolt text-[11px]" aria-hidden="true"></i>
                  )}
                  {saveLabel}
                </button>
              </div>
            </div>

            {/* Version history */}
            <div className="rounded-[24px] border border-admin-line bg-admin-surface p-5 shadow-[0_6px_24px_rgba(35,26,31,0.04)] sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-admin-ink">Version history</h2>
                  <p className="mt-1 text-[12px] leading-relaxed text-admin-muted">
                    Each save keeps the version it replaced. Restore any of them in one click.
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-admin-sand px-2.5 py-1 text-[11px] font-semibold text-admin-muted">
                  {row.version > 1 ? `v${row.version} live` : "v1 live"}
                </span>
              </div>

              <div className="mt-4">
                {historyLoading ? (
                  <div className="h-14 animate-pulse rounded-xl bg-admin-sand" aria-hidden="true" />
                ) : sectionHistory.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-admin-line bg-admin-bg/40 px-4 py-4 text-[12px] text-admin-muted">
                    No previous versions yet. Your first publish will keep the current version here.
                  </p>
                ) : (
                  <ul className="divide-y divide-admin-line/80">
                    {sectionHistory.map((revision) => (
                      <li key={revision.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                        <div className="min-w-0">
                          <p className="text-[12.5px] font-semibold text-admin-ink">
                            Version {revision.version}
                            <span className="ml-2 font-normal text-admin-muted">saved by {revision.replaced_by || "admin"}</span>
                          </p>
                          <p className="mt-0.5 text-[11.5px] text-admin-muted" title={formatDateTime(revision.replaced_at)}>
                            {formatRelativeTime(revision.replaced_at)} · {formatDateTime(revision.replaced_at)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setRestoreTarget(revision)}
                          disabled={saving || restoring}
                          className="shrink-0 rounded-full border border-admin-line bg-white px-3 py-1.5 text-[11.5px] font-semibold text-admin-ink hover:border-pink-mid hover:text-pink-brand disabled:opacity-40 transition"
                        >
                          Restore
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>

          {/* Preview column */}
          <div className="hidden xl:sticky xl:top-[92px] xl:block">
            <div className="h-[calc(100vh-112px)] min-h-[460px] overflow-hidden rounded-[24px] border border-admin-line bg-white shadow-[0_16px_44px_rgba(35,26,31,0.10)]">
              <PreviewFrame
                content={previewContent}
                previewPath={section.previewPath}
                activeKey={section.key}
                className="h-full"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Mobile / tablet preview modal */}
      {previewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-admin-ink/60 p-3 sm:p-5 xl:hidden" role="dialog" aria-modal="true" aria-label="Live preview">
          <div className="flex h-[calc(100vh-1.5rem)] w-full max-w-[1000px] flex-col overflow-hidden rounded-[24px] bg-white shadow-2xl sm:h-[calc(100vh-2.5rem)]">
            <div className="flex items-center justify-between gap-3 border-b border-admin-line px-4 py-3">
              <div>
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-admin-muted">Live preview</p>
                <p className="font-display text-lg font-bold leading-tight text-admin-ink">{section.label}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-admin-sand text-admin-ink hover:bg-pink-light hover:text-pink-brand transition"
                aria-label="Close preview"
              >
                <i className="fas fa-xmark" aria-hidden="true"></i>
              </button>
            </div>
            <PreviewFrame
              content={previewContent}
              previewPath={section.previewPath}
              activeKey={section.key}
              className="min-h-0 flex-1"
            />
          </div>
        </div>
      )}

      {/* Restore confirmation */}
      {restoreTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-admin-ink/55 p-4" role="dialog" aria-modal="true" aria-label="Restore previous version">
          <div className="w-full max-w-sm rounded-[22px] bg-white p-6 shadow-2xl">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-pink-light text-pink-brand">
              <i className="fas fa-clock-rotate-left" aria-hidden="true"></i>
            </span>
            <h3 className="mt-4 font-display text-xl font-bold text-admin-ink">Restore version {restoreTarget.version}?</h3>
            <p className="mt-2 text-[13px] leading-relaxed text-admin-muted">
              The content from this version will replace what is live now and publish immediately. The current version is kept in history.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRestoreTarget(null)}
                disabled={restoring}
                className="rounded-full border border-admin-line bg-white px-4 py-2.5 text-[12.5px] font-semibold text-admin-ink hover:border-admin-ink/30 disabled:opacity-50 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmRestore}
                disabled={restoring}
                className="inline-flex items-center gap-2 rounded-full bg-pink-brand px-4 py-2.5 text-[12.5px] font-semibold text-white hover:bg-pink-mid disabled:opacity-60 transition"
              >
                {restoring && <i className="fas fa-circle-notch fa-spin text-[11px]" aria-hidden="true"></i>}
                Restore &amp; publish
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
