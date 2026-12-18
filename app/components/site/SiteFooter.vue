<script setup lang="ts">
import { socialIconMap } from "~/utils/icons";
import { sectionLink, shownSections } from "~/utils/sections";
import type { Post } from "../../../server/lib/blog";
import { tickHaptic } from "~/utils/haptics";

// Always-visible bar: the progress line and section navigation on the home page, page links elsewhere,
// plus the theme toggle and contact button.
const content = await useContent();
const route = useRoute();
const { panels, activeId, progress, mode, tickCount } = useStageState();

const navEl = ref<HTMLElement>();

// Away from the home page the bar lists the same sections, as links back to them
const { data: posts } = await useFetch<Post[]>("/api/blog", { key: "blog", default: () => [] });
const pageLinks = computed(() => shownSections(content.value.sections, content.value, posts.value?.length ?? 0).map((s) => ({ id: s.id, label: s.label, to: sectionLink(s.id) })));
const isHere = (id: string) => (id === "work" && route.path.startsWith("/work/")) || (id === "contact" && route.path === "/contact");

// A project's own page: phones get a way back instead of the links. It returns to where the visitor came from, or to
// the projects when they arrived straight from a shared link (or from another project).
const onProject = computed(() => route.path.startsWith("/work/"));
const router = useRouter();
function goBack() {
  const from = String(window.history.state?.back ?? "");
  if (from && !from.startsWith("/work/")) router.back();
  else router.push("/#work");
}

// On narrow screens the link row scrolls: keep the active link centred so it is never off-screen.
watch([activeId, () => route.path], async () => {
  await nextTick();
  const nav = navEl.value;
  const a = nav?.querySelector<HTMLElement>("[aria-current]");
  if (nav && a && nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: a.offsetLeft - nav.clientWidth / 2 + a.offsetWidth / 2, behavior: "smooth" });
});

const activeIndex = computed(() => panels.value.findIndex((p) => p.id === activeId.value));
const activeLabel = computed(() => panels.value[activeIndex.value]?.label ?? "");
function step(dir: 1 | -1) {
  const t = panels.value[activeIndex.value + dir];
  if (t) stageJump(t.id);
}

// Phones: drag along the dots to move through the sections, one tick (and one vibration) per step
const SWIPE_STEP = 38;
let swipe: { x: number; id: number; at: number } | null = null;
let swiped = false;
function onSwipeDown(e: PointerEvent) {
  swipe = { x: e.clientX, id: e.pointerId, at: Math.max(0, activeIndex.value) };
  swiped = false;
}
function onSwipeMove(e: PointerEvent) {
  if (!swipe || e.pointerId !== swipe.id) return;
  const dx = e.clientX - swipe.x;
  if (Math.abs(dx) < SWIPE_STEP) return;
  const dir = dx < 0 ? 1 : -1;
  swipe.x = e.clientX;
  swiped = true;
  const t = panels.value[swipe.at + dir]; // the section the swipe has reached, not the one still scrolling into view
  if (t) {
    swipe.at += dir;
    stageJump(t.id);
    tickHaptic("tick");
  } else tickHaptic("bump");
}
function onSwipeEnd() {
  swipe = null;
}
function onSwipeClick(e: MouseEvent) {
  if (swiped) {
    e.preventDefault();
    e.stopPropagation();
    swiped = false;
  }
}

const sectionMode = computed(() => route.path === "/" && panels.value.length > 0);

// "Get in touch" takes you to the contact section when this page has one, otherwise it opens a mail
const hasContact = computed(() => sectionMode.value && panels.value.some((p) => p.id === "contact"));
const touchHref = computed(() => (hasContact.value ? "#contact" : `mailto:${content.value.profile.email}`));
function goTouch(e: MouseEvent) {
  if (!hasContact.value || mode.value === "page") return;
  e.preventDefault();
  stageJump("contact");
}

function goSection(e: MouseEvent, id: string) {
  if (mode.value === "page") return; // plain vertical page: normal in-page anchor
  e.preventDefault();
  stageJump(id);
}
</script>

<template>
  <footer class="site-footer fixed inset-x-0 bottom-0 z-50 bg-default/85 backdrop-blur-md" style="padding-bottom: env(safe-area-inset-bottom, 0px)">
    <div class="absolute inset-x-0 top-0 h-[2px]" aria-hidden="true">
      <div v-if="sectionMode && mode !== 'page' && activeId !== 'intro'" :key="tickCount" class="tick-line origin-left bg-primary" :style="{ transform: `scaleX(${progress})` }" />
    </div>

    <div class="mx-auto grid h-[var(--footer-h)] max-w-[120rem] grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-1 px-2 md:px-6 md:grid-cols-[auto_minmax(0,1fr)_auto] md:gap-3 lg:grid-cols-[1fr_auto_1fr] lg:gap-6">
      <!-- left: name and social links -->
      <div class="flex items-center gap-2">
        <ThemeToggle class="tap md:hidden" />
        <NuxtLink to="/" class="hidden max-w-56 shrink-0 truncate font-display text-base font-semibold tracking-tight text-highlighted md:block">
          <img v-if="content.theme.logo" :src="content.theme.logo" :alt="content.profile.name" class="h-7 w-auto max-w-40 object-contain" />
          <template v-else>{{ content.profile.name }}</template>
        </NuxtLink>
        <div class="flex items-center">
          <UTooltip v-for="s in content.socials" :key="s.id" :text="s.title" :content="{ side: 'top', sideOffset: 8 }">
            <UButton
              :to="s.link"
              target="_blank"
              rel="noopener noreferrer"
              :icon="socialIconMap[s.icon]"
              :aria-label="s.title"
              color="neutral"
              variant="ghost"
              size="sm"
              class="footer-social hidden md:inline-flex"
            />
          </UTooltip>
        </div>
      </div>

      <!-- centre: sections of the page (home) or pages of the site (elsewhere) -->
      <!-- phones: previous / active label + fixed-spacing dot track / next -->
      <div v-if="sectionMode && mode !== 'page'" class="flex min-w-0 touch-none select-none items-center justify-between gap-1 md:hidden" @pointerdown="onSwipeDown" @pointermove="onSwipeMove" @pointerup="onSwipeEnd" @pointercancel="onSwipeEnd" @click.capture="onSwipeClick">
        <UButton icon="i-lucide-chevron-left" color="neutral" variant="ghost" size="sm" class="tap shrink-0" aria-label="Previous section" :disabled="activeIndex <= 0" @click="step(-1)" />
        <div class="flex min-w-0 flex-1 flex-col items-center justify-center gap-1">
          <span class="footer-glow max-w-full truncate px-2.5 py-0.5 text-xs font-medium leading-tight text-highlighted" aria-live="polite">{{ activeLabel }}</span>
          <ul class="flex items-center justify-center">
            <li v-for="p in panels" :key="p.id" class="flex">
              <a :href="`#${p.id}`" class="flex h-4 w-5 items-center justify-center" :aria-label="p.label" :aria-current="activeId === p.id ? 'true' : undefined" @click="goSection($event, p.id)">
                <span class="block h-1.5 rounded-full transition-all duration-300" :class="activeId === p.id ? 'w-3.5 bg-primary' : 'w-1.5 bg-[var(--ui-border-accented)]'" />
              </a>
            </li>
          </ul>
        </div>
        <UButton icon="i-lucide-chevron-right" color="neutral" variant="ghost" size="sm" class="tap shrink-0" aria-label="Next section" :disabled="activeIndex >= panels.length - 1" @click="step(1)" />
      </div>
      <nav v-if="sectionMode" ref="navEl" class="footer-nav min-w-0 overflow-x-auto px-3 py-2" :class="mode !== 'page' && 'max-md:hidden'" aria-label="Sections on this page">
        <ul class="footer-nav-list flex items-center justify-start gap-x-1 whitespace-nowrap lg:justify-center">
          <li v-for="p in panels" :key="p.id">
            <a
              :href="`#${p.id}`"
              class="footer-link text-sm"
              :class="activeId === p.id ? 'text-highlighted' : 'text-muted hover:text-highlighted'"
              :aria-current="activeId === p.id ? 'true' : undefined"
              @click="goSection($event, p.id)"
            >
              <DecodeText :text="p.label" />
            </a>
          </li>
        </ul>
      </nav>
      <!-- elsewhere: the same sections; on phones a project's page has a back button in their place -->
      <div v-else class="flex min-w-0 items-center justify-center">
        <UButton v-if="onProject" icon="i-lucide-arrow-left" label="Back" color="neutral" variant="ghost" class="tap md:hidden" @click="goBack" />
        <nav ref="navEl" class="footer-nav min-w-0 flex-1 overflow-x-auto px-3 py-2" :class="onProject && 'max-md:hidden'" aria-label="Primary">
          <ul class="footer-nav-list flex items-center justify-start gap-x-1 whitespace-nowrap lg:justify-center">
            <li v-for="item in pageLinks" :key="item.id">
              <NuxtLink :to="item.to" class="footer-link text-sm" :class="isHere(item.id) ? 'text-highlighted' : 'text-muted hover:text-highlighted'" :aria-current="isHere(item.id) ? 'page' : undefined">
                <DecodeText :text="item.label" />
              </NuxtLink>
            </li>
          </ul>
        </nav>
      </div>

      <!-- right: contact and theme -->
      <div class="flex items-center justify-end gap-1">
        <div class="mr-3"><KeybindingTicker /></div>
        <UButton data-track="contact_click" data-track-from="footer" :href="touchHref" @click="goTouch" size="sm" class="tap hidden md:inline-flex"><DecodeText text="Get in touch" /></UButton>
        <UButton data-track="contact_click" data-track-from="footer" :href="touchHref" icon="i-lucide-send" aria-label="Get in touch" @click="goTouch" size="sm" class="tap md:hidden" />
        <ThemeToggle class="tap max-md:hidden" />
      </div>
    </div>
  </footer>
</template>
