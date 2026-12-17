<script setup lang="ts">
// The projects on a wheel that turns up and down in depth, one place each, its pictures taking turns. It keeps turning by itself (held only while dragged, while a
// project is open, or while a picture has keyboard focus); scrolling or dragging up and down spins it (sideways still changes section), and a picture opens its project.
import { drumColumns, turnTo, wallProjects } from "~/utils/wall";
import { pictureFrames } from "~/utils/projects";

const content = await useContent();
const { missing, isTall, preload } = useProjectPictures();
const columns = computed(() => drumColumns(wallProjects(content.value.projects, missing.value)));
// which picture each project is on
const turn = ref(0);
const shownOf = (pictures: string[]) => {
  const frames = pictureFrames(pictures, new Set(pictures.filter(isTall)));
  return frames[turn.value % (frames.length || 1)] ?? [];
};
const PICTURE_MS = 2800;
let pictureTimer: ReturnType<typeof setInterval> | undefined;

const picked = ref<{ project: string; src: string } | null>(null);
const current = computed(() => content.value.projects.find((p) => p.id === picked.value?.project) ?? null);
const badgesOf = (id: string) => content.value.projects.find((p) => p.id === id)?.badges;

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
  if (!visible || dragging.value || picked.value || moving.value) return;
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
// a picture grows into the popup, and goes back to its place on the wheel when the popup closes
const { morphs, moving, open: grow, close: shrink } = useProjectMorph();
// the click that ends a drag opens nothing (a click from the keyboard, with no pointer presses, always opens)
function open(e: MouseEvent, p: { project: string; src: string }) {
  const wasDrag = dragged && e.detail !== 0;
  dragged = false;
  if (wasDrag) return;
  speed = 0;
  // while one picture fades into the next there are two: take the one arriving
  const img = [...(e.currentTarget as HTMLElement).querySelectorAll("img")].findLast((i) => i.getAttribute("src") === p.src) ?? null;
  grow(img, () => (picked.value = { project: p.project, src: p.src }));
}
const close = () => shrink(() => (picked.value = null));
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
  io = new IntersectionObserver(
    ([entry]) => {
      visible = !!entry?.isIntersecting;
      if (visible) preload(content.value.projects);
    },
    { threshold: 0.2 },
  );
  if (wall.value) io.observe(wall.value);
  raf = requestAnimationFrame(frame);
  const rate = content.value.theme.gallerySpeedMobile; // 0: only by hand
  if (rate)
    pictureTimer = setInterval(() => {
      if (visible && !dragging.value && !picked.value && !moving.value) turn.value++;
    }, (PICTURE_MS * 100) / rate);
});
onBeforeUnmount(() => {
  cancelAnimationFrame(raf);
  clearInterval(pictureTimer);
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
          <button type="button" class="wall-picture" :tabindex="s.repeat ? -1 : 0" :aria-label="`Open ${s.item.title}`" data-hover="project" :data-hover-name="s.item.title" @click="open($event, { project: s.item.project, src: shownOf(s.item.pictures)[0]! })" @focus="onFocus($event, i, col.length)" @dragstart.prevent>
            <FadeImage :frame="shownOf(s.item.pictures)" />
            <span class="wall-bar">
              <span class="wall-name">{{ s.item.title }}</span>
              <ProjectBadges :badges="badgesOf(s.item.project)" size="sm" />
            </span>
          </button>
        </li>
      </ul>
    </div>
    <ProjectDetails :project="current" :image="picked?.src" :instant="morphs" @close="close" />
  </div>
</template>
