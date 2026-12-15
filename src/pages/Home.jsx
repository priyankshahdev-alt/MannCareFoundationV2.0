import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { homeProjects } from "../data/projects";
import DonateSection from "../components/DonateSection";
import Reveal from "../components/Reveal";
import CloudImage from "../components/CloudImage";
import { useSection } from "../content/ContentProvider";
import { cloudinarySrcSet } from "../utils/cloudinary";

// ---------- HERO SLIDER (slides come live from Neon via the home.hero section) ----------
function HeroSlider() {
  const hero = useSection("home.hero");
  const slides = Array.isArray(hero?.slides) ? hero.slides : [];
  const count = slides.length;
  const [activeState, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const active = count ? activeState % count : 0;

  useEffect(() => {
    if (!count) return undefined;
    if (paused) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const t = setInterval(() => setActive((a) => (a + 1) % count), 4500);
    return () => clearInterval(t);
  }, [paused, count]);

  if (!count) return null;

  return (
    <section
      className="relative w-full overflow-hidden"
      data-section-key="home.hero"
      onPointerEnter={(e) => e.pointerType === "mouse" && setPaused(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setPaused(false)}
      aria-live="polite"
      role="region"
      aria-label="Hero slider"
    >
      {/* Slides: every image keeps its own 9:16 / 16:9 ratio, so nothing is cropped */}
      <div className="relative w-full aspect-[9/16] md:aspect-video md:max-h-[90vh] max-md:max-h-[calc(100svh-76px)]">
        {slides.map((s, i) => (
          <picture
            key={s.id || i}
            aria-hidden={i !== active}
            className={`absolute inset-0 block w-full transition-[opacity,transform] duration-700 ease-out motion-reduce:transition-none ${
              i === active
                ? "z-[2] opacity-100 translate-x-0"
                : "z-[1] opacity-0 translate-x-[4%] pointer-events-none"
            }`}
          >
            {s.mobile?.url && (
              <source media="(max-width: 767px)" srcSet={cloudinarySrcSet(s.mobile) || s.mobile.url} sizes="100vw" />
            )}
            <CloudImage
              asset={s.desktop || s.mobile}
              alt={s.heading || ""}
              loading={i === 0 ? "eager" : "lazy"}
              sizes="100vw"
              className="h-full w-full object-cover"
            />
          </picture>
        ))}
      </div>

      {/* Dots */}
      <div className="absolute bottom-4 sm:bottom-5 left-1/2 -translate-x-1/2 flex gap-3 sm:gap-2 z-10">
        {slides.map((s, i) => (
          <button
            key={s.id || i}
            aria-label={`Slide ${i + 1}`}
            aria-current={i === active}
            onClick={() => setActive(i)}
            className={`relative h-2.5 rounded-full transition-all before:absolute before:-inset-x-1.5 before:-inset-y-4 before:content-[''] ${
              i === active ? "w-7 bg-pink-brand" : "w-2.5 bg-white/70"
            }`}
          />
        ))}
      </div>
    </section>
  );
}

// ---------- Section heading helper ----------
function SectionHead({ tag, children, sub }) {
  return (
    <div className="text-center mb-8 md:mb-12">
      {tag && (
        <span className="inline-block max-w-full whitespace-normal text-[11px] leading-snug font-semibold tracking-[0.16em] uppercase text-pink-brand bg-pink-light rounded-full px-3 py-1 mb-3 md:text-xs md:tracking-widest md:px-4 md:py-1.5 md:mb-4">
          {tag}
        </span>
      )}
      <h2 className="font-display text-[26px] leading-tight md:text-4xl font-bold">{children}</h2>
      {sub && <p className="text-[15px] md:text-base text-ink-soft mt-3 max-w-xl mx-auto">{sub}</p>}
    </div>
  );
}

const causes = [
  ["fa-book", "Education"],
  ["fa-apple-alt", "Nutrition"],
  ["fa-user", "Women Empowerment"],
  ["fa-ambulance", "Health Care"],
  ["fa-home", "Disaster Management"],
];

export default function Home() {
  const intro = useSection("home.intro");
  const about = useSection("home.about");
  const activitiesContent = useSection("home.activities");
  const partnerContent = useSection("home.partners");
  const activityItems = Array.isArray(activitiesContent?.items) ? activitiesContent.items : [];
  const partnerItems = Array.isArray(partnerContent?.items) ? partnerContent.items : [];

  return (
    <>
      <HeroSlider />

      {/* ===== HERO ===== */}
      <section className="pt-8 pb-12 px-4 sm:px-5 md:pt-4 md:pb-10 lg:pt-6 lg:pb-16" id="home" data-section-key="home.intro">
        <div className="max-w-[1200px] mx-auto grid lg:grid-cols-2 gap-8 md:gap-12 items-center">
          <div className="relative z-10">
            <h1 className="font-display text-[32px] sm:text-4xl md:text-5xl lg:text-6xl font-bold leading-[1.15] md:leading-tight mb-5 md:mb-6 relative z-10">
              Empowering{" "}
              <span className="gradient-text">Women &amp; Children</span>{" "}
              Across India
            </h1>
            <p className="text-ink-soft text-base md:text-lg mb-7 md:mb-8 max-w-xl relative z-10">
              MANN CARE FOUNDATION transforms lives through nutrition, education, health, hygiene
              & empowerment — reaching 7 states with compassion in action.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-4 mb-8 md:mb-10 relative z-10">
              <a
                href="#donate"
                className="inline-flex w-full sm:w-auto items-center justify-center gap-2 bg-pink-brand text-white px-7 py-3.5 rounded-full font-semibold shadow-pink-md hover:bg-pink-mid hover:-translate-y-0.5 transition"
              >
                <i className="fas fa-heart"></i> Donate Now
              </a>
              <a
                href="#about"
                className="inline-flex w-full sm:w-auto items-center justify-center gap-2 border-2 border-pink-brand text-pink-brand px-7 py-3.5 rounded-full font-semibold hover:bg-pink-pale transition"
              >
                Learn More <i className="fas fa-arrow-right"></i>
              </a>
            </div>
            <div className="flex items-center gap-6 sm:gap-8 relative z-10">
              <div className="text-center">
                <span className="block font-display text-3xl md:text-4xl font-bold text-pink-brand">6</span>
                <span className="text-[13px] md:text-sm text-ink-soft">Projects</span>
              </div>
              <div className="h-12 w-px bg-border-pink"></div>
              <div className="text-center">
                <span className="block font-display text-3xl md:text-4xl font-bold text-pink-brand">∞</span>
                <span className="text-[13px] md:text-sm text-ink-soft">Impact</span>
              </div>
            </div>
          </div>
          <div>
            <CloudImage
              asset={intro?.image}
              alt={intro?.image?.alt || "NGO Support"}
              sizes="(min-width: 1024px) 560px, 100vw"
              className="w-full max-h-[400px] max-md:max-h-none rounded-[24px] md:rounded-[32px] shadow-pink-lg object-cover"
            />
          </div>
        </div>
      </section>

      {/* ===== ABOUT ===== */}
      <section className="py-10 md:py-12 px-4 sm:px-5 bg-pink-pale/60" id="about" data-section-key="home.about">
        <div className="max-w-[1200px] mx-auto">
          <div className="mb-8 md:mb-12 flex flex-col items-start gap-3 md:flex-row md:items-center md:flex-wrap">
            <span className="inline-block text-[11px] md:text-xs font-semibold tracking-[0.16em] md:tracking-widest uppercase text-pink-brand bg-pink-light rounded-full px-3 md:px-4 py-1 md:py-1.5">
              Who We Are
            </span>
            <h2 className="font-display text-[26px] leading-tight md:text-4xl font-bold">About <span className="gradient-text">MANN CARE FOUNDATION</span></h2>
          </div>

          <div className="grid lg:grid-cols-2 gap-8 items-center">
            <Reveal>
              <div className="relative">
                <CloudImage
                  asset={about?.image}
                  alt={about?.image?.alt || "MANN CARE FOUNDATION"}
                  sizes="(min-width: 1024px) 560px, 100vw"
                  className="w-full max-h-[380px] max-md:max-h-none rounded-[24px] md:rounded-[32px] shadow-pink-lg object-cover"
                />
                <div className="absolute -bottom-5 left-6 bg-white rounded-2xl shadow-pink-md px-5 py-3 flex items-center gap-3 max-md:static max-md:mt-4 max-md:w-fit">
                  <i className="fas fa-award text-pink-brand text-xl"></i>
                  <span className="font-semibold text-sm">Trusted NGO</span>
                </div>
              </div>
            </Reveal>

            <Reveal delay={120}>
              <p className="text-base md:text-lg font-medium mb-3">
                MANN CARE FOUNDATION is a compassionate non-profit committed to transforming lives
                of women and children from underprivileged and marginalized communities.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 gap-2.5 md:gap-3 mb-6">
                {[
                  ["fa-leaf", "Sustainable"],
                  ["fa-users", "Community-First"],
                  ["fa-heart", "Empathetic"],
                  ["fa-chart-line", "Measurable Impact"],
                ].map(([icon, label]) => (
                  <div
                    key={label}
                    className="bg-white rounded-xl border border-border-pink px-2 py-3 text-center shadow-pink-sm min-h-[76px] flex flex-col items-center justify-center"
                  >
                    <i className={`fas ${icon} text-pink-brand text-lg mb-1`}></i>
                    <span className="text-[11px] md:text-xs font-semibold leading-snug">{label}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-3">
                <div className="flex gap-3 md:gap-4 bg-white rounded-2xl border border-border-pink p-4 shadow-pink-sm">
                  <span className="h-10 w-10 shrink-0 rounded-full bg-pink-light text-pink-brand flex items-center justify-center">
                    <i className="fas fa-bullseye"></i>
                  </span>
                  <div>
                    <strong className="block mb-1 text-sm">Our Mission</strong>
                    <p className="text-[13px] leading-relaxed md:text-xs text-ink-soft">
                      Addressing fundamental needs — nutritious food, quality education, menstrual
                      hygiene, healthcare awareness, and self-reliance for women and children.
                    </p>
                  </div>
                </div>
                <div className="flex gap-3 md:gap-4 bg-white rounded-2xl border border-border-pink p-4 shadow-pink-sm">
                  <span className="h-10 w-10 shrink-0 rounded-full bg-pink-light text-pink-brand flex items-center justify-center">
                    <i className="fas fa-eye"></i>
                  </span>
                  <div>
                    <strong className="block mb-1 text-sm">Our Vision</strong>
                    <p className="text-[13px] leading-relaxed md:text-xs text-ink-soft">
                      An inclusive society where every woman is empowered and every child is
                      nourished, educated, and free from preventable illness and inequality.
                    </p>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ===== PROJECTS ===== */}
      <section className="pt-10 pb-14 md:pb-20 px-4 sm:px-5" id="projects">
        <div className="max-w-[1200px] mx-auto">
          <SectionHead>
            Our <span className="gradient-text">Projects</span>
          </SectionHead>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-7">
            {homeProjects.map((p, i) => (
              <Reveal key={p.slug} delay={i * 80} className="h-full">
                <div className="bg-white rounded-[24px] border border-border-pink shadow-pink-sm hover:shadow-pink-lg hover:-translate-y-2 transition-all overflow-hidden flex flex-col h-full">
                  <div
                    className="flex items-center justify-between px-4 md:px-5 py-3 md:py-4"
                    style={{ background: "linear-gradient(135deg, #e91e8c, #f472b6)" }}
                  >
                    <span className="h-11 w-11 rounded-2xl bg-white shadow-pink-sm flex items-center justify-center text-lg text-pink-brand">
                      <i className={`fas ${p.icon}`}></i>
                    </span>
                    <span className="font-display text-2xl font-bold text-white">{p.num}</span>
                  </div>
                  <div className="p-4 md:p-5 flex-1 flex flex-col">
                    <h3 className="font-display text-lg font-bold mb-1">
                      <Link to={`/projects/${p.slug}`} className="hover:text-pink-brand transition-colors">
                        {p.name}
                      </Link>
                    </h3>
                    <p className="text-[11px] md:text-xs font-semibold text-pink-brand uppercase tracking-wide mb-2 text-left">
                      {p.tag}
                    </p>
                    <p className="text-[13px] leading-relaxed md:text-sm text-ink-soft mb-3 text-left">{p.desc}</p>
                    <ul className="space-y-1.5 text-[13px] md:text-xs mb-5">
                      {p.points.map((pt) => (
                        <li key={pt} className="flex gap-2 text-left">
                          <i className="fas fa-check-circle text-pink-brand mt-0.5 shrink-0"></i>
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                    <Link
                      to="/get-involved/donate-online"
                      className="mt-auto inline-flex items-center justify-center gap-2 bg-baby-pink text-pink-brand font-semibold rounded-full py-3 max-md:py-3.5 text-sm hover:bg-pink-brand hover:text-white transition"
                    >
                      <i className="fas fa-heart"></i> Donate Now
                    </Link>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ===== OUR ACTIVITIES (marquee) ===== */}
      {activityItems.length > 0 && (
        <section className="py-14 md:py-20 overflow-hidden bg-pink-pale/60" id="activities" data-section-key="home.activities">
          <SectionHead>
            Our <span className="gradient-text">Activities</span>
          </SectionHead>
          <div className="relative">
            <div className="marquee-track flex gap-4 md:gap-6 w-max">
              {[...activityItems, ...activityItems].map((item, i) => (
                <figure key={`${item.id}-${i}`} className="w-56 md:w-64 shrink-0">
                  <CloudImage
                    asset={item.image}
                    alt={item.caption || item.image?.alt || "Activity photo"}
                    sizes="256px"
                    className="h-64 md:h-72 w-full object-cover rounded-2xl shadow-pink-sm"
                  />
                  <figcaption className="text-center text-[13px] md:text-sm font-medium text-ink-soft mt-2">
                    {item.caption}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ===== GET INVOLVED ===== */}
      <section className="py-12 md:py-10 px-4 sm:px-5" id="get-involved">
        <div className="-mb-4 md:-mb-8">
          <SectionHead>
            Get <span className="gradient-text">Involved</span>
          </SectionHead>
        </div>
        <p className="text-center text-lg md:text-xl font-medium mb-3">Together, we can create lasting change.</p>
        <p className="text-center text-[15px] md:text-base text-ink-soft max-w-2xl mx-auto mb-8 md:mb-12">
          Every act of kindness has the power to transform lives. Whether you choose to donate,
          volunteer, partner with us, or spread awareness, your support helps us provide food,
          education, healthcare, and opportunities to those who need them most.
        </p>

        <div className="overflow-x-auto pb-4 scrollbar-hide snap-x snap-mandatory scroll-px-1">
          <div className="flex gap-4 md:gap-7 md:justify-center md:w-max md:mx-auto">
          {[
            {
              icon: "fa-hand-holding-heart",
              title: "Donate",
              desc: "Support our initiatives and help bring hope, care, and opportunities to underprivileged communities.",
              to: "/get-involved/donate-online",
              btn: "Donate Now",
            },
            {
              icon: "fa-users",
              title: "Volunteer",
              desc: "Join our activities and become a part of meaningful change through your time and skills today together.",
              to: "/get-involved/career",
              btn: "Become a Volunteer",
            },
            {
              icon: "fa-handshake",
              title: "Partner With Us",
              desc: "Collaborate through CSR initiatives and community programs to create sustainable impact.",
              to: "/get-involved/corporate-partnership",
              btn: "Partner Now",
            },
          ].map((c) => (
            <div
              key={c.title}
              className="w-[82vw] max-w-[320px] shrink-0 snap-center bg-white rounded-[24px] border border-border-pink p-6 md:p-8 shadow-pink-sm md:w-80"
            >
              <i className={`fas ${c.icon} text-3xl md:text-4xl text-pink-brand mb-4`}></i>
              <h3 className="font-display text-xl font-bold mb-3">{c.title}</h3>
              <p className="text-sm text-ink-soft mb-6">{c.desc}</p>
              <Link to={c.to} className="inline-flex items-center max-md:py-3 font-semibold text-pink-brand hover:underline">
                {c.btn} →
              </Link>
            </div>
          ))}
          </div>
        </div>
      </section>

      {/* ===== CAUSE YOU CAN SUPPORT ===== */}
      <section className="py-10 md:py-10 px-4 sm:px-5 bg-pink-pale/60">
        <div className="max-w-[1100px] mx-auto">
          <SectionHead>Cause you can Support</SectionHead>
          <div className="flex flex-wrap justify-center gap-2 sm:gap-6">
            {causes.map(([icon, label]) => (
              <div
                key={label}
                className="inline-flex items-center gap-2 rounded-full border border-border-pink bg-white py-1.5 pl-1.5 pr-3 shadow-pink-sm sm:w-40 sm:flex-col sm:gap-0 sm:rounded-2xl sm:p-6 sm:text-center sm:hover:-translate-y-1 sm:transition-transform"
              >
                <span className="h-7 w-7 shrink-0 rounded-full bg-pink-light text-pink-brand flex items-center justify-center text-[11px] sm:mb-3 sm:h-20 sm:w-20 sm:text-3xl">
                  <i className={`fas ${icon}`}></i>
                </span>
                <h3 className="text-[13px] font-semibold leading-snug sm:text-sm">{label}</h3>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== DONATE ===== */}
      <DonateSection />

      {/* ===== PARTNERS ===== */}
      {partnerItems.length > 0 && (
        <section className="py-12 md:py-16 overflow-hidden" id="partners" data-section-key="home.partners">
          <div className="max-w-[1100px] mx-auto px-4 sm:px-5">
            <SectionHead>
              Our <span className="gradient-text">Partners</span>
            </SectionHead>
          </div>
          <div className="relative overflow-hidden">
            <div className="marquee-loop flex w-max">
              {[0, 1].map((set) => (
                <div
                  key={set}
                  className="flex shrink-0 items-center gap-10 pr-10 md:gap-20 md:pr-20"
                >
                  {partnerItems.map((item) => (
                    <CloudImage
                      key={`${set}-${item.id}`}
                      asset={item.image}
                      alt={item.name || item.image?.alt || "Partner logo"}
                      sizes="220px"
                      className="h-14 w-auto max-w-[180px] object-contain mix-blend-multiply sm:h-16 sm:max-w-[220px] md:h-20 md:max-w-[260px]"
                    />
                  ))}
                </div>
              ))}
            </div>
            <div className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-off-white to-transparent md:w-16" />
            <div className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-off-white to-transparent md:w-16" />
          </div>
        </section>
      )}

      {/* ===== CONTACT ===== */}
      <section className="py-14 md:py-20 px-4 sm:px-5 bg-pink-pale/60" id="contact">
        <div className="max-w-[1200px] mx-auto">
          <SectionHead>
            Contact <span className="gradient-text">Us</span>
          </SectionHead>

          <div className="grid lg:grid-cols-2 gap-6 md:gap-10 items-stretch">
            <Reveal className="space-y-4 md:space-y-5 flex flex-col justify-between">
              {[
                {
                  icon: "fa-location-dot",
                  title: "Address",
                  body: (
                    <>Office No. 1708, One World, S.V.Road, Near N. M. High School, Malad (West), Mumbai – 400064</>
                  ),
                },
                {
                  icon: "fa-phone",
                  title: "Phone",
                  body: (
                    <>
                      <a href="tel:+917039006300" className="hover:text-pink-brand">+91 70390 06300</a>
                      <br />
                      <a href="tel:+917039006400" className="hover:text-pink-brand">+91 70390 06400</a>
                    </>
                  ),
                },
                {
                  icon: "fa-envelope",
                  title: "Email",
                  body: (
                    <>
                      <a href="mailto:manncarefoundation@gmail.com" className="hover:text-pink-brand break-anywhere">
                        manncarefoundation@gmail.com
                      </a>
                      <br />
                      <a href="mailto:info.manncarefoundation@gmail.com" className="hover:text-pink-brand break-anywhere">
                        info.manncarefoundation@gmail.com
                      </a>
                    </>
                  ),
                },
              ].map((c) => (
                <div
                  key={c.title}
                  className="flex gap-3 md:gap-4 bg-white rounded-2xl border border-border-pink p-4 md:p-5 shadow-pink-sm flex-1"
                >
                  <span className="h-11 w-11 shrink-0 rounded-full bg-pink-light text-pink-brand flex items-center justify-center">
                    <i className={`fas ${c.icon}`}></i>
                  </span>
                  <div className="min-w-0">
                    <strong className="block mb-1">{c.title}</strong>
                    <p className="text-sm text-ink-soft break-anywhere">{c.body}</p>
                  </div>
                </div>
              ))}
            </Reveal>

            <Reveal delay={120} className="flex flex-col">
              <div className="flex-1">
                <ContactForm />
              </div>
            </Reveal>
          </div>
        </div>
      </section>
    </>
  );
}

// ---------- Contact form (shared style, local state) ----------
export function ContactForm() {
  const [sent, setSent] = useState(false);
  const inputCls =
    "w-full rounded-xl border border-border-pink bg-white px-4 py-3 text-ink placeholder:text-ink-soft focus:outline-none focus:border-pink-brand focus:ring-2 focus:ring-pink-light transition";

  if (sent) {
    return (
      <div className="bg-white rounded-[24px] border border-border-pink p-6 md:p-10 shadow-pink-sm text-center">
        <i className="fas fa-check-circle text-5xl text-pink-brand mb-4"></i>
        <h3 className="font-display text-2xl font-bold mb-2">Message Sent!</h3>
        <p className="text-ink-soft">Thank you for reaching out. We will get back to you soon.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-[24px] border border-border-pink p-5 md:p-8 shadow-pink-sm space-y-4 h-full flex flex-col">
      <input type="text" aria-label="Your full name" placeholder="Your Full Name" className={inputCls} />
      <input type="email" aria-label="Email address" placeholder="Email Address" className={inputCls} />
      <input type="tel" aria-label="Phone number" placeholder="Phone Number" className={inputCls} />
      <textarea aria-label="Your message" placeholder="Your Message" rows={4} className={`${inputCls} flex-1`}></textarea>
      <button
        type="button"
        onClick={() => setSent(true)}
        className="w-full bg-pink-brand text-white rounded-full py-3.5 font-bold shadow-pink-md hover:bg-pink-mid transition"
      >
        <i className="fas fa-paper-plane mr-2"></i>Send Message
      </button>
    </div>
  );
}
