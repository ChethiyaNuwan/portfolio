<script setup lang="ts">
// /resume.json: built from the portfolio when asked, and published as it was built. Shows whether the content has
// changed since, so it can be rebuilt.
const { status, refresh, build: publish } = useResumeStatus();
const busy = ref(false);
const error = ref("");
onMounted(refresh);

async function build() {
  busy.value = true;
  error.value = "";
  try {
    await publish();
  } catch (err) {
    error.value = errorMessage(err);
  } finally {
    busy.value = false;
  }
}
const when = computed(() => (status.value?.builtAt ? new Date(status.value.builtAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : ""));
</script>

<template>
  <div class="grid gap-3 rounded-xl border border-default bg-muted p-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h3 class="text-lg font-semibold text-highlighted">JSON résumé</h3>
      <span
        v-if="status"
        class="rounded-full px-3 py-1 text-xs font-bold"
        :class="!status.built ? 'bg-default text-muted border border-default' : status.upToDate ? 'bg-green-500/15 text-green-500' : 'bg-amber-500/15 text-amber-500'"
      >
        {{ !status.built ? "Not published" : status.upToDate ? "Up to date" : "Out of date" }}
      </span>
    </div>
    <p class="text-sm text-muted">
      Your portfolio in the open <a href="https://jsonresume.org" target="_blank" rel="noopener" class="underline">JSON Resume</a> format at <code>/resume.json</code>, for recruiting tools and AI agents.
      It is built from what you have saved here and stays as it was built until you build it again.
    </p>
    <p v-if="status?.built" class="text-sm" :class="status.upToDate ? 'text-muted' : 'text-amber-500'">
      Built {{ when }}.<template v-if="!status.upToDate"> Your content has changed since: build it again to publish the changes.</template>
    </p>
    <p v-if="error" class="text-sm text-red-500">{{ error }}</p>
    <div class="flex flex-wrap gap-3">
      <button class="admin-btn-primary" :disabled="busy" @click="build">{{ busy ? "Building…" : status?.built ? "Build again and publish" : "Build and publish" }}</button>
      <a v-if="status?.built" href="/resume.json" target="_blank" class="admin-btn">View /resume.json</a>
    </div>
  </div>
</template>
