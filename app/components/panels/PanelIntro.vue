<script setup lang="ts">
import { splitRole } from "~/utils/decode";
import { DEFAULT_ANCHOR, layoutIntro, type Anchor } from "~/utils/intro";

const label = useSectionLabel("intro", "Intro");
const content = await useContent();
const profile = computed(() => content.value.profile);
// the words are edited in the admin (Profile); empty falls back to the job title and the service names
const marqueeWords = computed(() => (profile.value.marquee?.length ? profile.value.marquee : [profile.value.title, ...content.value.services.map((s) => s.title)]).filter(Boolean));
const role = computed(() => splitRole(profile.value.title));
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
  const narrow = window.matchMedia("(max-width: 1023px)").matches;
  name.style.fontSize = "100px";
  const words = [...name.querySelectorAll<HTMLElement>("span")];
  const nameWidthAt100 = narrow ? Math.max(...words.map((w) => w.offsetWidth)) : name.offsetWidth;
  const capHeight = name.offsetHeight / 100 / (narrow ? Math.max(1, words.length) : 1);
  name.style.fontSize = "";
  const l = layoutIntro({ width: box.clientWidth, height: box.clientHeight, narrow, nameWidthAt100, capHeight, anchor: portrait.value.anchor, imageAspect: portrait.value.aspect });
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
  const wide = window.matchMedia("(min-width: 1024px)").matches;
  s.style.height = wide ? `${other.offsetHeight}px` : "";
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
  r.style.fontSize = `${min}px`;
}

function onMeasured(m: { anchor: Anchor; aspect: number }) {
  portrait.value = m;
  fitArt();
}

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
    <div class="intro">
      <div ref="body" class="intro-body">
        <div ref="art" class="intro-art" :style="vars">
          <IntroName :name="profile.name" />
          <IntroPortrait :cutout="profile.avatarCutout" :avatar="profile.avatar" :avatar-mobile="profile.avatarMobile" :name="profile.name" @measured="onMeasured" />
        </div>

        <div ref="side" class="intro-side">
          <p v-if="role.pill" ref="roleEl" class="intro-role" data-decode>
            <span v-if="role.lead" class="intro-role-lead"><DecodeText :text="role.lead" :duration="500" /></span>
            <span class="intro-role-pill"><DecodeText :text="role.pill" :duration="500" /></span>
          </p>
          <p class="intro-bio">
            <template v-for="(w, i) in bioWords" :key="i"><span>{{ w }}</span>{{ i < bioWords.length - 1 ? " " : "" }}</template>
          </p>
        </div>

        <div ref="right" class="intro-right">
          <dl v-if="counters.length" class="intro-stats">
            <div v-for="c in counters" :key="c.id" class="intro-stat" data-decode @click="replay[c.id] = (replay[c.id] ?? 0) + 1">
              <dd><CountUp :key="replay[c.id] ?? 0" :end="c.value" />+</dd>
              <dt><DecodeText :text="c.title" /></dt>
            </div>
          </dl>
          <p class="intro-status">Available for work</p>
          <div class="intro-actions">
            <a class="intro-btn is-main" data-track="contact_click" data-track-from="hero" :href="`mailto:${profile.email}`"><DecodeText text="Contact me" /></a>
            <a class="intro-btn" href="/cv" target="_blank" :download="`${profile.name.replace(/\s+/g, '_')}_Resume.pdf`"><DecodeText text="Download CV" /></a>
          </div>
        </div>
      </div>

      <BigMarquee class="intro-marquee" :words="marqueeWords" />
    </div>
  </StagePanel>
</template>
