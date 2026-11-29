<script setup lang="ts">
import { buildSteps } from "~/utils/splash";

// Opening screen of the public site: a terminal "builds" the site over the code rain, then the screen lifts.
// It shows once per page load (not when moving between pages), and any click or key press skips it.
// Not shown with reduced motion.
const COMMAND = "bun run build";
const KEY_MS = 45; // per typed character
const STEP_MS = 320; // per line of the build
const HOLD_MS = 800; // "Build successful" stays this long

const content = await useContent();
const done = useState("splash-done", () => false);
const steps = computed(() => buildSteps(content.value.profile.name, content.value.projects.length, content.value.stack.length));

const typed = ref(0); // characters of the command shown
const shown = ref(0); // build lines shown; one past the steps is the success line
let timer: ReturnType<typeof setTimeout> | undefined;

function finish() {
  clearTimeout(timer);
  window.removeEventListener("keydown", finish);
  done.value = true;
}

function tick() {
  if (typed.value < COMMAND.length) {
    typed.value++;
    timer = setTimeout(tick, typed.value < COMMAND.length ? KEY_MS : STEP_MS);
  } else if (shown.value <= steps.value.length) {
    shown.value++;
    timer = setTimeout(tick, shown.value <= steps.value.length ? STEP_MS : HOLD_MS);
  } else finish();
}

onMounted(() => {
  if (done.value) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return finish();
  window.addEventListener("keydown", finish);
  tick();
});
onBeforeUnmount(() => {
  clearTimeout(timer);
  window.removeEventListener("keydown", finish);
});
</script>

<template>
  <Transition name="splash">
    <div v-if="!done" class="splash" aria-hidden="true" @click="finish">
      <CodeRain />
      <p class="splash-name">{{ content.profile.name }}</p>
      <div class="splash-term">
        <div class="splash-term-bar"><i /><i /><i /></div>
        <p class="splash-command">$ {{ COMMAND.slice(0, typed) }}<span v-if="!shown" class="splash-cursor" /></p>
        <!-- every line is laid out from the start, so the window does not grow while it runs -->
        <p v-for="(s, i) in steps" :key="s" class="splash-line" :class="{ 'is-shown': shown > i }">
          <span class="splash-mark">{{ shown > i + 1 ? "✓" : "›" }}</span> {{ s }}
        </p>
        <p class="splash-line splash-success" :class="{ 'is-shown': shown > steps.length }">✓ Build successful</p>
      </div>
    </div>
  </Transition>
</template>
