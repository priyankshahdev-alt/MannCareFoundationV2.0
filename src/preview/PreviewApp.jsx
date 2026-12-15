import { useEffect, useMemo, useRef, useState } from "react";
import { Route, Routes } from "react-router-dom";
import Layout from "../layout/Layout";
import { StaticContentProvider } from "../content/ContentProvider";

import Home from "../pages/Home";
import OurStory from "../pages/about/OurStory";
import OurTeam from "../pages/about/OurTeam";
import LegalCertificate from "../pages/about/LegalCertificate";
import ProjectDetail from "../pages/projects/ProjectDetail";
import IndividualSupport from "../pages/getInvolved/IndividualSupport";
import CorporatePartnership from "../pages/getInvolved/CorporatePartnership";
import DonateOnline from "../pages/getInvolved/DonateOnline";
import Career from "../pages/getInvolved/Career";
import Media from "../pages/Media";
import GetInTouch from "../pages/contact/GetInTouch";
import PrivacyPolicy from "../pages/contact/PrivacyPolicy";

function PreviewRoutes({ path }) {
  // The iframe URL is /preview, so the overridden location must stay under /preview.
  // Every public URL is mounted below that prefix while staying invisible to the user.
  const previewLocation = path === "/" ? "/preview" : `/preview${path}`;
  return (
    <Routes location={previewLocation}>
      <Route path="/" element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="about/our-story" element={<OurStory />} />
        <Route path="about/our-team" element={<OurTeam />} />
        <Route path="about/legal-certificate" element={<LegalCertificate />} />
        <Route path="projects/:slug" element={<ProjectDetail />} />
        <Route path="get-involved/individual-support" element={<IndividualSupport />} />
        <Route path="get-involved/corporate-partnership" element={<CorporatePartnership />} />
        <Route path="get-involved/donate-online" element={<DonateOnline />} />
        <Route path="get-involved/career" element={<Career />} />
        <Route path="media" element={<Media />} />
        <Route path="contact/get-in-touch" element={<GetInTouch />} />
        <Route path="contact/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="*" element={<Home />} />
      </Route>
    </Routes>
  );
}

/**
 * Same-origin preview iframe target. Receives the admin draft through postMessage
 * and renders the real public pages with StaticContentProvider (no Realtime client).
 */
export default function PreviewApp() {
  const [state, setState] = useState({ sections: null, path: "/", activeKey: null });
  const loaded = Boolean(state.sections);
  const scrollRef = useRef("");

  useEffect(() => {
    document.title = "Live preview · MANN Care Admin";
    const onMessage = (event) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data;
      if (!data || data.type !== "mcf-preview-state") return;
      if (!data.sections || typeof data.sections !== "object") return;
      setState({
        sections: data.sections,
        path: typeof data.path === "string" && data.path.startsWith("/") ? data.path : "/",
        activeKey: typeof data.activeKey === "string" ? data.activeKey : null,
      });
    };
    window.addEventListener("message", onMessage);
    window.parent.postMessage({ type: "mcf-preview-ready" }, window.location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  // Scroll to the section being edited only when the page or selected section changes.
  useEffect(() => {
    if (!loaded) return undefined;
    const tick = `${state.path}|${state.activeKey || ""}`;
    if (scrollRef.current === tick) return undefined;
    scrollRef.current = tick;
    const timer = setTimeout(() => {
      let target = null;
      if (state.activeKey) {
        const escaped = window.CSS?.escape ? window.CSS.escape(state.activeKey) : state.activeKey.replace(/["\\]/g, "\\$&");
        target = document.querySelector(`[data-section-key="${escaped}"]`);
      }
      if (target) {
        target.scrollIntoView({ behavior: "auto", block: "start" });
      } else {
        window.scrollTo(0, 0);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [loaded, state.path, state.activeKey]);

  const content = useMemo(() => state.sections, [state.sections]);

  if (!loaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-off-white text-sm text-ink-soft">
        Preparing preview…
      </div>
    );
  }

  return (
    <div
      className="preview-shell"
      onClickCapture={(event) => {
        const anchor = event.target.closest?.("a");
        if (anchor) {
          event.preventDefault();
          event.stopPropagation();
        }
      }}
    >
      <StaticContentProvider sections={content}>
        <PreviewRoutes path={state.path} />
      </StaticContentProvider>
    </div>
  );
}
