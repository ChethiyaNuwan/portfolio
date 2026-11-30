<script setup lang="ts">
const label = useSectionLabel("contact", "Contact");
import { socialIconMap } from "~/utils/icons";

const content = await useContent();
const profile = computed(() => content.value.profile);
// side-by-side sections: the whole of it fits the screen, and only the questions scroll inside their window
const { mode } = useStageState();
const spatial = computed(() => mode.value === "sideways");
</script>

<template>
  <StagePanel id="contact" :label="label" :fit="spatial">
    <div :class="spatial && 'contact-fit'" class="grid min-h-full grid-cols-[minmax(0,1fr)] content-start items-start gap-5 md:gap-8 lg:grid-cols-[1fr_1fr] lg:content-normal lg:items-center lg:gap-16">
      <div class="contact-main flex flex-col justify-center gap-5 md:gap-8">
        <h2 id="contact-heading" class="giant is-huge">Let's talk.</h2>
        <address class="contact-address not-italic" :style="{ '--chars': profile.email.length }">
          <a :href="`mailto:${profile.email}`" class="contact-mail layered inline-block whitespace-nowrap py-2 font-display font-medium text-highlighted">
            {{ profile.email }}
          </a>
          <p v-if="profile.phone" class="contact-detail mt-3 text-muted"><a :href="`tel:${profile.phone.replace(/[^\d+]/g, '')}`" class="py-1 underline decoration-primary/50 underline-offset-4 hover:text-highlighted">{{ profile.phone }}</a></p>
          <p v-if="profile.location" class="contact-detail text-muted" :class="{ 'mt-3': !profile.phone }">{{ profile.location }}</p>
        </address>
        <div class="flex flex-wrap items-center gap-2">
          <UButton v-for="s in content.socials" :key="s.id" :to="s.link" target="_blank" rel="noopener noreferrer" :icon="socialIconMap[s.icon]" :label="s.title" :aria-label="s.title" color="neutral" variant="outline" class="contact-social tap" />
        </div>
      </div>

      <TypedFaq v-if="content.faq.length" :items="content.faq" />
    </div>
  </StagePanel>
</template>
