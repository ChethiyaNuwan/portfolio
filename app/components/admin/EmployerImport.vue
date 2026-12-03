<script setup lang="ts">
// One step from the experience entries written before employers existed: each company becomes an employer (with its
// logo and link), and the entries point at it. Companies that are already employers (same name) are reused.
import { newId } from "../../utils/adminFields";

const emit = defineEmits<{ done: [] }>();
const { api } = useAdminApi();
const busy = ref(false);
const message = ref("");

interface Role { company: string; logo: string; link: string; employer?: string }
interface Employer { id: string; name: string; link: string; logo: string }

async function run() {
  busy.value = true;
  message.value = "";
  try {
    const all = await api<{ experience: Role[]; employers: Employer[] }>("/api/admin/content");
    const employers = [...all.employers];
    let linked = 0;
    const experience = all.experience.map((e) => {
      if (e.employer || !e.company.trim()) return e;
      let em = employers.find((x) => x.name.trim().toLowerCase() === e.company.trim().toLowerCase());
      if (!em) {
        em = { id: newId(), name: e.company.trim(), link: e.link.startsWith("/") || e.link.startsWith("#") ? "" : e.link, logo: e.logo };
        employers.push(em);
      }
      linked++;
      return { ...e, employer: em.id };
    });
    if (!linked) {
      message.value = "Every experience entry already has an employer.";
      return;
    }
    const added = employers.length - all.employers.length;
    await api("/api/admin/content/employers", { method: "PUT", body: employers });
    await api("/api/admin/content/experience", { method: "PUT", body: experience });
    message.value = `Added ${added} employer${added === 1 ? "" : "s"} and linked ${linked} experience entr${linked === 1 ? "y" : "ies"}.`;
    emit("done");
  } catch (err) {
    message.value = errorMessage(err);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div class="flex flex-col gap-2 rounded-xl border border-dashed border-default p-4">
    <p class="text-sm text-muted">Make an employer of each company in your experience, and link the entries to them. Save any changes here first.</p>
    <button type="button" class="admin-btn w-max" :disabled="busy" @click="run">{{ busy ? "Working…" : "Create from experience" }}</button>
    <p v-if="message" class="text-sm text-toned">{{ message }}</p>
  </div>
</template>
