<script setup lang="ts">
import { marqueeSeconds } from "~/utils/marquee";

// Decorative scrolling words; a word pointed at gets the layered shadow. It never pauses. Hidden from assistive tech
// (the same information is in real text elsewhere).
const props = withDefaults(defineProps<{ words: string[]; /** percent of normal */ speed?: number }>(), { speed: 100 });
// repeat short lists so one group is always wider than the screen
const group = computed(() => (props.words.length ? Array.from({ length: Math.ceil(10 / props.words.length) }, () => props.words).flat() : []));
const seconds = computed(() => marqueeSeconds(group.value.length, props.speed));
</script>

<template>
  <div class="big-marquee" aria-hidden="true">
    <div class="big-marquee-track" :style="seconds ? { animationDuration: `${seconds}s` } : { animation: 'none' }">
      <div v-for="g in 2" :key="g" class="big-marquee-group">
        <template v-for="(w, i) in group" :key="i"><span class="big-marquee-word">{{ w }}</span><span class="big-marquee-star">✦</span></template>
      </div>
    </div>
  </div>
</template>
