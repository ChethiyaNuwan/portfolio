<script setup lang="ts">
// Buttons to a project's source code. The icon names are written out here so the icon bundle finds them.
import { sourceLinks, type SourceHost } from "~/utils/projects";

const props = defineProps<{ sources?: string[] }>();
const links = computed(() => sourceLinks(props.sources ?? []));
const icons: Record<SourceHost, string> = {
  github: "i-simple-icons-github",
  gitlab: "i-simple-icons-gitlab",
  bitbucket: "i-simple-icons-bitbucket",
  other: "i-lucide-code-xml",
};
</script>

<template>
  <UButton
    v-for="l in links"
    :key="l.href"
    :to="l.href"
    target="_blank"
    rel="noopener noreferrer"
    color="neutral"
    variant="outline"
    :icon="icons[l.host]"
    :label="l.label"
    class="min-w-0 max-w-full"
    :ui="{ label: 'truncate', leadingIcon: 'shrink-0' }"
    :aria-label="links.length === 1 ? 'Source code' : `Source code: ${l.label}`"
    data-track="source_click"
  />
</template>
