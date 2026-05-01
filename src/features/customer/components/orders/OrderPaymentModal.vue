<script setup>
import { computed } from "vue";
import {
  mdiCashFast,
  mdiCheckCircleOutline,
  mdiCloseCircleOutline,
} from "@mdi/js";
import BaseIcon from "@/components/base/BaseIcon.vue";
import { formatMoney, shortId } from "@/features/workflow/utils/workflowUi";

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false,
  },
  order: {
    type: Object,
    default: null,
  },
  pending: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(["update:modelValue", "submit"]);

const totalLabel = computed(() =>
  formatMoney(Number(props.order?.totalAmount || 0))
);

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
        <div class="w-full max-w-xl overflow-hidden rounded-[32px] bg-white shadow-2xl">
          <div class="border-b border-slate-100 px-6 py-5">
            <div class="flex items-start justify-between gap-4">
              <div>
                <p class="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                  Complete Payment
                </p>
                <h3 class="mt-2 text-2xl font-semibold text-slate-900">
                  Pay order {{ shortId(order._id) }}
                </h3>
                <p class="mt-2 text-sm text-slate-500">
                  Chapa is the only customer payment method. We will verify the payment automatically when you return.
                </p>
              </div>
              <button
                class="rounded-2xl bg-slate-100 p-3 text-slate-600 transition hover:bg-slate-900 hover:text-white"
                @click="closeModal"
              >
                <BaseIcon :path="mdiCloseCircleOutline" size="18" />
              </button>
            </div>
          </div>

          <div class="space-y-5 px-6 py-6">
            <div class="rounded-[24px] border border-emerald-200 bg-emerald-50 p-5">
              <div class="flex items-start gap-4">
                <div class="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-emerald-700 shadow-sm">
                  <BaseIcon :path="mdiCashFast" size="22" />
                </div>
                <div>
                  <p class="text-sm font-semibold text-emerald-950">You will continue with Chapa checkout</p>
                  <p class="mt-2 text-sm leading-6 text-emerald-800">
                    After payment, the system will verify the transaction and update the order from pending payment to processing.
                  </p>
                </div>
              </div>
            </div>

            <div class="grid gap-4 rounded-[24px] border border-slate-200 bg-slate-50 p-5 sm:grid-cols-2">
              <div>
                <p class="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Order total
                </p>
                <p class="mt-2 text-2xl font-semibold text-slate-900">
                  {{ totalLabel }}
                </p>
              </div>
              <div>
                <p class="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Fulfillment
                </p>
                <p class="mt-2 text-base font-semibold text-slate-900">
                  {{ order.deliveryPreference === "delivery" ? "Home delivery" : "Pickup" }}
                </p>
              </div>
              <div class="sm:col-span-2">
                <p class="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Assigned pharmacy
                </p>
                <p class="mt-2 text-sm text-slate-700">
                  {{ order.pharmacy?.name || "Pharmacy" }}
                </p>
              </div>
            </div>

            <div class="rounded-[24px] border border-slate-200 bg-white p-5">
              <div class="flex items-start gap-3">
                <BaseIcon :path="mdiCheckCircleOutline" size="20" class="mt-0.5 text-slate-500" />
                <div class="text-sm leading-6 text-slate-600">
                  Keep this browser tab open after Chapa redirects back. If verification takes a few seconds, we will keep checking automatically.
                </div>
              </div>
            </div>
          </div>

          <div class="flex flex-col gap-3 border-t border-slate-100 px-6 py-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              class="rounded-2xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              @click="closeModal"
            >
              Cancel
            </button>
            <button
              type="button"
              class="rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700"
              :disabled="pending"
              @click="$emit('submit')"
            >
              {{ pending ? "Redirecting..." : "Continue to Chapa" }}
            </button>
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
