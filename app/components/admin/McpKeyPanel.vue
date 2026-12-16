<script setup lang="ts">
const { api } = useAdminApi();

interface Key {
  id: string;
  name: string;
  createdAt: number;
  lastUsedAt: number | null;
}

const list = ref<Key[]>([]);
const name = ref("");
const created = ref("");
const busy = ref(false);
const error = ref("");
const address = ref("/mcp");

const when = (t: number | null) => (t ? new Date(t).toLocaleString() : "never");

async function load() {
  list.value = await api<Key[]>("/api/admin/keys");
}

async function add() {
  busy.value = true;
  error.value = "";
  created.value = "";
  try {
    created.value = (await api<{ key: string }>("/api/admin/keys", { method: "POST", body: { name: name.value } })).key;
    name.value = "";
    await load();
  } catch (err) {
    error.value = errorMessage(err);
  } finally {
    busy.value = false;
  }
}

async function revoke(k: Key) {
  if (!confirm(`Revoke the key "${k.name}"? Claude will lose access with it.`)) return;
  error.value = "";
  try {
    await api(`/api/admin/keys/${encodeURIComponent(k.id)}`, { method: "DELETE" });
    created.value = "";
    await load();
  } catch (err) {
    error.value = errorMessage(err);
  }
}

onMounted(async () => {
  address.value = `${window.location.origin}/mcp`;
  await load();
});
</script>

<template>
  <section class="flex flex-col gap-6">
    <header>
      <h2 class="text-xl font-bold">Claude access</h2>
      <p class="mt-1 text-sm text-muted">A key lets Claude read, change and delete everything on the site. Connector address: <code class="break-all">{{ address }}</code></p>
    </header>

    <form class="grid gap-3 rounded-xl border border-default bg-muted p-4 sm:max-w-md" @submit.prevent="add">
      <label class="flex flex-col gap-1">
        <span class="text-sm text-muted">Name (optional, to tell your keys apart)</span>
        <input v-model="name" class="admin-input" type="text" maxlength="60" placeholder="e.g. claude.ai, laptop" />
      </label>
      <button class="admin-btn-primary" type="submit" :disabled="busy">{{ busy ? "Creating…" : "Create a key" }}</button>
      <p v-if="error" class="text-sm text-red-500">{{ error }}</p>
      <div v-if="created" class="flex flex-col gap-2" role="status">
        <p class="text-sm text-green-500">Copy it now, it is not shown again. Send it as the header <code>Authorization: Bearer &lt;key&gt;</code>.</p>
        <code class="break-all rounded-lg border border-default p-2 text-xs">{{ created }}</code>
        <CopyButton :text="`Bearer ${created}`" label="Copy header value" />
      </div>
    </form>

    <div>
      <h3 class="mb-2 font-semibold">Keys</h3>
      <p v-if="!list.length" class="text-sm text-muted">None yet.</p>
      <ul v-else class="flex flex-col gap-2 sm:max-w-md">
        <li v-for="k in list" :key="k.id" class="flex items-center justify-between gap-3 rounded-lg border border-default p-3">
          <div class="min-w-0">
            <p class="truncate font-medium">{{ k.name }}</p>
            <p class="text-xs text-muted">Added {{ when(k.createdAt) }} · last used {{ when(k.lastUsedAt) }}</p>
          </div>
          <button class="admin-btn shrink-0" type="button" @click="revoke(k)">Revoke</button>
        </li>
      </ul>
    </div>
  </section>
</template>
