<script setup lang="ts">
// The experience tree on its side, for landscape screens: the trunk runs from the past (left) to now (right), each role
// is a branch above or below it whose length is how long it lasted, and its card sits beyond the branch. Fitted to the
// width and to the height of the window, so the whole story is on one screen. Your avatar rides along the trunk, and the
// years and roles it passes light up.
import { durationLabel, layoutRow, parsePeriod } from "~/utils/timeline";

const content = await useContent();
const now = new Date();
const LANE = 44; // branch offset from the trunk
const GRAPH = 148; // height of the graph between the two rows of cards
const C = GRAPH / 2; // trunk y

const rootEl = ref<HTMLElement>();
const width = ref(0);
const cardHeight = ref(190);
function measure() {
  width.value = rootEl.value?.clientWidth ?? 0;
  // what the window leaves after the section's title and the footer, shared by the two rows of cards
  cardHeight.value = Math.round(Math.min(230, Math.max(140, (window.innerHeight - 312 - GRAPH) / 2)));
}
let ro: ResizeObserver | undefined;
onMounted(() => {
  measure();
  ro = new ResizeObserver(measure);
  ro.observe(rootEl.value!);
  window.addEventListener("resize", measure);
});
onBeforeUnmount(() => {
  ro?.disconnect();
  window.removeEventListener("resize", measure);
});

const byId = computed(() => Object.fromEntries(content.value.experience.map((e) => [e.id, e])));
const layout = computed(() =>
  layoutRow(
    content.value.experience.map((e) => ({ id: e.id, period: parsePeriod(e.year, now) })),
    now,
    { width: width.value, maxCardWidth: 640, cardGap: 24, minBranch: 64, padX: 28 },
  ),
);
const height = computed(() => cardHeight.value * 2 + GRAPH);
// the taller the card, the more of the description it can hold
const lines = computed(() => (cardHeight.value >= 215 ? 3 : cardHeight.value >= 185 ? 2 : 1));

type Item = (typeof layout.value.items)[number];
const color = (lane: number) => `var(--lane-${lane + 1})`;
const laneY = (side: Item["side"]) => (side === "top" ? C - LANE : C + LANE);
const branchPath = (it: Item) => {
  const y = laneY(it.side);
  const tail = it.present ? `L ${it.xEnd} ${y}` : `L ${it.xEnd - 26} ${y} C ${it.xEnd - 12} ${y}, ${it.xEnd - 14} ${C}, ${it.xEnd} ${C}`;
  return `M ${it.xStart} ${C} C ${it.xStart + 14} ${C}, ${it.xStart + 12} ${y}, ${it.xStart + 26} ${y} ${tail}`;
};
// the dashed link from a branch to the nearer edge of its card
function connector(it: Item) {
  const y = laneY(it.side);
  const edge = it.side === "top" ? 0 : GRAPH;
  const cx = it.cardLeft + layout.value.cardWidth / 2;
  const ax = Math.min(it.xEnd - 30, Math.max(it.xStart + 30, cx));
  const dir = it.side === "top" ? -1 : 1;
  return { ax, y, path: `M ${ax} ${y} C ${ax} ${y + dir * 22}, ${cx} ${edge - dir * 22}, ${cx} ${edge}` };
}

const seen = useInView(rootEl, { threshold: 0.12 });

// A card cuts its text to fit. Clicked, it grows where it is, over the graph (cards above grow down, cards below grow
// up), until it shows everything; past the height of the whole tree it scrolls. Another click, a click elsewhere,
// Escape or leaving the section closes it.
const { openId, closingId, full, toggle: lift } = useCardLift(".exp-row .exp-card");
const openHeight = ref(0);
const bodies = new Map<string, HTMLElement>();
const keepBody = (id: string, el: unknown) => void (el ? bodies.set(id, el as HTMLElement) : bodies.delete(id));
const FRAME = 35; // the card's padding and borders around its body
function fitOpen() {
  const body = openId.value ? bodies.get(openId.value) : undefined;
  if (body) openHeight.value = Math.min(height.value, Math.max(cardHeight.value, body.offsetHeight + FRAME));
}
async function toggle(id: string) {
  if (!lift(id)) return;
  openHeight.value = cardHeight.value;
  const role = byId.value[id];
  if (role) track("experience_open", { role: `${role.title}, ${role.company}` });
  await nextTick();
  fitOpen();
}
watch([width, cardHeight], () => nextTick(fitOpen));

// One loop = the ride to now, a short rest, and a new start in the past. All SVG animation on one clock; a light poll
// reads that clock to know which years and roles to light.
const HOLD = 1.2;
const travel = computed(() => Math.max(8, width.value / 110));
const T = computed(() => travel.value + HOLD);
const arrive = computed(() => travel.value / T.value);
const START = 15;
const end = computed(() => width.value - 15);
const frac = (x: number) => Math.min(arrive.value - 0.005, Math.max(0.005, (arrive.value * (x - START)) / (end.value - START)));
const popTimes = computed(() => `0;0.05;0.09;${arrive.value};${(arrive.value + (1 - arrive.value) * 0.4).toFixed(4)};1`);
const POP = "0;1.25;1;1;1.45;0";

const motionOk = ref(false);
const active = ref<string[]>([]);
const litYear = ref("");
const svg = ref<SVGSVGElement>();
const avatar = computed(() => content.value.profile.avatar);
// the moving tree stands still behind an open card: blurring it afresh every frame makes the movement stutter
watch(
  () => !!(openId.value || closingId.value),
  (still) => (still ? svg.value?.pauseAnimations() : svg.value?.unpauseAnimations()),
);
let poll: ReturnType<typeof setInterval> | undefined;
onMounted(() => {
  motionOk.value = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!motionOk.value) return;
  poll = setInterval(() => {
    if (!svg.value?.getCurrentTime) return;
    const x = START + (end.value - START) * Math.min(1, (svg.value.getCurrentTime() % T.value) / travel.value);
    litYear.value = layout.value.years.filter((y) => y.x <= x + 4).at(-1)?.label ?? "";
    const on = layout.value.items.filter((it) => x >= it.xStart - 8 && x <= it.xEnd + 8).map((it) => it.id);
    if (on.join() !== active.value.join()) active.value = on;
  }, 80);
});
onBeforeUnmount(() => clearInterval(poll));
</script>

<template>
  <div ref="rootEl" class="exp-row relative w-full" :class="openId && 'has-open'" :style="{ height: `${height}px` }">
    <template v-if="width">
      <svg ref="svg" :class="{ 'is-drawn': seen }" class="tree-row pointer-events-none absolute left-0 overflow-visible" :style="{ top: `${cardHeight}px` }" :width="width" :height="GRAPH" :viewBox="`0 0 ${width} ${GRAPH}`" aria-hidden="true">
        <line x1="0" :y1="C" :x2="width" :y2="C" stroke="var(--ui-border-accented)" stroke-width="2" />
        <g v-if="motionOk" :key="width" class="tree-ball">
          <animateMotion :dur="`${T}s`" repeatCount="indefinite" :path="`M ${START} 0 L ${end} 0`" keyPoints="0;1;1" :keyTimes="`0;${arrive};1`" calcMode="linear" />
          <g :transform="`translate(0 ${C})`">
            <animateTransform attributeName="transform" type="scale" additive="sum" :dur="`${T}s`" repeatCount="indefinite" :values="POP" :keyTimes="popTimes" />
            <circle r="16" fill="none" stroke="var(--ui-primary)" stroke-width="2">
              <animate attributeName="r" values="16;30" dur="1.3s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.85;0" dur="1.3s" repeatCount="indefinite" />
            </circle>
            <clipPath id="tree-avatar-clip-row"><circle r="15" /></clipPath>
            <circle r="17" fill="var(--ui-bg)" stroke="var(--ui-primary)" stroke-width="2.5" />
            <image :href="avatar" x="-15" y="-15" width="30" height="30" preserveAspectRatio="xMidYMin slice" clip-path="url(#tree-avatar-clip-row)" />
          </g>
        </g>

        <g v-for="it in layout.items" :key="it.id" :style="{ '--glow': color(it.lane) }">
          <path :class="active.includes(it.id) && 'tree-glow'" :d="branchPath(it)" fill="none" :stroke="color(it.lane)" :stroke-width="active.includes(it.id) ? 4 : 3" stroke-linecap="round" />
          <circle :cx="it.xStart" :cy="C" r="5" :fill="color(it.lane)" stroke="var(--ui-bg)" stroke-width="2" />
          <circle v-if="!it.present" :cx="it.xEnd" :cy="C" r="5" :fill="color(it.lane)" stroke="var(--ui-bg)" stroke-width="2" />
          <path :d="connector(it).path" fill="none" :stroke="color(it.lane)" stroke-width="2" stroke-dasharray="3 4" opacity="0.8" class="tree-flow" />
          <circle :cx="connector(it).ax" :cy="connector(it).y" r="5" :fill="color(it.lane)" stroke="var(--ui-bg)" stroke-width="2" />
          <circle v-if="motionOk" :key="width" r="6" :fill="color(it.lane)" stroke="var(--ui-bg)" stroke-width="2" opacity="0">
            <animateMotion :dur="`${T}s`" repeatCount="indefinite" :path="branchPath(it)" keyPoints="0;0;1;1" :keyTimes="`0;${frac(it.xStart)};${frac(it.xEnd)};1`" calcMode="linear" />
            <animate attributeName="opacity" :dur="`${T}s`" repeatCount="indefinite" values="0;0;1;1;0;0" :keyTimes="`0;${frac(it.xStart)};${frac(it.xStart) + 0.001};${frac(it.xEnd)};${frac(it.xEnd) + 0.001};1`" />
          </circle>
          <template v-if="it.present">
            <circle :cx="it.xEnd" :cy="laneY(it.side)" r="7" :fill="color(it.lane)" />
            <circle class="tree-pulse" :cx="it.xEnd" :cy="laneY(it.side)" r="7" fill="none" :stroke="color(it.lane)" stroke-width="2" />
            <text :x="it.xEnd" :y="laneY(it.side) + (it.side === 'top' ? -14 : 22)" text-anchor="middle" font-size="11" fill="var(--ui-text-muted)">now</text>
          </template>
        </g>

        <g v-for="y in layout.years" :key="y.label" class="year-pill" :class="litYear === y.label && 'is-lit'">
          <rect :x="y.x - 22" :y="C - 9" width="44" height="18" rx="9" fill="var(--ui-bg)" stroke="var(--ui-border-accented)" />
          <text :x="y.x" :y="C + 4" text-anchor="middle" font-size="10" fill="var(--ui-text-muted)">{{ y.label }}</text>
        </g>
      </svg>

      <DropGroup as="ol">
        <li
          v-for="(it, n) in layout.items"
          :key="it.id"
          class="drop exp-card absolute cursor-pointer border border-default border-t-2 bg-muted/40 p-4"
          :class="[active.includes(it.id) && 'is-on', closingId === it.id && 'is-closing', openId === it.id ? 'is-open overflow-y-auto overscroll-contain' : 'overflow-hidden']"
          :style="{ left: `${it.cardLeft}px`, width: `${layout.cardWidth}px`, height: `${openId === it.id ? openHeight : cardHeight}px`, [it.side === 'top' ? 'top' : 'bottom']: '0px', '--i': n, '--lane': color(it.lane), borderTopColor: color(it.lane) }"
          @click="toggle(it.id)"
        >
          <div :ref="(el) => keepBody(it.id, el)" class="flex flex-col gap-2">
            <!-- the top of the card: it stays in place while an open card's content scrolls under it -->
            <div class="exp-row-head flex flex-col gap-2">
            <div class="flex flex-wrap items-center gap-x-3 text-sm">
              <time class="font-medium text-toned">{{ byId[it.id]!.year }}</time>
              <span class="ml-auto text-muted">{{ durationLabel(it.period) }}</span>
            </div>
            <div class="flex items-center gap-3">
              <img :src="byId[it.id]!.logo" alt="" class="size-10 shrink-0 border border-default bg-elevated p-1.5 object-contain" />
              <div class="min-w-0 flex-1">
                <h3 class="font-display text-lg font-semibold leading-tight text-highlighted xl:text-xl">
                  <!-- the keyboard's way in; the click itself is the card's -->
                  <button type="button" class="cursor-pointer text-left" :aria-expanded="openId === it.id">{{ byId[it.id]!.title }}</button>
                </h3>
                <p class="text-sm text-toned">{{ byId[it.id]!.company }}</p>
              </div>
              <span class="pointer-events-none inline-flex shrink-0 items-center gap-1 self-start rounded-full border border-default bg-default/80 px-2 py-0.5 text-[11px] font-medium text-muted transition-colors" aria-hidden="true">
                {{ openId === it.id ? "Close" : "Expand" }}
                <UIcon :name="openId === it.id ? 'i-lucide-minimize-2' : 'i-lucide-maximize-2'" class="size-3" />
              </span>
            </div>
            </div>
            <div v-if="byId[it.id]!.labels.length && (full(it.id) || cardHeight >= 175)" class="flex shrink-0 flex-wrap gap-2" :class="!full(it.id) && 'h-6 overflow-hidden'">
              <UBadge v-for="l in byId[it.id]!.labels" :key="l" :label="l" color="neutral" variant="outline" />
            </div>
            <p class="text-sm leading-relaxed text-muted" :style="full(it.id) ? undefined : { display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: lines, overflow: 'hidden' }">{{ byId[it.id]!.description }}</p>
            <!-- shown when the card is open: closed, there is no room for them -->
            <StackChips v-if="byId[it.id]!.stack?.length" v-show="full(it.id)" :ids="byId[it.id]!.stack" />
          </div>
        </li>
      </DropGroup>
    </template>
  </div>
</template>
