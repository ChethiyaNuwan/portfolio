<script setup lang="ts">
// Pick one of the employers (admin: Employers) for a project or an experience entry; "" = none.
const model = defineModel<string>({ default: "" });
const props = defineProps<{ label: string }>();
const emit = defineEmits<{ picked: [employer: { id: string; name: string; logo: string } | undefined] }>();
const { api } = useAdminApi();

const options = ref<{ id: string; name: string; logo: string }[]>([]);
const loaded = ref(false);
onMounted(async () => {
  const all = await api<{ employers: { id: string; name: string; logo: string }[] }>("/api/admin/content");
  options.value = all.employers;
  loaded.value = true;
});
const chosen = computed(() => options.value.find((o) => o.id === model.value));
watch(model, () => loaded.value && emit("picked", chosen.value));
</script>

<template>
  <label class="flex flex-col gap-1">
    <span class="text-sm text-muted">{{ props.label }}</span>
    <span class="flex items-center gap-3">
      <img v-if="chosen?.logo" :src="chosen.logo" alt="" class="size-10 shrink-0 rounded-md border border-default bg-elevated object-contain p-1" />
      <select v-model="model" class="admin-input flex-1">
        <option value="">None</option>
        <option v-for="o in options" :key="o.id" :value="o.id">{{ o.name }}</option>
        <option v-if="model && loaded && !chosen" :value="model">(deleted employer)</option>
      </select>
    </span>
    <span v-if="loaded && !options.length" class="text-sm text-muted">No employers yet. Add them under Employers.</span>
  </label>
</template>
