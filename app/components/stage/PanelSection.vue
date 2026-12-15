<script setup lang="ts">
// The shell every content section shares: the full-screen panel, the column inside it and the heading row, so the
// sections cannot drift apart. The sentence beside the title is `description`, or the `lead` slot when it needs markup;
// buttons next to it go in `actions`. `bodyClass` replaces the column's default minimum height (a fitted section).
defineProps<{ id: string; label: string; fit?: boolean; description?: string; bodyClass?: string }>();
</script>

<template>
  <StagePanel :id="id" :label="label" :fit="fit">
    <div class="flex flex-col gap-8" :class="bodyClass ?? 'min-h-full'">
      <PanelHead :id="id" :title="label">
        <slot name="lead">
          <p v-if="description" class="max-w-sm text-lg text-muted">{{ description }}</p>
        </slot>
        <slot name="actions" />
      </PanelHead>
      <slot />
    </div>
  </StagePanel>
</template>
