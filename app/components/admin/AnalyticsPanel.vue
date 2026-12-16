<script setup lang="ts">
import type { Analytics } from "../../../server/lib/analytics";

const { api } = useAdminApi();
const data = ref<Analytics | null>(null);
const days = ref(30);
const busy = ref(false);
const error = ref("");
const pointed = ref<number | null>(null);

let asked = 0;
async function load() {
  const mine = ++asked;
  busy.value = true;
  error.value = "";
  try {
    const value = await api<Analytics>(`/api/admin/analytics?days=${days.value}`);
    if (mine === asked) data.value = value;
  } catch (err) {
    if (mine === asked) error.value = errorMessage(err);
  } finally {
    if (mine === asked) busy.value = false;
  }
}
watch(days, load);
onMounted(load);

const ready = computed(() => (data.value?.configured ? data.value : null));

// days with no visits are not in the answer: put them back, so the chart's time runs evenly
const daily = computed(() => {
  const found = new Map(ready.value?.daily.map((d) => [d.date, d]));
  return Array.from({ length: ready.value?.days ?? 0 }, (_, i) => {
    const date = new Date(Date.now() - (ready.value!.days - 1 - i) * 86_400_000).toISOString().slice(0, 10);
    return found.get(date) ?? { date, visitors: 0, views: 0 };
  });
});
const peak = computed(() => Math.max(1, ...daily.value.map((d) => d.visitors)));
const shown = computed(() => (pointed.value === null ? null : daily.value[pointed.value]));

const tiles = computed(() => {
  const t = ready.value?.totals;
  return t ? [["Visitors", t.visitors], ["Page views", t.views], ["CV opens", t.cvOpens], ["Contact clicks", t.contacts]] as const : [];
});
// PostHog's and the site's own event names, in words
const plain = (name: string) => (name === "$direct" ? "Direct" : /^[a-z]+(_[a-z]+)+$/.test(name) ? name.replace(/_/g, " ").replace(/^cv/, "CV") : name);
const rows = (list: { name: string; count: number }[]) => list.map((r) => ({ name: plain(r.name), value: r.count }));
const hovered = (kind: string) => rows(ready.value?.hovers.filter((h) => h.kind === kind) ?? []);
</script>

<template>
  <section class="flex flex-col gap-6">
    <header class="flex flex-wrap items-center justify-between gap-3">
      <h2 class="text-2xl font-bold">Analytics</h2>
      <div class="flex gap-2" role="group" aria-label="Period">
        <button v-for="d in [7, 30, 90, 365]" :key="d" type="button" :class="days === d ? 'admin-btn-primary' : 'admin-btn'" :aria-pressed="days === d" @click="days = d">{{ d }} days</button>
      </div>
    </header>

    <p v-if="error" class="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-400">{{ error }}</p>
    <p v-if="busy && !data" class="text-muted">Loading…</p>

    <div v-if="data && !data.configured" class="rounded-xl border border-default bg-muted p-4 text-sm">
      <p class="font-semibold">Not set up yet</p>
      <p class="mt-1 text-muted">Set <code>{{ data.missing.join(", ") }}</code> on the server and restart. The key is a PostHog <em>personal</em> API key with the <code>query:read</code> scope; the project id is in the PostHog project settings.</p>
    </div>

    <template v-if="ready">
      <div class="flex flex-col gap-6 transition-opacity" :class="busy && 'opacity-50'">
        <dl class="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div v-for="[label, value] in tiles" :key="label" class="rounded-xl border border-default bg-muted p-4">
            <dt class="text-sm text-muted">{{ label }}</dt>
            <dd class="text-3xl font-bold">{{ value.toLocaleString() }}</dd>
          </div>
        </dl>

        <div class="rounded-xl border border-default bg-muted p-4">
          <div class="flex flex-wrap items-baseline justify-between gap-2">
            <h3 class="font-semibold">Visitors per day</h3>
            <p class="text-sm text-muted" aria-live="polite">{{ shown ? `${shown.date}: ${shown.visitors} visitors, ${shown.views} views` : `Highest day: ${peak}` }}</p>
          </div>
          <div class="mt-3 flex h-32 items-end gap-px border-b border-default sm:gap-0.5" role="img" :aria-label="`Visitors per day over ${ready.days} days, highest ${peak}`" @pointerleave="pointed = null">
            <div v-for="(d, i) in daily" :key="d.date" class="flex h-full min-w-0 flex-1 items-end" @pointerenter="pointed = i">
              <div class="w-full rounded-t-[4px] bg-primary" :class="pointed !== null && pointed !== i && 'opacity-50'" :style="{ height: `${(d.visitors / peak) * 100}%` }" />
            </div>
          </div>
          <div class="mt-1 flex justify-between text-xs text-muted"><span>{{ daily[0]?.date }}</span><span>{{ daily.at(-1)?.date }}</span></div>
        </div>

        <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
          <AnalyticsBars title="Time on each section" unit=" s" :rows="ready.sections.map((s) => ({ name: s.name, value: s.seconds, note: `${s.views} views` }))" />
          <AnalyticsBars title="Actions" :rows="rows(ready.actions)" />
          <AnalyticsBars title="Projects opened" :rows="rows(ready.projects)" />
          <AnalyticsBars title="Projects pointed at" :rows="hovered('project')" />
          <AnalyticsBars title="Stack pointed at" :rows="hovered('stack')" />
          <AnalyticsBars title="Services pointed at" :rows="hovered('service')" />
          <AnalyticsBars title="Where visitors came from" :rows="rows(ready.referrers)" />
          <AnalyticsBars title="Countries" :rows="rows(ready.countries)" />
          <AnalyticsBars title="Devices" :rows="rows(ready.devices)" />
        </div>
      </div>
    </template>
  </section>
</template>
