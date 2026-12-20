import { useEffect, useLayoutEffect, useRef, useState } from "react";

// Hash routes: "#/", "#/?section=about" and "#/project/<slug>".
export function readRoute() {
  const hash = window.location.hash.replace(/^#\/?/, "");
  if (hash.startsWith("project/")) return { type: "project", slug: hash.split(/[/?]/)[1] };
  return { type: "home", section: new URLSearchParams(hash.split("?")[1] || "").get("section") };
}

let homeScroll = 0; // where the visitor was on the home page before opening a project
let intent = null; // set by a click, so it can be told apart from the browser's Back button

const scrollToSection = (id, behavior) => document.getElementById(id)?.scrollIntoView({ behavior });
const motion = () => (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth");

// Click handler for links to the home page or one of its sections. It always scrolls,
// even when the address already matches the link.
export function goHome(event, section) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.button) return;
  event.preventDefault();
  const hash = section ? `#/?section=${section}` : "#/";
  if (readRoute().type === "home") {
    window.history.replaceState(null, "", hash);
    if (section) scrollToSection(section, motion());
    else window.scrollTo({ top: 0, behavior: motion() });
  } else {
    intent = section ? "section" : "top";
    window.location.hash = hash.slice(1);
  }
}

// Returns to the project list where the visitor left it.
export function goBackToProjects(event) {
  if (homeScroll) return; // the plain "#/" link restores the saved position
  goHome(event, "projects");
}

export function useRoute() {
  const [route, setRoute] = useState(readRoute);
  const previous = useRef(null);

  useEffect(() => {
    window.history.scrollRestoration = "manual";
    const onHash = () => setRoute(readRoute());
    const onScroll = () => {
      if (readRoute().type === "home") homeScroll = window.scrollY;
    };
    window.addEventListener("hashchange", onHash);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  useLayoutEffect(() => {
    const from = previous.current;
    const saved = homeScroll;
    const wanted = intent;
    previous.current = route;
    intent = null;
    if (route.type === "project") {
      window.scrollTo({ top: 0, behavior: "instant" });
      if (from) document.getElementById("main")?.focus({ preventScroll: true });
    } else if (from?.type === "project" && !wanted) {
      window.scrollTo({ top: saved, behavior: "instant" });
    } else if (route.section) {
      scrollToSection(route.section, "instant");
      // Web fonts can change the height of the content above the section.
      if (!from) document.fonts?.ready.then(() => scrollToSection(route.section, "instant"));
    } else if (from) {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [route]);

  return route;
}

// The id of the home section currently under the header.
export function useActiveSection(ids, enabled) {
  const [active, setActive] = useState(null);
  useEffect(() => {
    if (!enabled) return undefined;
    const update = () => {
      const line = window.innerHeight * 0.35;
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      const passed = ids.filter((id) => document.getElementById(id)?.getBoundingClientRect().top <= line);
      setActive(atEnd ? ids.at(-1) : (passed.at(-1) ?? null));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [ids, enabled]);
  return enabled ? active : null;
}
