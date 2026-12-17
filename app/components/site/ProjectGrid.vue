<script setup lang="ts">
import { projectPeriod } from "~/utils/projects";
// Every project at once: what the Projects section shows where the image wall does not run (very short windows,
// reduced motion), and what is in the page before scripts start.
const content = await useContent();
const projects = computed(() => content.value.projects);
const { picturesOf, preload } = useProjectPictures();
onMounted(() => preload(content.value.projects));
const openId = ref<string | null>(null);
const current = computed(() => projects.value.find((p) => p.id === openId.value) ?? null);

// pointed at or focused, a card's pictures take turns; let go, it goes back to the cover
const active = ref<string | null>(null);
const turn = ref(0);
let timer: ReturnType<typeof setInterval> | undefined;
function start(id: string) {
  if (active.value === id) return;
  stop();
  active.value = id;
  timer = setInterval(() => turn.value++, 1600);
}
function stop() {
  clearInterval(timer);
  active.value = null;
  turn.value = 0;
}
const shownOf = (p: (typeof projects.value)[number]) => {
  const pics = picturesOf(p);
  return (active.value === p.id ? pics[turn.value % pics.length] : pics[0]) ?? "";
};
onBeforeUnmount(stop);
</script>

<template>
  <div>
    <ul class="proj-grid grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      <li v-for="p in projects" :key="p.id">
        <button
          type="button"
          class="proj-card group flex h-full w-full flex-col overflow-hidden border border-default bg-muted/40 text-left hover:border-accented focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          data-hover="project"
          :data-hover-name="p.title"
          @click="openId = p.id"
          @pointerenter="start(p.id)"
          @pointerleave="stop"
          @focus="start(p.id)"
          @blur="stop"
        >
          <span v-if="shownOf(p) || p.badges?.length" class="proj-media relative block aspect-[16/10] overflow-hidden bg-muted">
            <FadeImage v-if="shownOf(p)" :src="shownOf(p)" :alt="`Screenshot of ${p.title}`" loading="lazy" class="transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none" />
            <ProjectBadges :badges="p.badges" />
          </span>
          <span class="flex flex-1 flex-col gap-3 p-5">
            <TagPills :tags="p.tags" />
            <span class="text-xl font-semibold text-highlighted">{{ p.title }}</span>
            <span v-if="projectPeriod(p)" class="proj-period -mt-2">{{ projectPeriod(p) }}</span>
            <ProjectEmployer :id="p.employer" plain />
            <span class="line-clamp-3 text-muted">{{ p.description }}</span>
            <StackChips v-if="p.stack?.length" :ids="p.stack" />
            <span class="mt-auto inline-flex min-w-0 items-center gap-1.5 pt-1 text-sm font-medium text-primary">
              <UIcon name="i-lucide-arrow-up-right" class="size-4 shrink-0" aria-hidden="true" />
              <span class="truncate underline decoration-primary/40 underline-offset-4 group-hover:decoration-primary">{{ p.link.replace(/^https?:\/\//, "") }}</span>
            </span>
          </span>
        </button>
      </li>
    </ul>
    <ProjectDetails :project="current" @close="openId = null" />
  </div>
</template>
