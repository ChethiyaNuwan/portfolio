<script setup lang="ts">
const model = defineModel<string>({ default: "" });
const { upload } = useAdminApi();
const busy = ref(false);
const error = ref("");

// what is open in the crop dialog: a newly picked file (not uploaded yet), or the image already in the field
const cropping = ref<{ src: string; type: string; file?: File } | null>(null);

// animations would be lost, and drawings (SVG) turned into pixels, so neither is offered for cropping
const canCrop = computed(() => !!model.value && model.value.startsWith("/") && !/\.(gif|svg)$/i.test(model.value));
const typeOf = (url: string) => (/\.jpe?g$/i.test(url) ? "image/jpeg" : "image/webp");

async function send(file: File) {
  busy.value = true;
  error.value = "";
  try {
    model.value = await upload(file, "image");
    cropping.value = null;
  } catch (err) {
    cropping.value = null;
    error.value = errorMessage(err);
  } finally {
    busy.value = false;
  }
}

function onPick(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  if (!file) return;
  if (file.type === "image/gif") return void send(file);
  error.value = "";
  const reader = new FileReader(); // a data: address, which the content security policy allows
  reader.onload = () => (cropping.value = { src: reader.result as string, type: file.type, file });
  reader.onerror = () => (error.value = "The file could not be read.");
  reader.readAsDataURL(file);
}

const cropCurrent = () => (cropping.value = { src: model.value, type: typeOf(model.value) });
</script>

<template>
  <div class="flex flex-col gap-2">
    <div class="flex items-center gap-3">
      <img v-if="model" :src="model" alt="" class="h-14 w-14 rounded-lg object-cover border border-default bg-muted" />
      <input v-model="model" type="text" class="admin-input flex-1" placeholder="/uploads/… or /file.png" />
    </div>
    <div class="flex flex-wrap gap-2">
      <label class="admin-btn w-max cursor-pointer">
        {{ busy ? "Uploading…" : "Upload image" }}
        <input type="file" accept="image/png,image/jpeg,image/webp,image/avif,image/gif" class="hidden" :disabled="busy" @change="onPick" />
      </label>
      <button v-if="canCrop" type="button" class="admin-btn w-max" :disabled="busy" @click="cropCurrent">Crop</button>
    </div>
    <p v-if="error" class="text-sm text-red-500 whitespace-pre-line">{{ error }}</p>
    <ImageCropper v-if="cropping" :src="cropping.src" :type="cropping.type" :busy="busy" :whole="!!cropping.file" @crop="send" @whole="cropping.file && send(cropping.file)" @cancel="cropping = null" />
  </div>
</template>
