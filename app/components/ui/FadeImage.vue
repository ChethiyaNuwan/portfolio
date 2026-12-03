<script setup lang="ts">
// A picture that cross-fades when its source changes, instead of jumping to the next one.
const props = defineProps<{ src: string; alt?: string; loading?: "lazy" | "eager" }>();
</script>

<template>
  <span class="fade-img">
    <Transition name="fade-img">
      <img :key="props.src" :src="props.src" :alt="props.alt ?? ''" :loading="props.loading" />
    </Transition>
  </span>
</template>
