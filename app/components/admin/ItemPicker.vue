<script setup lang="ts">
// Pick entries of another section: the stack a project is built with, or the projects that show a service.
const props = defineProps<{ section: "stack" | "projects" }>();
const model = defineModel<string[]>({ default: () => [] });
const { api } = useAdminApi();

const WORDS = {
  stack: { group: "Built with", empty: "No stack items yet. Add some under Stack first." },
  projects: { group: "Projects", empty: "No projects yet. Add some under Projects first." },
};
const options = ref<{ id: string; title: string; image: string }[]>([]);
const loaded = ref(false);
onMounted(async () => {
  const all = await api<Record<typeof props.section, { id: string; title: string; logo?: string; image?: string }[]>>("/api/admin/content");
  options.value = all[props.section].map((o) => ({ id: o.id, title: o.title, image: o.logo ?? o.image ?? "" }));
  loaded.value = true;
});

const selected = computed(() => new Set(model.value));
function toggle(id: string) {
  model.value = selected.value.has(id) ? model.value.filter((x) => x !== id) : [...model.value, id];
}
</script>

<template>
  <div class="flex flex-col gap-2">
    <p v-if="loaded && !options.length" class="text-sm text-muted">{{ WORDS[props.section].empty }}</p>
    <ul v-else class="flex flex-wrap gap-2" role="group" :aria-label="WORDS[props.section].group">
      <li v-for="o in options" :key="o.id">
        <button type="button" class="flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-sm transition-colors" :class="selected.has(o.id) ? 'border-primary bg-primary/15 text-highlighted' : 'border-default text-muted hover:bg-muted'" :aria-pressed="selected.has(o.id)" @click="toggle(o.id)">
          <img v-if="o.image" :src="o.image" alt="" :class="props.section === 'stack' ? 'size-4 object-contain' : 'h-5 w-8 rounded-sm object-cover object-top'" />
          {{ o.title }}
        </button>
      </li>
    </ul>
  </div>
</template>
