<script setup lang="ts">
import { PHONE, WIDE } from "~/utils/screens";
import { splitRole } from "~/utils/decode";
import { DEFAULT_ANCHOR, layoutIntro, type Anchor } from "~/utils/intro";

const label = useSectionLabel("intro", "Intro");
const content = await useContent();
const profile = computed(() => content.value.profile);
// the words are edited in the admin (Profile); empty falls back to the job title and the service names
const marqueeWords = computed(() => (profile.value.marquee?.length ? profile.value.marquee : [profile.value.title, ...content.value.services.map((s) => s.title)]).filter(Boolean));
// the job title, and any other current roles: on the home page they take turns
const titles = computed(() => [profile.value.title, ...(profile.value.moreTitles ?? [])].map((t) => t.trim()).filter(Boolean));
const roleIdx = ref(0);
const roleRun = ref(false);
const role = computed(() => splitRole(titles.value[roleIdx.value % Math.max(titles.value.length, 1)] ?? ""));
const counters = computed(() => content.value.counters.slice(0, 4));
const bioWords = computed(() => profile.value.intro.split(/\s+/).filter(Boolean));
const replay = ref<Record<string, number>>({});

const body = ref<HTMLElement>();
const art = ref<HTMLElement>();
const side = ref<HTMLElement>();
const roleEl = ref<HTMLElement>();
const right = ref<HTMLElement>();
const portrait = ref<{ anchor: Anchor; aspect: number }>({ anchor: DEFAULT_ANCHOR, aspect: 1 });
const vars = ref<Record<string, string>>({});

// Size the name and photo to the space they have (see utils/intro.ts)
function fitArt() {
  const box = art.value;
  const name = box?.querySelector<HTMLElement>(".intro-name");
  if (!box || !name || !box.clientHeight) return;
  const narrow = !window.matchMedia(WIDE).matches;
  // phones have their own image and size (same width limit as the mobile image)
  const size = window.matchMedia(PHONE).matches ? content.value.theme.avatarSizeMobile : content.value.theme.avatarSize;
  name.style.fontSize = "100px";
  const nameWidthAt100 = name.offsetWidth;
  const capHeight = name.offsetHeight / 100;
  name.style.fontSize = "";
  const l = layoutIntro({ width: box.clientWidth, height: box.clientHeight, narrow, nameWidthAt100, capHeight, anchor: portrait.value.anchor, imageAspect: portrait.value.aspect, size: size / 100, overlap: narrow ? (roleEl.value?.offsetHeight ?? 0) + 16 : 0 });
  vars.value = {
    "--ph": `${l.photoHeight}px`,
    "--pl": `${l.photoLeft}px`,
    "--pb": `${l.photoBottom}px`,
    "--nf": `${l.nameFont}px`,
    "--ns": String(l.nameStretch),
    "--nt": `${l.nameTop}px`,
  };
}

// Desktop: the left column takes the right column's height, and the job title grows to fill it
function level() {
  const s = side.value;
  const r = roleEl.value;
  const other = right.value;
  if (!s || !other) return;
  const wide = window.matchMedia(WIDE).matches;
  // the size set in the admin (Appearance); a title larger than fits makes the column grow upwards
  const scale = content.value.theme.roleSize / 100;
  s.style.height = wide && scale <= 1 ? `${other.offsetHeight}px` : "";
  if (!r) return;
  r.style.fontSize = "";
  if (!wide) return;
  const bio = s.querySelector<HTMLElement>(".intro-bio");
  const target = other.offsetHeight - (bio?.offsetHeight ?? 0) - 16;
  // the largest size at which the title (wrapping between words if it must) fits the height and the width
  let min = 18;
  let max = 110;
  while (max - min > 0.5) {
    const size = (min + max) / 2;
    r.style.fontSize = `${size}px`;
    if (r.offsetHeight <= target && r.scrollWidth <= r.clientWidth + 1) min = size;
    else max = size;
  }
  r.style.fontSize = `${min * scale}px`;
}

function onMeasured(m: { anchor: Anchor; aspect: number }) {
  portrait.value = m;
  fitArt();
}

// The opening sequence: the greeting types (1), then the job title comes in (2), then the counters (3).
// null = everything shown at once (server, reduced motion).
const step = ref<number | null>(null);
const STATS_AFTER_MS = 600; // from the job title to the counters
const STAT_MS = 350; // each counter's turn
const arrived = ref(0); // counters that have come in
const lit = ref<number | null>(null); // the one showing its hover look as it comes in
let stepTimer: ReturnType<typeof setTimeout> | undefined;
function nextStat() {
  if (arrived.value >= counters.value.length) return void (lit.value = null);
  lit.value = arrived.value++;
  stepTimer = setTimeout(nextStat, STAT_MS);
}
function onTyped() {
  step.value = 2;
  stepTimer = setTimeout(() => {
    step.value = 3;
    nextStat();
  }, STATS_AFTER_MS);
}
const before = (n: number) => step.value !== null && step.value < n;
const waiting = (i: number) => step.value !== null && i >= arrived.value;
onMounted(() => {
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) step.value = 1;
});
const ROLE_MS = 5000;
let roleTimer: ReturnType<typeof setInterval> | undefined;
// once the counters are in, the roles take turns, each decoding in from symbols
watch(step, (s) => {
  clearInterval(roleTimer);
  if (s !== 3 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  roleTimer = setInterval(async () => {
    if (titles.value.length < 2 || document.hidden) return;
    roleIdx.value = (roleIdx.value + 1) % titles.value.length;
    roleRun.value = false;
    await nextTick();
    roleRun.value = true;
    level();
  }, ROLE_MS);
});
onBeforeUnmount(() => {
  clearTimeout(stepTimer);
  clearInterval(roleTimer);
});

watch(() => content.value.theme.roleSize, () => nextTick(level));
watch(() => [content.value.theme.avatarSize, content.value.theme.avatarSizeMobile, content.value.theme.greeting], () => nextTick(fitArt));

let ro: ResizeObserver | undefined;
onMounted(() => {
  ro = new ResizeObserver(() => {
    level();
    fitArt();
  });
  for (const el of [body.value, art.value, right.value]) if (el) ro.observe(el);
  document.fonts.ready.then(() => {
    level();
    fitArt();
  });
});
onBeforeUnmount(() => ro?.disconnect());
</script>

<template>
  <StagePanel id="intro" :label="label" fit>
    <div class="intro" :style="{ '--role-scale': content.theme.roleSize / 100 }">
      <div ref="body" class="intro-body">
        <div ref="art" class="intro-art" :class="{ 'has-glow': content.theme.heroGlow, 'is-still': !content.theme.glowSpeed }" :style="[vars, { '--glow-time': `${500 / (content.theme.glowSpeed || 100)}s` }]">
          <IntroName :name="profile.name" :greeting="content.theme.greeting" :speed="content.theme.typingSpeed" @typed="onTyped" />
          <IntroPortrait :desktop="profile.avatarCutout" :mobile="profile.avatarMobile" :avatar="profile.avatar" :name="profile.name" @measured="onMeasured" />
        </div>

        <div ref="side" class="intro-side">
          <p v-if="role.pill" ref="roleEl" class="intro-role" :class="{ 'intro-wait': before(2) }" data-decode>
            <span v-if="role.lead" class="intro-role-lead"><DecodeText :text="role.lead" :duration="500" :run="step === 2 || roleRun" /></span>
            <span class="intro-role-pill"><DecodeText :text="role.pill" :duration="500" :run="step === 2 || roleRun" /></span>
          </p>
          <p class="intro-bio">
            <template v-for="(w, i) in bioWords" :key="i"><span>{{ w }}</span>{{ i < bioWords.length - 1 ? " " : "" }}</template>
          </p>
        </div>

        <div ref="right" class="intro-right">
          <dl v-if="counters.length" class="intro-stats">
            <div v-for="(c, i) in counters" :key="c.id" class="intro-stat" :class="{ 'intro-wait': waiting(i), 'is-lit': lit === i }" data-decode @click="replay[c.id] = (replay[c.id] ?? 0) + 1">
              <dd><CountUp :key="replay[c.id] ?? 0" :end="c.value" :hold="waiting(i)" />+</dd>
              <dt><DecodeText :text="c.title" :duration="260" :run="lit === i" /></dt>
            </div>
          </dl>
          <p v-if="profile.available && profile.availability" class="intro-status">{{ profile.availability }}</p>
          <div class="intro-actions">
            <a class="intro-btn is-main" data-track="contact_click" data-track-from="hero" :href="`mailto:${profile.email}`"><DecodeText text="Contact me" /></a>
            <a class="intro-btn" href="/cv" target="_blank" rel="noopener"><DecodeText text="View CV" /></a>
          </div>
        </div>
      </div>

      <BigMarquee class="intro-marquee" :words="marqueeWords" :speed="content.theme.marqueeSpeed" />
    </div>
  </StagePanel>
</template>
