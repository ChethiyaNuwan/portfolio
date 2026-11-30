<script setup lang="ts">
// Every click on the public site throws a small burst of code symbols. Decorative; off for reduced motion. Not on the
// theme toggle: its ripple takes a picture of the page, freezing the symbols mid-flight, so the change stutters.
const SYMBOLS = ["{ }", "</>", "=>", "0", "1", ";", "&&"];
const root = ref<HTMLElement>();

function burst(e: PointerEvent) {
  if (!root.value || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if ((e.target as Element).closest?.(".theme-toggle")) return;
  for (let i = 0; i < 12; i++) {
    const s = document.createElement("span");
    const angle = (i / 12) * Math.PI * 2;
    const distance = 50 + Math.random() * 70;
    s.className = "burst";
    s.textContent = SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)]!;
    s.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;--dx:${Math.cos(angle) * distance}px;--dy:${Math.sin(angle) * distance}px`;
    s.addEventListener("animationend", () => s.remove());
    root.value.append(s);
  }
}
onMounted(() => window.addEventListener("pointerdown", burst, { passive: true }));
onBeforeUnmount(() => window.removeEventListener("pointerdown", burst));
</script>

<template>
  <div ref="root" class="pointer-events-none fixed inset-0 z-[90] overflow-hidden" aria-hidden="true" />
</template>
