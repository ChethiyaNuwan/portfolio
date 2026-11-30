<script setup lang="ts">
import { PHONE } from "~/utils/screens";
import { DEFAULT_ANCHOR, headAnchor, isSeeThrough, solidAt, type Anchor } from "~/utils/intro";

// The person in the centre of the home page: the desktop image, and on phones the mobile image. An empty mobile image
// means the desktop one; an empty desktop one means the avatar.
const props = defineProps<{ desktop: string; mobile: string; avatar: string; name: string }>();
const emit = defineEmits<{ measured: [m: { anchor: Anchor; aspect: number }] }>();
const img = ref<HTMLImageElement>();
const soft = ref(!props.desktop); // a plain photo gets soft edges; the picture itself has the last word

// The picture lifts when the person in it is pointed at. It lets the pointer through (the name behind it has its own
// hover), so where the pointer is gets compared with the picture's solid parts.
const pointed = ref(false);
let shape: { data: Uint8ClampedArray; width: number; height: number } | null = null;
function onPointer(e: PointerEvent) {
  const box = img.value?.getBoundingClientRect();
  if (!box) return;
  const fx = (e.clientX - box.left) / box.width;
  const fy = (e.clientY - box.top) / box.height;
  // an unreadable picture counts as solid all over
  pointed.value = shape ? solidAt(shape.data, shape.width, shape.height, fx, fy) : fx >= 0 && fx < 1 && fy >= 0 && fy < 1;
}
const onLeave = () => (pointed.value = false);

// the head position is read from the picture itself, so a new photo needs no hand-tuned offsets
function measure() {
  const el = img.value;
  if (!el?.naturalWidth) return;
  const aspect = el.naturalWidth / el.naturalHeight;
  let anchor = { ...DEFAULT_ANCHOR };
  shape = null;
  const c = document.createElement("canvas");
  c.width = 200;
  c.height = Math.max(1, Math.round(200 / aspect));
  const g = c.getContext("2d", { willReadFrequently: true });
  if (g) {
    g.drawImage(el, 0, 0, c.width, c.height);
    try {
      const pixels = g.getImageData(0, 0, c.width, c.height).data;
      soft.value = !isSeeThrough(pixels);
      anchor = headAnchor(pixels, c.width, c.height);
      shape = { data: pixels, width: c.width, height: c.height };
    } catch {
      // an image from another origin cannot be read: keep the default position
    }
  }
  emit("measured", { anchor, aspect });
}
let area: HTMLElement | null = null;
onMounted(() => {
  if (img.value?.complete) measure();
  area = img.value?.closest<HTMLElement>(".intro-art") ?? null;
  area?.addEventListener("pointermove", onPointer, { passive: true });
  area?.addEventListener("pointerdown", onPointer, { passive: true });
  area?.addEventListener("pointerleave", onLeave);
});
onBeforeUnmount(() => {
  area?.removeEventListener("pointermove", onPointer);
  area?.removeEventListener("pointerdown", onPointer);
  area?.removeEventListener("pointerleave", onLeave);
});
</script>

<template>
  <div class="intro-portrait" :class="{ 'is-soft': soft, 'is-pointed': pointed }">
    <picture>
      <source v-if="props.mobile" :media="PHONE" :srcset="props.mobile" />
      <img ref="img" :src="props.desktop || props.avatar" :alt="`Portrait of ${props.name}`" width="960" height="960" fetchpriority="high" @load="measure" />
    </picture>
  </div>
</template>
