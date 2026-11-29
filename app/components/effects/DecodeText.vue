<script setup lang="ts">
import { decodeFrame } from "~/utils/decode";

// A label that "decodes" from symbols when its button or link is pointed at. Screen readers always get the real text.
const props = withDefaults(defineProps<{ text: string; duration?: number }>(), { duration: 340 });

const el = ref<HTMLElement>();
const frame = ref<string | null>(null);
const width = ref<string>();
let timer: ReturnType<typeof setInterval> | undefined;

function stop() {
  clearInterval(timer);
  frame.value = null;
  width.value = undefined;
}

function play() {
  if (!el.value || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  stop();
  width.value = `${el.value.offsetWidth}px`; // symbols are not as wide as letters: hold the space
  const start = performance.now();
  timer = setInterval(() => {
    const k = (performance.now() - start) / props.duration;
    if (k >= 1) return stop();
    frame.value = decodeFrame(props.text, Math.floor(k * props.text.length), Math.random);
  }, 28);
}

let host: Element | null = null;
onMounted(() => {
  host = el.value?.closest("a,button,[data-decode]") ?? el.value ?? null;
  host?.addEventListener("pointerenter", play);
});
onBeforeUnmount(() => {
  stop();
  host?.removeEventListener("pointerenter", play);
});
defineExpose({ play });
</script>

<template>
  <span ref="el" class="decode" :style="{ width }">
    <span :class="frame !== null && 'sr-only'">{{ text }}</span>
    <span v-if="frame !== null" aria-hidden="true">{{ frame }}</span>
  </span>
</template>
