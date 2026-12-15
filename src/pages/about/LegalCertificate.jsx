import PageHero from "../../components/PageHero";
import { useSection } from "../../content/ContentProvider";

const certs = [
  { icon: "📄", title: "PAN Certificate", href: "/pdf/pan-card.pdf" },
  { icon: "🤝", title: "NGO Registration", href: "/pdf/ngo-registration.pdf" },
  { icon: "📄", title: "MANN Care 80G", href: "/pdf/Mann Care 80G.pdf" },
  { icon: "📄", title: "MANN CRC Manesar", href: "/pdf/Mann CRC Manesar Anjana Vyas and Archana Parmar.pdf" },
];

export default function LegalCertificate() {
  const hero = useSection("about.legal");
  return (
    <>
      <PageHero desktop={hero?.desktop} mobile={hero?.mobile} alt="Legal Certificates" className="md:h-[85vh]" sectionKey="about.legal" />

      <section className="py-10 md:py-16 px-4 sm:px-5">
        <div className="max-w-[900px] mx-auto text-center">
          <span className="inline-block text-[11px] md:text-xs font-semibold tracking-[0.16em] md:tracking-widest uppercase text-pink-brand bg-pink-light rounded-full px-3 md:px-4 py-1 md:py-1.5 mb-4 md:mb-5">
            Legal &amp; Compliance Documents
          </span>
          <h1 className="font-display text-3xl md:text-5xl font-bold mb-4">Our Certificates</h1>
          <p className="text-base md:text-base text-ink-soft max-w-xl mx-auto mb-8 md:mb-12">
            Transparency, compliance, and accountability are at the core of MANN Care Foundation.
            Explore our registration and certification documents.
          </p>

          <div className="grid sm:grid-cols-2 gap-4 md:gap-7 max-w-xl mx-auto">
            {certs.map((c) => (
              <a
                key={c.title}
                href={c.href}
                target="_blank"
                rel="noreferrer"
                className="bg-white rounded-[24px] border border-border-pink p-6 md:p-8 shadow-pink-sm hover:shadow-pink-lg hover:-translate-y-2 transition-all"
              >
                <span className="text-4xl block mb-4">{c.icon}</span>
                <h3 className="font-display font-bold mb-2">{c.title}</h3>
                <span className="text-sm font-semibold text-pink-brand">View Document →</span>
              </a>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
