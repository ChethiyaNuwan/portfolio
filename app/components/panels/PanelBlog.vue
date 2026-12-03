<script setup lang="ts">
// The latest posts from Medium (or any RSS feed set in the admin, under Blog), read by the server. Medium does not let
// its articles be shown inside other sites, so each card opens the post there.
import type { Post } from "../../../server/lib/blog";

const label = useSectionLabel("blog", "Blog");
const content = await useContent();
const { data: posts } = await useFetch<Post[]>("/api/blog", { key: "blog", default: () => [] });
// the profile on Medium, for the "all posts" link; nothing for other feeds
const profile = computed(() => {
  const s = content.value.blog.medium.trim();
  const name = /medium\.com\/(@[\w.-]+)/i.exec(s)?.[1] ?? (/^@?[\w.-]+$/.test(s) ? `@${s.replace(/^@/, "")}` : "");
  return name ? `https://medium.com/${name}` : "";
});
const dateOf = (iso: string) => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "");
</script>

<template>
  <StagePanel id="blog" :label="label">
    <div class="flex min-h-full flex-col gap-8">
      <PanelHead id="blog" :title="label">
        <p class="max-w-sm text-lg text-muted">Things I have written about building software.</p>
        <UButton v-if="profile" :to="profile" target="_blank" rel="noopener noreferrer" color="neutral" variant="outline" icon="i-simple-icons-medium" trailing-icon="i-lucide-arrow-up-right" label="All posts" />
      </PanelHead>
      <ul class="post-grid" role="list">
        <li v-for="p in posts" :key="p.link">
          <a :href="p.link" target="_blank" rel="noopener noreferrer" class="post-card" data-track="post_open" :data-track-post="p.title">
            <span class="post-media">
              <img v-if="p.image" :src="p.image" alt="" loading="lazy" referrerpolicy="no-referrer" />
              <span v-else class="post-media-empty" aria-hidden="true">{{ p.title.slice(0, 1) }}</span>
            </span>
            <span class="post-body">
              <time v-if="p.date" :datetime="p.date" class="post-date">{{ dateOf(p.date) }}</time>
              <span class="post-title">{{ p.title }}</span>
              <span v-if="p.excerpt" class="post-excerpt">{{ p.excerpt }}</span>
              <span v-if="p.tags.length" class="flex flex-wrap gap-1.5 pt-1">
                <UBadge v-for="t in p.tags" :key="t" :label="t" color="neutral" variant="subtle" size="sm" />
              </span>
              <span class="post-read">Read on {{ /medium\.com/.test(p.link) ? "Medium" : new URL(p.link).hostname.replace(/^www\./, "") }} <UIcon name="i-lucide-arrow-up-right" class="size-4" aria-hidden="true" /></span>
            </span>
          </a>
        </li>
      </ul>
    </div>
  </StagePanel>
</template>
