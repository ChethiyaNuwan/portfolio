<script setup lang="ts">
import { PHONE } from "~/utils/screens";
// Services as a big list of names beside a stage showing the chosen one: what it is, its figures and the projects that
// show it. Up and down scrolling or swiping changes the choice; it also moves on by itself while the section is in view
// and nobody is pointing at it, and never while a project is being viewed. Every service is in the page; only the chosen one is visible.
// Phones and upright tablets have no list: every card is shown in full, and the chosen one moves to the front.
const label = useSectionLabel("services", "Services");
const content = await useContent();
const services = computed(() => content.value.services);
const mask = (src: string) => ({ maskImage: `url(${src})`, WebkitMaskImage: `url(${src})`, maskSize: "contain", WebkitMaskSize: "contain", maskRepeat: "no-repeat", WebkitMaskRepeat: "no-repeat", maskPosition: "center", WebkitMaskPosition: "center" });
const projectsOf = (ids: string[]) => ids.map((id) => content.value.projects.find((p) => p.id === id)).filter((p): p is NonNullable<typeof p> => !!p);

const chosen = ref(0);
const openId = ref<string | null>(null);
const current = computed(() => content.value.projects.find((p) => p.id === openId.value) ?? null);

const TURN_MS = 4000;
const root = ref<HTMLElement>();
const held = ref(false);
let visible = false;
let timer: ReturnType<typeof setInterval> | undefined;
let io: IntersectionObserver | undefined;
const stacked = () => window.matchMedia(PHONE).matches;
const scroller = () => root.value?.closest<HTMLElement>(".stage-panel-scroll");
/** where each card comes in the stack: the chosen one first, the rest following round */
const place = (i: number) => (i - chosen.value + services.value.length) % services.value.length;
// Cards changing places slide there. The new first card is brought into view if the section had been scrolled down.
watch(chosen, async () => {
  if (!stacked() || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return void scroller()?.scrollTo({ top: 0 });
  const cards = [...(root.value?.querySelectorAll<HTMLElement>(".svc-detail") ?? [])];
  const before = cards.map((c) => c.getBoundingClientRect().top);
  await nextTick();
  scroller()?.scrollTo({ top: 0, behavior: "instant" });
  cards.forEach((c, i) => {
    const from = before[i]! - c.getBoundingClientRect().top;
    if (from) c.animate({ translate: [`0 ${from}px`, "0 0"] }, { duration: 550, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" });
  });
});
function restart() {
  clearInterval(timer);
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  timer = setInterval(() => {
    // someone who has scrolled down the stack is reading: the cards stay put
    const reading = stacked() && (scroller()?.scrollTop ?? 0) > 8;
    if (visible && !held.value && !reading && !openId.value && services.value.length) chosen.value = (chosen.value + 1) % services.value.length;
  }, (TURN_MS * 100) / content.value.theme.loopSpeed); // speed set in the admin (Appearance)
}
function choose(i: number) {
  chosen.value = i;
  restart();
}
// scrolling or swiping up and down anywhere in the section moves through the services
useScrollSteps("services", (by) => services.value.length && choose((chosen.value + by + services.value.length) % services.value.length));
function onEnter(e: PointerEvent, i: number) {
  if (e.pointerType === "mouse") choose(i);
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
  clearInterval(timer);
  io?.disconnect();
});
</script>

<template>
  <StagePanel id="services" :label="label">
    <div class="flex min-h-full flex-col gap-8">
      <PanelHead id="services" :title="label">
        <p class="max-w-sm text-lg text-muted">What I can build for you. Scroll up or down, or pick one, to see the work behind it.</p>
      </PanelHead>
      <div ref="root" class="svc" v-bind="hold">
        <div class="svc-names" role="tablist" aria-label="Services" aria-orientation="vertical" @keydown.up="onArrow($event, -1)" @keydown.down="onArrow($event, 1)">
          <button
            v-for="(s, i) in services"
            :id="`svc-tab-${s.id}`"
            :key="s.id"
            type="button"
            role="tab"
            class="svc-name"
            :class="{ 'is-on': chosen === i }"
            :aria-selected="chosen === i"
            :aria-controls="`svc-${s.id}`"
            :tabindex="chosen === i ? 0 : -1"
            @click="choose(i)"
            @pointerenter="onEnter($event, i)"
          >
            {{ s.title }}
          </button>
        </div>

        <div class="svc-stage">
          <article v-for="(s, i) in services" :id="`svc-${s.id}`" :key="s.id" role="tabpanel" class="svc-detail" :class="{ 'is-on': chosen === i }" :style="{ zIndex: chosen === i ? services.length + 1 : i + 1, order: place(i) }" :aria-labelledby="`svc-tab-${s.id}`">
            <header class="svc-head" @click="choose(i)">
              <span class="svc-icon" aria-hidden="true"><span :style="mask(s.icon)" /></span>
              <!-- phones: the header brings its card to the front; wider screens have the highlighted name in the list, so
                   the name is only read out there -->
              <h3 class="svc-head-name">
                <span class="svc-head-text">{{ s.title }}</span>
                <button type="button" class="svc-head-button" :aria-current="chosen === i ? 'true' : undefined">{{ s.title }}</button>
              </h3>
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
    </div>
  </StagePanel>
</template>
