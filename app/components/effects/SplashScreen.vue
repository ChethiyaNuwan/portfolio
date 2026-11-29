<script setup lang="ts">
// Opening screen of the public site: the name over the code rain. It shows once per page load (not when moving
// between pages), lifts after a moment, and any click or key press skips it. Not shown with reduced motion.
const DURATION = 1800; // keep in step with .splash-bar in loud.css

const content = await useContent();
const done = useState("splash-done", () => false);
let timer: ReturnType<typeof setTimeout> | undefined;

function finish() {
  clearTimeout(timer);
  window.removeEventListener("keydown", finish);
  done.value = true;
}

onMounted(() => {
  if (done.value) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return finish();
  timer = setTimeout(finish, DURATION);
  window.addEventListener("keydown", finish);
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
      <span class="splash-bar" />
    </div>
  </Transition>
</template>
