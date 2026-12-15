<script setup lang="ts">
// Awards, certificates and milestones (admin: Achievements), as a Pinterest-style wall: cards of different heights in columns, the picture at its own shape with the date and
// heading on it over a shade. A card opens in a modal with the description and the tags as pills.
// Not shown when there are none.
import { PHONE } from "~/utils/screens";

const label = useSectionLabel("achievements", "Achievements");
const content = await useContent();
const items = computed(() => content.value.achievements);

// The wall is made of columns of exactly the card size set in the admin (Appearance), as many as fit, centred. Plain
// CSS columns would stretch to fill the row, so a bigger card size would hardly show. Until the width is measured
// (server render) the browser's own columns are used.
const wall = ref<HTMLElement>();
const columns = ref(0);
// phones have a size of their own
const phone = ref(false);
let query: MediaQueryList | undefined;
const size = computed(() => (phone.value ? content.value.theme.achievementsSizeMobile : content.value.theme.achievementsSize) / 100);
let ro: ResizeObserver | undefined;
function measure() {
  const el = wall.value;
  if (!el) return;
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  const card = 10.5 * rem * size.value;
  const gap = 0.875 * rem * size.value;
  columns.value = Math.max(1, Math.floor((el.parentElement!.clientWidth + gap) / (card + gap)));
}
const syncPhone = () => (phone.value = !!query?.matches);
onMounted(() => {
  query = window.matchMedia(PHONE);
  query.addEventListener("change", syncPhone);
  syncPhone();
  measure();
  ro = new ResizeObserver(measure);
  ro.observe(wall.value!.parentElement!);
});
onBeforeUnmount(() => {
  ro?.disconnect();
  query?.removeEventListener("change", syncPhone);
});
watch(size, measure);
const wallStyle = computed(() => ({
  "--win-size": size.value,
  ...(columns.value ? { columnCount: columns.value, columnWidth: "auto", width: `calc(${columns.value} * 10.5rem * var(--win-size) + ${columns.value - 1} * 0.875rem * var(--win-size))` } : {}),
}));

// the open card; it keeps showing while the modal fades out
const selected = ref<(typeof items.value)[number] | null>(null);
const current = shallowRef(selected.value);
const isOpen = computed({
  get: () => selected.value !== null,
  set: (v: boolean) => {
    if (!v) selected.value = null;
  },
});
function open(a: (typeof items.value)[number]) {
  current.value = a;
  selected.value = a;
  track("achievement_open", { achievement: a.title });
}
</script>

<template>
  <PanelSection id="achievements" :label="label" description="Awards, certificates and milestones along the way.">
    <ul ref="wall" class="win-wall" role="list" :style="wallStyle">
      <li v-for="a in items" :key="a.id" class="win-item">
        <button type="button" class="win-card" :aria-label="`Open ${a.title}`" @click="open(a)">
          <img v-if="a.image" :src="a.image" alt="" class="win-image" loading="lazy" />
          <span v-else class="win-empty" aria-hidden="true">
            <span v-if="a.startYear" class="win-year">{{ a.startYear }}</span>
            <UIcon v-else name="i-lucide-trophy" class="win-trophy" />
          </span>
          <!-- the year and heading stay on the picture, over a shade; the rest is in the modal -->
          <span class="win-caption">
            <span v-if="a.period" class="win-when">{{ a.period }}</span>
            <span class="win-title">{{ a.title }}</span>
          </span>
        </button>
      </li>
    </ul>
    <UModal v-model:open="isOpen" :title="current?.title ?? 'Achievement'" :description="current?.period" :ui="{ content: 'max-w-2xl' }">
      <template #body>
        <div v-if="current" class="flex flex-col gap-5">
          <img v-if="current.image" :src="current.image" :alt="current.title" class="max-h-[60vh] w-full rounded-xl border border-default object-contain" />
          <p v-if="current.description" class="whitespace-pre-line leading-relaxed text-muted">{{ current.description }}</p>
          <TagPills :tags="current.tags" />
        </div>
      </template>
    </UModal>
  </PanelSection>
</template>
