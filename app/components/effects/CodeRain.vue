<script setup lang="ts">
// The code rain behind the home page. Characters sit on a fixed grid (never overlapping) and fall at a constant
// speed; near the pointer they only brighten, and a click sends a wave through them. Decorative only.
const props = defineProps<{ dim?: boolean }>();

const CELL_X = 14;
const CELL_Y = 18;
const TAIL = 7;
const TICK = 45;
const RAMP = 130; // ticks (about 6 seconds) in which the drops join one by one, then the rain holds steady
const CODE = "const let await async return => {} () === && || import export function git push npm bun ts vue react node sql select from docker 200 404";
const NOISE = "01<>{}[]()=;/+*#$&|!?";

const canvas = ref<HTMLCanvasElement>();
const colorMode = useColorMode();
const content = await useContent(); // brightness and speed are set in the admin (Appearance)

interface Drop { x: number; row: number; step: number; v: number; o: number; tail: string[]; wait: number }
let ctx: CanvasRenderingContext2D | null = null;
let drops: Drop[] = [];
let waves: { x: number; y: number; r: number }[] = [];
let mouse = { x: -999, y: -999 };
let W = 0;
let H = 0;
let ink = "235,240,255";
let raf = 0;
let last = 0;
let age = 0; // ticks of rain seen so far
let calm: MediaQueryList | undefined;
// the rain starts building once the splash screen is out of the way
const splashDone = useState("splash-done", () => false);
let ro: ResizeObserver | undefined;

const pick = (s: string) => s[Math.floor(Math.random() * s.length)]!;

function advance(d: Drop) {
  d.step += (d.v * content.value.theme.rainSpeed) / 100;
  while (d.step >= 1) {
    d.step -= 1;
    d.row++;
    d.tail.unshift(CODE[(((d.o + d.row) % CODE.length) + CODE.length) % CODE.length]!);
    d.tail.length = Math.min(d.tail.length, TAIL);
  }
  if ((d.row - TAIL) * CELL_Y > H + Math.random() * 60) {
    d.row = -Math.floor(Math.random() * 8);
    d.tail = [];
    d.o = Math.floor(Math.random() * CODE.length);
  }
}

function draw() {
  if (!ctx) return;
  ctx.clearRect(0, 0, W, H);
  ctx.font = `100 14px "JetBrains Mono", monospace`;
  ctx.textBaseline = "top";
  const used = new Set<string>(); // two drops share a column: one glyph per cell
  drops.forEach((d, i) => {
    d.tail.forEach((ch, k) => {
      const row = d.row - k;
      const cell = `${d.x}:${row}`;
      if (used.has(cell)) return;
      used.add(cell);
      const y = row * CELL_Y;
      const near = Math.hypot(d.x - mouse.x, y - mouse.y) < 150;
      const hit = waves.some((w) => Math.abs(Math.hypot(d.x - w.x, y - w.y) - w.r) < 45);
      const shade = 0.45 + ((i * 7 + row * 13 + 1000) % 10) / 18;
      const bright = content.value.theme.rainStrength / 100;
      ctx!.fillStyle = `rgba(${ink},${Math.min(1, (1 - k / TAIL) * (hit ? 0.75 : near ? 0.65 : 0.22) * shade * bright)})`;
      ctx!.fillText(hit ? pick(NOISE) : ch, d.x, y);
    });
  });
  clearPerson();
}

// No rain over the person in the home picture, including where the picture fades out: what falls on their shape is
// rubbed out again.
function clearPerson() {
  const img = document.querySelector<HTMLImageElement>(".intro-portrait img");
  if (!ctx || !canvas.value || !img?.complete || !img.naturalWidth) return;
  const own = canvas.value.getBoundingClientRect();
  const box = img.getBoundingClientRect();
  ctx.globalCompositeOperation = "destination-out";
  // a few times over, so the soft pixels at the outline are cleared too
  for (let i = 0; i < 3; i++) ctx.drawImage(img, box.left - own.left, box.top - own.top, box.width, box.height);
  ctx.globalCompositeOperation = "source-over";
}

function loop(t: number) {
  raf = requestAnimationFrame(loop);
  if (t - last < TICK) return;
  last = t;
  if (splashDone.value) age++;
  for (const d of drops) if (d.wait <= age) advance(d);
  draw();
  waves = waves.map((w) => ({ ...w, r: w.r + 55 })).filter((w) => w.r < Math.max(W, H) * 1.2);
}

function setup() {
  const el = canvas.value;
  if (!el) return;
  const dpr = window.devicePixelRatio || 1;
  W = el.clientWidth;
  H = el.clientHeight;
  el.width = W * dpr;
  el.height = H * dpr;
  ctx = el.getContext("2d");
  ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
  ink = getComputedStyle(el).getPropertyValue("--rain-ink").trim() || ink;
  drops = Array.from({ length: Math.ceil(W / CELL_X) * 2 }, (_, n) => ({
    x: (n >> 1) * CELL_X,
    row: Math.floor((Math.random() * H) / CELL_Y),
    step: Math.random(),
    v: 0.2 + Math.random() * 0.3,
    o: Math.floor(Math.random() * CODE.length),
    tail: [],
    wait: Math.ceil(Math.sqrt(Math.random()) * RAMP), // few at first, ever more of them towards the end
  }));
  cancelAnimationFrame(raf);
  if (calm?.matches) age = RAMP;
  // drops that have already joined (after a resize or theme change) come back with full trails
  for (const d of drops) if (d.wait <= age) for (let i = 0; i < 40; i++) advance(d);
  draw();
  if (!calm?.matches) raf = requestAnimationFrame(loop); // reduced motion keeps that one still frame
}

const local = (e: PointerEvent) => {
  const r = canvas.value!.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
};
const onMove = (e: PointerEvent) => (mouse = local(e));
const onDown = (e: PointerEvent) => {
  if (!calm?.matches) waves.push({ ...local(e), r: 0 });
};

onMounted(() => {
  calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  calm.addEventListener("change", setup);
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerdown", onDown, { passive: true });
  document.fonts.load('100 14px "JetBrains Mono"').finally(() => {
    if (!canvas.value) return;
    ro = new ResizeObserver(setup);
    ro.observe(canvas.value);
  });
});
watch(() => colorMode.value, () => requestAnimationFrame(setup));
onBeforeUnmount(() => {
  cancelAnimationFrame(raf);
  ro?.disconnect();
  calm?.removeEventListener("change", setup);
  window.removeEventListener("pointermove", onMove);
  window.removeEventListener("pointerdown", onDown);
});
</script>

<template>
  <canvas ref="canvas" class="code-rain" :class="{ 'is-dim': props.dim }" aria-hidden="true" />
</template>
