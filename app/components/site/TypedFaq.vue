<script setup lang="ts">
// FAQ that types itself: each question types out, then its answer, then the next pair. What is still to come shows
// as a skeleton, a bar for each word. The complete text is always
// in the page (one span per character, revealed by CSS delays), so readers and agents are not affected by the effect.
const props = defineProps<{ items: { id: string; question: string; answer: string }[] }>();

const Q_SPEED = 16; // ms per character
const A_SPEED = 6;
const GAP = 140; // between a question and its answer
const PAUSE = 360; // after an answer

const root = ref<HTMLElement>();
const viewport = ref<HTMLElement>();
const itemEls = ref<HTMLElement[]>([]);
const seen = useInView(root, { threshold: 0.25 });
// Start shortly after entering view so visitors do not sit looking at blank bars.
const inView = ref(false);
watch(seen, (s) => s && setTimeout(() => (inView.value = true), 150));
const skipped = ref(false);
// Only the pair being typed has running animations (hundreds of delayed per-character animations at once made the slide into this section stutter).
const cur = ref(-1);
const mobileIdx = ref(0);
function onFaqScroll() {
  const el = viewport.value;
  if (!el || !el.clientHeight) return;
  mobileIdx.value = Math.min(props.items.length - 1, Math.max(0, Math.round(el.scrollTop / el.clientHeight)));
}

interface Ch {
  ch: string;
  t: number;
  d: number;
}
function spell(text: string, start: number, speed: number, hold: number): { words: Ch[][]; end: number } {
  let n = 0;
  const words = text.split(" ").map((w) => [...w].map((ch) => ({ ch, t: start + n++ * speed, d: speed }) as Ch));
  const last = words.flat().at(-1);
  if (last) last.d = hold; // the caret rests on the last character before the next one starts
  return { words, end: start + n * speed };
}

const lines = computed(() => {
  let t = 250;
  return props.items.map((it) => {
    const q = spell(it.question, t, Q_SPEED, GAP);
    const a = spell(it.answer, q.end + GAP, A_SPEED, PAUSE);
    const at = q.words[0]?.[0]?.t ?? t;
    t = a.end + PAUSE;
    return { id: it.id, at, q: q.words, a: a.words };
  });
});

// Only three items are in view at a time: when a new question starts, the oldest one scrolls up and fades out.
// The visitor can still scroll by hand; automatic scrolling backs off for a few seconds after they do.
const VISIBLE = ref(3); // one at a time on phones
onMounted(() => {
  if (window.matchMedia("(max-width: 767px)").matches) VISIBLE.value = 1;
});
const MANUAL_HOLD = 3500;
let lastManual = 0;
let timers: ReturnType<typeof setTimeout>[] = [];

const markManual = () => (lastManual = Date.now());

function follow(i: number) {
  const el = itemEls.value[i - (VISIBLE.value - 1)];
  if (!viewport.value || !el || Date.now() - lastManual < MANUAL_HOLD) return;
  viewport.value.scrollTo({ top: el.offsetTop - 4, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}

watch(
  () => inView.value && !skipped.value,
  (go) => {
    timers.forEach(clearTimeout);
    timers = [];
    cur.value = -1;
    if (!go) return;
    lines.value.forEach((l, i) => {
      timers.push(setTimeout(() => (cur.value = i), l.at));
      if (i >= VISIBLE.value) timers.push(setTimeout(() => follow(i), l.at));
    });
  },
);
onBeforeUnmount(() => timers.forEach(clearTimeout));
</script>

<template>
  <div ref="root" class="faq-type min-w-0" :class="{ 'is-typing': inView && !skipped, 'faq-done': skipped }">
    <div class="mb-4 flex items-center justify-between gap-4">
      <div class="flex items-center gap-2.5">
        <h3 id="faq-heading" class="font-display text-xl font-semibold text-highlighted">Common questions</h3>
        <span v-if="lines.length > 1" class="font-mono text-xs tabular-nums text-muted md:hidden">{{ mobileIdx + 1 }} / {{ lines.length }}</span>
      </div>
      <UButton v-if="!skipped" size="xs" color="neutral" variant="soft" label="Skip animation" data-track="faq_skip" class="tap faq-skip" @click="skipped = true" />
    </div>
    <div
      ref="viewport"
      class="faq-viewport"
      tabindex="0"
      role="region"
      aria-labelledby="faq-heading"
      @scroll.passive="onFaqScroll"
      @wheel.passive="markManual"
      @touchmove.passive="markManual"
      @keydown="markManual"
      @pointerdown="markManual"
    >
      <dl class="flex flex-col gap-5">
        <div v-for="(l, i) in lines" :key="l.id" :ref="(el) => { if (el) itemEls[i] = el as HTMLElement; }" class="flex flex-col gap-1" :class="i < cur ? 'is-done' : i === cur ? 'is-now' : ''">
          <dt class="faq-q font-display text-base font-medium text-highlighted sm:text-lg">
            <template v-for="(w, wi) in l.q" :key="wi">
              <span class="faq-w inline-block" :style="{ '--w': `${(w[0]?.t ?? l.at) - l.at}ms` }"><span v-for="(c, ci) in w" :key="ci" class="tw" :style="{ '--t': `${c.t - l.at}ms`, '--d': `${c.d}ms` }">{{ c.ch }}</span></span>{{ " " }}
            </template>
          </dt>
          <dd class="faq-a text-sm leading-relaxed text-muted">
            <template v-for="(w, wi) in l.a" :key="wi">
              <span class="faq-w inline-block" :style="{ '--w': `${(w[0]?.t ?? l.at) - l.at}ms` }"><span v-for="(c, ci) in w" :key="ci" class="tw" :style="{ '--t': `${c.t - l.at}ms`, '--d': `${c.d}ms` }">{{ c.ch }}</span></span>{{ " " }}
            </template>
          </dd>
        </div>
      </dl>
    </div>
  </div>
</template>
