<script setup lang="ts">
// A row of small pills: a project's tags, a post's tags, an achievement's tags, an experience entry's labels. Anything
// put inside follows the pills (a project's theme, for example). Nothing is drawn when there is nothing to show.
withDefaults(defineProps<{ tags?: string[]; variant?: "subtle" | "outline"; size?: "sm" | "md" }>(), { tags: () => [], variant: "subtle", size: "md" });
</script>

<template>
  <span v-if="tags.length || $slots.default" class="flex flex-wrap items-center" :class="size === 'sm' ? 'gap-1.5' : 'gap-2'">
    <UBadge v-for="t in tags" :key="t" :label="t" color="neutral" :variant="variant" :size="size" />
    <slot />
  </span>
</template>
