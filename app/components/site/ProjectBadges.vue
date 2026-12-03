<script setup lang="ts">
// A project's badges: coloured pills in the top right corner of its picture (set in the admin, under Projects).
import { badgeStyle, type Badge } from "~/utils/badges";

const props = defineProps<{ badges?: Badge[]; size?: "sm" | "md" }>();
</script>

<template>
  <span v-if="props.badges?.length" class="proj-badges" :class="props.size === 'sm' && 'is-sm'">
    <span v-for="b in props.badges" :key="b.id" class="proj-badge" :style="badgeStyle(b.color)">{{ b.label }}</span>
  </span>
</template>
