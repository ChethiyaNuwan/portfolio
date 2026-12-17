<script setup lang="ts">
// The popup with everything about one project: its images, stack and live link.
import type { PublicContent } from "../../../server/lib/schemas";
import { projectPeriod } from "~/utils/projects";

const props = defineProps<{ project: PublicContent["projects"][number] | null; /** open on this picture instead of the cover */ image?: string; /** no animation of its own: the opener animates it */ instant?: boolean }>();
const emit = defineEmits<{ close: [] }>();
const externalUrl = (link: string) => (/^https?:\/\//.test(link) ? link : `https://${link}`);

const isOpen = computed({
  get: () => props.project !== null,
  set: (v: boolean) => {
    if (!v) emit("close");
  },
});
// the popup keeps showing the project while it fades out
const current = shallowRef(props.project);
const shown = ref("");
watch(
  () => props.project,
  (p) => {
    if (!p) return;
    current.value = p;
    shown.value = props.image || p.image;
    track("project_open", { project: p.title });
  },
);
</script>

<template>
  <UModal v-model:open="isOpen" :transition="!instant" :title="current?.title ?? 'Project'" :description="current ? [current.type, `${current.pages} pages`, projectPeriod(current)].filter(Boolean).join(' · ') : ''" :ui="{ content: 'max-w-3xl' }">
    <template #body>
      <div v-if="current" class="flex flex-col gap-5">
        <img data-project-shot :src="shown" :alt="`Screenshot of ${current.title}`" class="w-full border border-default object-cover object-top" />
        <div v-if="current.gallery.length" class="flex flex-wrap gap-2">
          <button
            v-for="img in [current.image, ...current.gallery]"
            :key="img"
            type="button"
            class="size-16 overflow-hidden rounded-md border-2"
            :class="shown === img ? 'border-primary' : 'border-default'"
            :aria-label="'Show image'"
            @click="shown = img"
          >
            <img :src="img" alt="" class="size-full object-cover" />
          </button>
        </div>
        <ProjectEmployer :id="current.employer" />
        <p class="leading-relaxed text-muted">{{ current.description }}</p>
        <StackChips v-if="current.stack?.length" :ids="current.stack" size="md" />
        <TagPills :tags="current.tags">
          <UBadge :label="`${current.theme} theme`" color="neutral" variant="outline" />
        </TagPills>
        <div class="flex flex-wrap items-center gap-2">
          <UButton v-if="current.link" :to="externalUrl(current.link)" target="_blank" rel="noopener noreferrer" trailing-icon="i-lucide-arrow-up-right" :label="`Visit ${current.link.replace(/^https?:\/\//, '')}`" :title="current.link" class="min-w-0 max-w-full" :ui="{ label: 'truncate', trailingIcon: 'shrink-0' }" />
          <UButton color="neutral" variant="outline" :to="`/work/${current.slug}`" trailing-icon="i-lucide-arrow-right" label="Details" @click="emit('close')" />
          <ProjectSources :sources="current.sources" />
        </div>
      </div>
    </template>
  </UModal>
</template>
