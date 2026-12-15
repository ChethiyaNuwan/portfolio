<script setup lang="ts">
import type { Component } from "vue";
import { jsonLdScript, profilePageJsonLd, projectsJsonLd } from "../../server/lib/seo";
import type { Post } from "../../server/lib/blog";

const content = await useContent();
const { activeId } = useStageState();

// the sections, in the order and with the visibility set in the admin (Sections)
const panelComponents: Record<string, Component> = {
  intro: resolveComponent("PanelIntro") as Component,
  work: resolveComponent("PanelWork") as Component,
  testimonials: resolveComponent("PanelTestimonials") as Component,
  experience: resolveComponent("PanelExperience") as Component,
  achievements: resolveComponent("PanelAchievements") as Component,
  stack: resolveComponent("PanelStack") as Component,
  services: resolveComponent("PanelServices") as Component,
  blog: resolveComponent("PanelBlog") as Component,
  contact: resolveComponent("PanelContact") as Component,
};
// the blog's posts are read here too, so a blog with none (or no feed set) is left out like an empty section
const { data: posts } = await useFetch<Post[]>("/api/blog", { key: "blog", default: () => [] });
const empty: Record<string, () => boolean> = {
  testimonials: () => !content.value.testimonials.length,
  achievements: () => !content.value.achievements.length,
  blog: () => !posts.value?.length,
};
const shown = computed(() => content.value.sections.filter((s) => s.visible && panelComponents[s.id] && !empty[s.id]?.()));

const { site } = usePageMeta({
  title: `${content.value.profile.name} • ${content.value.profile.title}`,
  description: content.value.profile.intro,
  path: "/",
  image: "/og/home.png",
});
useHead({ script: [profilePageJsonLd(site), projectsJsonLd(content.value, site)].map((o) => ({ type: "application/ld+json", innerHTML: jsonLdScript(o) })) });
</script>

<template>
  <div>
    <CodeRain v-if="content.theme.rain" :dim="!!activeId && activeId !== 'intro'" />
    <HorizontalStage>
      <component :is="panelComponents[s.id]" v-for="s in shown" :key="s.id" />
    </HorizontalStage>
  </div>
</template>
