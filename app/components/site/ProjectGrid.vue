<script setup lang="ts">
// Every project at once: what the Projects section shows where the image wall does not run (very short windows,
// reduced motion), and what is in the page before scripts start.
const content = await useContent();
const projects = computed(() => content.value.projects);
const openId = ref<string | null>(null);
const current = computed(() => projects.value.find((p) => p.id === openId.value) ?? null);
</script>

<template>
  <div>
    <ul class="proj-grid grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      <li v-for="p in projects" :key="p.id">
        <button
          type="button"
          class="proj-card group flex h-full w-full flex-col overflow-hidden border border-default bg-muted/40 text-left hover:border-accented focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          @click="openId = p.id"
        >
          <span class="proj-media relative block aspect-[16/10] overflow-hidden bg-muted">
            <img :src="p.image" :alt="`Screenshot of ${p.title}`" loading="lazy" class="size-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none" />
          </span>
          <span class="flex flex-1 flex-col gap-3 p-5">
            <span class="flex flex-wrap gap-2">
              <UBadge v-for="t in p.tags" :key="t" :label="t" color="neutral" variant="subtle" />
            </span>
            <span class="text-xl font-semibold text-highlighted">{{ p.title }}</span>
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
