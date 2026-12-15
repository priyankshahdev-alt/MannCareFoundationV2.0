import PageHero from "../../components/PageHero";
import Reveal from "../../components/Reveal";
import CloudImage from "../../components/CloudImage";
import { useSection } from "../../content/ContentProvider";

export default function OurTeam() {
  const content = useSection("about.team");
  const team = Array.isArray(content?.members) ? content.members : [];
  return (
    <>
      <PageHero desktop={content?.desktop} mobile={content?.mobile} alt="Our Team" className="md:h-auto" />

      <section className="py-10 md:py-16 px-4 sm:px-6 lg:px-8" id="team" data-section-key="about.team">
        <div className="max-w-[1100px] mx-auto">
          <div className="text-center mb-7 md:mb-12">
            <span className="inline-block max-w-full whitespace-normal text-[11px] md:text-xs font-semibold tracking-[0.16em] md:tracking-widest uppercase text-pink-brand bg-pink-light rounded-full px-3 md:px-4 py-1 md:py-1.5 mb-3 md:mb-4">
              The People Behind The Mission
            </span>
            <h2 className="font-display text-[26px] leading-tight md:text-4xl font-bold">
              Our <span className="gradient-text">Team</span>
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3 justify-items-center md:grid-cols-3 md:gap-5 lg:grid-cols-5">
            {team.map((m, i) => (
              <Reveal key={m.id || m.name} delay={i * 80} className="w-full max-w-xs h-full">
                <div className="bg-white rounded-[24px] border border-border-pink overflow-hidden shadow-pink-sm hover:shadow-pink-lg hover:-translate-y-2 transition-all h-full flex flex-col">
                  <CloudImage asset={m.image} alt={m.name} sizes="(min-width: 1024px) 220px, 50vw" className="w-full h-auto object-contain md:aspect-[4/5] md:h-auto md:object-cover md:object-top" />
                  <div className="p-4 md:p-4 lg:p-5 text-center flex-1">
                    <h3 className="font-display text-base md:text-[15px] lg:text-base font-bold leading-snug md:flex md:min-h-[2.75em] md:items-center md:justify-center">{m.name}</h3>
                    <p className="text-[10px] md:text-[9px] lg:text-[10px] font-semibold tracking-[0.14em] md:tracking-[0.18em] text-pink-brand mt-1">
                      {m.role}
                    </p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
