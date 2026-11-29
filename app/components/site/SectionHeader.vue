<script setup lang="ts">
// Page-level heading for the standalone pages (the single h1 on those pages).
defineProps<{ title: string; description?: string; level?: "h1" | "h2" }>();
</script>

<template>
  <div class="mb-10 flex flex-wrap items-end justify-between gap-4">
    <div class="min-w-0 max-w-3xl">
      <component :is="level ?? 'h1'" class="giant">{{ title }}</component>
      <p v-if="description" class="mt-4 text-lg text-muted">{{ description }}</p>
    </div>
    <slot name="action" />
  </div>
</template>
