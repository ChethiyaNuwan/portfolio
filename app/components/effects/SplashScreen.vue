<script setup lang="ts">
import { tickHaptic } from "~/utils/haptics";
import { bootLog, fillSplash } from "~/utils/splash";

// Opening screen of the public site: a terminal starts a program, logging as it goes. The moment it succeeds, the
// terminal starts rushing forward, ever faster, and the page flows in behind it.
// It shows once per page load (not when moving between pages), and any click or key press skips it.
// The text is edited in the admin (Splash screen). Not shown with reduced motion.
const content = await useContent();
// at normal speed; the admin (Appearance) sets how fast it runs, or turns it off
const pace = 100 / content.value.theme.splashSpeed;
const KEY_MS = 40 * pace; // per typed character
const LINE_MS = 150 * pace; // per log line
const STRIKE_MS = 80 * pace; // from the success message to the start of the rush
const done = useState("splash-done", () => false);
const splash = computed(() => content.value.splash);
const command = computed(() => fillSplash(splash.value.command, content.value.profile.name));
const banner = computed(() => fillSplash(splash.value.banner, content.value.profile.name));
const success = computed(() => fillSplash(splash.value.success, content.value.profile.name));
const log = computed(() => bootLog(splash.value.lines, content.value.profile.name, content.value.projects.length, content.value.stack.length));

const typed = ref(0); // characters of the command shown
const shown = ref(0); // log lines shown; one past the log is the success line
let timer: ReturnType<typeof setTimeout> | undefined;

function close() {
  clearTimeout(timer);
  window.removeEventListener("keydown", finish);
  done.value = true;
}

function finish() {
  tickHaptic("done"); // as the zoom starts; browsers only allow it once the visitor has touched the page
  close();
}

function tick() {
  if (typed.value < command.value.length) {
    typed.value++;
    timer = setTimeout(tick, typed.value < command.value.length ? KEY_MS : LINE_MS * 2);
  } else if (shown.value <= log.value.length) {
    shown.value++;
    // a little uneven, like real output
    timer = setTimeout(tick, shown.value <= log.value.length ? LINE_MS * (0.5 + Math.random()) : STRIKE_MS);
  } else finish();
}

onMounted(() => {
  if (done.value) return;
  if (!content.value.theme.splash || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return close();
  window.addEventListener("keydown", finish);
  tick();
});
onBeforeUnmount(() => {
  clearTimeout(timer);
  window.removeEventListener("keydown", finish);
});
</script>

<template>
  <!-- type: or Vue would wait for the 8s no-script fallback animation before removing the splash -->
  <Transition name="splash" type="transition">
    <div v-if="!done && content.theme.splash" class="splash" aria-hidden="true" @click="finish">
      <div class="splash-bg">
        <!-- two faint orbs of accent light circling the centre, always the same way -->
        <span v-for="n in 2" :key="n" class="splash-orbit"><i class="splash-orb" /></span>
      </div>
      <div class="splash-term">
        <div class="splash-term-bar"><i /><i /><i /><span>{{ command.replace(/^\.\//, "") }}</span></div>
        <p v-if="command" class="splash-command">$ {{ command.slice(0, typed) }}<span v-if="!shown" class="splash-cursor" /></p>
        <!-- every line is laid out from the start, so the window does not grow while it runs -->
        <p v-if="banner" class="splash-banner" :class="{ 'is-shown': shown > 0 }">{{ banner }}</p>
        <p v-for="(l, i) in log" :key="i" class="splash-line" :class="{ 'is-shown': shown > i }">
          <span class="splash-time">{{ l.time }}</span>
          <span class="splash-level">INFO</span>
          <span v-if="l.source" class="splash-source">{{ l.source }}</span>
          <span class="splash-text">{{ l.text }}</span>
        </p>
        <p v-if="success" class="splash-success" :class="{ 'is-shown': shown > log.length }">✓ {{ success }}</p>
      </div>
    </div>
  </Transition>
</template>
