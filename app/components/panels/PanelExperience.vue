<script setup lang="ts">
import { SIDEWAYS_TREE } from "~/utils/screens";

const label = useSectionLabel("experience", "Experience");
const content = await useContent();

// landscape: the tree lies on its side. The server cannot know the screen, so it sends the upright one.
const sideways = ref(false);
let mq: MediaQueryList | undefined;
const sync = () => (sideways.value = !!mq?.matches);
onMounted(() => {
  mq = window.matchMedia(SIDEWAYS_TREE);
  mq.addEventListener("change", sync);
  sync();
});
onBeforeUnmount(() => mq?.removeEventListener("change", sync));
</script>

<template>
  <StagePanel id="experience" :label="label">
    <div class="flex min-h-full flex-col gap-8">
      <PanelHead id="experience" :title="label">
        <p class="max-w-sm text-lg text-muted">Each branch is a role. Its length shows how long it lasted.</p>
      </PanelHead>
      <!-- on its side, the tree takes as much of the width as the admin (Appearance) says; upright, it stays narrow enough to read -->
      <div class="exp-fill mx-auto w-full" :class="!sideways && 'max-w-6xl'" :style="sideways ? { width: `${content.theme.experienceWidth}%` } : undefined">
        <ExperienceRow v-if="sideways" />
        <ExperienceTree v-else />
        <EducationList />
      </div>
    </div>
  </StagePanel>
</template>
