import PageHero from "../../components/PageHero";
import DonateSection from "../../components/DonateSection";
import { useSection } from "../../content/ContentProvider";

export default function DonateOnline() {
  const hero = useSection("getInvolved.donateOnline");
  return (
    <>
      <PageHero desktop={hero?.desktop} mobile={hero?.mobile} alt="Donate Online" className="md:h-[85vh]" sectionKey="getInvolved.donateOnline" />
      <DonateSection />
    </>
  );
}
