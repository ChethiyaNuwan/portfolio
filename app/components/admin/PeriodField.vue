<script setup lang="ts">
import { formatPeriod } from "../../../server/lib/period";
// Start and end dates for an experience entry: year and month pickers, a "present" switch for a role that is still
// going, and a switch to hide the months (the public site and the git tree then use whole years).
interface Period {
  startYear: number;
  startMonth: number;
  endYear: number;
  endMonth: number;
  present: boolean;
  showMonth: boolean;
  /** education only: the text shown on the site */
  period?: string;
}
// `optional`: studies rather than a job, where leaving the dates out is allowed (year 0)
const props = defineProps<{ item: Period; optional?: boolean; /** the words of the "still going" switch */ presentLabel?: string }>();
// the parent owns the entry; its fields are edited in place
const item = toRef(props, "item");

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const thisYear = new Date().getFullYear();
const years = computed(() => {
  const lo = Math.min(1990, ...[item.value.startYear, item.value.endYear].filter(Boolean));
  return Array.from({ length: thisYear + 1 - lo + 1 }, (_, i) => thisYear + 1 - i);
});

const set = <K extends keyof Period>(k: K, v: Period[K]) => {
  item.value[k] = v;
  if (k !== "startYear" || !props.optional) return;
  if (!v) item.value.period = ""; // the dates were taken out: so is their text
  else if (!item.value.endYear) item.value.endYear = v as number;
};
const num = (e: Event) => Number((e.target as HTMLSelectElement).value);

// the same text the site gets when it is saved: one date when both ends are the same
const text = computed(() => (item.value.startYear ? formatPeriod({ ...item.value, endYear: item.value.endYear || item.value.startYear }) : item.value.period || "nothing"));
const backwards = computed(() => !!item.value.startYear && !item.value.present && (item.value.endYear * 12 + item.value.endMonth < item.value.startYear * 12 + item.value.startMonth));
</script>

<template>
  <fieldset class="grid gap-3 rounded-lg border border-default p-3">
    <legend class="px-1 text-sm text-muted">Dates</legend>
    <div class="grid gap-3 sm:grid-cols-2">
      <div class="flex flex-col gap-1">
        <span class="text-sm text-muted">From</span>
        <div class="grid gap-2" :class="item.showMonth && 'grid-cols-2'">
          <select class="admin-input" :value="item.startYear" aria-label="Start year" @change="set('startYear', num($event))">
            <option v-if="props.optional" :value="0">Year</option>
            <option v-for="y in years" :key="y" :value="y">{{ y }}</option>
          </select>
          <select v-if="item.showMonth" class="admin-input" :value="item.startMonth" aria-label="Start month" @change="set('startMonth', num($event))">
            <option :value="0">Month</option>
            <option v-for="(m, i) in MONTHS" :key="m" :value="i + 1">{{ m }}</option>
          </select>
        </div>
      </div>
      <div class="flex flex-col gap-1">
        <span class="text-sm text-muted">To</span>
        <!-- the same columns either way, so "Present" is the size of one picker -->
        <div class="grid gap-2" :class="item.showMonth && 'grid-cols-2'">
          <p v-if="item.present" class="admin-input flex items-center text-muted">Present</p>
          <template v-else>
            <select class="admin-input" :value="item.endYear" aria-label="End year" @change="set('endYear', num($event))">
              <option v-for="y in years" :key="y" :value="y">{{ y }}</option>
            </select>
            <select v-if="item.showMonth" class="admin-input" :value="item.endMonth" aria-label="End month" @change="set('endMonth', num($event))">
              <option :value="0">Month</option>
              <option v-for="(m, i) in MONTHS" :key="m" :value="i + 1">{{ m }}</option>
            </select>
          </template>
        </div>
      </div>
    </div>
    <div class="flex flex-wrap gap-x-6 gap-y-2">
      <label class="flex items-center gap-2 text-sm"><input type="checkbox" :checked="item.present" @change="set('present', ($event.target as HTMLInputElement).checked)" /> {{ props.presentLabel ?? (props.optional ? "Still studying here (present)" : "Still working here (present)") }}</label>
      <label class="flex items-center gap-2 text-sm"><input type="checkbox" :checked="item.showMonth" @change="set('showMonth', ($event.target as HTMLInputElement).checked)" /> Show months</label>
    </div>
    <p class="text-sm text-muted">Shown as <strong class="text-toned">{{ text }}</strong>.<template v-if="!props.optional"> The git tree on the site follows these dates{{ item.showMonth ? " to the month" : ", by whole years" }}.</template><template v-else-if="!item.startYear && item.period"> This was typed by hand: picking a year replaces it.</template></p>
    <p v-if="backwards" class="text-sm text-red-400">The end date is before the start date.</p>
  </fieldset>
</template>
