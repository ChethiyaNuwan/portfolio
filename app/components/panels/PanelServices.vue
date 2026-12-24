<script setup lang="ts">
import { PHONE } from "~/utils/screens";
import { windowStart } from "~/utils/serviceWindow";
// Services as a big list of names beside a stage showing the chosen one: what it is, its figures and the projects that
// show it. Up and down scrolling or swiping changes the choice; it also moves on by itself while the section is in view
// and nobody is pointing at it, and never while a project is being viewed. Every service is in the page; only the chosen one is visible.
const label = useSectionLabel("services", "Services");
const content = await useContent();
const services = computed(() => content.value.services);
const mask = (src: string) => ({ maskImage: `url(${src})`, WebkitMaskImage: `url(${src})`, maskSize: "contain", WebkitMaskSize: "contain", maskRepeat: "no-repeat", WebkitMaskRepeat: "no-repeat", maskPosition: "center", WebkitMaskPosition: "center" });
const projectsOf = (ids: string[]) => ids.map((id) => content.value.projects.find((p) => p.id === id)).filter((p): p is NonNullable<typeof p> => !!p);

const chosen = ref(0);
// wide screens list three names at a time, so the list never outgrows the screen
const SHOWN = 3;
const start = ref(0);
watch(chosen, (c) => (start.value = windowStart(start.value, c, services.value.length, SHOWN)));
const isAway = (i: number) => services.value.length > SHOWN && (i < start.value || i >= start.value + SHOWN);
const openId = ref<string | null>(null);
const current = computed(() => content.value.projects.find((p) => p.id === openId.value) ?? null);

const TURN_MS = 4000;
const root = ref<HTMLElement>();
const held = ref(false);
let visible = false;
let timer: ReturnType<typeof setInterval> | undefined;
let io: IntersectionObserver | undefined;

const panelScroll = () => root.value?.closest<HTMLElement>(".stage-panel-scroll") ?? null;

// Phones and upright tablets: the cards are a pack. The chosen one is at the front, at the bottom, and the titles of the
// others peek out above it; the next to come is at the back. This is each card's place, from 0 at the back.
const place = (i: number) => (i - chosen.value - 1 + services.value.length * 2) % services.value.length;
// cards changing places slide smoothly on the GPU without fighting in-flight animations
watch(chosen, async () => {
  if (!window.matchMedia(PHONE).matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const cards = [...(root.value?.querySelectorAll<HTMLElement>(".svc-detail") ?? [])];
  for (const c of cards) c.getAnimations().forEach((a) => a.cancel());
  const before = cards.map((c) => c.getBoundingClientRect().top);
  await nextTick();
  cards.forEach((c, i) => {
    const from = before[i]! - c.getBoundingClientRect().top;
    if (from) c.animate({ translate: [`0 ${from}px`, "0 0"] }, { duration: 420, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
  });
  const scroller = panelScroll();
  if (scroller && scroller.scrollTop > 0) scroller.scrollTo({ top: 0, behavior: "smooth" });
});
function restart(delayMs = (TURN_MS * 100) / content.value.theme.loopSpeed) {
  clearTimeout(timer);
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const stepMs = (TURN_MS * 100) / content.value.theme.loopSpeed;
  const schedule = (wait: number) => {
    timer = setTimeout(() => {
      const scrolled = (panelScroll()?.scrollTop ?? 0) > 12;
      if (visible && !held.value && !openId.value && !scrolled && services.value.length) chosen.value = (chosen.value + 1) % services.value.length;
      schedule(stepMs);
    }, wait);
  };
  schedule(delayMs);
}
function choose(i: number) {
  chosen.value = i;
  // Give manual picks extra time before auto-advancing so touch visitors can read tall cards
  restart(Math.max(10000, (TURN_MS * 100) / content.value.theme.loopSpeed));
}
// scrolling or swiping up and down anywhere in the section moves through the services
useScrollSteps("services", (by) => services.value.length && choose((chosen.value + by + services.value.length) % services.value.length));
let hoverTimer: ReturnType<typeof setTimeout> | undefined;
function onEnter(e: PointerEvent, i: number) {
  if (e.pointerType !== "mouse" || chosen.value === i) return;
  clearTimeout(hoverTimer);
  hoverTimer = setTimeout(() => choose(i), 90);
}
function onLeave() {
  clearTimeout(hoverTimer);
}
function onArrow(e: KeyboardEvent, by: 1 | -1) {
  e.preventDefault();
  e.stopPropagation();
  choose((chosen.value + by + services.value.length) % services.value.length);
  nextTick(() => root.value?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus());
}
const hold = {
  onPointerenter: (e: PointerEvent) => e.pointerType === "mouse" && (held.value = true),
  onPointerleave: () => (held.value = false),
  onFocusin: (e: FocusEvent) => (held.value = (e.target as HTMLElement).matches(":focus-visible")),
  onFocusout: () => (held.value = false),
};

onMounted(() => {
  io = new IntersectionObserver(([entry]) => (visible = !!entry?.isIntersecting), { threshold: 0.3 });
  if (root.value) io.observe(root.value);
  restart();
});
onBeforeUnmount(() => {
  clearTimeout(timer);
  clearTimeout(hoverTimer);
  io?.disconnect();
});
</script>

<template>
  <PanelSection id="services" :label="label" description="What I can build for you. Scroll up or down, or pick one, to see the work behind it.">
    <div ref="root" class="svc" v-bind="hold">
      <div class="svc-names" role="tablist" aria-label="Services" aria-orientation="vertical" @keydown.up="onArrow($event, -1)" @keydown.down="onArrow($event, 1)">
        <button
          v-for="(s, i) in services"
          :id="`svc-tab-${s.id}`"
          :key="s.id"
          type="button"
          role="tab"
          class="svc-name"
          :class="{ 'is-on': chosen === i, 'is-away': isAway(i) }"
          :aria-selected="chosen === i"
          :aria-controls="`svc-${s.id}`"
          :tabindex="chosen === i ? 0 : -1"
          data-hover="service"
          :data-hover-name="s.title"
          @click="choose(i)"
          @pointerenter="onEnter($event, i)"
          @pointerleave="onLeave"
        >
          {{ s.title }}
        </button>
      </div>

      <div class="svc-stage">
        <article v-for="(s, i) in services" :id="`svc-${s.id}`" :key="s.id" role="tabpanel" class="svc-detail" :class="{ 'is-on': chosen === i, 'is-back': place(i) === 0 }" :style="{ zIndex: place(i) + 1, order: place(i), '--depth': services.length - 1 - place(i) }" :aria-labelledby="`svc-tab-${s.id}`">
          <header class="svc-head" @click="choose(i)">
            <span class="svc-icon" aria-hidden="true"><span :style="mask(s.icon)" /></span>
            <!-- phones: the header is the way to open a card; wider screens have the highlighted name in the list, so
                 the name is only read out there -->
            <h3 class="svc-head-name">
              <span class="svc-head-text">{{ s.title }}</span>
              <button type="button" class="svc-head-button" :aria-expanded="chosen === i">{{ s.title }}</button>
            </h3>
            <UIcon name="i-lucide-chevron-down" class="svc-head-chevron" aria-hidden="true" />
          </header>
          <div class="svc-body">
            <div>
              <p class="svc-about">{{ s.description }}</p>
              <dl v-if="s.completedWorks || s.experience" class="svc-figures">
                <div v-if="s.completedWorks">
                  <dd>{{ s.completedWorks }}</dd>
                  <dt>Completed works</dt>
                </div>
                <div v-if="s.experience">
                  <dd>{{ s.experience }}</dd>
                  <dt>Years of experience</dt>
                </div>
              </dl>
              <ul v-if="projectsOf(s.projects).length" class="svc-projects" aria-label="Projects">
                <li v-for="p in projectsOf(s.projects)" :key="p.id">
                  <button type="button" class="svc-project" @click="openId = p.id">
                    <img :src="p.image" alt="" loading="lazy" />
                    <span>{{ p.title }}</span>
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </article>
      </div>
    </div>
    <ProjectDetails :project="current" @close="openId = null" />
  </PanelSection>
</template>
