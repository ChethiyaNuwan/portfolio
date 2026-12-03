<script setup lang="ts">
// Copies a text (the email address) and says so for a moment. Webmail users cannot follow mailto: links, so this is
// often the quickest way to reach out.
const props = defineProps<{ text: string; label?: string; size?: "sm" | "md" | "lg" | "xl" }>();
const copied = ref(false);
let timer: ReturnType<typeof setTimeout> | undefined;

async function copy() {
  try {
    await navigator.clipboard.writeText(props.text);
  } catch {
    // no clipboard access (plain http, older browsers): the old way
    const area = Object.assign(document.createElement("textarea"), { value: props.text });
    area.style.cssText = "position:fixed;opacity:0";
    document.body.append(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  copied.value = true;
  track("email_copy");
  clearTimeout(timer);
  timer = setTimeout(() => (copied.value = false), 1800);
}
onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
  <UTooltip :text="copied ? 'Copied' : (props.label ?? 'Copy')" :open="copied || undefined">
    <UButton
      type="button"
      color="neutral"
      variant="outline"
      :size="props.size ?? 'lg'"
      square
      :icon="copied ? 'i-lucide-check' : 'i-lucide-copy'"
      :aria-label="props.label ?? 'Copy'"
      class="copy-btn shrink-0"
      :class="copied && 'is-copied'"
      @click="copy"
    />
  </UTooltip>
  <span class="sr-only" aria-live="polite">{{ copied ? "Copied to the clipboard" : "" }}</span>
</template>
