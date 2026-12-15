import { GROUPS, SECTIONS, SECTION_MAP, countImages, sectionsByGroup } from "../shared/sections";
import { formatDateTime, formatRelativeTime } from "./api";

function StatCard({ icon, tint, label, value, hint }) {
  return (
    <div className="rounded-[22px] border border-admin-line bg-admin-surface p-5 shadow-[0_6px_24px_rgba(35,26,31,0.04)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-admin-muted">{label}</p>
          <p className="mt-2 font-display text-[30px] font-bold leading-none text-admin-ink">{value}</p>
        </div>
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${tint}`}>
          <i className={`fas ${icon} text-[15px]`} aria-hidden="true"></i>
        </span>
      </div>
      {hint && <p className="mt-3 text-[12px] leading-relaxed text-admin-muted">{hint}</p>}
    </div>
  );
}

export default function Dashboard({ sections, revisions, loading, go }) {
  const rows = Array.isArray(sections) ? sections : [];
  const recent = Array.isArray(revisions) ? revisions : [];
  const knownRows = rows.filter((row) => SECTION_MAP[row.section_key]);
  const totalImages = knownRows.reduce(
    (sum, row) => sum + countImages(SECTION_MAP[row.section_key], row.content),
    0
  );
  const latest = knownRows.reduce((current, row) => {
    if (!current) return row;
    return new Date(row.updated_at).getTime() > new Date(current.updated_at).getTime() ? row : current;
  }, null);
  const groups = sectionsByGroup();

  return (
    <div className="mx-auto w-full max-w-[1180px] px-4 py-6 sm:px-6 lg:px-8 lg:py-9">
      <header className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-pink-brand">Dashboard</span>
          <h1 className="mt-2 font-display text-[30px] font-bold leading-tight text-admin-ink sm:text-[36px]">
            Content overview
          </h1>
          <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-admin-muted">
            Every photo shown on the public website is stored in Cloudinary and linked from Neon.
            Pick a section, change its photos and publish — open pages update live.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => go("/admin/content/home.hero")}
            className="inline-flex items-center gap-2 rounded-full bg-admin-ink px-4 py-2.5 text-[12.5px] font-semibold text-white shadow-[0_8px_20px_rgba(35,26,31,0.18)] hover:bg-[#33252d] transition"
          >
            <i className="fas fa-pen-to-square text-[12px]" aria-hidden="true"></i>
            Edit homepage
          </button>
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-admin-line bg-white px-4 py-2.5 text-[12.5px] font-semibold text-admin-ink hover:border-pink-mid hover:text-pink-brand transition"
          >
            <i className="fas fa-arrow-up-right-from-square text-[11px]" aria-hidden="true"></i>
            View website
          </a>
        </div>
      </header>

      <div className="mt-7 grid gap-4 sm:grid-cols-3">
        <StatCard
          icon="fa-layer-group"
          tint="bg-[#f7e7ef] text-pink-brand"
          label="Published sections"
          value={loading ? "—" : `${knownRows.length}/${SECTIONS.length}`}
          hint={`${GROUPS.length} page groups managed from this panel`}
        />
        <StatCard
          icon="fa-cloud"
          tint="bg-[#e9f0ec] text-[#3f6a55]"
          label="Cloudinary images"
          value={loading ? "—" : totalImages}
          hint="Live links stored in the Neon database"
        />
        <StatCard
          icon="fa-clock-rotate-left"
          tint="bg-[#f0ebe4] text-[#8a5a2b]"
          label="Last published"
          value={loading || !latest ? "—" : formatRelativeTime(latest.updated_at)}
          hint={
            latest
              ? `${SECTION_MAP[latest.section_key]?.label || latest.section_key} · ${formatDateTime(latest.updated_at)}`
              : "Changes will appear here after your first save"
          }
        />
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <section className="rounded-[24px] border border-admin-line bg-admin-surface p-5 shadow-[0_6px_24px_rgba(35,26,31,0.04)] sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-admin-ink">Recent changes</h2>
              <p className="mt-1 text-[12.5px] text-admin-muted">Every save keeps the previous version so you can restore it.</p>
            </div>
            <button
              type="button"
              onClick={() => go("/admin/activity")}
              className="hidden shrink-0 items-center gap-1.5 text-[12px] font-semibold text-admin-ink hover:text-pink-brand sm:inline-flex transition"
            >
              View all <i className="fas fa-arrow-right text-[10px]" aria-hidden="true"></i>
            </button>
          </div>

          <div className="mt-4">
            {loading ? (
              <div className="space-y-3" aria-hidden="true">
                {[0, 1, 2].map((index) => (
                  <div key={index} className="h-14 animate-pulse rounded-2xl bg-admin-sand" />
                ))}
              </div>
            ) : recent.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-admin-line bg-admin-bg/40 px-5 py-9 text-center">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-pink-brand shadow-sm">
                  <i className="fas fa-clock-rotate-left" aria-hidden="true"></i>
                </span>
                <p className="mt-3 text-sm font-semibold text-admin-ink">No published changes yet</p>
                <p className="mt-1 max-w-xs text-[12px] leading-relaxed text-admin-muted">
                  Replace an image and press “Save &amp; publish”. It will show up here with a restore option.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-admin-line/80">
                {recent.slice(0, 6).map((revision) => {
                  const meta = SECTION_MAP[revision.section_key];
                  const group = GROUPS.find((item) => item.id === meta?.group);
                  return (
                    <li key={revision.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-admin-sand text-admin-ink">
                        <i className={`fas ${group?.icon || "fa-image"} text-[12px]`} aria-hidden="true"></i>
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-semibold text-admin-ink">
                          {meta?.label || revision.section_key}
                        </p>
                        <p className="mt-0.5 truncate text-[11.5px] text-admin-muted">
                          {group?.label || "Website"} · saved by {revision.replaced_by || "admin"} · {formatRelativeTime(revision.replaced_at)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => go(`/admin/content/${revision.section_key}`)}
                        className="shrink-0 rounded-full border border-admin-line bg-white px-3 py-1.5 text-[11.5px] font-semibold text-admin-ink hover:border-pink-mid hover:text-pink-brand transition"
                      >
                        Open
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        <section className="rounded-[24px] border border-admin-line bg-admin-surface p-5 shadow-[0_6px_24px_rgba(35,26,31,0.04)] sm:p-6">
          <div>
            <h2 className="font-display text-xl font-bold text-admin-ink">Pages</h2>
            <p className="mt-1 text-[12.5px] text-admin-muted">Choose a page group to jump straight into its sections.</p>
          </div>
          <div className="mt-4 grid gap-2.5">
            {groups.map((group) => {
              const filled = group.sections.filter((section) => knownRows.some((row) => row.section_key === section.key)).length;
              return (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => go(`/admin/content/${group.sections[0].key}`)}
                  className="group flex items-center gap-3 rounded-2xl border border-transparent bg-admin-bg/55 px-3.5 py-3 text-left hover:border-admin-line hover:bg-white transition"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-pink-brand shadow-sm">
                    <i className={`fas ${group.icon} text-[13px]`} aria-hidden="true"></i>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-semibold text-admin-ink">{group.label}</span>
                    <span className="mt-0.5 block truncate text-[11.5px] text-admin-muted">
                      {filled}/{group.sections.length} sections · {group.sections.length} editable {group.sections.length === 1 ? "area" : "areas"}
                    </span>
                  </span>
                  <i
                    className="fas fa-chevron-right text-[10px] text-admin-muted transition-transform group-hover:translate-x-0.5 group-hover:text-pink-brand"
                    aria-hidden="true"
                  ></i>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      <section className="mt-6 rounded-[24px] border border-admin-line bg-[#fbf8f4] p-5 sm:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-admin-ink">Publishing is three simple steps</h2>
            <p className="mt-1 text-[12.5px] text-admin-muted">No technical work needed — the preview shows exactly how the website will look.</p>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-3">
            {[
              ["fa-hand-pointer", "1. Pick a section"],
              ["fa-arrow-up-from-bracket", "2. Replace or add a photo"],
              ["fa-bolt", "3. Save & publish live"],
            ].map(([icon, label]) => (
              <div key={label} className="flex items-center gap-2 rounded-xl bg-white px-3 py-2.5 text-[12px] font-semibold text-admin-ink shadow-sm">
                <i className={`fas ${icon} text-[11px] text-pink-brand`} aria-hidden="true"></i>
                {label}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
