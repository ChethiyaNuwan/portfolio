<script setup lang="ts">
import { bootLog, programName } from "~/utils/splash";

// Opening screen of the public site: a terminal starts a program over the code rain, logging as it goes, then the
// screen lifts. It shows once per page load (not when moving between pages), and any click or key press skips it.
// Not shown with reduced motion.
const KEY_MS = 40; // per typed character
const LINE_MS = 150; // per log line
const HOLD_MS = 800; // "BUILD SUCCESS" stays this long

const content = await useContent();
const done = useState("splash-done", () => false);
const program = computed(() => programName(content.value.profile.name));
const command = computed(() => `./${program.value}.sh`);
const log = computed(() => bootLog(content.value.profile.name, content.value.projects.length, content.value.stack.length));

const typed = ref(0); // characters of the command shown
const shown = ref(0); // log lines shown; one past the log is the success line
let timer: ReturnType<typeof setTimeout> | undefined;

function finish() {
  clearTimeout(timer);
  window.removeEventListener("keydown", finish);
  done.value = true;
}

function tick() {
  if (typed.value < command.value.length) {
    typed.value++;
    timer = setTimeout(tick, typed.value < command.value.length ? KEY_MS : LINE_MS * 2);
  } else if (shown.value <= log.value.length) {
    shown.value++;
    // a little uneven, like real output
    timer = setTimeout(tick, shown.value <= log.value.length ? LINE_MS * (0.5 + Math.random()) : HOLD_MS);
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
      <div class="splash-term">
        <div class="splash-term-bar"><i /><i /><i /><span>{{ program }}.sh</span></div>
        <p class="splash-command">$ {{ command.slice(0, typed) }}<span v-if="!shown" class="splash-cursor" /></p>
        <!-- every line is laid out from the start, so the window does not grow while it runs -->
        <p class="splash-banner" :class="{ 'is-shown': shown > 0 }">:: {{ program }} :: <span>(v1.0.0)</span></p>
        <p v-for="(l, i) in log" :key="i" class="splash-line" :class="{ 'is-shown': shown > i }">
          <span class="splash-time">{{ l.time }}</span>
          <span class="splash-level">INFO</span>
          <span class="splash-source">{{ l.source }}</span>
          <span class="splash-text">{{ l.text }}</span>
        </p>
        <p class="splash-success" :class="{ 'is-shown': shown > log.length }">✓ BUILD SUCCESS</p>
      </div>
    </div>
  </Transition>
</template>
