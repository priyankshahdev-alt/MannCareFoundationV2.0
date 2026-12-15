import { GROUP_MAP, SECTION_MAP } from "../shared/sections";
import { formatDateTime, formatRelativeTime } from "./api";

export default function Activity({ revisions, loading, go }) {
  const items = Array.isArray(revisions) ? revisions : [];
  return (
    <div className="mx-auto w-full max-w-[980px] px-4 py-6 sm:px-6 lg:px-8 lg:py-9">
      <header>
        <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-pink-brand">Activity</span>
        <h1 className="mt-2 font-display text-[30px] font-bold leading-tight text-admin-ink sm:text-[36px]">
          Published changes
        </h1>
        <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-admin-muted">
          A log of every saved change. Each entry keeps the previous content of a section so you can
          open it and restore it from the editor.
        </p>
      </header>

      <section className="mt-7 overflow-hidden rounded-[24px] border border-admin-line bg-admin-surface shadow-[0_6px_24px_rgba(35,26,31,0.04)]">
        {loading ? (
          <div className="space-y-3 p-5" aria-hidden="true">
            {[0, 1, 2, 3].map((index) => (
              <div key={index} className="h-16 animate-pulse rounded-2xl bg-admin-sand" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-admin-sand text-pink-brand">
              <i className="fas fa-clock-rotate-left" aria-hidden="true"></i>
            </span>
            <h2 className="mt-4 font-display text-xl font-bold text-admin-ink">No published changes yet</h2>
            <p className="mt-1 max-w-sm text-[13px] leading-relaxed text-admin-muted">
              Replace an image or update a caption, then press Save &amp; publish. Every change will be
              recorded here.
            </p>
            <button
              type="button"
              onClick={() => go("/admin/content/home.hero")}
              className="mt-5 rounded-full bg-admin-ink px-5 py-2.5 text-[12.5px] font-semibold text-white hover:bg-[#33252d] transition"
            >
              Edit homepage
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-admin-line/80">
            {items.map((revision) => {
              const meta = SECTION_MAP[revision.section_key];
              const group = GROUP_MAP[meta?.group];
              return (
                <li key={revision.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:px-6">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-admin-sand text-admin-ink">
                    <i className={`fas ${group?.icon || "fa-image"} text-[13px]`} aria-hidden="true"></i>
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13.5px] font-semibold text-admin-ink">
                      {meta?.label || revision.section_key}
                      <span className="ml-2 rounded-full bg-admin-sand px-2 py-0.5 text-[10.5px] font-semibold text-admin-muted">
                        kept v{revision.version}
                      </span>
                    </p>
                    <p className="mt-1 text-[12px] text-admin-muted">
                      {group?.label || "Website"} · saved by {revision.replaced_by || "admin"} ·{" "}
                      <span title={formatDateTime(revision.replaced_at)}>{formatRelativeTime(revision.replaced_at)}</span>
                      <span className="hidden sm:inline"> · {formatDateTime(revision.replaced_at)}</span>
                    </p>
                  </div>
                  {meta ? (
                    <button
                      type="button"
                      onClick={() => go(`/admin/content/${revision.section_key}`)}
                      className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-admin-line bg-white px-4 py-2 text-[12px] font-semibold text-admin-ink hover:border-pink-mid hover:text-pink-brand transition"
                    >
                      Open &amp; restore
                      <i className="fas fa-arrow-right text-[10px]" aria-hidden="true"></i>
                    </button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
