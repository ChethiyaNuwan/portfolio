<script setup lang="ts">
// A picture that cross-fades when its source changes, instead of jumping to the next one. Tall pictures (phone
// screens) are not cropped into a wide box: they stand whole, up to three side by side, over a soft blur of their own.
const props = defineProps<{ src?: string; /** several tall pictures that share the box */ frame?: string[]; alt?: string; loading?: "lazy" | "eager" }>();
const { isTall } = useProjectPictures();
const shown = computed(() => props.frame ?? (props.src ? [props.src] : []));
const framed = computed(() => shown.value.length > 1 || (!!shown.value[0] && isTall(shown.value[0])));
</script>

<template>
  <span class="fade-img">
    <Transition name="fade-img">
      <span v-if="framed" :key="shown.join()" class="fade-layer fade-tall">
        <img class="fade-glow" :src="shown[0]" alt="" aria-hidden="true" />
        <img v-for="s in shown" :key="s" class="fade-shot" :src="s" :alt="props.alt ?? ''" :loading="props.loading" />
      </span>
      <img v-else :key="shown[0]" class="fade-layer" :src="shown[0]" :alt="props.alt ?? ''" :loading="props.loading" />
    </Transition>
  </span>
</template>
