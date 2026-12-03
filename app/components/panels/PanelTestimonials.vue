<script setup lang="ts">
// What people who worked with the owner say (admin: Testimonials). Not shown when there are none.
const label = useSectionLabel("testimonials", "Testimonials");
const content = await useContent();
const items = computed(() => content.value.testimonials);
const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");
const href = (link: string) => (!link ? "" : /^https?:\/\//i.test(link) ? link : `https://${link}`);
</script>

<template>
  <StagePanel id="testimonials" :label="label">
    <div class="flex min-h-full flex-col gap-8">
      <PanelHead id="testimonials" :title="label">
        <p class="max-w-sm text-lg text-muted">What people I have worked with say about working with me.</p>
      </PanelHead>
      <ul class="quote-grid" role="list">
        <li v-for="t in items" :key="t.id">
          <figure class="quote-card">
            <span class="quote-mark" aria-hidden="true">“</span>
            <blockquote class="quote-text">{{ t.quote }}</blockquote>
            <figcaption class="quote-person">
              <img v-if="t.avatar" :src="t.avatar" alt="" class="quote-avatar" loading="lazy" />
              <span v-else class="quote-avatar is-initials" aria-hidden="true">{{ initials(t.name) }}</span>
              <span class="flex min-w-0 flex-col">
                <a v-if="href(t.link)" :href="href(t.link)" target="_blank" rel="noopener noreferrer" class="quote-name is-link">{{ t.name }}</a>
                <span v-else class="quote-name">{{ t.name }}</span>
                <span v-if="t.role || t.company" class="quote-role">{{ [t.role, t.company].filter(Boolean).join(", ") }}</span>
              </span>
            </figcaption>
          </figure>
        </li>
      </ul>
    </div>
  </StagePanel>
</template>
