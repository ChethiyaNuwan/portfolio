<script setup lang="ts">
// The desktop Projects section: a big picture with the project's story beside it. The previous project shows above it
// and the next below, tilted away in depth. Scrolling (or swiping) up or down anywhere in the section, or the up and
// down keys, changes project. It also moves on by itself, through a project's pictures and then to the next; it waits
// while the words are pointed at or focused, and while the details are open.
import { reelCards, reelSlides } from "~/utils/showcase";
import { projectPeriod, projectPictures } from "~/utils/projects";

const content = await useContent();
const projects = computed(() => content.value.projects);
const slides = computed(() => reelSlides(projects.value));
const externalUrl = (link: string) => (/^https?:\/\//.test(link) ? link : `https://${link}`);

const at = ref(0); // position on the reel
const cards = computed(() => reelCards(slides.value, at.value));
const project = computed(() => projects.value[cards.value.find((c) => c.place === "current")?.slide.project ?? -1]);
// the pictures of the project in the middle, shown one after another
const pictures = computed(() => (project.value ? projectPictures(project.value) : []));
const picture = ref(0);
watch(at, () => (picture.value = 0));
const shownPicture = computed(() => pictures.value[picture.value] ?? "");

const openId = ref<string | null>(null);
const opened = computed(() => projects.value.find((p) => p.id === openId.value) ?? null);
// the picture in the middle grows into the popup, and goes back when it closes
const { morphs, moving, open: grow, close: shrink } = useProjectMorph();
// while two pictures cross-fade, the one arriving (not leaving) is the one that grows
const middle = () => root.value?.querySelector<HTMLElement>(".show-card.is-current img:not(.fade-img-leave-active)") ?? null;
const openProject = () => grow(middle(), () => (openId.value = project.value?.id ?? null));
const closeProject = () => shrink(() => (openId.value = null));

const TURN_MS = 3500;
const root = ref<HTMLElement>();
const held = ref(false);
let visible = false;
let timer: ReturnType<typeof setInterval> | undefined;
let io: IntersectionObserver | undefined;
function restart() {
  clearInterval(timer);
  const speed = content.value.theme.gallerySpeed; // 0: only by hand
  if (speed) timer = setInterval(() => {
    if (!visible || held.value || openId.value || moving.value) return;
    if (picture.value + 1 < pictures.value.length) picture.value++;
    else at.value++;
  }, (TURN_MS * 100) / speed);
}
// a move made by hand gets its full time too
function move(by: number) {
  at.value += by;
  restart();
}
// the indicator beside the pictures: one mark for each project, which takes you there
const shown = computed(() => cards.value.find((c) => c.place === "current")?.slide.project ?? 0);
const goTo = (i: number) => move(i - shown.value);
function onCard(place: "prev" | "current" | "next") {
  if (place === "current") openProject();
  else move(place === "next" ? 1 : -1);
}

// up and down anywhere on the screen, while this section is the one in view
useScrollSteps("work", move);
const hold = { onPointerenter: () => (held.value = true), onPointerleave: () => (held.value = false), onFocusin: () => (held.value = true), onFocusout: () => (held.value = false) };

onMounted(() => {
  io = new IntersectionObserver(([entry]) => (visible = !!entry?.isIntersecting), { threshold: 0.3 });
  if (root.value) io.observe(root.value);
  restart();
});
onBeforeUnmount(() => {
  clearInterval(timer);
  io?.disconnect();
});
</script>

<template>
  <div ref="root" class="show" :style="{ '--size': content.theme.gallerySize / 100 }">
    <div v-if="project" class="show-row">
      <ol class="show-marks" aria-label="Projects" v-bind="hold">
        <li v-for="(p, i) in projects" :key="p.id">
          <button type="button" class="show-mark" :aria-label="p.title" :aria-current="i === shown ? 'true' : undefined" :title="p.title" @click="goTo(i)" />
        </li>
      </ol>

      <div class="show-stage">
        <TransitionGroup name="show-reel" tag="div" class="show-reel">
          <button
            v-for="c in cards"
            :key="c.key"
            type="button"
            class="show-card"
            :class="`is-${c.place}`"
            :tabindex="c.place === 'current' ? 0 : -1"
            :aria-label="c.place === 'current' ? `Open ${projects[c.slide.project]?.title}` : `Show ${c.place === 'next' ? 'next' : 'previous'}: ${projects[c.slide.project]?.title}`"
            @click="onCard(c.place)"
          >
            <FadeImage v-if="c.place === 'current'" :src="shownPicture || c.slide.src" />
            <img v-else :src="c.slide.src" alt="" />
            <ProjectBadges :badges="projects[c.slide.project]?.badges" />
          </button>
        </TransitionGroup>
      </div>

      <div class="show-side" v-bind="hold">
        <Transition name="show-words" mode="out-in">
          <div :key="project.id" class="show-words">
            <h3 class="show-title">{{ project.title }}</h3>
            <div v-if="projectPeriod(project) || project.employer" class="flex flex-wrap items-center gap-x-4 gap-y-2">
              <ProjectEmployer :id="project.employer" />
              <p v-if="projectPeriod(project)" class="proj-period">{{ projectPeriod(project) }}</p>
            </div>
            <p class="show-about">{{ project.description }}</p>
            <StackChips v-if="project.stack?.length" :ids="project.stack" size="md" />
            <div class="flex flex-wrap items-center gap-2">
              <UButton :to="externalUrl(project.link)" target="_blank" rel="noopener noreferrer" trailing-icon="i-lucide-arrow-up-right" label="Visit" />
              <UButton color="neutral" variant="outline" label="Details" @click="openProject" />
              <UButton color="neutral" variant="ghost" :to="`/work/${project.slug}`" trailing-icon="i-lucide-arrow-right" label="Full page" />
              <ProjectSources :sources="project.sources" />
            </div>
          </div>
        </Transition>
      </div>
    </div>
    <ProjectDetails :project="opened" :image="shownPicture" :instant="morphs" @close="closeProject" />
  </div>
</template>
