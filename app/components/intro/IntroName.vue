<script setup lang="ts">
import { greetingLines, keyDelay, typedLines } from "~/utils/greeting";

// The huge greeting behind the photo: typed out once the splash screen has left, then faint and fading, solid with two
// accent layers while pointed at. It never moves.
const props = defineProps<{ name: string; greeting: string; speed: number }>();
const emit = defineEmits<{ typed: [] }>();
const START_MS = 1200; // after the splash starts to leave, so the page has arrived

const lines = computed(() => greetingLines(props.name, props.greeting));
const typed = ref<number | null>(null); // null = all shown (server, reduced motion)
const shown = computed(() => typedLines(lines.value, typed.value));

const splashDone = useState("splash-done", () => false);
let timer: ReturnType<typeof setTimeout> | undefined;

function type() {
  if (typed.value === null) return;
  if (typed.value >= lines.value.join("").length) return emit("typed");
  typed.value++;
  const firstWord = props.greeting.trim().split(/\s+/)[0]!.length;
  timer = setTimeout(type, keyDelay(typed.value, firstWord, props.speed));
}

onMounted(() => {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  typed.value = 0;
  watch(splashDone, (done) => done && (timer = setTimeout(type, START_MS)), { immediate: true });
});
onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
  <h1 id="intro-heading" class="intro-name">
    <!-- screen readers and search engines get the whole sentence with the full name -->
    <span class="sr-only">{{ props.greeting }} {{ props.name }}</span>
    <span v-for="(l, i) in shown" :key="i" class="intro-line" aria-hidden="true">{{ l.done }}<i v-if="l.caret" class="intro-caret" /><span v-if="l.rest" class="intro-rest">{{ l.rest }}</span></span>
  </h1>
</template>
