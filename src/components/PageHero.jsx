// Full-width hero image at the top of inner pages (desktop + mobile Cloudinary assets).
import CloudImage from "./CloudImage";
import { cloudinarySrcSet } from "../utils/cloudinary";

export default function PageHero({ desktop, mobile, alt = "", className = "", sectionKey }) {
  if (!desktop?.url && !mobile?.url) return null;
  const mobileSrcSet = cloudinarySrcSet(mobile);
  return (
    <section className="w-full overflow-hidden" data-section-key={sectionKey || undefined}>
      <picture>
        {mobile?.url && (
          <source media="(max-width: 767px)" srcSet={mobileSrcSet || mobile.url} sizes="100vw" />
        )}
        <CloudImage
          asset={desktop || mobile}
          alt={alt || desktop?.alt || mobile?.alt || ""}
          loading="eager"
          sizes="100vw"
          className={`w-full object-cover max-md:h-auto ${className}`}
        />
      </picture>
    </section>
  );
}
