<script setup lang="ts">
// The project pictures on a wheel that turns up and down in depth. It keeps turning by itself (held only while dragged, while a
// project is open, or while a picture has keyboard focus); scrolling or dragging up and down spins it (sideways still changes section), and a picture opens its project.
import { canMorph, morph, until } from "~/utils/morph";
import { drumColumns, turnTo, wallImages } from "~/utils/wall";

const content = await useContent();
const columns = computed(() => drumColumns(wallImages(content.value.projects)));

const picked = ref<{ project: string; src: string } | null>(null);
const current = computed(() => content.value.projects.find((p) => p.id === picked.value?.project) ?? null);

const DRIFT = 9; // degrees a second, on its own
const DEG_PER_PX = 0.25;
const wall = ref<HTMLElement>();
const spin = ref(0);
const dragging = ref(false);
let resting = false; // a picture has keyboard focus
let speed = 0; // left over from a flick, degrees a frame
let raf = 0;
let last = 0;
let visible = false;

function frame(t: number) {
  raf = requestAnimationFrame(frame);
  const seconds = Math.min(0.05, (t - last) / 1000);
  last = t;
  if (!visible || dragging.value || picked.value || moving) return;
  if (Math.abs(speed) > 0.02) {
    spin.value += speed;
    speed *= 0.93;
  } else if (!resting) spin.value += ((DRIFT * content.value.theme.gallerySpeedMobile) / 100) * seconds;
}

let drag: { id: number; y: number; moved: number } | null = null;
let dragged = false;
function onDown(e: PointerEvent) {
  if (e.button !== 0) return;
  drag = { id: e.pointerId, y: e.clientY, moved: 0 };
  dragged = false;
  speed = 0;
}
function onMove(e: PointerEvent) {
  if (!drag || e.pointerId !== drag.id) return;
  const dy = e.clientY - drag.y;
  drag.y = e.clientY;
  drag.moved += Math.abs(dy);
  if (!dragged && drag.moved > 6) {
    dragged = true;
    dragging.value = true;
    wall.value?.setPointerCapture(e.pointerId);
  }
  if (dragged) {
    speed = -dy * DEG_PER_PX;
    spin.value += speed;
  }
}
function onUp() {
  drag = null;
  dragging.value = false;
}
function onWheel(e: WheelEvent) {
  if (e.ctrlKey || e.shiftKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return; // sideways belongs to the sections
  e.preventDefault();
  speed = 0;
  spin.value -= e.deltaY * 0.12;
}
const onLeave = () => (resting = false);
// A picture grows into the popup, and goes back to its place on the wheel when the popup closes (browsers without
// view transitions open and close it the ordinary way).
const morphs = ref(false);
onMounted(() => (morphs.value = canMorph()));
let source: HTMLImageElement | null = null; // the picture the popup came from
let moving = false; // the wheel holds still while a picture travels
const shot = () => document.querySelector<HTMLImageElement>("[data-project-shot]");
async function travel(from: HTMLElement | null, change: () => Promise<HTMLElement | null>) {
  moving = true;
  speed = 0;
  await morph(from, change);
  moving = false;
}
// the click that ends a drag opens nothing (a click from the keyboard, with no pointer presses, always opens)
function open(e: MouseEvent, p: { project: string; src: string }) {
  const wasDrag = dragged && e.detail !== 0;
  dragged = false;
  if (wasDrag || moving) return;
  source = (e.currentTarget as HTMLElement).querySelector("img");
  const show = () => (picked.value = { project: p.project, src: p.src });
  if (!morphs.value) return void show();
  travel(source, async () => {
    show();
    const img = await until(shot);
    await img?.decode().catch(() => {}); // its height is known only once it has loaded
    return img;
  });
}
function close() {
  if (!morphs.value) return void (picked.value = null);
  travel(shot(), async () => {
    picked.value = null;
    await until(() => (shot() ? null : true));
    return source;
  });
}
// keyboard: the focused picture comes to the front; up and down arrows move the focus round
function onFocus(e: FocusEvent, i: number, places: number) {
  if (!(e.target as HTMLElement).matches(":focus-visible")) return;
  resting = true;
  speed = 0;
  spin.value = turnTo(spin.value, i, places);
}
function onArrow(e: KeyboardEvent, dir: 1 | -1) {
  e.preventDefault();
  e.stopPropagation();
  speed = 0;
  spin.value -= dir * (360 / (columns.value[0]?.length || 8));
}

let io: IntersectionObserver | undefined;
onMounted(() => {
  // turns only while on screen
  io = new IntersectionObserver(([entry]) => (visible = !!entry?.isIntersecting), { threshold: 0.2 });
  if (wall.value) io.observe(wall.value);
  raf = requestAnimationFrame(frame);
});
onBeforeUnmount(() => {
  cancelAnimationFrame(raf);
  io?.disconnect();
});
</script>

<template>
  <div
    ref="wall"
    class="wall"
    :class="{ 'is-dragging': dragging }"
    :style="{ '--size-wide': content.theme.gallerySize / 100, '--size-phone': content.theme.gallerySizeMobile / 100 }"
    @pointerdown="onDown"
    @pointermove="onMove"
    @pointerup="onUp"
    @pointercancel="onUp"
    @focusout="onLeave"
    @wheel="onWheel"
    @keydown.up="onArrow($event, -1)"
    @keydown.down="onArrow($event, 1)"
  >
    <div class="wall-columns" :style="{ '--columns': columns.length }">
      <ul v-for="(col, c) in columns" :key="c" class="wall-drum" :style="{ '--step': `${360 / col.length}deg`, '--half': `${180 / col.length}deg`, '--spin': `${spin + (c * 180) / col.length}deg` }">
        <li v-for="(s, i) in col" :key="i" class="wall-spot" :style="{ '--i': i }" :aria-hidden="s.repeat || undefined">
          <button type="button" class="wall-picture" :tabindex="s.repeat ? -1 : 0" :aria-label="`Open ${s.item.title}`" @click="open($event, s.item)" @focus="onFocus($event, i, col.length)" @dragstart.prevent>
            <img :src="s.item.src" alt="" />
            <span class="wall-name">{{ s.item.title }}</span>
          </button>
        </li>
      </ul>
    </div>
    <ProjectDetails :project="current" :image="picked?.src" :instant="morphs" @close="close" />
  </div>
</template>
