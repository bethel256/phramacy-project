<script setup>
import { mdiCloseCircleOutline, mdiCrosshairsGps } from "@mdi/js";
import BaseIcon from "@/components/base/BaseIcon.vue";

defineProps({
  modelValue: {
    type: Boolean,
    default: false,
  },
  order: {
    type: Object,
    default: null,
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

const emit = defineEmits(["update:modelValue", "submit", "use-location"]);

function closeModal() {
  emit("update:modelValue", false);
}
</script>

<template>
  <Teleport to="body">
    <Transition name="fade-overlay">
      <div
        v-if="modelValue && order"
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 px-4 py-8 backdrop-blur-sm"
      >
        <div class="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-[32px] bg-white shadow-2xl">
          <div class="border-b border-slate-100 px-6 py-5">
            <div class="flex items-start justify-between gap-4">
              <div>
                <p class="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                  Delivery Update
                </p>
                <h3 class="mt-2 text-2xl font-semibold text-slate-900">
                  Update delivery details
                </h3>
              </div>
              <button
                class="rounded-2xl bg-slate-100 p-3 text-slate-600 transition hover:bg-slate-900 hover:text-white"
                @click="closeModal"
              >
                <BaseIcon :path="mdiCloseCircleOutline" size="18" />
              </button>
            </div>
          </div>

          <div class="grid gap-5 overflow-y-auto px-6 py-6 md:grid-cols-2">
            <label class="block mr-8 md:col-span-2">
              <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                Fulfillment
              </span>
              <select
                v-model="form.deliveryPreference"
                class="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
              >
                <option value="pickup">Pickup from pharmacy</option>
                <option value="delivery">Home delivery</option>
              </select>
            </label>

            <template v-if="form.deliveryPreference === 'delivery'">
              <label class="block md:col-span-2 mr-8">
                <div class="mb-2 flex items-center justify-between gap-3">
                  <span class="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                    Delivery address
                  </span>
                  <button
                    type="button"
                    class="inline-flex items-center gap-2 rounded-xl bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary transition hover:bg-primary/20"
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
                  class="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
                  placeholder="Full delivery address"
                />
              </label>

              <input type="hidden" v-model="form.deliveryLatitude" />
              <input type="hidden" v-model="form.deliveryLongitude" />

              <div v-if="locationState.error" class="md:col-span-2">
                <p class="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-700">
                  {{ locationState.error }}
                </p>
              </div>
              <div
                v-else-if="form.deliveryLatitude && form.deliveryLongitude"
                class="md:col-span-2"
              >
                <p class="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700">
                  Current location captured for delivery routing.
                </p>
              </div>
            </template>

            <label class="block ml-8">
              <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                Contact name
              </span>
              <input
                v-model="form.deliveryContactName"
                type="text"
                class="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
                placeholder="Receiver name"
              />
            </label>

            <label class="block">
              <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                Contact phone
              </span>
              <input
                v-model="form.deliveryContactPhone"
                type="tel"
                class="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
                placeholder="+2519XXXXXXXX"
              />
            </label>

            <label class="block md:col-span-2">
              <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                Delivery note
              </span>
              <textarea
                v-model="form.deliveryNote"
                rows="3"
                class="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
                placeholder="Special instructions for delivery"
              />
            </label>
          </div>

          <div class="border-t border-slate-100 px-6 py-5">
            <div class="flex flex-col gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                class="rounded-2xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                @click="closeModal"
              >
                Cancel
              </button>
              <button
                type="button"
                class="rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary"
                :disabled="pending"
                @click="$emit('submit')"
              >
                {{ pending ? "Saving..." : "Save delivery details" }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.fade-overlay-enter-active,
.fade-overlay-leave-active {
  transition: all 0.2s ease;
}

.fade-overlay-enter-from,
.fade-overlay-leave-to {
  opacity: 0;
  transform: scale(0.96);
}
</style>
