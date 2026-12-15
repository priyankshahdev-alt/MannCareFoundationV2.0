import { useState, useEffect, useRef } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import CloudImage from "./CloudImage";
import { useSection } from "../content/ContentProvider";

// ============ COMMON NAVBAR (har page pe yahi use hota hai) ============

const menu = [
  { label: "Home", to: "/" },
  {
    label: "About us",
    children: [
      { label: "Our Story", to: "/about/our-story" },
      { label: "Our Team", to: "/about/our-team" },
      { label: "Legal Certificate", to: "/about/legal-certificate" },
    ],
  },
  {
    label: "Projects",
    children: [
      { label: "Project Poshan", to: "/projects/poshan" },
      { label: "Project Gyaan", to: "/projects/gyaan" },
      { label: "Project Sakhi", to: "/projects/sakhi" },
      { label: "Project Swasth", to: "/projects/swasth" },
      { label: "Project Pashu", to: "/projects/pashu" },
      { label: "Project Paryavaran", to: "/projects/paryavaran" },
    ],
  },
  {
    label: "Get Involved",
    children: [
      { label: "Individual Support", to: "/get-involved/individual-support" },
      { label: "Corporate Partnership", to: "/get-involved/corporate-partnership" },
      { label: "Donate Online", to: "/get-involved/donate-online" },
      { label: "Career", to: "/get-involved/career" },
    ],
  },
  { label: "Media", to: "/media" },
  {
    label: "Contact",
    children: [
      { label: "Get In Touch", to: "/contact/get-in-touch" },
      { label: "Privacy Policy", to: "/contact/privacy-policy" },
    ],
  },
];

function Logo({ light = false }) {
  const brand = useSection("global.brand");
  return (
    <Link to="/" className="flex items-center gap-3 shrink-0">
      <CloudImage
        asset={brand?.logo}
        alt="MANN CARE FOUNDATION Logo"
        sizes="120px"
        loading="eager"
        className="h-11 w-auto object-contain shadow-pink-sm"
      />
      <span className="leading-tight whitespace-nowrap">
        <span className={`block font-display font-bold text-lg tracking-wide ${light ? "text-white" : "text-ink"}`}>
          MANN CARE
        </span>
        <span className="block text-xs tracking-[0.25em] text-pink-brand font-semibold">
          FOUNDATION
        </span>
      </span>
    </Link>
  );
}

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDrop, setOpenDrop] = useState(null);
  const location = useLocation();
  const burgerRef = useRef(null);
  const sheetRef = useRef(null);
  const sheetCloseRef = useRef(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the mobile menu whenever the route changes
  useEffect(() => {
    setMobileOpen(false);
    setOpenDrop(null);
  }, [location.pathname]);

  // Lock page scroll while the mobile menu is open, and close on Escape
  useEffect(() => {
    if (!mobileOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => e.key === "Escape" && setMobileOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [mobileOpen]);

  // Move focus into the sheet, keep Tab inside it, and give focus back on close
  useEffect(() => {
    if (mobileOpen) {
      wasOpen.current = true;
      const t = setTimeout(() => sheetCloseRef.current?.focus(), 80);
      return () => clearTimeout(t);
    }
    if (wasOpen.current) {
      wasOpen.current = false;
      burgerRef.current?.focus();
    }
  }, [mobileOpen]);

  useEffect(() => {
    const panel = sheetRef.current;
    if (!mobileOpen || !panel) return;
    const onKey = (e) => {
      if (e.key !== "Tab") return;
      const nodes = panel.querySelectorAll(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (!nodes.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    panel.addEventListener("keydown", onKey);
    return () => panel.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  const closeMobile = () => {
    setMobileOpen(false);
    setOpenDrop(null);
  };

  return (
    <>
      <nav
        className={`fixed top-0 left-0 right-0 z-[1000] nav-gradient backdrop-blur-xl border-b border-border-pink transition-all duration-300 ${
          scrolled ? "py-2 shadow-pink-md" : "py-4"
        }`}
      >
        <div className="max-w-[1200px] mx-auto px-4 sm:px-5 flex items-center gap-4 sm:gap-6">
          <Logo />

          {/* Desktop links */}
          <ul className="hidden lg:flex items-center lg:gap-4 xl:gap-6 ml-auto">
            {menu.map((item) => (
              <li key={item.label} className="relative group">
                {item.children ? (
                  <>
                    <button className="font-medium text-ink-mid hover:text-pink-brand transition-colors py-2 whitespace-nowrap">
                      {item.label} <i className="fas fa-chevron-down text-[10px] ml-1"></i>
                    </button>
                    <ul className="absolute left-0 top-full min-w-[220px] bg-white rounded-xl shadow-pink-lg border border-border-pink py-2 opacity-0 invisible translate-y-2 group-hover:opacity-100 group-hover:visible group-hover:translate-y-0 transition-all duration-300">
                      {item.children.map((c) => (
                        <li key={c.to}>
                          <NavLink
                            to={c.to}
                            className="block px-5 py-2.5 text-sm text-ink-mid hover:bg-pink-pale hover:text-pink-brand transition-colors"
                          >
                            {c.label}
                          </NavLink>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <NavLink
                    to={item.to}
                    className={({ isActive }) =>
                      `font-medium py-2 whitespace-nowrap transition-colors ${
                        isActive ? "text-pink-brand" : "text-ink-mid hover:text-pink-brand"
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                )}
              </li>
            ))}
          </ul>

          {/* Donate button */}
          <Link
            to="/get-involved/donate-online"
            className="hidden md:inline-flex items-center gap-2 ml-auto lg:ml-0 shrink-0 whitespace-nowrap bg-pink-brand text-white px-5 py-2.5 rounded-full font-semibold shadow-pink-md hover:bg-pink-mid hover:-translate-y-0.5 transition-all"
          >
            <i className="fas fa-heart"></i> Donate Now
          </Link>

          {/* Burger */}
          <button
            ref={burgerRef}
            className="lg:hidden ml-auto md:ml-3 h-11 w-11 -mr-2 flex items-center justify-center rounded-full text-xl text-pink-brand active:scale-95 transition-transform"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
          >
            <i className={`fas ${mobileOpen ? "fa-xmark" : "fa-bars"}`}></i>
          </button>
        </div>
      </nav>

      {/* ===== MOBILE MENU: full-screen sheet ===== */}
      <div
        id="mobile-menu"
        aria-hidden={!mobileOpen}
        className={`lg:hidden fixed inset-0 z-[1100] transition-[opacity,visibility] duration-300 ${
          mobileOpen ? "visible opacity-100" : "invisible opacity-0 pointer-events-none"
        }`}
      >
        <div
          ref={sheetRef}
          role="dialog"
          aria-modal="true"
          aria-label="Site menu"
          className={`flex h-full w-full flex-col bg-off-white transition-[transform] duration-500 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${
            mobileOpen ? "translate-y-0" : "-translate-y-3"
          }`}
        >
          {/* Sheet header */}
          <div className="shrink-0 nav-gradient border-b border-border-pink px-4 py-3 flex items-center justify-between gap-3">
            <Logo />
            <button
              ref={sheetCloseRef}
              type="button"
              onClick={closeMobile}
              aria-label="Close menu"
              className="h-11 w-11 shrink-0 flex items-center justify-center rounded-full bg-white text-pink-brand shadow-pink-sm text-lg active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-brand"
            >
              <i className="fas fa-xmark"></i>
            </button>
          </div>

          {/* Menu items */}
          <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-2">
            <ul>
              {menu.map((item, i) => {
                const activeGroup = item.children?.some((c) => location.pathname === c.to);
                const isOpen = openDrop === item.label;
                return (
                  <li
                    key={item.label}
                    style={{ transitionDelay: mobileOpen ? `${80 + i * 45}ms` : "0ms" }}
                    className={`transition-[opacity,transform] duration-500 ease-out motion-reduce:transition-none ${
                      mobileOpen ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
                    }`}
                  >
                    {item.children ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setOpenDrop(isOpen ? null : item.label)}
                          aria-expanded={isOpen}
                          className="group flex w-full items-center justify-between gap-4 border-b border-border-pink/80 py-3.5 text-left"
                        >
                          <span
                            className={`font-display text-xl font-semibold transition-colors ${
                              activeGroup || isOpen ? "text-pink-brand" : "text-ink group-hover:text-pink-brand"
                            }`}
                          >
                            {item.label}
                          </span>
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-[11px] transition-[transform,background-color,color,border-color] duration-300 motion-reduce:transition-none ${
                              isOpen
                                ? "rotate-180 border-pink-brand bg-pink-brand text-white"
                                : "border-border-pink bg-pink-pale text-pink-brand"
                            }`}
                          >
                            <i className="fas fa-chevron-down"></i>
                          </span>
                        </button>
                        <div
                          className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${
                            isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                          }`}
                        >
                          <div className="overflow-hidden">
                            <div className="my-2 border-l-2 border-pink-light pl-3">
                              {item.children.map((c) => (
                                <NavLink
                                  key={c.to}
                                  to={c.to}
                                  onClick={closeMobile}
                                  className={({ isActive }) =>
                                    `flex min-h-11 items-center gap-2 py-2 text-[15px] transition-colors ${
                                      isActive
                                        ? "font-semibold text-pink-brand"
                                        : "text-ink-soft hover:text-pink-brand"
                                    }`
                                  }
                                >
                                  {({ isActive }) => (
                                    <>
                                      <span
                                        className={`h-1.5 w-1.5 rounded-full ${
                                          isActive ? "bg-pink-brand" : "bg-border-pink"
                                        }`}
                                      />
                                      {c.label}
                                    </>
                                  )}
                                </NavLink>
                              ))}
                            </div>
                          </div>
                        </div>
                      </>
                    ) : (
                      <NavLink
                        to={item.to}
                        onClick={closeMobile}
                        className={({ isActive }) =>
                          `group flex items-center justify-between gap-4 border-b border-border-pink/80 py-3.5 transition-colors ${
                            isActive ? "text-pink-brand" : "text-ink hover:text-pink-brand"
                          }`
                        }
                      >
                        <span className="font-display text-xl font-semibold">{item.label}</span>
                        <i className="fas fa-arrow-right text-[11px] text-pink-brand/70 transition-transform group-hover:translate-x-1"></i>
                      </NavLink>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Sheet footer */}
          <div className="shrink-0 border-t border-border-pink bg-white px-4 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <Link
              to="/get-involved/donate-online"
              onClick={closeMobile}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-pink-brand px-6 py-4 font-semibold text-white shadow-pink-md active:scale-[0.99] transition-transform"
            >
              <i className="fas fa-heart"></i> Donate Now
            </Link>
            <a
              href="tel:+917039006300"
              className="mt-3 flex items-center justify-center gap-2 py-1 text-[13px] font-medium text-ink-soft hover:text-pink-brand"
            >
              <i className="fas fa-phone text-pink-brand"></i> +91 70390 06300
            </a>
          </div>
        </div>
      </div>
    </>
  );
}

export { Logo };
