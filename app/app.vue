<script setup lang="ts">
import { onColor } from "~/utils/accent";
import { siteIconLinks } from "../server/lib/siteIcon";

// The accent colour is set in the admin (Appearance), separately for dark and light mode.
const content = await useContent();
const accent = (c: string) => `--ui-primary:${c};--on-accent:${onColor(c)}`;
useHead({
  link: siteIconLinks(content.value.theme.favicon),
  style: [
    {
      key: "accent",
      innerHTML: `html:root:not(.dark){${accent(content.value.theme.accentLight)}}html.dark{${accent(content.value.theme.accentDark)}}`,
    },
  ],
});
</script>

<template>
  <UApp>
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
