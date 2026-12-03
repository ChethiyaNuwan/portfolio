<script setup lang="ts">
// Who a project was built for: the employer's logo and name, a link to their site where there is one (not inside
// something that is itself a button: `plain`).
const props = defineProps<{ id?: string; plain?: boolean }>();
const content = await useContent();
const employer = computed(() => (props.id ? content.value.employers.find((e) => e.id === props.id) : undefined));
const href = computed(() => {
  const l = employer.value?.link ?? "";
  return !l || l.startsWith("/") || l.startsWith("#") ? "" : /^https?:\/\//i.test(l) ? l : `https://${l}`;
});
</script>

<template>
  <component
    :is="href && !props.plain ? 'a' : 'span'"
    v-if="employer"
    class="proj-employer"
    :href="href && !props.plain ? href : undefined"
    :target="href && !props.plain ? '_blank' : undefined"
    :rel="href && !props.plain ? 'noopener noreferrer' : undefined"
  >
    <span class="proj-employer-for">For</span>
    <img v-if="employer.logo" :src="employer.logo" alt="" class="proj-employer-logo" />
    <span class="proj-employer-name">{{ employer.name }}</span>
  </component>
</template>
