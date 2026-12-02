<script setup lang="ts">
// The heading row shared by the content sections, so every title sits in the same place at the same size.
defineProps<{ id: string; title: string }>();
</script>

<template>
  <header class="flex min-h-[7rem] flex-wrap items-center justify-between gap-x-8 gap-y-3 max-md:min-h-0 max-md:flex-col max-md:items-start">
    <h2 :id="`${id}-heading`" class="giant">{{ title }}</h2>
    <div class="flex flex-wrap items-center gap-4"><slot /></div>
  </header>
</template>
