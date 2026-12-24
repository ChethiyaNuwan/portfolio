<script setup lang="ts">
import { PHONE, WIDE } from "~/utils/screens";
import { tickHaptic } from "~/utils/haptics";
// Services as a column of round icons on the left, with a card showing the chosen one: what it is, its figures and the
// projects that show it. On phones, pulling past the end of a card and holding moves to the next; it also moves on by itself after a while
// of nobody touching it, while the section is in view, and never while a project is being viewed. Every service is in the page; only the chosen one is visible.
const label = useSectionLabel("services", "Services");
const content = await useContent();
// Side-by-side sections and phones: the section fits the screen and only the card's content scrolls. Otherwise (very short
// windows, reduced motion, before scripts start) it is a plain page.
const { mode } = useStageState();
const spatial = computed(() => mode.value === "sideways");
const services = computed(() => content.value.services);
const mask = (src: string) => ({ maskImage: `url(${src})`, WebkitMaskImage: `url(${src})`, maskSize: "contain", WebkitMaskSize: "contain", maskRepeat: "no-repeat", WebkitMaskRepeat: "no-repeat", maskPosition: "center", WebkitMaskPosition: "center" });
const projectsOf = (ids: string[]) => ids.map((id) => content.value.projects.find((p) => p.id === id)).filter((p): p is NonNullable<typeof p> => !!p);

const chosen = ref(0);
const openId = ref<string | null>(null);
const current = computed(() => content.value.projects.find((p) => p.id === openId.value) ?? null);

const TURN_MS = 4000;
const IDLE_MS = 30_000;
const root = ref<HTMLElement>();
const held = ref(false);
// Changing by itself starts after a while with nobody touching, hovering or picking, and stops at the next touch. While it
// runs, a ring fills around the chosen icon to show how long until the next one.
const autoOn = ref(false);
const stepMs = computed(() => (TURN_MS * 100) / content.value.theme.loopSpeed);
let visible = false;
let timer: ReturnType<typeof setTimeout> | undefined;
let idleTimer: ReturnType<typeof setTimeout> | undefined;
let io: IntersectionObserver | undefined;

const panelScroll = () => root.value?.closest<HTMLElement>(".stage-panel-scroll") ?? null;

// Phones and upright tablets: the services are a column of round icons on the left, with the chosen one's card beside
// it. Choosing one brings its icon into view and the card back to the top.
watch(chosen, async () => {
  if (!window.matchMedia(PHONE).matches) return;
  await nextTick();
  root.value?.querySelector<HTMLElement>(".svc-name.is-on")?.scrollIntoView({ inline: "nearest", block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  const scroller = panelScroll();
  if (scroller && scroller.scrollTop > 0) scroller.scrollTo({ top: 0, behavior: "smooth" });
});
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const canRun = () => visible && !held.value && !openId.value && services.value.length > 1;
/** the visitor did something: stop, and start counting the quiet again */
function rest() {
  autoOn.value = false;
  clearTimeout(timer);
  clearTimeout(idleTimer);
  if (!reduced()) idleTimer = setTimeout(begin, IDLE_MS);
}
function begin() {
  if (!canRun()) return void (idleTimer = setTimeout(begin, 3000));
  autoOn.value = true;
  step();
}
function step() {
  timer = setTimeout(() => {
    if (!canRun()) return rest();
    chosen.value = (chosen.value + 1) % services.value.length;
    step();
  }, stepMs.value);
}
function choose(i: number) {
  chosen.value = i;
  rest();
}
// Phones: reaching the end of a card does not move on by itself, since that happens by accident while reading. Pull past
// the end (or the top) and hold for a moment instead: a bar fills, and the next (or previous) service opens.
const HOLD_MS = 700;
const PULL_PX = 36;
const pull = reactive({ dir: 0 as 0 | 1 | -1 });
const pullTitle = computed(() => (pull.dir && services.value.length ? services.value[(chosen.value + pull.dir + services.value.length) % services.value.length]?.title : ""));
let touchY = 0;
let fired = false;
let holdTimer: ReturnType<typeof setTimeout> | undefined;
function endPull() {
  clearTimeout(holdTimer);
  pull.dir = 0;
}
function onTouchStart(e: TouchEvent) {
  touchY = e.touches[0]?.clientY ?? 0;
  fired = false;
  endPull();
}
function onTouchMove(e: TouchEvent) {
  const card = root.value?.querySelector<HTMLElement>(".svc-detail.is-on");
  const t = e.touches[0];
  if (fired || !t || !card || services.value.length < 2 || !window.matchMedia(PHONE).matches) return;
  const dy = t.clientY - touchY;
  const atEnd = card.scrollTop + card.clientHeight >= card.scrollHeight - 2;
  const atStart = card.scrollTop <= 1;
  const dir = dy < -PULL_PX && atEnd ? 1 : dy > PULL_PX && atStart ? -1 : 0;
  if (dir === pull.dir) return;
  clearTimeout(holdTimer);
  pull.dir = dir;
  if (!dir) return;
  holdTimer = setTimeout(() => {
    fired = true;
    choose((chosen.value + dir + services.value.length) % services.value.length);
    tickHaptic("tick");
    endPull();
  }, HOLD_MS);
}
// Wide screens: the row of projects is a single line, and the wheel moves it sideways (until it reaches an end)
function markRow(row: HTMLElement) {
  const room = row.scrollWidth - row.clientWidth;
  row.dataset.start = String(row.scrollLeft <= 1);
  row.dataset.end = String(row.scrollLeft >= room - 1);
  row.dataset.fits = String(room <= 1);
}
function nudgeProjects(e: MouseEvent, dir: 1 | -1) {
  const row = (e.currentTarget as HTMLElement).closest(".svc-detail")?.querySelector<HTMLElement>(".svc-projects");
  row?.scrollBy({ left: dir * row.clientWidth * 0.8, behavior: "smooth" });
}
function onProjectsWheel(e: WheelEvent) {
  const row = e.currentTarget as HTMLElement;
  const room = row.scrollWidth - row.clientWidth;
  if (room <= 1 || e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
  if ((e.deltaY < 0 && row.scrollLeft <= 0) || (e.deltaY > 0 && row.scrollLeft >= room - 1)) return;
  e.preventDefault();
  row.scrollBy({ left: e.deltaY });
}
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
  onPointerenter: (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    held.value = true;
    rest();
  },
  onPointerdown: () => rest(),
  onPointerleave: () => {
    held.value = false;
    rest();
  },
  onFocusin: (e: FocusEvent) => {
    held.value = (e.target as HTMLElement).matches(":focus-visible");
    if (held.value) rest();
  },
  onFocusout: () => (held.value = false),
};

// Wide screens: the stage is as tall as the chosen service's own words. Its height is set by hand so that changing from a tall
// one to a short one (and back) glides, rather than jumping.
const stageH = ref<number | null>(null);
function measure() {
  const card = root.value?.querySelector<HTMLElement>(".svc-detail.is-on");
  if (!card || !window.matchMedia(WIDE).matches) return void (stageH.value = null);
  stageH.value = card.offsetHeight;
}
const markAll = () => {
  root.value?.querySelectorAll<HTMLElement>(".svc-detail.is-on .svc-projects").forEach(markRow);
  measure();
};
// the height follows the words: fonts arriving, pictures loading and the window changing all change how the card's contents lay out
let sizeWatch: ResizeObserver | undefined;
function watchCard() {
  sizeWatch?.disconnect();
  root.value?.querySelectorAll<HTMLElement>(".svc-detail.is-on > *, .svc-detail.is-on .svc-body > div > *").forEach((el) => sizeWatch?.observe(el));
}
watch(chosen, () =>
  nextTick(() => {
    markAll();
    watchCard();
  }),
);
onMounted(() => {
  sizeWatch = new ResizeObserver(() => measure());
  nextTick(() => {
    markAll();
    watchCard();
  });
  document.fonts?.ready.then(markAll);
  root.value?.addEventListener("load", markAll, true);
  window.addEventListener("resize", markAll);
  io = new IntersectionObserver(([entry]) => (visible = !!entry?.isIntersecting), { threshold: 0.3 });
  if (root.value) io.observe(root.value);
  rest();
});
onBeforeUnmount(() => {
  sizeWatch?.disconnect();
  window.removeEventListener("resize", markAll);
  clearTimeout(holdTimer);
  clearTimeout(idleTimer);
  clearTimeout(timer);
  clearTimeout(hoverTimer);
  io?.disconnect();
});
</script>

<template>
  <PanelSection id="services" :label="label" :fit="spatial" :body-class="spatial ? 'svc-fit' : 'min-h-full'" description="What I can build for you. Pick one to see the work behind it.">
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
          data-hover="service"
          :data-hover-name="s.title"
          @click="choose(i)"
          @pointerenter="onEnter($event, i)"
          @pointerleave="onLeave"
        >
          <span class="svc-bubble" aria-hidden="true">
            <span :style="mask(s.icon)" />
            <svg v-if="autoOn && chosen === i" :key="chosen" class="svc-ring" viewBox="0 0 50 50"><circle cx="25" cy="25" r="23" pathLength="100" :style="{ animationDuration: `${stepMs}ms` }" /></svg>
          </span>
          <span class="svc-label">{{ s.title }}</span>
        </button>
      </div>

      <div class="svc-stage" :style="stageH ? { height: `${stageH}px` } : undefined" @touchstart.passive="onTouchStart" @touchmove.passive="onTouchMove" @touchend.passive="endPull" @touchcancel.passive="endPull">
        <div v-if="pull.dir" :key="pull.dir + pullTitle" class="svc-pull" :class="pull.dir > 0 ? 'is-next' : 'is-prev'" aria-hidden="true">
          <UIcon :name="pull.dir > 0 ? 'i-lucide-chevrons-down' : 'i-lucide-chevrons-up'" class="size-4" />
          <span>Keep holding for {{ pullTitle }}</span>
        </div>
        <article v-for="(s, i) in services" :id="`svc-${s.id}`" :key="s.id" role="tabpanel" class="svc-detail" :class="{ 'is-on': chosen === i }" :aria-labelledby="`svc-tab-${s.id}`">
          <header class="svc-head">
            <!-- phones: the header is the way to open a card; wider screens have the highlighted name in the list, so
                 the name is only read out there -->
            <h3 class="svc-head-name">{{ s.title }}</h3>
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
              <div v-if="projectsOf(s.projects).length" class="svc-work-title">
                <span aria-hidden="true">Selected work</span>
                <span class="svc-arrows">
                  <button type="button" class="svc-arrow" aria-label="Earlier projects" @click="nudgeProjects($event, -1)"><UIcon name="i-lucide-chevron-left" /></button>
                  <button type="button" class="svc-arrow" aria-label="More projects" @click="nudgeProjects($event, 1)"><UIcon name="i-lucide-chevron-right" /></button>
                </span>
              </div>
              <ul v-if="projectsOf(s.projects).length" class="svc-projects" aria-label="Projects" @wheel="onProjectsWheel" @scroll.passive="markRow($event.currentTarget as HTMLElement)">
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
