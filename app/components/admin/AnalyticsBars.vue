<script setup lang="ts">
// One measure across named things, as horizontal bars with the value written beside each.
const props = defineProps<{ title: string; rows: { name: string; value: number; note?: string }[]; unit?: string }>();
const max = computed(() => Math.max(1, ...props.rows.map((r) => r.value)));
</script>

<template>
  <div class="rounded-xl border border-default bg-muted p-4">
    <h3 class="mb-3 font-semibold">{{ props.title }}</h3>
    <p v-if="!props.rows.length" class="text-sm text-muted">Nothing yet.</p>
    <ul v-else class="flex flex-col gap-2">
      <li v-for="r in props.rows" :key="r.name" :title="`${r.name}: ${r.value}${props.unit ?? ''}`">
        <div class="flex justify-between gap-3 text-sm">
          <span class="min-w-0 truncate">{{ r.name }}</span>
          <span class="shrink-0 tabular-nums text-muted">{{ r.value.toLocaleString() }}{{ props.unit }}<template v-if="r.note"> · {{ r.note }}</template></span>
        </div>
        <div class="mt-1 h-1.5">
          <div class="h-full rounded-r-[4px] bg-primary" :style="{ width: `${(r.value / max) * 100}%` }" />
        </div>
      </li>
    </ul>
  </div>
</template>
