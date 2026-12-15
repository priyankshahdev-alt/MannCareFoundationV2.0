// Initial content for the site. Image entries are local references at this stage;
// scripts/db-seed.js uploads each referenced image to Cloudinary and swaps every
// { local, alt } marker for the stored Cloudinary asset before writing to Neon.

import { projects } from "../data/projects.js";

/** @param {string} local @param {string} [alt] */
const pic = (local, alt = "") => ({ local, alt });

const slides = [
  {
    id: "slide-1",
    desktop: pic("/images/heroslide1.jpeg", "Empowering Women & Children"),
    mobile: pic("/images/mobile-slide1.jpeg", "Empowering Women & Children"),
    heading: "Empowering Women & Children",
    sub: "Transforming lives through nutrition, education, health, and hygiene across 7 states of India.",
    cta: "Donate Now",
    ctaLink: "#donate",
    cta2: "Learn More",
    cta2Link: "#about",
  },
  {
    id: "slide-2",
    desktop: pic("/images/21.jpeg", "Nourishing Lives, Building Futures"),
    mobile: pic("/images/mobile-slide2.jpeg", "Nourishing Lives, Building Futures"),
    heading: "Nourishing Lives, Building Futures",
    sub: "Project Poshan ensures every child and family gets access to nutritious food and dignity.",
    cta: "Support Poshan",
    ctaLink: "#donate",
    cta2: "Our Projects",
    cta2Link: "#projects",
  },
  {
    id: "slide-3",
    desktop: pic("/images/ne.jpeg", "Education Changes Everything"),
    mobile: pic("/images/mobile-slide3.jpeg", "Education Changes Everything"),
    heading: "Education Changes Everything",
    sub: "Project Gyaan brings quality education and learning resources to underprivileged children.",
    cta: "Support Education",
    ctaLink: "#donate",
    cta2: "Learn More",
    cta2Link: "#about",
  },
  {
    id: "slide-4",
    desktop: pic("/images/oop.jpeg", "Healthcare For All"),
    mobile: pic("/images/mobile-slide4.jpeg", "Healthcare For All"),
    heading: "Healthcare For All",
    sub: "Project Swasth provides medical aid, health camps, and hygiene awareness to communities in need.",
    cta: "Donate Now",
    ctaLink: "#donate",
    cta2: "Our Activities",
    cta2Link: "#activities",
  },
  {
    id: "slide-5",
    desktop: pic("/images/heroslide5.jpeg", "Women Empowerment In Action"),
    mobile: pic("/images/mobile-slide5.jpeg", "Women Empowerment In Action"),
    heading: "Women Empowerment In Action",
    sub: "Project Sakhi supports women with skills, resources, and confidence to lead independent lives.",
    cta: "Join Us",
    ctaLink: "#get-involved",
    cta2: "Learn More",
    cta2Link: "#about",
  },
  {
    id: "slide-6",
    desktop: pic("/images/heroslide6.jpeg", "Together We Can Make A Difference"),
    mobile: pic("/images/mobile-slide6.jpeg", "Together We Can Make A Difference"),
    heading: "Together We Can Make A Difference",
    sub: "Every hand that joins our mission helps build a stronger, healthier, and more empowered India.",
    cta: "Get Involved",
    ctaLink: "#get-involved",
    cta2: "Donate Now",
    cta2Link: "#donate",
  },
];

const activitySeed = [
  ["l1.jpg", "Litchi Distribution"],
  ["w1.jpg", "Watermelon Distribution"],
  ["b1.JPG", "Buttermilk Distribution"],
  ["snack1.jpeg", "Snack Distribution"],
  ["l2.jpg", "Litchi Distribution"],
  ["w2.jpg", "Watermelon Distribution"],
  ["b2.JPG", "Buttermilk Distribution"],
  ["snack2.jpeg", "Snack Distribution"],
  ["l3.jpg", "Litchi Distribution"],
  ["w3.jpg", "Watermelon Distribution"],
  ["b3.JPG", "Buttermilk Distribution"],
  ["snack3.jpeg", "Snack Distribution"],
  ["l4.jpg", "Litchi Distribution"],
  ["w4.jpg", "Watermelon Distribution"],
  ["b4.JPG", "Buttermilk Distribution"],
  ["snack4.jpeg", "Snack Distribution"],
  ["w5.jpg", "Watermelon Distribution"],
  ["b5.JPG", "Buttermilk Distribution"],
  ["b6.JPG", "Buttermilk Distribution"],
  ["snack5.jpeg", "Snack Distribution"],
];

// The original site showed partner logos 11–18 as a scrolling strip.
const partnerSeed = ["11", "12", "13", "14", "15", "16", "17", "18"].map((number, index) => ({
  id: `partner-${number}`,
  image: pic(`/images/${number}.png`, `Partner ${index + 1} logo`),
  name: `Partner ${index + 1}`,
}));

const teamSeed = [
  { id: "team-anjana-vyas", file: "team1.jpeg", name: "Mrs. Anjana Vyas", role: "PRESIDENT" },
  { id: "team-archana-parmar", file: "team2.jpeg", name: "Mrs. Archana Parmar", role: "VICE PRESIDENT" },
  { id: "team-deepali-gautam", file: "team3.jpeg", name: "Mrs. Deepali Gautam", role: "MANAGEMENT" },
  { id: "team-sushma-ambokar", file: "team4.jpeg", name: "Mrs. Sushma Ambokar", role: "MANAGEMENT" },
  { id: "team-mamta-shah", file: "projects/new1.jpeg", name: "Mamta Shah", role: "MANAGEMENT" },
].map(({ id, file, name, role }) => ({
  id,
  image: pic(file.startsWith("projects/") ? `/${file}` : `/about/${file}`, name),
  name,
  role,
}));

const projectAssets = {
  poshan: {
    desktop: "/projects/zz.jpeg",
    mobile: "/projects/mobile-slide1.jpeg",
    gallery: ["pop1.jpg", "poshan2.jpg", "poshan3.JPG", "poshan4.jpg", "poshan5.jpg", "poshan6.jpg"].map((f) => `/projects/${f}`),
  },
  gyaan: {
    desktop: "/projects/uuu.jpeg",
    mobile: "/projects/mobile-slide2.jpeg",
    gallery: ["gyaan1.JPG", "gyaan2.JPG", "gyaan3.jpeg", "gyaan4.jpeg", "gyaan5.jpg", "gyaan6.jpg"].map((f) => `/projects/${f}`),
  },
  sakhi: {
    desktop: "/projects/iii.jpeg",
    mobile: "/projects/mobile-slide3.jpeg",
    gallery: [
      "/projects/sakhi1.JPG",
      "/projects/sakhi2.JPG",
      "/projects/sakhi3.1.jpg",
      "/projects/sakhi4.jpg",
      "/projects/sakhi5.jpg",
      "/sakhi6.jpg",
    ],
  },
  swasth: {
    desktop: "/projects/ppp.jpeg",
    mobile: "/projects/mobile-slide4.jpeg",
    gallery: ["swasth1.jpg", "swasth2.jpg", "swasth3.jpg", "swasth4.jpg", "swasth5.jpg", "swasth6.jpg"].map((f) => `/projects/${f}`),
  },
  pashu: {
    desktop: "/projects/hero5.jpeg",
    mobile: "/projects/mobile-slide5.jpeg",
    gallery: ["/projects/pashu1.jpg", "/media/e3e.jpg", "/media/pashu3.0.jpg", "/media/pashu4.jpg"],
  },
  paryavaran: {
    desktop: "/projects/hero6.jpeg",
    mobile: "/projects/mobile-slide6.jpeg",
    gallery: [],
  },
};

const mediaSeed = [
  {
    id: "media-buttermilk",
    tag: "Cool & Healthy Hydration",
    title: "Buttermilk Distribution",
    desc: "Refreshing buttermilk distributed to beat the heat — keeping communities cool, hydrated & healthy.",
    layout: "standard",
    files: ["b1.JPG", "b2.JPG", "b3.JPG", "b4.JPG", "b5.JPG", "b6.JPG"].map((f) => `/media/${f}`),
  },
  {
    id: "media-watermelon",
    tag: "Beat the Heat Initiative",
    title: "Watermelon Distribution",
    desc: "Cool relief in the summer heat — juicy watermelons shared to keep our community hydrated & happy.",
    layout: "standard",
    files: ["/media/w1.jpg", "/media/w2.jpg", "/media/w3.jpg", "/media/w4.jpg", "/media/w5.jpg", "/projects/imd.png"],
  },
  {
    id: "media-litchi",
    tag: "Summer Refreshment Drive",
    title: "Litchi Distribution",
    desc: "Spreading sweetness & nutrition — fresh Litchis distributed with love to children and families in need.",
    layout: "two-by-two",
    files: ["/media/l1.jpg", "/media/l2.jpg", "/media/l3.jpg", "/media/l4.jpg"],
  },
  {
    id: "media-snacks",
    tag: "Nutrition on the Go",
    title: "Snack Distribution",
    desc: "Healthy snacks distributed to children — ensuring no child goes to school hungry.",
    layout: "standard",
    files: ["/media/snack1.jpeg", "/media/snack2.jpeg", "/media/snack3.jpeg", "/media/snack4.jpeg", "/media/snack5.jpeg"],
  },
];

/** @returns {Record<string, any>} */
export function buildSeedContent() {
  const content = {
    "global.brand": {
      logo: pic("/logo.png", "MANN CARE FOUNDATION Logo"),
      gpayQr: pic("/gpay-qr.jpeg", "GPay QR code"),
      donateIcon: pic("/images/donate.png", "Donate Now"),
      reportIcon: pic("/images/secure.png", "Activity Report"),
      contactIcon: pic("/images/contact.png", "Contact Us"),
    },
    "home.hero": { slides },
    "home.intro": { image: pic("/images/h1.png", "NGO Support") },
    "home.about": { image: pic("/images/about-us.jpeg", "MANN CARE FOUNDATION") },
    "home.activities": {
      items: activitySeed.map(([file, caption], index) => ({
        id: `activity-${index + 1}`,
        image: pic(`/media/${file}`, caption),
        caption,
      })),
    },
    "home.partners": { items: partnerSeed },
    "about.story": {
      desktop: pic("/about/hero1.jpeg", "Our Story"),
      mobile: pic("/about/mobile-slide1.jpeg", "Our Story"),
    },
    "about.team": {
      desktop: pic("/about/hero2.jpeg", "Our Team"),
      mobile: pic("/about/team-mobile.jpeg", "Our Team"),
      members: teamSeed,
    },
    "about.legal": {
      desktop: pic("/about/hero3.jpeg", "Legal Certificates"),
      mobile: pic("/about/mobile-slide3.jpeg", "Legal Certificates"),
    },
    "getInvolved.individualSupport": {
      desktop: pic("/get-involved/hero1.jpeg", "Individual Support"),
      mobile: pic("/get-involved/mobile-slide1.jpeg", "Individual Support"),
    },
    "getInvolved.corporatePartnership": {
      desktop: pic("/projects/eee.jpeg", "Corporate Partnership"),
      mobile: pic("/get-involved/mobile-slide2.jpeg", "Corporate Partnership"),
    },
    "getInvolved.donateOnline": {
      desktop: pic("/projects/eee.jpeg", "Donate Online"),
      mobile: pic("/get-involved/mobile-slide3.jpeg", "Donate Online"),
    },
    "getInvolved.career": {
      desktop: pic("/get-involved/hero4.jpeg", "Careers"),
      mobile: pic("/get-involved/mobile-slide4.jpeg", "Careers"),
    },
    "contact.getInTouch": {
      desktop: pic("/contact/hero1.jpeg", "Get In Touch"),
      mobile: pic("/contact/mobile-slide1.jpeg", "Get In Touch"),
    },
    "contact.privacyPolicy": {
      desktop: pic("/images/uiii.jpeg", "Privacy Policy"),
      mobile: pic("/contact/mobile-slide2.jpeg", "Privacy Policy"),
    },
    "media.gallery": {
      sections: mediaSeed.map((section) => ({
        id: section.id,
        tag: section.tag,
        title: section.title,
        desc: section.desc,
        layout: section.layout,
        images: section.files.map((file, index) => ({
          id: `${section.id}-photo-${index + 1}`,
          image: pic(file, `${section.title} ${index + 1}`),
          alt: `${section.title} ${index + 1}`,
        })),
      })),
    },
  };

  for (const project of projects) {
    const assets = projectAssets[project.slug];
    if (!assets) continue;
    content[`projects.${project.slug}`] = {
      desktop: pic(assets.desktop, project.name),
      mobile: pic(assets.mobile, project.name),
      gallery: assets.gallery.map((file, index) => ({
        id: `${project.slug}-photo-${index + 1}`,
        image: pic(file, `${project.name} gallery ${index + 1}`),
        alt: `${project.name} gallery ${index + 1}`,
      })),
    };
  }

  return content;
}
