<script setup lang="ts">
import { DEFAULT_ANCHOR, headAnchor, type Anchor } from "~/utils/intro";

// The person in the centre of the home page: the cut-out when there is one, otherwise the avatar with soft edges.
const props = defineProps<{ cutout: string; avatar: string; avatarMobile: string; name: string }>();
const emit = defineEmits<{ measured: [m: { anchor: Anchor; aspect: number }] }>();
const img = ref<HTMLImageElement>();

// the head position is read from the picture itself, so a new photo needs no hand-tuned offsets
function measure() {
  const el = img.value;
  if (!el?.naturalWidth) return;
  const aspect = el.naturalWidth / el.naturalHeight;
  let anchor = { ...DEFAULT_ANCHOR };
  if (props.cutout) {
    const c = document.createElement("canvas");
    c.width = 200;
    c.height = Math.max(1, Math.round(200 / aspect));
    const g = c.getContext("2d", { willReadFrequently: true });
    if (g) {
      g.drawImage(el, 0, 0, c.width, c.height);
      try {
        anchor = headAnchor(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
      } catch {
        // an image from another origin cannot be read: keep the default position
      }
    }
  }
  emit("measured", { anchor, aspect });
}
onMounted(() => {
  if (img.value?.complete) measure();
});
</script>

<template>
  <picture class="intro-portrait" :class="{ 'is-soft': !cutout }">
    <source v-if="!cutout && avatarMobile" media="(max-width: 767px)" :srcset="avatarMobile" />
    <img ref="img" :src="cutout || avatar" :alt="`Portrait of ${name}`" width="960" height="960" fetchpriority="high" @load="measure" />
  </picture>
</template>
