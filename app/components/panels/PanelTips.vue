<script setup lang="ts">
// Things learned by doing (admin: Tips): a wall of small cards, each with what was found out and, highlighted, what follows
// from it. A card opens in a modal with the whole text. Not shown when there are none.
const label = useSectionLabel("tips", "Tips");
const content = await useContent();
const items = computed(() => content.value.tips);

// the open card; it keeps showing while the modal fades out
const selected = ref<(typeof items.value)[number] | null>(null);
const current = shallowRef(selected.value);
const isOpen = computed({
  get: () => selected.value !== null,
  set: (v: boolean) => {
    if (!v) selected.value = null;
  },
});
function open(t: (typeof items.value)[number]) {
  current.value = t;
  selected.value = t;
  track("tip_open", { tip: t.title });
}
const href = (link: string) => (!link ? "" : /^https?:\/\//i.test(link) ? link : `https://${link}`);
</script>

<template>
  <PanelSection id="tips" :label="label" description="Things I found out by building, breaking and trying.">
    <ul class="tip-wall" role="list">
      <li v-for="t in items" :key="t.id">
        <button type="button" class="tip-card" :aria-label="`Open ${t.title}`" @click="open(t)">
          <span class="tip-kicker"><UIcon name="i-lucide-lightbulb" aria-hidden="true" /> Did you know<span v-if="t.period" class="tip-when">{{ t.period }}</span></span>
          <span class="tip-title">{{ t.title }}</span>
          <span v-if="t.body" class="tip-body">{{ t.body }}</span>
          <span v-if="t.takeaway" class="tip-so"><span><span class="tip-so-mark" aria-hidden="true">So…</span> {{ t.takeaway }}</span></span>
          <span v-if="t.tags.length" class="tip-tags" aria-hidden="true">
            <span v-for="tag in t.tags" :key="tag">{{ tag }}</span>
          </span>
        </button>
      </li>
    </ul>
    <UModal v-model:open="isOpen" :title="current?.title ?? 'Tip'" :ui="{ content: 'max-w-2xl tip-modal', title: 'tip-modal-title', description: 'sr-only' }" description="A tip, with what follows from it">
      <template #body>
        <div v-if="current" class="flex flex-col gap-6">
          <p class="tip-kicker"><UIcon name="i-lucide-lightbulb" aria-hidden="true" /> Did you know<span v-if="current.period" class="tip-when">{{ current.period }}</span></p>
          <p v-if="current.body" class="tip-modal-body">{{ current.body }}</p>
          <p v-if="current.takeaway" class="tip-so is-open"><span><span class="tip-so-mark" aria-hidden="true">So…</span> {{ current.takeaway }}</span></p>
          <TagPills :tags="current.tags" />
          <UButton v-if="href(current.link)" :to="href(current.link)" target="_blank" rel="noopener noreferrer" variant="soft" trailing-icon="i-lucide-arrow-up-right" class="self-start">Read more</UButton>
        </div>
      </template>
    </UModal>
  </PanelSection>
</template>
