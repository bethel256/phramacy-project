<script setup>
import { computed } from "vue";
import {
  mdiCloseCircleOutline,
  mdiCrosshairsGps,
  mdiFileDocumentOutline,
  mdiMapMarkerOutline,
  mdiPill,
  mdiRobotOutline,
} from "@mdi/js";
import BaseIcon from "@/components/base/BaseIcon.vue";

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false,
  },
  isEditing: {
    type: Boolean,
    default: false,
  },
  form: {
    type: Object,
    required: true,
  },
  locationState: {
    type: Object,
    required: true,
  },
  pending: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits([
  "update:modelValue",
  "file-change",
  "use-location",
  "submit",
]);

const hasDetectedLocation = computed(
  () => props.form.customerLatitude && props.form.customerLongitude
);

const routeSummary = computed(() => {
  if (props.form.assignmentMode === "auto_nearest") {
    return {
      title: "Nearby pharmacy assignment",
      body: hasDetectedLocation.value
        ? "The system will try to assign the closest suitable pharmacy after upload."
        : "Use your current location so we can choose the closest suitable pharmacy automatically.",
    };
  }

  return {
    title: "Manual pharmacy choice",
    body: "You will upload first, then review suggestions and choose the pharmacy yourself.",
  };
});

const processingSummary = computed(() => {
  if (!props.form.runExtraction) {
    return "We will skip AI reading for now. You can still upload, see nearby pharmacies, and let the pharmacy review the document manually.";
  }

  return props.form.assignmentMode === "auto_nearest"
    ? "We will try AI extraction and nearby pharmacy assignment together. If AI reading fails, the prescription stays uploaded and you can still choose a pharmacy manually."
    : "We will try AI extraction in the background. If it cannot read the document, the upload still succeeds and you can continue with manual pharmacy selection.";
});

function closeModal() {
  emit("update:modelValue", false);
}
</script>

<template>
  <Teleport to="body">
    <Transition name="fade-scale">
      <div
        v-if="modelValue"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 py-8 backdrop-blur-sm"
      >
        <div class="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
          <div class="border-b border-gray-100 px-4 py-5 sm:px-6">
            <div class="flex items-start justify-between gap-4">
              <div>
                <p class="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  {{ isEditing ? "Update Prescription" : "New Prescription" }}
                </p>
                <h3 class="mt-2 text-xl font-semibold text-gray-900 sm:text-2xl">
                  {{ isEditing ? "Edit your prescription before verification" : "Upload a prescription" }}
                </h3>
                <p class="mt-2 max-w-2xl text-sm text-gray-500">
                  Upload the file, choose how pharmacy assignment should work, and decide whether AI extraction should run now.
                </p>
              </div>
              <button
                class="rounded-xl bg-gray-100 p-2.5 text-gray-600 transition hover:bg-gray-800 hover:text-white"
                @click="closeModal"
              >
                <BaseIcon :path="mdiCloseCircleOutline" size="18" />
              </button>
            </div>
          </div>

          <div class="flex-1 space-y-6 overflow-y-auto px-4 py-6 sm:px-6">
            <section class="rounded-2xl border border-gray-200 bg-gray-50 p-4">
              <div class="flex items-center gap-3">
                <div class="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-gray-700 shadow-sm">
                  <BaseIcon :path="mdiFileDocumentOutline" size="22" />
                </div>
                <div>
                  <p class="text-sm font-semibold text-gray-900">1. Upload the prescription file</p>
                  <p class="text-xs text-gray-500">PDF, PNG, JPG, or JPEG up to 8MB.</p>
                </div>
              </div>

              <div class="mt-4 rounded-2xl border border-dashed border-gray-300 bg-white p-4">
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  class="block w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-700 file:mr-3 file:rounded-lg file:border-0 file:bg-[#16A085] file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-white hover:file:bg-[#0D3B0F]"
                  @change="$emit('file-change', $event)"
                />
                <p class="mt-3 text-xs text-gray-500">
                  {{
                    isEditing
                      ? "Upload a new file only if the current prescription document needs to be replaced."
                      : "The uploaded file becomes the document the pharmacy will review."
                  }}
                </p>
                <p v-if="form.prescriptionFile?.name" class="mt-2 text-sm font-medium text-gray-700">
                  Selected: {{ form.prescriptionFile.name }}
                </p>
              </div>
            </section>

            <!-- <section class="grid gap-4 lg:grid-cols-[1.1fr,0.9fr]">
              <div class="rounded-2xl border border-gray-200 bg-white p-4">
                <div class="flex items-center gap-3">
                  <div class="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#16A085]/10 text-[#16A085]">
                    <BaseIcon :path="mdiPill" size="22" />
                  </div>
                  <div>
                    <p class="text-sm font-semibold text-gray-900">2. Decide pharmacy handling</p>
                    <p class="text-xs text-gray-500">Choose whether you want manual selection or automatic nearby assignment.</p>
                  </div>
                </div>

                <div class="mt-4 grid gap-3">
                  <label
                    class="cursor-pointer rounded-2xl border px-4 py-4 text-sm transition"
                    :class="
                      form.assignmentMode === 'manual'
                        ? 'border-[#16A085] bg-[#16A085]/5 text-gray-900'
                        : 'border-gray-200 bg-gray-50 text-gray-600'
                    "
                  >
                    <input v-model="form.assignmentMode" type="radio" value="manual" class="sr-only" />
                    <span class="block font-semibold">I will choose the pharmacy myself</span>
                    <span class="mt-1 block text-xs leading-5">
                      Upload now, then review pharmacy suggestions and select the best one manually.
                    </span>
                  </label>

                  <label
                    class="cursor-pointer rounded-2xl border px-4 py-4 text-sm transition"
                    :class="
                      form.assignmentMode === 'auto_nearest'
                        ? 'border-[#16A085] bg-[#16A085]/5 text-gray-900'
                        : 'border-gray-200 bg-gray-50 text-gray-600'
                    "
                  >
                    <input v-model="form.assignmentMode" type="radio" value="auto_nearest" class="sr-only" />
                    <span class="block font-semibold">Assign the best nearby pharmacy automatically</span>
                    <span class="mt-1 block text-xs leading-5">
                      Use your current location so the system can assign the closest suitable pharmacy after upload.
                    </span>
                  </label>
                </div>

                <label
                  v-if="isEditing"
                  class="mt-4 flex items-center gap-3 rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-600"
                >
                  <input
                    v-model="form.resetPharmacySelection"
                    type="checkbox"
                    class="h-4 w-4 rounded border-gray-300 text-[#16A085] focus:ring-[#16A085]"
                  />
                  Clear the current pharmacy assignment so I can choose it again
                </label>
              </div>

              <div class="space-y-4">
                <article class="rounded-2xl border border-gray-200 bg-gray-50 p-4">
                  <div class="flex items-start gap-3">
                    <div class="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-gray-700 shadow-sm">
                      <BaseIcon :path="mdiMapMarkerOutline" size="20" />
                    </div>
                    <div>
                      <p class="text-sm font-semibold text-gray-900">{{ routeSummary.title }}</p>
                      <p class="mt-2 text-sm leading-6 text-gray-600">{{ routeSummary.body }}</p>
                    </div>
                  </div>
                </article>

                <article class="rounded-2xl border border-gray-200 bg-gray-50 p-4">
                  <div class="flex items-start gap-3">
                    <div class="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-gray-700 shadow-sm">
                      <BaseIcon :path="mdiRobotOutline" size="20" />
                    </div>
                    <div>
                      <p class="text-sm font-semibold text-gray-900">3. Decide AI extraction</p>
                      <p class="mt-2 text-sm leading-6 text-gray-600">{{ processingSummary }}</p>
                    </div>
                  </div>
                </article>
              </div>
            </section> -->

            <section class="grid gap-4 lg:grid-cols-[1.1fr,0.9fr]">
              <div class="rounded-2xl border border-gray-200 bg-white p-4">
                <div class="mb-2 flex items-center justify-between gap-3">
                  <div>
                    <p class="text-sm font-semibold text-gray-900">Location for pharmacy matching</p>
                    <p class="mt-1 text-xs text-gray-500">
                      This helps nearby pharmacy assignment and becomes the default delivery address later.
                    </p>
                  </div>
                  <button
                    type="button"
                    class="inline-flex items-center gap-2 rounded-xl bg-[#16A085]/10 px-3 py-2 text-xs font-semibold text-[#16A085] transition hover:bg-[#16A085]/20"
                    :disabled="locationState.isLoading"
                    @click="$emit('use-location')"
                  >
                    <BaseIcon :path="mdiCrosshairsGps" size="16" />
                    {{ locationState.isLoading ? "Getting location..." : "Use my current location" }}
                  </button>
                </div>

                <input
                  v-model="form.deliveryAddress"
                  type="text"
                  class="w-full rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-700 outline-none transition focus:border-[#16A085] focus:bg-white focus:ring-4 focus:ring-[#16A085]/10"
                  placeholder="Enter area, street, or neighborhood"
                />

                <input type="hidden" v-model="form.customerLatitude" />
                <input type="hidden" v-model="form.customerLongitude" />

                <div v-if="locationState.error" class="mt-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-700">
                  {{ locationState.error }}
                </div>
                <div
                  v-else-if="hasDetectedLocation"
                  class="mt-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700"
                >
                  Location captured successfully for nearby pharmacy matching.
                </div>
              </div>

              <div class="rounded-2xl border border-gray-200 bg-white p-4">
                <p class="text-sm font-semibold text-gray-900">Extra note for the pharmacy</p>
                <p class="mt-1 text-xs text-gray-500">
                  Add delivery instructions or anything that helps the pharmacy review the prescription.
                </p>
                <textarea
                  v-model="form.note"
                  rows="5"
                  class="mt-4 w-full rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-700 outline-none transition focus:border-[#16A085] focus:bg-white focus:ring-4 focus:ring-[#16A085]/10"
                  placeholder="Optional note"
                />
                <label class="mt-4 flex items-center gap-3 rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-600">
                  <input
                    v-model="form.runExtraction"
                    type="checkbox"
                    class="h-4 w-4 rounded border-gray-300 text-[#16A085] focus:ring-[#16A085]"
                  />
                  Run AI extraction during upload
                </label>
              </div>
            </section>
          </div>

          <div class="flex flex-col gap-3 border-t border-gray-100 px-4 py-5 sm:flex-row sm:justify-end sm:px-6">
            <button
              type="button"
              class="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
              @click="closeModal"
            >
              Cancel
            </button>
            <button
              type="button"
              class="rounded-xl bg-gray-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#16A085]"
              :disabled="pending"
              @click="$emit('submit')"
            >
              {{
                pending
                  ? isEditing
                    ? "Saving..."
                    : "Uploading..."
                  : isEditing
                  ? "Save prescription changes"
                  : "Upload prescription"
              }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.fade-scale-enter-active,
.fade-scale-leave-active {
  transition: all 0.2s ease;
}

.fade-scale-enter-from,
.fade-scale-leave-to {
  opacity: 0;
  transform: scale(0.96);
}
</style>
