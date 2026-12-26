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
    <UModal v-model:open="isOpen" :title="current?.title ?? 'Tip'" :description="current?.period" :ui="{ content: 'max-w-2xl' }">
      <template #body>
        <div v-if="current" class="flex flex-col gap-5">
          <p v-if="current.body" class="whitespace-pre-line leading-relaxed text-muted">{{ current.body }}</p>
          <p v-if="current.takeaway" class="tip-so is-open"><span class="tip-so-mark" aria-hidden="true">So…</span> {{ current.takeaway }}</p>
          <TagPills :tags="current.tags" />
          <a v-if="href(current.link)" :href="href(current.link)" target="_blank" rel="noopener noreferrer" class="text-primary underline underline-offset-4">Read more</a>
        </div>
      </template>
    </UModal>
  </PanelSection>
</template>
