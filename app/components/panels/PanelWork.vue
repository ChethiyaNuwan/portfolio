<script setup lang="ts">
import { PHONE } from "~/utils/screens";
const label = useSectionLabel("work", "Projects");
// Side-by-side sections: a spatial view that fits the screen. Otherwise (very short windows, reduced motion, before
// scripts start) it is the plain grid.
const { mode } = useStageState();
const spatial = computed(() => mode.value === "sideways");
// phones turn the pictures on a wheel; larger screens show them one at a time with their story
const phone = ref(false);
let query: MediaQueryList | undefined;
const sync = () => (phone.value = !!query?.matches);
onMounted(() => {
  query = window.matchMedia(PHONE);
  query.addEventListener("change", sync);
  sync();
});
onBeforeUnmount(() => query?.removeEventListener("change", sync));
</script>

<template>
  <StagePanel id="work" :label="label" :fit="spatial">
    <div class="flex flex-col gap-8" :class="spatial ? 'proj-fit' : 'min-h-full'">
      <PanelHead id="work" :title="label">
        <p class="max-w-sm text-lg text-muted" :class="spatial && 'max-md:text-sm'">{{ spatial ? (phone ? "Swipe up and down to turn the gallery. Open a picture for the project's details." : "Scroll up or down to change project, or watch them go by.") : "Everything I have built. Open one for its details and live link." }}</p>
      </PanelHead>
      <ProjectGrid v-if="!spatial" />
      <ProjectWall v-else-if="phone" />
      <ProjectShowcase v-else />
    </div>
  </StagePanel>
</template>
