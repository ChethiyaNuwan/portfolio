<script setup lang="ts">
import { dropOrder } from "~/utils/drop";

const label = useSectionLabel("stack", "Stack");
const content = await useContent();

// Tiles of different heights in columns, like pins. This section scrolls vertically if it does not fit.
const ASPECTS = ["aspect-square", "aspect-[4/5]", "aspect-[5/6]", "aspect-[3/4]", "aspect-[6/7]"];
const aspect = (i: number) => ASPECTS[(i * 3 + Math.floor(i / 5)) % ASPECTS.length];
// the name, with the years of experience when they are set (admin: Stack)
const nameOf = (s: { title: string; years?: number }) => (s.years ? `${s.title} · ${s.years} yr${s.years === 1 ? "" : "s"}` : s.title);
const tilt = (i: number) => `${((i * 37) % 9) - 4}deg`;

// The loop shows each tile's hover look in turn; pointing at the grid stops it so only the hovered tile reacts.
const grid = ref<{ $el: HTMLElement } | HTMLElement>();
const gridEl = computed(() => (grid.value as { $el?: HTMLElement })?.$el ?? (grid.value as HTMLElement | undefined));
// The tiles sit in masonry columns, so the loop reads them like text: row by row, left to right.
function leftToRight(): number[] {
  const tiles = [...(gridEl.value?.querySelectorAll<HTMLElement>(":scope > li") ?? [])];
  const ROW = 75; // tiles whose tops are within this many px of a row's first tile belong to that row
  const byTop = tiles.map((el, i) => ({ i, r: el.getBoundingClientRect() })).sort((a, b) => a.r.top - b.r.top);
  const rows: (typeof byTop)[] = [];
  for (const t of byTop) {
    const row = rows.at(-1);
    if (row && t.r.top - row[0]!.r.top <= ROW) row.push(t);
    else rows.push([t]);
  }
  return rows.flatMap((row) => row.sort((a, b) => a.r.left - b.r.left).map((t) => t.i));
}
const { active, bind } = useCycle(gridEl, () => content.value.stack.length, { interval: 1500, sequence: leftToRight });

// The grid fills from the top down. Columns are filled one after another, so a tile's place in the list says nothing
// about how high it sits: each one's turn is measured instead (offsets ignore the drop's own movement).
const turns = ref<number[]>([]);
let watcher: ResizeObserver | undefined;
onMounted(() => {
  const list = gridEl.value;
  if (!list) return;
  const measure = () => (turns.value = dropOrder([...list.querySelectorAll<HTMLElement>(":scope > li")].map((li) => ({ top: li.offsetTop, left: li.offsetLeft }))));
  measure();
  watcher = new ResizeObserver(measure);
  watcher.observe(list);
});
onBeforeUnmount(() => watcher?.disconnect());

// Tiles do nothing when clicked. Touch screens have no hover, so a tap shows a tile's name (another tap hides it).
const peek = ref<string | null>(null);
function onTile(id: string) {
  if (!window.matchMedia("(hover: none)").matches) return;
  peek.value = peek.value === id ? null : id;
}
</script>

<template>
  <PanelSection id="stack" :label="label">
    <template #lead>
      <p class="max-w-sm text-lg text-muted"><span class="hidden [@media(hover:hover)]:inline">Languages, frameworks and tools I use day to day. Hover a tile for its name.</span><span class="[@media(hover:hover)]:hidden">Languages, frameworks and tools I use day to day. Tap a tile for its name.</span></p>
    </template>
    <DropGroup
      ref="grid"
      as="ul"
      class="stack-grid columns-3 gap-3 sm:columns-4 md:columns-5 lg:columns-6"
      :class="{ 'has-cols-land': content.theme.stackColumns, 'has-cols-port': content.theme.stackColumnsPortrait }"
      :style="{ '--cols-land': content.theme.stackColumns || undefined, '--cols-port': content.theme.stackColumnsPortrait || undefined }"
      role="list"
      v-bind="bind"
    >
      <li v-for="(s, i) in content.stack" :key="s.id" class="drop mb-3 break-inside-avoid" :style="{ '--i': turns[i] ?? 0, '--r': tilt(i) }">
        <div tabindex="0" role="img" data-decode class="pin stack-pin flex items-center justify-center" :class="[aspect(i), peek === s.id && 'is-peek', active === i && 'is-on']" :aria-label="nameOf(s)" data-hover="stack" :data-hover-name="s.title" @click="onTile(s.id)" @blur="peek === s.id && (peek = null)">
          <img :src="s.logo" alt="" class="pin-media pin-logo size-[44%] max-w-20 object-contain" />
          <span class="pin-label"><DecodeText :text="nameOf(s)" /></span>
        </div>
      </li>
    </DropGroup>
  </PanelSection>
</template>
