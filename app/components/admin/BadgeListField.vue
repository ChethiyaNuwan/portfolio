<script setup lang="ts">
// The badges of a project: each has a text and a colour, picked from the suggested ones or any colour at all.
import { newId } from "../../utils/adminFields";
import { BADGE_COLORS, BADGE_PRESETS, badgeStyle, type Badge } from "../../utils/badges";

const MAX = 6;
const props = defineProps<{ label: string; modelValue: Badge[] }>();
const emit = defineEmits<{ "update:modelValue": [Badge[]] }>();

const badges = computed(() => props.modelValue);
const set = (v: Badge[]) => emit("update:modelValue", v);
const change = (i: number, patch: Partial<Badge>) => set(badges.value.map((b, j) => (j === i ? { ...b, ...patch } : b)));
const add = (label = "", color: string = BADGE_COLORS[badges.value.length % BADGE_COLORS.length]!.color) => {
  if (badges.value.length < MAX) set([...badges.value, { id: newId(), label, color }]);
};
const remove = (i: number) => set(badges.value.filter((_, j) => j !== i));
const move = (i: number, d: -1 | 1) => {
  const j = i + d;
  if (j < 0 || j >= badges.value.length) return;
  const next = [...badges.value];
  [next[i], next[j]] = [next[j]!, next[i]!];
  set(next);
};
// the ready-made ones not used yet
const presets = computed(() => BADGE_PRESETS.filter((p) => !badges.value.some((b) => b.label.toLowerCase() === p.label.toLowerCase())));
</script>

<template>
  <div class="flex flex-col gap-2">
    <span class="text-sm text-muted">{{ props.label }}</span>

    <div v-for="(b, i) in badges" :key="b.id" class="grid gap-3 rounded-lg border border-default p-3">
      <div class="flex flex-wrap items-center gap-2">
        <input :value="b.label" type="text" maxlength="40" class="admin-input min-w-0 flex-1" placeholder="Badge text, for example Live" :aria-label="`Badge ${i + 1} text`" @input="change(i, { label: ($event.target as HTMLInputElement).value })" />
        <span class="inline-flex h-7 items-center rounded-full px-3 text-xs font-bold whitespace-nowrap" :style="badgeStyle(b.color)">{{ b.label || "Preview" }}</span>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <button
          v-for="c in BADGE_COLORS"
          :key="c.color"
          type="button"
          class="size-7 cursor-pointer rounded-full border-2"
          :class="b.color.toLowerCase() === c.color ? 'border-[var(--ui-text-highlighted)]' : 'border-transparent'"
          :style="{ backgroundColor: c.color }"
          :title="c.name"
          :aria-label="`${c.name}`"
          :aria-pressed="b.color.toLowerCase() === c.color"
          @click="change(i, { color: c.color })"
        />
        <input :value="b.color" type="color" class="size-8 cursor-pointer rounded border border-default bg-transparent p-0.5" aria-label="Any colour" title="Any colour" @input="change(i, { color: ($event.target as HTMLInputElement).value })" />
        <input :value="b.color" type="text" maxlength="7" class="admin-input w-28! font-mono" placeholder="#16a34a" :aria-label="`Badge ${i + 1} colour`" @input="change(i, { color: ($event.target as HTMLInputElement).value })" />
        <span class="flex-1" />
        <button type="button" class="admin-btn" :disabled="i === 0" aria-label="Move up" @click="move(i, -1)">↑</button>
        <button type="button" class="admin-btn" :disabled="i === badges.length - 1" aria-label="Move down" @click="move(i, 1)">↓</button>
        <button type="button" class="admin-btn text-red-500" @click="remove(i)">Remove</button>
      </div>
    </div>

    <div v-if="badges.length < MAX" class="flex flex-wrap items-center gap-2">
      <button type="button" class="admin-btn w-max" @click="add()">+ Add badge</button>
      <template v-if="presets.length">
        <span class="text-sm text-muted">or add</span>
        <button v-for="p in presets" :key="p.label" type="button" class="inline-flex h-7 cursor-pointer items-center rounded-full px-3 text-xs font-bold" :style="badgeStyle(p.color)" @click="add(p.label, p.color)">+ {{ p.label }}</button>
      </template>
    </div>
    <p v-else class="text-sm text-muted">That is the most a picture has room for.</p>
  </div>
</template>
