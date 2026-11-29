<script setup lang="ts">
// The huge name behind the photo: faint and fading, solid with two accent layers while pointed at. It never moves.
const props = defineProps<{ name: string }>();
const words = computed(() => props.name.split(/\s+/).filter(Boolean));
</script>

<template>
  <h1 id="intro-heading" class="intro-name">
    <template v-for="(w, i) in words" :key="i"><span>{{ w }}</span>{{ i < words.length - 1 ? " " : "" }}</template>
  </h1>
</template>
