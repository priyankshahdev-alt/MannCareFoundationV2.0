import { useState, useEffect } from "react";
import Reveal from "../components/Reveal";
import CloudImage from "../components/CloudImage";
import { useSection } from "../content/ContentProvider";

export default function Media() {
  const gallery = useSection("media.gallery");
  const gallerySections = Array.isArray(gallery?.sections) ? gallery.sections : [];
  const [lightbox, setLightbox] = useState(null);

  // Lightbox open ho to background scroll lock + Esc se close
  useEffect(() => {
    document.body.style.overflow = lightbox ? "hidden" : "";
    const onKey = (e) => e.key === "Escape" && setLightbox(null);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [lightbox]);

  const renderGallery = (images, title, layout) => {
    if (layout === "two-by-two") {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 lg:gap-6">
          {images.map((item, index) => (
            <Reveal key={item.id || index} delay={index * 60} className="lg:col-span-2">
              <figure className="group relative overflow-hidden rounded-2xl shadow-pink-sm cursor-pointer h-full" onClick={() => setLightbox(item.image)}>
                <CloudImage asset={item.image} alt={item.alt || item.image?.alt || `${title} ${index + 1}`} sizes="(min-width: 1024px) 50vw, 100vw" className="w-full aspect-[4/3] object-cover group-hover:scale-105 transition-transform duration-500" />
                <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-pink-brand/80 to-transparent text-white text-sm font-medium px-4 py-3 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">{title}</figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-3 md:gap-4 lg:gap-6">
        {images.slice(0, 3).map((item, index) => (
          <Reveal key={item.id || index} delay={index * 60} className="lg:col-span-2">
            <figure className="group relative overflow-hidden rounded-2xl shadow-pink-sm cursor-pointer h-full" onClick={() => setLightbox(item.image)}>
              <CloudImage asset={item.image} alt={item.alt || item.image?.alt || `${title} ${index + 1}`} sizes="(min-width: 1024px) 33vw, 100vw" className="w-full aspect-[4/3] object-cover group-hover:scale-105 transition-transform duration-500" />
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-pink-brand/80 to-transparent text-white text-sm font-medium px-4 py-3 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">{title}</figcaption>
            </figure>
          </Reveal>
        ))}

        {images.slice(3, 5).map((item, index) => (
          <Reveal key={item.id || index + 3} delay={(index + 3) * 60} className={index === 0 ? "lg:col-start-2 lg:col-span-2" : "lg:col-span-2"}>
            <figure className="group relative overflow-hidden rounded-2xl shadow-pink-sm cursor-pointer h-full" onClick={() => setLightbox(item.image)}>
              <CloudImage asset={item.image} alt={item.alt || item.image?.alt || `${title} ${index + 4}`} sizes="(min-width: 1024px) 33vw, 100vw" className="w-full aspect-[4/3] object-cover group-hover:scale-105 transition-transform duration-500" />
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-pink-brand/80 to-transparent text-white text-sm font-medium px-4 py-3 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">{title}</figcaption>
            </figure>
          </Reveal>
        ))}
      </div>
    );
  };

  return (
    <>
      <main className="py-10 md:py-16 px-4 sm:px-6 lg:px-8" data-section-key="media.gallery">
        <div className="max-w-[1100px] mx-auto space-y-12 md:space-y-20">
          {gallerySections.map((sec) => (
            <section key={sec.id || sec.title}>
              <div className="text-center mb-7 md:mb-10">
                <span className="inline-block max-w-full whitespace-normal text-[11px] md:text-xs font-semibold tracking-[0.16em] md:tracking-widest uppercase text-pink-brand bg-pink-light rounded-full px-3 md:px-4 py-1 md:py-1.5 mb-3 md:mb-4">
                  {sec.tag}
                </span>
                <h2 className="font-display text-[26px] leading-tight md:text-4xl font-bold mb-3">{sec.title}</h2>
                <p className="text-[15px] md:text-base text-ink-soft max-w-xl mx-auto">{sec.desc}</p>
                <div className="h-1 w-16 bg-pink-brand rounded-full mx-auto mt-5"></div>
              </div>

              {renderGallery(sec.images, sec.title, sec.layout)}
            </section>
          ))}
        </div>
      </main>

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
