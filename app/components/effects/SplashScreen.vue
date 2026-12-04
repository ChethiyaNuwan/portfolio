<script setup lang="ts">
import { tickHaptic } from "~/utils/haptics";
import { bootLog, fillSplash, splashSchedule } from "~/utils/splash";

// Opening screen of the public site: a terminal starts a program, logging as it goes. The moment it succeeds, the
// terminal starts rushing forward, ever faster, and the page flows in behind it.
// Reveals are CSS-scheduled from the SSR HTML so typing starts immediately while resources and JS bundles load.
// It shows once per page load (not when moving between pages), and any click or key press skips it.
// The text is edited in the admin (Splash screen). Not shown with reduced motion.
const content = await useContent();
const done = useState("splash-done", () => false);
const splash = computed(() => content.value.splash);
const command = computed(() => fillSplash(splash.value.command, content.value.profile.name));
const commandChars = computed(() => [...command.value]);
const banner = computed(() => fillSplash(splash.value.banner, content.value.profile.name));
const success = computed(() => fillSplash(splash.value.success, content.value.profile.name));
const log = computed(() => bootLog(splash.value.lines, content.value.profile.name, content.value.projects.length, content.value.stack.length));
const schedule = computed(() => splashSchedule(commandChars.value.length, log.value.length, content.value.theme.splashSpeed));

const root = ref<HTMLElement>();
const term = ref<HTMLElement>();
// set when the CSS fallback (scripts very slow) has already faded the splash out: then it leaves without its zoom
const skipped = useState("splash-skipped", () => false);
let timer: ReturnType<typeof setTimeout> | undefined;
let cancelled = false;

// The zoom waits for the page to be ready: hydrated, with its sections measured and laid out. On a slower phone the
// typing can finish while that start-up work is still running, and a zoom started then would stutter until it ends.
let markReady = () => {};
const pageReady = new Promise<void>((resolve) => (markReady = resolve));
onNuxtReady(() => markReady());
const wait = (ms: number) => new Promise<void>((resolve) => (timer = setTimeout(resolve, ms)));
const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

function close() {
  cancelled = true;
  clearTimeout(timer);
  window.removeEventListener("keydown", finish);
  done.value = true;
}

function finish() {
  tickHaptic("done"); // as the zoom starts; browsers only allow it once the visitor has touched the page
  close();
}

onMounted(async () => {
  if (done.value) return;
  if (!content.value.theme.splash || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return close();

  // the scripts are running: they take over from the CSS fallback, or, if it has already faded the splash out, end it quietly
  const fallback = root.value?.getAnimations().find((a): a is CSSAnimation => "animationName" in a && a.animationName === "splash-gone");
  if (fallback && Number(fallback.currentTime ?? 0) > 12000) {
    skipped.value = true;
    return close();
  }
  fallback?.cancel();
  window.addEventListener("keydown", finish);

  // Sync with the CSS clock that has been running since first HTML paint
  const clock = term.value?.getAnimations().find((a): a is CSSAnimation => "animationName" in a && a.animationName === "splash-clock");
  try {
    if (!clock) throw new Error("no clock");
    await clock.finished;
  } catch {
    await wait(schedule.value.totalMs); // no clock to follow, or it was cancelled: time it instead
  }
  // then the page's start-up work (at most 3s more), and two frames drawn since, so the zoom starts on a quiet thread
  await Promise.race([pageReady, wait(3000)]);
  await nextFrame();
  await nextFrame();
  if (!cancelled) finish();
});
onBeforeUnmount(() => {
  cancelled = true;
  clearTimeout(timer);
  window.removeEventListener("keydown", finish);
});
</script>

<template>
  <!-- type: or Vue would wait for the 12s no-script fallback animation before removing the splash -->
  <Transition name="splash" type="transition">
    <div v-if="!done && content.theme.splash" ref="root" class="splash" aria-hidden="true" @click="finish">
      <div class="splash-bg">
        <!-- two faint orbs of accent light circling the centre, always the same way -->
        <span v-for="n in 2" :key="n" class="splash-orbit"><i class="splash-orb" /></span>
      </div>
      <div ref="term" class="splash-term" :style="{ '--splash-total': `${schedule.totalMs}ms` }">
        <div class="splash-term-bar"><i /><i /><i /><span>{{ command.replace(/^\.\//, "") }}</span></div>
        <p v-if="command" class="splash-command">$ <span v-for="(ch, i) in commandChars" :key="i" class="splash-ch" :style="{ '--t': `${schedule.charAt[i]}ms` }">{{ ch }}</span><span class="splash-cursor" :style="{ '--t': `${schedule.logAt}ms` }" /></p>
        <!-- every line is laid out from the start, so the window does not grow while it runs -->
        <p v-if="banner" class="splash-banner" :style="{ '--t': `${schedule.logAt}ms` }">{{ banner }}</p>
        <p v-for="(l, i) in log" :key="i" class="splash-line" :style="{ '--t': `${schedule.lineAt[i]}ms` }">
          <span class="splash-time">{{ l.time }}</span>
          <span class="splash-level">INFO</span>
          <span v-if="l.source" class="splash-source">{{ l.source }}</span>
          <span class="splash-text">{{ l.text }}</span>
        </p>
        <p v-if="success" class="splash-success" :style="{ '--t': `${schedule.successAt}ms` }">✓ {{ success }}</p>
      </div>
    </div>
  </Transition>
</template>
