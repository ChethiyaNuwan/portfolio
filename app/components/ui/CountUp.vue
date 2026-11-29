<script setup lang="ts">
import { CountUp } from "countup.js";

const props = defineProps<{ end: number; hold?: boolean }>();
const el = ref<HTMLElement>();

function count() {
  if (!el.value) return;
  const counter = new CountUp(el.value, props.end, { duration: 1.1, useGrouping: false });
  if (!counter.error) counter.start();
}

// wait for the splash screen to lift (and for our turn, when held), so the counting is seen
const splashDone = useState("splash-done", () => false);
onMounted(() => watch(() => splashDone.value && !props.hold, (go) => go && count(), { immediate: true }));
</script>

<template>
  <span ref="el">0</span>
</template>
