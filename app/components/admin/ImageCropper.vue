<script setup lang="ts">
import { FULL, fitRatio, moveRect, resizeRect, toPixels, type Corner, type Rect } from "../../utils/crop";

// A dialog to cut an image down before it is uploaded. Drag the frame to move it, drag a corner to resize it.
const props = defineProps<{ src: string; type: string; busy?: boolean; whole?: boolean }>();
const emit = defineEmits<{ crop: [file: File]; whole: []; cancel: [] }>();

const SHAPES = [
  { label: "Free", value: 0 },
  { label: "Square", value: 1 },
  { label: "Portrait 4:5", value: 4 / 5 },
  { label: "Wide 16:9", value: 16 / 9 },
  { label: "Tall 9:16", value: 9 / 16 },
];
const CORNERS: Corner[] = ["nw", "ne", "sw", "se"];

const dialog = ref<HTMLElement>();
const img = ref<HTMLImageElement>();
const rect = ref<Rect>({ ...FULL });
const shape = ref(0);
const loaded = ref(false);
const error = ref("");

/** the chosen shape in fractions of this image */
const ratio = () => (shape.value && img.value ? (shape.value * img.value.naturalHeight) / img.value.naturalWidth : undefined);
function choose(value: number) {
  shape.value = value;
  const r = ratio();
  rect.value = r ? fitRatio(r) : { ...FULL };
}

let drag: { x: number; y: number; from: Rect; corner?: Corner } | null = null;
function start(e: PointerEvent, corner?: Corner) {
  drag = { x: e.clientX, y: e.clientY, from: rect.value, corner };
  (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
}
function move(e: PointerEvent) {
  if (!drag || !img.value) return;
  const dx = (e.clientX - drag.x) / img.value.clientWidth;
  const dy = (e.clientY - drag.y) / img.value.clientHeight;
  rect.value = drag.corner ? resizeRect(drag.from, drag.corner, dx, dy, ratio()) : moveRect(drag.from, dx, dy);
}
const end = () => (drag = null);

// keyboard: arrows move the frame, Shift + arrows resize it
function onArrows(e: KeyboardEvent) {
  const step: Record<string, [number, number]> = { ArrowLeft: [-0.01, 0], ArrowRight: [0.01, 0], ArrowUp: [0, -0.01], ArrowDown: [0, 0.01] };
  const d = step[e.key];
  if (!d) return;
  e.preventDefault();
  rect.value = e.shiftKey ? resizeRect(rect.value, "se", d[0], d[1], ratio()) : moveRect(rect.value, d[0], d[1]);
}

function save() {
  const el = img.value;
  if (!el) return;
  const p = toPixels(rect.value, el.naturalWidth, el.naturalHeight);
  const canvas = document.createElement("canvas");
  canvas.width = p.width;
  canvas.height = p.height;
  canvas.getContext("2d")!.drawImage(el, p.sx, p.sy, p.sw, p.sh, 0, 0, p.width, p.height);
  // photos stay JPEG; everything else may be see-through, so WebP (browsers that cannot write it give PNG)
  const type = props.type === "image/jpeg" ? "image/jpeg" : "image/webp";
  canvas.toBlob(
    (blob) => {
      if (blob) emit("crop", new File([blob], `cropped.${blob.type.split("/")[1]}`, { type: blob.type }));
      else error.value = "This browser could not crop the image.";
    },
    type,
    0.92,
  );
}

onMounted(() => dialog.value?.focus());
</script>

<template>
  <Teleport to="body">
    <div class="cropper" @keydown.esc="emit('cancel')">
      <div ref="dialog" class="cropper-box" role="dialog" aria-modal="true" aria-label="Crop image" tabindex="-1">
        <div class="flex flex-wrap gap-2">
          <button v-for="s in SHAPES" :key="s.label" type="button" :class="shape === s.value ? 'admin-btn-primary' : 'admin-btn'" :aria-pressed="shape === s.value" :disabled="!loaded" @click="choose(s.value)">{{ s.label }}</button>
        </div>
        <div class="cropper-stage">
          <img ref="img" :src="props.src" alt="" draggable="false" @load="loaded = true" @error="error = 'The image could not be opened.'" />
          <div
            v-if="loaded"
            class="cropper-frame"
            tabindex="0"
            role="group"
            aria-label="Crop area. Arrow keys move it, Shift with arrow keys resizes it."
            :style="{ left: `${rect.x * 100}%`, top: `${rect.y * 100}%`, width: `${rect.w * 100}%`, height: `${rect.h * 100}%` }"
            @pointerdown.prevent="start($event)"
            @pointermove="move"
            @pointerup="end"
            @pointercancel="end"
            @keydown="onArrows"
          >
            <span v-for="c in CORNERS" :key="c" class="cropper-handle" :class="`is-${c}`" @pointerdown.stop.prevent="start($event, c)" @pointermove.stop="move" @pointerup.stop="end" @pointercancel.stop="end" />
          </div>
        </div>
        <p v-if="error" class="text-sm text-red-500">{{ error }}</p>
        <div class="flex flex-wrap justify-end gap-2">
          <button type="button" class="admin-btn" :disabled="props.busy" @click="emit('cancel')">Cancel</button>
          <button v-if="props.whole" type="button" class="admin-btn" :disabled="props.busy" @click="emit('whole')">Upload without cropping</button>
          <button type="button" class="admin-btn-primary" :disabled="!loaded || props.busy" @click="save">{{ props.busy ? "Uploading…" : "Crop and upload" }}</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
