<script setup lang="ts">
import { adminLabel, sectionOrder } from "../../utils/adminFields";

definePageMeta({ layout: "admin", middleware: "admin" });

const { logout } = useAdminApi();
const active = ref<string>("profile");
// the saved section names (filled and kept current by the editor)
const sections = useState<{ id: string; label: string }[]>("admin-sections", () => []);
// a mark on CV while the published JSON résumé is behind the content
const { status: resume, refresh: checkResume } = useResumeStatus();
onMounted(checkResume);
const tabs = computed(() => [...sectionOrder.map((k) => ({ key: k, label: adminLabel(k, sections.value) })), { key: "cv", label: "CV" }, { key: "analytics", label: "Analytics" }, { key: "security", label: "Security" }]);
</script>

<template>
  <div class="mx-auto flex max-w-6xl flex-col gap-6 p-6 lg:flex-row">
    <aside class="max-lg:contents lg:sticky lg:top-6 lg:max-h-[calc(100svh-3rem)] lg:w-56 lg:shrink-0 lg:self-start lg:overflow-y-auto">
      <div class="flex items-center justify-between lg:mb-4 lg:block">
        <h1 class="text-xl font-bold">Portfolio admin</h1>
        <div class="flex gap-2 lg:mt-3">
          <a href="/" target="_blank" class="admin-btn">View site</a>
          <button class="admin-btn" @click="logout">Log out</button>
        </div>
      </div>
      <nav class="flex gap-2 overflow-x-auto max-lg:sticky max-lg:top-0 max-lg:z-20 max-lg:-mx-6 max-lg:shrink-0 max-lg:bg-default max-lg:px-6 max-lg:py-3 lg:flex-col">
        <button
          v-for="t in tabs"
          :key="t.key"
          :class="['rounded-lg px-3 py-2 text-left whitespace-nowrap transition-colors', active === t.key ? 'bg-elevated text-highlighted border border-default' : 'text-muted hover:bg-muted']"
          @click="active = t.key"
        >
          {{ t.label }}
          <span v-if="t.key === 'cv' && resume?.built && !resume.upToDate" class="ml-1.5 inline-block size-2 rounded-full bg-amber-500 align-middle" title="The JSON résumé is out of date" aria-label="(JSON résumé out of date)" />
        </button>
      </nav>
    </aside>
    <main class="min-w-0 flex-1">
      <CvPanel v-if="active === 'cv'" />
      <AnalyticsPanel v-else-if="active === 'analytics'" />
      <div v-else-if="active === 'security'" class="flex flex-col gap-10">
        <PasskeyPanel />
        <McpKeyPanel />
      </div>
      <SectionEditor v-else :key="active" :section="active" />
    </main>
  </div>
</template>
