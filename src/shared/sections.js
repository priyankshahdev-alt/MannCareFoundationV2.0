// Shared content registry used by the public site, the admin panel and the server.
// Every editable section is described here once: its fields, limits and preview target.

export const GROUPS = [
  {
    id: "global",
    label: "Brand & Global",
    icon: "fa-palette",
    description: "Logo, payment QR and the icons used across the site.",
  },
  {
    id: "home",
    label: "Home Page",
    icon: "fa-house",
    description: "Hero slider, intro and about images, activity marquee and partners.",
  },
  {
    id: "about",
    label: "About Us",
    icon: "fa-people-group",
    description: "Story, team and legal certificate page images.",
  },
  {
    id: "projects",
    label: "Projects",
    icon: "fa-hands-holding-child",
    description: "Hero images and galleries for all six projects.",
  },
  {
    id: "getInvolved",
    label: "Get Involved",
    icon: "fa-hand-holding-heart",
    description: "Hero images for individual support, CSR, donations and careers.",
  },
  {
    id: "contact",
    label: "Contact & Legal",
    icon: "fa-envelope-open-text",
    description: "Hero images for contact and privacy pages.",
  },
  {
    id: "media",
    label: "Media Gallery",
    icon: "fa-images",
    description: "Gallery sections and their photos on the Media page.",
  },
];

const image = (name, label, extra = {}) => ({
  name,
  type: "image",
  label,
  required: true,
  showAlt: false,
  ...extra,
});

const text = (name, label, extra = {}) => ({
  name,
  type: "text",
  label,
  required: true,
  maxLength: 120,
  ...extra,
});

const textarea = (name, label, extra = {}) => ({
  name,
  type: "textarea",
  label,
  required: true,
  maxLength: 300,
  ...extra,
});

const link = (name, label, extra = {}) => ({
  name,
  type: "link",
  label,
  required: true,
  maxLength: 300,
  ...extra,
});

const heroImageFields = (desktopLabel = "Desktop hero image", help = "Shown on tablets and desktops. Recommended 1920 × 1080 px or wider.") => [
  image("desktop", desktopLabel, { aspect: "16:9", recommended: "1920 × 1080 px", help }),
  image("mobile", "Mobile hero image", {
    aspect: "9:16",
    recommended: "1080 × 1920 px",
    help: "Shown on phones below 768 px wide. Use a portrait crop so faces and text stay visible.",
  }),
];

const heroSection = (key, group, label, previewPath, extra = {}) => ({
  key,
  group,
  label,
  description: "Replace the hero image shown at the top of this page.",
  previewPath,
  fields: heroImageFields(),
  ...extra,
});

const projectGallery = (slug) => ({
  key: `projects.${slug}`,
  group: "projects",
  label: `Project ${slug.charAt(0).toUpperCase()}${slug.slice(1)}`,
  description: "Edit this project's hero images and field gallery. Gallery photos appear in the order shown below.",
  previewPath: `/projects/${slug}`,
  fields: [
    ...heroImageFields("Desktop hero image"),
    {
      name: "gallery",
      type: "list",
      label: "Gallery photos",
      help: "Shown under “Glimpses From The Field”. Add up to 8 photos and reorder them with the arrow buttons on each card.",
      itemLabel: "Photo",
      min: 0,
      max: 8,
      itemTitleField: "alt",
      fields: [
        image("image", "Photo", { aspect: "4:3", recommended: "1600 × 1200 px", help: "Landscape 4:3 works best in the gallery grid and lightbox." }),
        text("alt", "Description / alt text", { required: false, maxLength: 160, placeholder: "What is happening in this photo?" }),
      ],
    },
  ],
});

export const SECTIONS = [
  {
    key: "global.brand",
    group: "global",
    label: "Logo, QR & Footer Icons",
    description: "These images are used in the navbar, footer, donation box and Razorpay checkout.",
    previewPath: "/",
    previewHash: "#site-footer",
    fields: [
      image("logo", "Foundation logo", { aspect: "1:1", recommended: "Square PNG, transparent background", help: "Used in the navbar, footer, donation panel and as the browser tab icon." }),
      image("gpayQr", "GPay / UPI QR code", { aspect: "1:1", recommended: "Clear square PNG or JPG", showAlt: true, altLabel: "QR image alt text", help: "Keep the QR sharp. It is shown in the donation section and footer, and opens zoomed on click." }),
      image("donateIcon", "Footer strip — Donate icon", { aspect: "1:1", recommended: "Square icon, 256 × 256 px" }),
      image("reportIcon", "Footer strip — Activity Report icon", { aspect: "1:1", recommended: "Square icon, 256 × 256 px" }),
      image("contactIcon", "Footer strip — Contact icon", { aspect: "1:1", recommended: "Square icon, 256 × 256 px" }),
    ],
  },
  {
    key: "home.hero",
    group: "home",
    label: "Hero Slider",
    description: "The rotating banner at the top of the homepage. Each slide has its own desktop image, mobile image and text.",
    previewPath: "/",
    fields: [
      {
        name: "slides",
        type: "list",
        label: "Slides",
        help: "Slides rotate automatically in this order. Use the arrow buttons to reorder. Keep slide text short so it does not cover faces.",
        itemLabel: "Slide",
        min: 1,
        max: 8,
        itemTitleField: "heading",
        fields: [
          image("desktop", "Desktop image", { aspect: "16:9", recommended: "1920 × 1080 px", help: "Full-width banner image for desktop and tablet." }),
          image("mobile", "Mobile image", { aspect: "9:16", recommended: "1080 × 1920 px", help: "Portrait crop shown on mobile screens." }),
          text("heading", "Heading", { maxLength: 90 }),
          textarea("sub", "Subheading", { maxLength: 220, rows: 3 }),
          text("cta", "Primary button label", { maxLength: 40 }),
          link("ctaLink", "Primary button link", { maxLength: 200, placeholder: "#donate" }),
          text("cta2", "Secondary button label", { maxLength: 40 }),
          link("cta2Link", "Secondary button link", { maxLength: 200, placeholder: "#about" }),
        ],
      },
    ],
  },
  {
    key: "home.intro",
    group: "home",
    label: "Intro Image",
    description: "The image beside the “Empowering Women & Children Across India” heading.",
    previewPath: "/",
    previewHash: "#home",
    fields: [
      image("image", "Intro image", { aspect: "4:3", recommended: "1200 × 900 px", showAlt: true, altLabel: "Image description (alt text)" }),
    ],
  },
  {
    key: "home.about",
    group: "home",
    label: "About Section Image",
    description: "The photo in the “About MANN CARE FOUNDATION” section on the homepage.",
    previewPath: "/",
    previewHash: "#about",
    fields: [
      image("image", "About image", { aspect: "4:3", recommended: "1200 × 900 px", showAlt: true, altLabel: "Image description (alt text)" }),
    ],
  },
  {
    key: "home.activities",
    group: "home",
    label: "Activities Marquee",
    description: "Photos and captions in the scrolling “Our Activities” strip. The strip repeats the list automatically.",
    previewPath: "/",
    previewHash: "#activities",
    fields: [
      {
        name: "items",
        type: "list",
        label: "Activity photos",
        itemLabel: "Activity",
        help: "Add, remove or reorder activity photos. Captions appear below each photo.",
        min: 1,
        max: 24,
        itemTitleField: "caption",
        fields: [
          image("image", "Photo", { aspect: "3:4", recommended: "900 × 1200 px", help: "Portrait 3:4 photos look best in this strip." }),
          text("caption", "Caption", { maxLength: 60 }),
        ],
      },
    ],
  },
  {
    key: "home.partners",
    group: "home",
    label: "Partner Logos",
    description: "Logos in the scrolling “Our Partners” strip on the homepage.",
    previewPath: "/",
    previewHash: "#partners",
    fields: [
      {
        name: "items",
        type: "list",
        label: "Partner logos",
        itemLabel: "Partner",
        help: "Transparent PNG or white-background logos work best. Keep them between 200 and 600 px wide.",
        min: 1,
        max: 16,
        itemTitleField: "name",
        fields: [
          image("image", "Logo", { aspect: "16:9", recommended: "600 × 300 px, transparent PNG" }),
          text("name", "Partner name", { maxLength: 80 }),
        ],
      },
    ],
  },
  heroSection("about.story", "about", "Our Story Hero", "/about/our-story"),
  {
    key: "about.team",
    group: "about",
    label: "Our Team",
    description: "Hero images and team member cards shown on the Our Team page.",
    previewPath: "/about/our-team",
    previewHash: "#team",
    fields: [
      ...heroImageFields(),
      {
        name: "members",
        type: "list",
        label: "Team members",
        itemLabel: "Member",
        help: "Portrait photos work best. Names and roles appear below each photo.",
        min: 1,
        max: 12,
        itemTitleField: "name",
        fields: [
          image("image", "Photo", { aspect: "4:5", recommended: "800 × 1000 px", help: "Portrait photo; faces are anchored to the top." }),
          text("name", "Full name", { maxLength: 80 }),
          text("role", "Role / designation", { maxLength: 60 }),
        ],
      },
    ],
  },
  heroSection("about.legal", "about", "Legal Certificates Hero", "/about/legal-certificate"),
  projectGallery("poshan"),
  projectGallery("gyaan"),
  projectGallery("sakhi"),
  projectGallery("swasth"),
  projectGallery("pashu"),
  projectGallery("paryavaran"),
  heroSection("getInvolved.individualSupport", "getInvolved", "Individual Support Hero", "/get-involved/individual-support"),
  heroSection("getInvolved.corporatePartnership", "getInvolved", "Corporate Partnership Hero", "/get-involved/corporate-partnership"),
  heroSection("getInvolved.donateOnline", "getInvolved", "Donate Online Hero", "/get-involved/donate-online"),
  heroSection("getInvolved.career", "getInvolved", "Career Hero", "/get-involved/career"),
  heroSection("contact.getInTouch", "contact", "Get In Touch Hero", "/contact/get-in-touch"),
  heroSection("contact.privacyPolicy", "contact", "Privacy Policy Hero", "/contact/privacy-policy"),
  {
    key: "media.gallery",
    group: "media",
    label: "Media Gallery Sections",
    description: "Each section on the Media page has a tag, title, description, layout and photos.",
    previewPath: "/media",
    fields: [
      {
        name: "sections",
        type: "list",
        label: "Gallery sections",
        itemLabel: "Section",
        help: "The “Two by two” layout is used for a short set of four photos. Standard layout lays photos out in rows of three and two.",
        min: 1,
        max: 10,
        itemTitleField: "title",
        fields: [
          text("tag", "Small tag above title", { maxLength: 80 }),
          text("title", "Section title", { maxLength: 90 }),
          textarea("desc", "Description", { maxLength: 240, rows: 3 }),
          {
            name: "layout",
            type: "select",
            label: "Layout",
            required: true,
            options: [
              { value: "standard", label: "Standard — 3 + 2 photo grid" },
              { value: "two-by-two", label: "Two by two — large cards" },
            ],
          },
          {
            name: "images",
            type: "list",
            label: "Photos",
            itemLabel: "Photo",
            min: 1,
            max: 12,
            itemTitleField: "alt",
            fields: [
              image("image", "Photo", { aspect: "4:3", recommended: "1600 × 1200 px" }),
              text("alt", "Description / alt text", { required: false, maxLength: 160 }),
            ],
          },
        ],
      },
    ],
  },
];

export const SECTION_MAP = Object.fromEntries(SECTIONS.map((section) => [section.key, section]));
export const GROUP_MAP = Object.fromEntries(GROUPS.map((group) => [group.id, group]));

export function getSection(key) {
  return SECTION_MAP[key] || null;
}

export function sectionsByGroup() {
  return GROUPS.map((group) => ({
    ...group,
    sections: SECTIONS.filter((section) => section.group === group.id),
  }));
}

export function listLeafFields(field) {
  if (!field || field.type !== "list") return [];
  return (field.fields || []).filter((child) => child.type === "image");
}

export function countImages(section, content) {
  let count = 0;
  const visit = (fields, data) => {
    for (const field of fields || []) {
      const value = data?.[field.name];
      if (field.type === "image") {
        if (value?.url) count += 1;
      } else if (field.type === "list" && Array.isArray(value)) {
        for (const item of value) visit(field.fields, item);
      }
    }
  };
  if (section && content) visit(section.fields, content);
  return count;
}
