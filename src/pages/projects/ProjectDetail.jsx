import { useState, useEffect } from "react";
import { useParams, Link, Navigate } from "react-router-dom";
import { projects } from "../../data/projects";
import PageHero from "../../components/PageHero";
import Reveal from "../../components/Reveal";
import CloudImage from "../../components/CloudImage";
import { useSection } from "../../content/ContentProvider";

// ============ EK COMPONENT, SAB 6 PROJECT PAGES ============
// URL: /projects/poshan, /projects/gyaan, etc.
// Naya project add karna ho to sirf data/projects.js me add karo.

function Head({ tag, title }) {
  return (
    <div className="text-center mb-7 md:mb-12">
      <span className="inline-block text-[11px] md:text-xs font-semibold tracking-[0.16em] md:tracking-widest uppercase text-pink-brand bg-pink-light rounded-full px-3 md:px-4 py-1 md:py-1.5 mb-3 md:mb-4">
        {tag}
      </span>
      <h2 className="font-display text-[26px] leading-tight md:text-4xl font-bold">{title}</h2>
    </div>
  );
}

export default function ProjectDetail() {
  const { slug } = useParams();
  const normalizedSlug = slug?.toLowerCase();
  const p = projects.find((x) => x.slug === normalizedSlug);
  const live = useSection(`projects.${normalizedSlug || "unknown"}`);
  const gallery = Array.isArray(live?.gallery) ? live.gallery : [];
  const sectionKey = p ? `projects.${p.slug}` : undefined;
  const [lightbox, setLightbox] = useState(null);

  useEffect(() => {
    document.body.style.overflow = lightbox ? "hidden" : "";
    const onKey = (e) => e.key === "Escape" && setLightbox(null);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [lightbox]);

  if (!p) return <Navigate to="/" replace />;

  return (
    <>
      <PageHero
        desktop={live?.desktop}
        mobile={live?.mobile}
        alt={p.name}
        className="md:h-[85vh]"
        sectionKey={gallery.length ? undefined : sectionKey}
      />

      {/* HERO */}
      <section className="py-10 md:py-16 px-4 sm:px-5 text-center">
        <div className="max-w-[900px] mx-auto">
          <span className="inline-block text-[11px] md:text-xs font-semibold tracking-[0.16em] md:tracking-widest uppercase text-pink-brand bg-pink-light rounded-full px-3 md:px-4 py-1 md:py-1.5 mb-4 md:mb-5">
            {p.badge}
          </span>
          <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-bold mb-4">{p.name}</h1>
          <p className="text-base md:text-lg text-ink-soft mb-8 md:mb-10">{p.subtitle}</p>

          <Reveal>
            <div className="bg-white rounded-[24px] md:rounded-[28px] border border-border-pink shadow-pink-lg p-6 md:p-12 text-center">
              <h2 className="font-display text-2xl md:text-3xl font-bold mb-4">{p.card.title}</h2>
              <p className="text-ink-soft mb-6 md:mb-8">{p.card.text}</p>
              <a
                href="#pp-impact"
                className="inline-flex items-center justify-center gap-2 bg-pink-brand text-white px-7 py-3 rounded-full font-semibold shadow-pink-md hover:bg-pink-mid transition"
              >
                Explore Impact
              </a>
            </div>
          </Reveal>
        </div>
      </section>

      {/* GALLERY */}
      {gallery.length > 0 && (
        <section className="py-10 md:py-16 px-4 sm:px-5 bg-pink-pale/60" id="project-gallery" data-section-key={sectionKey}>
          <div className="max-w-[1100px] mx-auto">
            <div className="text-center mb-7 md:mb-10">
              <span className="inline-block text-[11px] md:text-xs font-semibold tracking-[0.16em] md:tracking-widest uppercase text-pink-brand bg-pink-light rounded-full px-3 md:px-4 py-1 md:py-1.5 mb-3 md:mb-4">
                Gallery
              </span>
              <h2 className="font-display text-[26px] leading-tight md:text-4xl font-bold">Glimpses From The Field</h2>
              <div className="h-1 w-16 bg-pink-brand rounded-full mx-auto mt-5"></div>
            </div>
            <div className={`grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-5 ${p.galleryCols === 2 ? "" : "md:grid-cols-3"}`}>
              {gallery.map((item, i) => (
                <Reveal key={item.id || i} delay={i * 60}>
                  <figure
                    className="group relative overflow-hidden rounded-2xl shadow-pink-sm cursor-pointer"
                    onClick={() => setLightbox(item.image)}
                  >
                    <CloudImage
                      asset={item.image}
                      alt={item.alt || item.image?.alt || `${p.name} gallery ${i + 1}`}
                      sizes="(min-width: 768px) 33vw, 100vw"
                      className="aspect-[4/3] h-auto w-full object-cover group-hover:scale-105 transition-transform duration-500 md:aspect-auto md:h-80"
                    />
                    <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-pink-brand/80 to-transparent text-white text-sm font-medium px-4 py-3 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                      View
                    </figcaption>
                  </figure>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ABOUT */}
      <section className="py-10 md:py-16 px-4 sm:px-5 bg-pink-pale/60">
        <div className="max-w-[1000px] mx-auto">
          <Head tag="About The Initiative" title={p.aboutHeading} />
          <div className="grid md:grid-cols-2 gap-5 md:gap-7">
            <Reveal>
              <div className="bg-white rounded-[24px] border border-border-pink p-6 md:p-8 shadow-pink-sm h-full hover:scale-[1.02] hover:shadow-pink-lg transition-all duration-500 relative overflow-hidden group">
                <div className="absolute inset-0 bg-gradient-to-t from-pink-pale/0 to-pink-pale/0 group-hover:from-pink-pale/40 transition-all duration-500"></div>
                <div className="relative z-10">
                  <div className="mb-3 flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-pink-pale text-xl transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6">🎯</span>
                    <h3 className="font-display text-lg font-bold text-pink-brand md:text-xl">Our Mission</h3>
                  </div>
                  <p className="text-ink-soft text-[15px] md:text-base text-left">{p.mission}</p>
                </div>
              </div>
            </Reveal>
            <Reveal delay={100}>
              <div className="bg-white rounded-[24px] border border-border-pink p-6 md:p-8 shadow-pink-sm h-full hover:scale-[1.02] hover:shadow-pink-lg transition-all duration-500 relative overflow-hidden group">
                <div className="absolute inset-0 bg-gradient-to-t from-pink-pale/0 to-pink-pale/0 group-hover:from-pink-pale/40 transition-all duration-500"></div>
                <div className="relative z-10">
                  <div className="mb-3 flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-pink-pale text-xl transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6">💡</span>
                    <h3 className="font-display text-lg font-bold text-pink-brand md:text-xl">Why It Matters</h3>
                  </div>
                  <p className="text-ink-soft text-[15px] md:text-base text-left">{p.whyItMatters}</p>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* SERVICES */}
      <section className="py-10 md:py-16 px-4 sm:px-5">
        <div className="max-w-[1100px] mx-auto">
          <Head tag={p.servicesTag} title={p.servicesHeading} />
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            {p.services.map((s, i) => (
              <Reveal key={s.title} delay={i * 80}>
                <div className="bg-white rounded-[24px] border border-border-pink p-5 md:p-7 text-center shadow-pink-sm hover:shadow-pink-lg hover:-translate-y-2 transition-all h-full">
                  <span className="text-4xl block mb-4">{s.icon}</span>
                  <h3 className="font-display font-bold mb-2">{s.title}</h3>
                  <p className="text-sm text-ink-soft">{s.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* BENEFICIARIES */}
      <section className="py-10 md:py-16 px-4 sm:px-5 bg-pink-pale/60">
        <div className="max-w-[1000px] mx-auto">
          <Head tag={p.beneficiariesTag} title={p.beneficiariesHeading} />
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-5">
            {p.beneficiaries.map((b) => (
              <div
                key={b}
                className="bg-white rounded-2xl border border-border-pink px-5 py-4 md:px-6 md:py-5 font-medium shadow-pink-sm text-center"
              >
                {b}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* IMPACT */}
      <section className="py-10 md:py-16 px-4 sm:px-5" id="pp-impact">
        <div className="max-w-[1100px] mx-auto">
          <Head tag="Impact Vision" title={p.impactHeading} />
          <div className="grid md:grid-cols-3 gap-4 md:gap-6">
            {p.impact.map((im, i) => (
              <Reveal key={im.title} delay={i * 80}>
                <div className="bg-white rounded-[24px] border border-border-pink p-6 md:p-8 shadow-pink-sm h-full">
                  <h3 className="font-display text-lg font-bold mb-3 text-pink-brand">{im.title}</h3>
                  <p className="text-sm text-ink-soft">{im.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-8 md:py-5 px-4 sm:px-5 bg-gradient-to-br from-pink-brand to-pink-mid text-white">
        <div className="max-w-[1200px] mx-auto flex flex-col md:flex-row items-center justify-between gap-5 md:gap-4">
          <div className="text-center md:text-left">
            <h2 className="font-display text-2xl md:text-4xl font-bold mb-2">{p.cta.title}</h2>
            <p className="text-white/90 max-w-[600px] mx-auto md:mx-0">{p.cta.text}</p>
          </div>
          <Link
            to="/get-involved/donate-online"
            className="inline-flex w-full md:w-auto items-center justify-center gap-2 bg-white text-pink-brand px-8 py-4 rounded-full font-bold shadow-lg hover:-translate-y-0.5 transition shrink-0"
          >
            <i className="fas fa-heart"></i> {p.cta.btn}
          </Link>
        </div>
      </section>

      {/* Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-[2000] bg-black/85 flex items-center justify-center p-4 sm:p-5"
          onClick={() => setLightbox(null)}
        >
          <button
            className="absolute top-[max(0.75rem,env(safe-area-inset-top))] right-3 h-11 w-11 flex items-center justify-center rounded-full bg-black/30 text-white text-3xl md:text-4xl hover:text-pink-brand"
            onClick={() => setLightbox(null)}
            aria-label="Close"
          >
            &times;
          </button>
          <CloudImage
            asset={lightbox}
            alt={lightbox?.alt || "Preview"}
            sizes="90vw"
            className="max-h-[85vh] max-w-full rounded-xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  );
}
