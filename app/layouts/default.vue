<script setup lang="ts">
import { jsonLdScript, personJsonLd, websiteJsonLd } from "../../server/lib/seo";

const content = await useContent();
const config = useRuntimeConfig();
// Google Analytics measurement ID (NUXT_PUBLIC_GA_ID, e.g. G-XXXXXXXXXX); empty = Google Analytics is not loaded
const GA_ID = String(config.public.gaId || "").trim();
const site = ((config.public.siteUrl as string) || useRequestURL().origin).replace(/\/+$/, "");

// Site-wide structured data (who the site is about, and what the site is) + analytics on the public site only
useHead({
  script: [personJsonLd(content.value, site), websiteJsonLd(content.value, site)].map((o) => ({
    type: "application/ld+json",
    innerHTML: jsonLdScript(o),
  })),
});
if (/^G-[A-Z0-9]+$/i.test(GA_ID)) {
  useHead({
    script: [
      { src: `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`, async: true },
      {
        innerHTML: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_ID}');`,
      },
    ],
  });
}

// the page zooms into view as the splash screen leaves (once: not again when this layout is shown later)
const splashDone = useState("splash-done", () => false);
const arriving = ref(false);
const footerArriving = ref(false); // the bottom bar follows once the page has arrived
// not when the splash already faded out by itself (scripts very slow): the page is already showing
const splashSkipped = useState("splash-skipped", () => false);
watch(splashDone, (done) => (arriving.value = footerArriving.value = done && content.value.theme.splash && !splashSkipped.value));
</script>

<template>
  <!-- first, so its HTML arrives before the page's: on a slow connection the browser paints what it has so far -->
  <SplashScreen />

  <a
    href="#main"
    class="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-default focus:px-4 focus:py-2 focus:text-highlighted focus:ring-2 focus:ring-primary"
  >
    Skip to content
  </a>

  <UMain
    id="main"
    tabindex="-1"
    class="min-h-0 pb-[var(--footer-space)] outline-none"
    :class="{ 'page-arrive': arriving }"
    @animationend.self="arriving = false"
  >
    <slot />
  </UMain>

  <SiteFooter :class="{ 'footer-arrive': footerArriving }" @animationend.self="footerArriving = false" />
  <SectionPalette />
  <ClickBurst v-if="content.theme.clickBurst" />
</template>
