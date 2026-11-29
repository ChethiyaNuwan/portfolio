<script setup lang="ts">
import { decodeFrame } from "~/utils/decode";

// A label that "decodes" from symbols when its button or link is pointed at. Screen readers always get the real text.
const props = withDefaults(defineProps<{ text: string; duration?: number; /** decode once when this turns true */ run?: boolean }>(), { duration: 340 });

const el = ref<HTMLElement>();
const frame = ref<string | null>(null);
let timer: ReturnType<typeof setInterval> | undefined;

function stop() {
  clearInterval(timer);
  frame.value = null;
}

function play() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  stop();
  const start = performance.now();
  timer = setInterval(() => {
    const k = (performance.now() - start) / props.duration;
    if (k >= 1) return stop();
    frame.value = decodeFrame(props.text, Math.floor(k * props.text.length), Math.random);
  }, 28);
}

watch(() => props.run, (run) => run && play());

let host: Element | null = null;
onMounted(() => {
  host = el.value?.closest("a,button,[data-decode]") ?? el.value ?? null;
  host?.addEventListener("pointerenter", play);
});
onBeforeUnmount(() => {
  stop();
  host?.removeEventListener("pointerenter", play);
});
</script>

<template>
  <span ref="el" class="decode">
    <!-- symbols are not as wide as letters: the real text stays in place to hold the size, the symbols lie on top -->
    <span :class="frame !== null && 'decode-held'">{{ text }}</span>
    <span v-if="frame !== null" class="decode-frame" aria-hidden="true">{{ frame }}</span>
  </span>
</template>
