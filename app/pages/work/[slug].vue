<script setup lang="ts">
// One project on a page of its own: a link that can be shared, found by search engines and cited by AI tools. The
// home page's gallery and popup stay the quick way to look through the projects.
import { jsonLdScript, projectPageJsonLd } from "../../../server/lib/seo";
import { bareAddress, projectPeriod } from "~/utils/projects";

const content = await useContent();
const route = useRoute();
const slug = computed(() => String(route.params.slug ?? ""));
const index = computed(() => content.value.projects.findIndex((p) => p.slug === slug.value));
const project = computed(() => content.value.projects[index.value] ?? null);
const externalUrl = (link: string) => (/^https?:\/\//.test(link) ? link : `https://${link}`);

if (!project.value && import.meta.server) setResponseStatus(useRequestEvent()!, 404);

const { picturesOf, preload } = useProjectPictures();
const pictures = computed(() => (project.value ? picturesOf(project.value) : []));
onMounted(() => watch(project, (p) => p && preload([p]), { immediate: true }));
const shown = ref(0);
watch(slug, () => (shown.value = 0));
const paragraphs = computed(() => (project.value?.description ?? "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean));
const facts = computed(() => {
  const p = project.value;
  if (!p) return [];
  return [
    { label: "When", value: projectPeriod(p) },
    { label: "Type", value: p.type },
    { label: "Pages", value: p.pages ? String(p.pages) : "" },
    { label: "Theme", value: p.theme },
  ].filter((f) => f.value);
});
const around = computed(() => {
  const list = content.value.projects;
  if (list.length < 2 || index.value < 0) return null;
  return { prev: list[(index.value - 1 + list.length) % list.length]!, next: list[(index.value + 1) % list.length]! };
});

if (project.value) {
  const p = project.value;
  const { site } = usePageMeta({
    title: `${p.title} • ${content.value.profile.name}`,
    description: p.description || `${p.title}, a project by ${content.value.profile.name}.`,
    path: `/work/${p.slug}`,
    image: `/og/work/${p.slug}.png`,
  });
  useHead({ script: projectPageJsonLd(content.value, p, site).map((o) => ({ type: "application/ld+json", innerHTML: jsonLdScript(o) })) });
  onMounted(() => track("project_page", { project: p.title }));
} else {
  useHead({ title: "Project not found", meta: [{ name: "robots", content: "noindex" }] });
}
</script>

<template>
  <article class="py-12 sm:py-16">
    <UContainer class="flex max-w-6xl flex-col gap-10">
      <nav aria-label="Breadcrumb">
        <NuxtLink to="/#work" class="inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-highlighted">
          <UIcon name="i-lucide-arrow-left" class="size-4" aria-hidden="true" />
          All projects
        </NuxtLink>
      </nav>

      <template v-if="project">
        <header class="flex flex-col gap-4">
          <h1 class="giant">{{ project.title }}</h1>
          <div class="flex flex-wrap items-center gap-x-5 gap-y-2">
            <ProjectEmployer :id="project.employer" />
            <p v-if="projectPeriod(project)" class="proj-period">{{ projectPeriod(project) }}</p>
          </div>
        </header>

        <div class="flex flex-col gap-3">
          <div v-if="pictures.length || project.badges?.length" class="work-shot relative aspect-[16/10] overflow-hidden border border-default bg-muted">
            <FadeImage v-if="pictures.length" :src="pictures[shown] ?? pictures[0]!" :alt="`Screenshot of ${project.title}`" />
            <ProjectBadges :badges="project.badges" />
          </div>
          <div v-if="pictures.length > 1" class="flex flex-wrap gap-2" role="group" aria-label="Pictures">
            <button
              v-for="(img, i) in pictures"
              :key="img"
              type="button"
              class="h-16 w-24 overflow-hidden rounded-md border-2 transition-colors"
              :class="shown === i ? 'border-primary' : 'border-default hover:border-accented'"
              :aria-label="`Picture ${i + 1} of ${pictures.length}`"
              :aria-pressed="shown === i"
              @click="shown = i"
            >
              <img :src="img" alt="" class="size-full object-cover object-top" loading="lazy" />
            </button>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div class="flex flex-col gap-5">
            <p v-for="(para, i) in paragraphs" :key="i" class="text-lg leading-relaxed text-toned">{{ para }}</p>
            <TagPills :tags="project.tags" />
          </div>

          <aside class="flex min-w-0 flex-col gap-6">
            <div class="flex flex-wrap gap-2">
              <UButton v-if="project.link" :to="externalUrl(project.link)" target="_blank" rel="noopener noreferrer" trailing-icon="i-lucide-arrow-up-right" :label="`Visit ${bareAddress(project.link)}`" :title="project.link" class="min-w-0 max-w-full" :ui="{ label: 'truncate', trailingIcon: 'shrink-0' }" />
              <ProjectSources :sources="project.sources" />
            </div>
            <dl v-if="facts.length" class="work-facts">
              <div v-for="f in facts" :key="f.label">
                <dt>{{ f.label }}</dt>
                <dd>{{ f.value }}</dd>
              </div>
            </dl>
            <div v-if="project.stack.length" class="flex flex-col gap-2">
              <h2 class="work-facts-title">Built with</h2>
              <StackChips :ids="project.stack" size="md" />
            </div>
          </aside>
        </div>

        <nav v-if="around" class="work-around" aria-label="More projects">
          <NuxtLink :to="`/work/${around.prev.slug}`" class="work-around-link">
            <span class="work-around-dir"><UIcon name="i-lucide-arrow-left" class="size-4" aria-hidden="true" /> Previous</span>
            <span class="work-around-title">{{ around.prev.title }}</span>
          </NuxtLink>
          <NuxtLink :to="`/work/${around.next.slug}`" class="work-around-link is-next">
            <span class="work-around-dir">Next <UIcon name="i-lucide-arrow-right" class="size-4" aria-hidden="true" /></span>
            <span class="work-around-title">{{ around.next.title }}</span>
          </NuxtLink>
        </nav>
      </template>

      <div v-else class="flex flex-col items-start gap-4 py-16">
        <h1 class="giant">Project not found</h1>
        <p class="text-muted">This project has moved or no longer exists.</p>
        <UButton to="/#work" icon="i-lucide-arrow-left" label="See all projects" />
      </div>
    </UContainer>
  </article>
</template>
