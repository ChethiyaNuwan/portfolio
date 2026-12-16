// PostHog: page views, session replay, and the events that show what visitors care about.
//  - session replay (inputs masked), autocapture, page views and GeoIP location (PostHog enriches each event from the
//    visitor's IP: country, region and city) are PostHog's own;
//  - clicks on the CV, held hovers, mail links, social/outbound links and anything marked data-track are sent as named events;
//  - section_view / section_dwell record which sections hold attention and for how long (time only counts while the
//    tab is visible).
// Production builds only: nothing loads on the dev server, without NUXT_PUBLIC_POSTHOG_KEY, on /admin, or for browsers
// that ask not to be tracked. Events carry environment: production, which tells them from older dev recordings. Open the site
// once with ?notrack to exclude your own browser (?track turns it back on).
import { createDwell } from "~/utils/dwell";
import { createHover } from "~/utils/hover";
import { setTrackSink, track } from "~/utils/track";

const OPT_OUT = "ph-opt-out";

export default defineNuxtPlugin(() => {
  const { posthogKey, posthogHost } = useRuntimeConfig().public;
  if (import.meta.dev || !posthogKey) return; // never from the dev server

  const url = new URL(location.href);
  if (url.searchParams.has("notrack")) localStorage.setItem(OPT_OUT, "1");
  if (url.searchParams.has("track")) localStorage.removeItem(OPT_OUT);
  if (localStorage.getItem(OPT_OUT) || url.pathname.startsWith("/admin")) return;
  if (navigator.doNotTrack === "1") return;

  const start = async () => {
    const { default: posthog } = await import("posthog-js");
    posthog.init(posthogKey, {
      api_host: posthogHost || "https://us.i.posthog.com",
      defaults: "2025-05-24", // page views on client-side navigation, current recommended behaviour
      person_profiles: "identified_only", // anonymous visitors do not become paid person profiles
      // Keep this site's visitor, session and consent to itself. Otherwise another app on a sibling subdomain using the
      // same PostHog project shares them through a domain-wide cookie, and visits here appear in PostHog as that app's
      // user, merged into its session recording.
      persistence_name: "portfolio",
      consent_persistence_name: "portfolio_ph_consent",
      cross_subdomain_cookie: false,
      respect_dnt: true,
      capture_pageview: "history_change",
      capture_pageleave: true,
      autocapture: true,
      session_recording: { maskAllInputs: true, maskTextSelector: undefined },
      loaded: (ph) => {
        // extra location hints next to PostHog's IP lookup: the visitor's own time zone and languages
        ph.register({ environment: "production", tz: Intl.DateTimeFormat().resolvedOptions().timeZone, langs: navigator.languages?.join(",") });
      },
    });
    setTrackSink((event, props) => posthog.capture(event, props, { transport: "sendBeacon" }));

    // section_view / section_dwell (see utils/dwell.ts); no section is in view away from the home page
    const { activeId } = useStageState();
    const dwell = createDwell({ now: () => performance.now(), visible: () => document.visibilityState === "visible", send: track });
    watch(activeId, (id) => dwell.enter(id), { immediate: true });
    document.addEventListener("visibilitychange", dwell.visibility);
    window.addEventListener("pagehide", dwell.flush);

    // What visitors stop on with a mouse (see utils/hover.ts): elements marked data-hover="kind" data-hover-name="…"
    const hover = createHover({
      send: (item) => track("item_hover", { ...item, section: dwell.current() }),
      wait: (fn, ms) => {
        const t = setTimeout(fn, ms);
        return () => clearTimeout(t);
      },
    });
    document.addEventListener("pointerover", (e) => {
      const el = e.pointerType === "touch" ? null : (e.target as Element | null)?.closest<HTMLElement>("[data-hover]");
      hover.over(el?.dataset.hoverName ? { kind: el.dataset.hover!, name: el.dataset.hoverName } : null);
    });
    document.documentElement.addEventListener("pointerleave", () => hover.over(null));

    // Clicks that matter. data-track="name" on an element names the event (data-track-xyz="…" adds a property xyz);
    // otherwise opening the CV, mail links and links to other sites are recognised from the link itself.
    document.addEventListener(
      "click",
      (e) => {
        const el = (e.target as Element | null)?.closest<HTMLElement>("a, button, [data-track]");
        if (!el) return;
        const props: Record<string, string> = { section: dwell.current() };
        const tagged = el.closest<HTMLElement>("[data-track]");
        for (const [k, v] of Object.entries((tagged ?? el).dataset)) if (k.startsWith("track") && k !== "track" && v) props[k.slice(5).toLowerCase()] = v;
        if (tagged?.dataset.track) return track(tagged.dataset.track, props);
        if (!(el instanceof HTMLAnchorElement)) return;
        const href = el.getAttribute("href") ?? "";
        if (href.startsWith("mailto:")) return track("email_click", props);
        if (href === "/cv" || href.startsWith("/cv?")) return track("cv_open", props);
        if (href.startsWith("tel:")) return track("phone_click", props);
        if (el.host && el.host !== location.host) track("outbound_click", { ...props, host: el.host, label: el.getAttribute("aria-label") ?? el.textContent?.trim().slice(0, 40) ?? "" });
      },
      { capture: true },
    );
  };

  // start when the browser is idle; the page has often finished loading by the time this plugin runs, so do not wait for "load"
  const later = () => ("requestIdleCallback" in window ? requestIdleCallback(start, { timeout: 3000 }) : setTimeout(start, 1500));
  const begin = () => (document.readyState === "complete" ? later() : window.addEventListener("load", later, { once: true }));

  // ...but not while the splash screen is up or zooming away: the session recorder starts with a full snapshot of the
  // page, heavy work that would land on the zoom and make it stutter. It starts once the page has arrived (or after
  // 15s whatever happens, for pages without the splash screen).
  const splashDone = useState("splash-done", () => false);
  let started = false;
  const once = () => !started && ((started = true), begin());
  if (splashDone.value) once();
  else {
    watch(splashDone, (done) => done && setTimeout(once, 1500), { once: true });
    setTimeout(once, 15000);
  }
});
