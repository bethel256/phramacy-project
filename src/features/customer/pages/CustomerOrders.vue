<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from "vue";
import {
  mdiCartOutline,
  mdiCheckCircleOutline,
  mdiClipboardTextClockOutline,
  mdiCloseCircleOutline,
  mdiCrosshairsGps,
  mdiFileDocumentOutline,
  mdiMapMarkerOutline,
  mdiOpenInNew,
  mdiRefresh,
  mdiReceiptTextOutline,
  mdiShieldCheckOutline,
} from "@mdi/js";
import { useRoute } from "vue-router";
import BaseIcon from "@/components/base/BaseIcon.vue";
import Table from "@/components/Table.vue";
import { useApiRequest } from "@/composables/useApiRequest";
import OrderDeliveryModal from "@/features/customer/components/orders/OrderDeliveryModal.vue";
import OrderPaymentModal from "@/features/customer/components/orders/OrderPaymentModal.vue";
import { useBrowserLocation } from "@/features/customer/composables/useBrowserLocation";
import { getInventory } from "@/features/inventory/api/inventoryApi";
import { getAllPharmacy } from "@/features/pharmacy/api/pharmacyApi";
import {
  initializeChapaPaymentByOrderId,
  createOrder,
  getOrderById,
  getOrders,
  trackOrderById,
  updateOrderDeliveryById,
  verifyChapaPaymentByOrderId,
} from "@/features/orders/api/orderApi";
import {
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsEmbedUrl,
  buildPaginationMeta,
  extractRows,
  formatDateTime,
  formatMoney,
  getLatestTrackingLocation,
  getItemsCount,
  getLocationLabel,
  getOrderStatusMetaForRecord,
  getStatusMeta,
  shortId,
} from "@/features/workflow/utils/workflowUi";
import {
  getOrderReceiptNumber,
  printOrderReceipt,
} from "@/features/orders/utils/orderReceipt";
import { toasted } from "@/utils/utils";

const listReq = useApiRequest();
const supportReq = useApiRequest();
const otcInventoryReq = useApiRequest();
const detailReq = useApiRequest();
const paymentReq = useApiRequest();
const deliveryReq = useApiRequest();
const otcOrderReq = useApiRequest();
const chapaReq = useApiRequest();
const route = useRoute();

const orders = ref([]);
const pharmacies = ref([]);
const otcInventoryItems = ref([]);
const selectedOrder = ref(null);
const tracking = ref([]);
const selectedOrderId = ref("");
const drawerOpen = ref(false);
const paymentModalOpen = ref(false);
const deliveryModalOpen = ref(false);
const otcModalOpen = ref(false);

const filters = reactive({
  status: "",
});

const pagination = reactive({
  page: 1,
  totalPages: 1,
  totalElements: 0,
  size: 10,
});

const deliveryForm = reactive({
  deliveryPreference: "pickup",
  deliveryAddress: "",
  deliveryLatitude: "",
  deliveryLongitude: "",
  deliveryContactName: "",
  deliveryContactPhone: "",
  deliveryNote: "",
});

const otcLocation = useBrowserLocation();
const deliveryLocation = useBrowserLocation();
const otcForm = reactive({
  pharmacy: "",
  items: [{ medicine: "", quantity: 1 }],
  note: "",
  deliveryPreference: "pickup",
  deliveryAddress: "",
  deliveryLatitude: "",
  deliveryLongitude: "",
  deliveryContactName: "",
  deliveryContactPhone: "",
  deliveryNote: "",
});
const otcLocationState = otcLocation.state;
const deliveryLocationState = deliveryLocation.state;

const paginationMeta = computed(() => buildPaginationMeta(pagination));
const otcMedicineOptions = computed(() =>
  otcInventoryItems.value.map((item) => ({
    value: item?.medicine?._id || item?.medicine,
    label: `${item?.medicine?.name || "Medicine"}${
      item?.medicine?.generic_name ? ` (${item.medicine.generic_name})` : ""
    }`,
    quantity: Number(item?.quantity || 0),
  }))
);
const activePharmacies = computed(() =>
  pharmacies.value.filter((pharmacy) => pharmacy?.status === "active")
);
const latestTrackingLocation = computed(() =>
  getLatestTrackingLocation(tracking.value)
);
const orderMapFocusLocation = computed(() =>
  latestTrackingLocation.value ||
  (selectedOrder.value?.deliveryPreference === "delivery"
    ? selectedOrder.value?.deliveryLocation
    : selectedOrder.value?.pharmacy?.location) ||
  selectedOrder.value?.pharmacy?.location ||
  null
);
const orderMapEmbedUrl = computed(() =>
  buildGoogleMapsEmbedUrl(orderMapFocusLocation.value)
);
const orderDirectionsUrl = computed(() =>
  buildGoogleMapsDirectionsUrl({
    origin: selectedOrder.value?.pharmacy?.location,
    destination:
      selectedOrder.value?.deliveryPreference === "delivery"
        ? selectedOrder.value?.deliveryLocation
        : selectedOrder.value?.pharmacy?.location,
    waypoint: latestTrackingLocation.value,
  })
);

const summaryCards = computed(() => {
  const rows = orders.value;
  return [
    {
      title: "Orders",
      value: pagination.totalElements,
      note: "All orders visible in the current customer workspace.",
      icon: mdiFileDocumentOutline,
      accent: "from-sky-500/15 via-sky-500/5 to-transparent text-sky-700",
    },
    {
      title: "Pending payment",
      value: rows.filter((item) => item.status === "pending_payment").length,
      note: "These need payment before they can move into preparation.",
      icon: mdiClipboardTextClockOutline,
      accent:
        "from-amber-500/15 via-amber-500/5 to-transparent text-amber-700",
    },
    {
      title: "In progress",
      value: rows.filter((item) =>
        ["paid", "processing", "ready_for_pickup", "out_for_delivery"].includes(
          item.status
        )
      ).length,
      note: "Orders currently being handled by the assigned pharmacy.",
      icon: mdiRefresh,
      accent:
        "from-indigo-500/15 via-indigo-500/5 to-transparent text-indigo-700",
    },
    {
      title: "Completed",
      value: rows.filter((item) => item.status === "delivered").length,
      note: "Successfully delivered or fulfilled prescription orders.",
      icon: mdiCheckCircleOutline,
      accent:
        "from-emerald-500/15 via-emerald-500/5 to-transparent text-emerald-700",
    },
  ];
});

const canPaySelectedOrder = computed(
  () =>
    selectedOrder.value?.status === "pending_payment" &&
    selectedOrder.value?.paymentStatus === "unpaid"
);
const canPrintSelectedOrder = computed(() => canPrintReceipt(selectedOrder.value));

const canEditDeliverySelectedOrder = computed(() =>
  canEditDelivery(selectedOrder.value)
);

function getOrderId(record) {
  return record?._id || record?.orderUuid || record?.id || "";
}

function canEditDelivery(order) {
  if (!order) return false;
  return !["ready_for_pickup", "out_for_delivery", "delivered", "cancelled"].includes(
    order.status
  );
}

function getOrderStatusMeta(order, status = order?.status) {
  return getOrderStatusMetaForRecord(order, status);
}

function canPrintReceipt(order) {
  if (!order) return false;
  return Boolean(
    order.paymentStatus === "paid" ||
      order.paymentReference ||
      order.paymentProvider ||
      order.paymentMethod
  );
}

function getReceiptNumber(order) {
  return getOrderReceiptNumber(order);
}

function getOtcOption(medicineId) {
  return (
    otcMedicineOptions.value.find(
      (option) => String(option.value) === String(medicineId || "")
    ) || null
  );
}

function getAvailableOtcOptions(index) {
  const selectedElsewhere = new Set(
    otcForm.items
      .filter((_, itemIndex) => itemIndex !== index)
      .map((item) => String(item.medicine || ""))
      .filter(Boolean)
  );

  return otcMedicineOptions.value.filter((option) => {
    const optionId = String(option.value || "");
    const currentSelection = String(otcForm.items[index]?.medicine || "");
    return !selectedElsewhere.has(optionId) || optionId === currentSelection;
  });
}

function useCurrentLocationForOtcOrder() {
  return otcLocation.fillLocation(otcForm);
}

function useCurrentLocationForDeliveryUpdate() {
  return deliveryLocation.fillLocation(deliveryForm);
}

function clearPaymentReturnQuery() {
  const url = new URL(window.location.href);
  url.searchParams.delete("paymentProvider");
  url.searchParams.delete("orderId");
  window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
}

let chapaVerificationTimeoutId = null;

function clearChapaVerificationTimeout() {
  if (!chapaVerificationTimeoutId) return;
  window.clearTimeout(chapaVerificationTimeoutId);
  chapaVerificationTimeoutId = null;
}

function scheduleChapaVerification(orderId, attempt = 1) {
  chapaReq.send(
    () => verifyChapaPaymentByOrderId(orderId),
    (res) => {
      const verificationStatus = res.data?.verificationStatus;
      const returnedOrder = res.data?.data || selectedOrder.value;

      if (res.success && returnedOrder) {
        selectedOrder.value = returnedOrder;
        selectedOrderId.value = getOrderId(returnedOrder);
        tracking.value = returnedOrder?.tracking || [];
      }

      if (res.success && (res.status === 202 || verificationStatus === "pending")) {
        if (attempt >= 6) {
          clearPaymentReturnQuery();
          fetchOrders(1);
          toasted(false, "", "Chapa payment is still pending verification. Please refresh again shortly.");
          return;
        }

        chapaVerificationTimeoutId = window.setTimeout(() => {
          scheduleChapaVerification(orderId, attempt + 1);
        }, 2500);
        return;
      }

      clearPaymentReturnQuery();
      clearChapaVerificationTimeout();

      if (!res.success) {
        toasted(false, "", res.error || "Unable to verify Chapa payment");
        fetchOrders(1);
        return;
      }

      drawerOpen.value = Boolean(selectedOrderId.value);
      paymentModalOpen.value = false;
      toasted(true, "Chapa payment verified successfully");
      fetchOrders(1);
    }
  );
}

function verifyReturnedChapaPayment() {
  console.log('verifyReturnedChapaPayment called');
  console.log('Route query:', route.query);
  console.log('Raw URL:', window.location.href);
  
  let paymentProvider = String(route.query.paymentProvider || "").toLowerCase();
  let orderId = String(route.query.orderId || "");
  
  // Handle the case where orderId has "amp;" prefix
  if (!orderId && route.query["amp;orderId"]) {
    orderId = String(route.query["amp;orderId"]);
    console.log('Found orderId with amp; prefix:', orderId);
  }
  
  // Also check for other variations
  if (!orderId) {
    // Try to extract from the raw URL as fallback
    const urlParams = new URLSearchParams(window.location.search);
    orderId = urlParams.get('orderId') || '';
    if (!orderId) {
      // Try with amp; prefix
      orderId = urlParams.get('amp;orderId') || '';
    }
    paymentProvider = urlParams.get('paymentProvider')?.toLowerCase() || paymentProvider;
  }
  
  console.log('Extracted - paymentProvider:', paymentProvider, 'orderId:', orderId);
  
  if (paymentProvider !== "chapa" || !orderId) {
    console.log('Conditions not met');
    return;
  }

  console.log('Scheduling Chapa verification for order:', orderId);
  scheduleChapaVerification(orderId, 1);
}

function fetchOrders(page = 1) {
  listReq.send(
    () =>
      getOrders({
        status: filters.status || undefined,
        page,
        limit: pagination.size,
      }),
    (res) => {
      if (!res.success) {
        toasted(false, "", res.error || "Failed to load orders");
        return;
      }

      orders.value = res.data?.data || [];
      pagination.page = res.data?.pagination?.currentPage || page;
      pagination.totalPages = res.data?.pagination?.totalPages || 1;
      pagination.totalElements = res.data?.pagination?.totalItems || 0;
    }
  );
}

function loadSupportData() {
  supportReq.send(() => Promise.all([getAllPharmacy()]), ([pharmacyRes]) => {
    pharmacies.value = pharmacyRes?.success ? extractRows(pharmacyRes.data) : [];
    fetchOrders(1);
  });
}

function openDrawer(row) {
  selectedOrderId.value = getOrderId(row);
  selectedOrder.value = row;
  tracking.value = row?.tracking || [];
  drawerOpen.value = true;

  detailReq.send(
    () =>
      Promise.all([
        getOrderById(selectedOrderId.value),
        trackOrderById(selectedOrderId.value),
      ]),
    ([orderRes, trackRes]) => {
      if (orderRes?.success) {
        selectedOrder.value = orderRes.data?.data || selectedOrder.value;
      }
      if (trackRes?.success) {
        tracking.value = trackRes.data?.data?.tracking || tracking.value;
      }
    }
  );
}

function closeDrawer() {
  drawerOpen.value = false;
}

function resetOtcForm() {
  otcForm.pharmacy = "";
  otcForm.items = [{ medicine: "", quantity: 1 }];
  otcForm.note = "";
  otcForm.deliveryPreference = "pickup";
  otcForm.deliveryAddress = "";
  otcForm.deliveryLatitude = "";
  otcForm.deliveryLongitude = "";
  otcForm.deliveryContactName = "";
  otcForm.deliveryContactPhone = "";
  otcForm.deliveryNote = "";
  otcInventoryItems.value = [];
  otcLocation.resetState();
}

function loadOtcInventory(pharmacyId) {
  if (!pharmacyId) {
    otcInventoryItems.value = [];
    return;
  }

  otcInventoryReq.send(
    () =>
      getInventory("pharmacy", pharmacyId, {
        page: 1,
        limit: 250,
        otcOnly: true,
        availableOnly: true,
      }),
    (res) => {
      if (!res.success) {
        otcInventoryItems.value = [];
        toasted(false, "", res.error || "Failed to load OTC inventory");
        return;
      }

      otcInventoryItems.value = res.data?.data || [];
    }
  );
}

function openOtcModal() {
  resetOtcForm();
  otcModalOpen.value = true;

  if (activePharmacies.value.length === 1) {
    otcForm.pharmacy = activePharmacies.value[0]._id;
    loadOtcInventory(otcForm.pharmacy);
  }
}

function addOtcItem() {
  otcForm.items.push({ medicine: "", quantity: 1 });
}

function removeOtcItem(index) {
  otcForm.items.splice(index, 1);
  if (!otcForm.items.length) {
    addOtcItem();
  }
}

function submitOtcOrder() {
  const items = otcForm.items
    .filter((item) => item.medicine && Number(item.quantity) > 0)
    .map((item) => ({
      medicine: item.medicine,
      quantity: Number(item.quantity),
    }));

  if (!otcForm.pharmacy) {
    toasted(false, "", "Select a pharmacy for the OTC order");
    return;
  }

  if (!items.length) {
    toasted(false, "", "Add at least one OTC medicine");
    return;
  }

  const seenMedicineIds = new Set();
  for (const item of items) {
    const medicineId = String(item.medicine);
    const inventoryOption = getOtcOption(medicineId);

    if (!inventoryOption) {
      toasted(false, "", "Choose OTC medicines from the selected pharmacy");
      return;
    }

    if (seenMedicineIds.has(medicineId)) {
      toasted(false, "", "Each OTC medicine should only be added once");
      return;
    }

    if (item.quantity > inventoryOption.quantity) {
      toasted(
        false,
        "",
        `${inventoryOption.label} only has ${inventoryOption.quantity} available`
      );
      return;
    }

    seenMedicineIds.add(medicineId);
  }

  const payload = {
    pharmacy: otcForm.pharmacy,
    items,
    note: otcForm.note || undefined,
    deliveryPreference: otcForm.deliveryPreference,
    deliveryAddress:
      otcForm.deliveryPreference === "delivery"
        ? otcForm.deliveryAddress || undefined
        : undefined,
    deliveryLatitude:
      otcForm.deliveryPreference === "delivery"
        ? otcForm.deliveryLatitude || undefined
        : undefined,
    deliveryLongitude:
      otcForm.deliveryPreference === "delivery"
        ? otcForm.deliveryLongitude || undefined
        : undefined,
    deliveryContactName: otcForm.deliveryContactName || undefined,
    deliveryContactPhone: otcForm.deliveryContactPhone || undefined,
    deliveryNote: otcForm.deliveryNote || undefined,
  };

  otcOrderReq.send(() => createOrder(payload), (res) => {
    if (!res.success) {
      toasted(false, "", res.error || "Failed to create OTC order");
      return;
    }

    otcModalOpen.value = false;
    toasted(true, "OTC order created successfully");
    fetchOrders(1);
  });
}

function openPaymentModal(order = selectedOrder.value) {
  if (!order) return;
  selectedOrderId.value = getOrderId(order);
  paymentModalOpen.value = true;
}

async function openReceipt(order = selectedOrder.value) {
  if (!canPrintReceipt(order)) {
    toasted(false, "", "Receipt will be available after payment starts.");
    return;
  }

  try {
    await printOrderReceipt(order);
  } catch (error) {
    toasted(false, "", error.message || "Failed to open receipt");
  }
}

function startChapaCheckout() {
  if (!selectedOrderId.value) return;

  paymentReq.send(
    () =>
      initializeChapaPaymentByOrderId(selectedOrderId.value, {
        returnPath: "/my-orders",
      }),
    (res) => {
      if (!res.success) {
        toasted(false, "", res.error || "Failed to initialize Chapa payment");
        return;
      }

      const checkoutUrl = res.data?.data?.checkoutUrl;
      if (!checkoutUrl) {
        toasted(false, "", "Chapa did not return a checkout link");
        return;
      }

      paymentModalOpen.value = false;
      window.location.assign(checkoutUrl);
    }
  );
}

function submitPayment() {
  if (!selectedOrderId.value) return;
  startChapaCheckout();
}

function openDeliveryModal(order = selectedOrder.value) {
  if (!order) return;

  selectedOrderId.value = getOrderId(order);
  deliveryLocation.resetState();
  deliveryForm.deliveryPreference = order.deliveryPreference || "pickup";
  deliveryForm.deliveryAddress = order.deliveryLocation?.address || "";
  deliveryForm.deliveryLatitude =
    order.deliveryLocation?.latitude != null
      ? String(order.deliveryLocation.latitude)
      : "";
  deliveryForm.deliveryLongitude =
    order.deliveryLocation?.longitude != null
      ? String(order.deliveryLocation.longitude)
      : "";
  deliveryForm.deliveryContactName = order.deliveryContactName || "";
  deliveryForm.deliveryContactPhone = order.deliveryContactPhone || "";
  deliveryForm.deliveryNote = order.deliveryNote || "";
  deliveryModalOpen.value = true;
}

function submitDeliveryUpdate() {
  if (!selectedOrderId.value) return;

  const payload = {
    deliveryPreference: deliveryForm.deliveryPreference,
    deliveryContactName: deliveryForm.deliveryContactName || undefined,
    deliveryContactPhone: deliveryForm.deliveryContactPhone || undefined,
    deliveryNote: deliveryForm.deliveryNote || undefined,
  };

  if (deliveryForm.deliveryPreference === "delivery") {
    payload.deliveryAddress = deliveryForm.deliveryAddress || undefined;
    payload.deliveryLatitude = deliveryForm.deliveryLatitude || undefined;
    payload.deliveryLongitude = deliveryForm.deliveryLongitude || undefined;
  }

  deliveryReq.send(
    () => updateOrderDeliveryById(selectedOrderId.value, payload),
    (res) => {
      if (!res.success) {
        toasted(false, "", res.error || "Failed to update delivery details");
        return;
      }

      selectedOrder.value = res.data?.data || selectedOrder.value;
      tracking.value = selectedOrder.value?.tracking || tracking.value;
      deliveryModalOpen.value = false;
      toasted(true, "Delivery details updated successfully");
      fetchOrders(pagination.page);
    }
  );
}

function nextPage() {
  if (pagination.page >= pagination.totalPages) return;
  fetchOrders(pagination.page + 1);
}

function previousPage() {
  if (pagination.page <= 1) return;
  fetchOrders(pagination.page - 1);
}

function goToPage(page) {
  fetchOrders(page);
}

function setPerPage(size) {
  pagination.size = Number(size) || 10;
  fetchOrders(1);
}

watch(
  () => filters.status,
  () => {
    fetchOrders(1);
  }
);

watch(
  () => otcForm.pharmacy,
  (pharmacyId) => {
    if (!otcModalOpen.value) return;
    otcForm.items = [{ medicine: "", quantity: 1 }];
    loadOtcInventory(pharmacyId);
  }
);

// Replace the onMounted call with:
onMounted(() => {
  loadSupportData();
  // Don't call verify here - wait for route to be ready
});

// Add this watcher to detect query parameter changes
watch(
  () => route.query,
  (newQuery) => {
    if (newQuery.paymentProvider || newQuery.orderId) {
      verifyReturnedChapaPayment();
    }
  },
  { immediate: true, deep: true }
);

onBeforeUnmount(() => {
  clearChapaVerificationTimeout();
});
</script>

<template>
  <div class="space-y-6 p-4 sm:p-7">
    <section
      class="overflow-hidden rounded-[30px] border border-white/60 bg-gradient-to-br from-secondary via-[#1f586d] to-primary-dark px-6 py-7 text-white shadow-2xl shadow-slate-900/10"
    >
      <div class="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div class="max-w-3xl">
          <div
            class="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/15"
          >
            <BaseIcon :path="mdiShieldCheckOutline" size="26" />
          </div>
          <h1 class="text-3xl font-semibold tracking-tight">My Orders</h1>
          <p class="mt-2 max-w-2xl text-sm text-white/78 sm:text-base">
            Follow order status, complete payment, and keep pickup or delivery details up to date.
          </p>
        </div>

        <button
          class="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-secondary transition hover:bg-slate-100"
          @click="openOtcModal"
        >
          <BaseIcon :path="mdiCartOutline" size="18" />
          Start OTC order
        </button>
      </div>
    </section>

    <section class="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <article
        v-for="card in summaryCards"
        :key="card.title"
        class="overflow-hidden rounded-3xl border border-slate-200/70 bg-white p-5 shadow-sm"
      >
        <div
          class="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br"
          :class="card.accent"
        >
          <BaseIcon :path="card.icon" size="22" />
        </div>
        <p class="mt-5 text-sm font-medium text-slate-500">{{ card.title }}</p>
        <p class="mt-1 text-3xl font-semibold tracking-tight text-slate-900">
          {{ card.value }}
        </p>
        <p class="mt-2 text-sm leading-6 text-slate-500">{{ card.note }}</p>
      </article>
    </section>

    <section class="rounded-[28px] border border-slate-200/70 bg-white shadow-sm">
      <div class="border-b border-slate-100 px-6 py-5">
        <div class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 class="text-xl font-semibold text-slate-900">Order History</h2>
            <p class="mt-1 text-sm text-slate-500">
              Open any row to see pharmacy updates, delivery details, and payment status.
            </p>
          </div>

          <label class="block">
            <span
              class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500"
            >
              Status
            </span>
            <select
              v-model="filters.status"
              class="w-full min-w-[220px] rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
            >
              <option value="">All orders</option>
              <option value="pending_payment">Pending payment</option>
              <option value="paid">Paid</option>
              <option value="processing">Processing</option>
              <option value="ready_for_pickup">Ready for collection</option>
              <option value="out_for_delivery">Out for delivery</option>
              <option value="delivered">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </label>
        </div>
      </div>

      <div class="p-4 sm:p-6">
        <Table
          :rows="orders"
          :pending="listReq.pending.value"
          :pagination="paginationMeta"
          :headers="{
            head: ['Order', 'Pharmacy', 'Items', 'Total', 'Status', 'Delivery', 'Created', 'Actions'],
            row: ['order', 'pharmacy', 'items', 'totalAmount', 'status', 'deliveryPreference', 'createdAt'],
          }"
          :cells="{
            order: (_, row) => shortId(row?._id),
            pharmacy: (_, row) => row?.pharmacy?.name || 'Pharmacy',
            items: (_, row) => getItemsCount(row),
            totalAmount: (value) => formatMoney(value),
            status: (_, row) => getOrderStatusMeta(row).label,
            deliveryPreference: (value) => getStatusMeta('delivery', value).label,
            createdAt: (value) => formatDateTime(value),
          }"
          @row="openDrawer"
          @next-page="nextPage"
          @prev-page="previousPage"
          @page-change="goToPage"
          @page-size-change="setPerPage"
        >
          <template #actions="{ row }">
            <div class="flex items-center gap-2">
              <button
                class="inline-flex items-center justify-center rounded-xl bg-slate-100 p-2 text-slate-600 transition hover:bg-slate-900 hover:text-white"
                title="Open order"
                @click.stop="openDrawer(row)"
              >
                <BaseIcon :path="mdiOpenInNew" size="18" />
              </button>
              <button
                v-if="row?.status === 'pending_payment' && row?.paymentStatus === 'unpaid'"
                class="inline-flex items-center justify-center rounded-xl bg-emerald-50 p-2 text-emerald-700 transition hover:bg-emerald-600 hover:text-white"
                title="Pay order"
                @click.stop="openPaymentModal(row)"
              >
                <BaseIcon :path="mdiCheckCircleOutline" size="18" />
              </button>
              <button
                v-if="canEditDelivery(row)"
                class="inline-flex items-center justify-center rounded-xl bg-sky-50 p-2 text-sky-700 transition hover:bg-sky-600 hover:text-white"
                title="Update delivery"
                @click.stop="openDeliveryModal(row)"
              >
                <BaseIcon :path="mdiRefresh" size="18" />
              </button>
              <button
                v-if="canPrintReceipt(row)"
                class="inline-flex items-center justify-center rounded-xl bg-violet-50 p-2 text-violet-700 transition hover:bg-violet-600 hover:text-white"
                title="Print receipt"
                @click.stop="openReceipt(row)"
              >
                <BaseIcon :path="mdiReceiptTextOutline" size="18" />
              </button>
            </div>
          </template>
        </Table>
      </div>
    </section>

    <Teleport to="body">
      <Transition name="fade-overlay">
        <div
          v-if="drawerOpen && selectedOrder"
          class="fixed inset-0 z-40 flex items-center justify-center p-4"
        >
          <div class="absolute inset-0 bg-slate-950/45 backdrop-blur-sm" @click="closeDrawer" />

          <aside class="relative max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-[30px] bg-slate-50 shadow-2xl">
            <div class="sticky top-0 z-10 border-b border-slate-200 bg-white/95 px-6 py-5 backdrop-blur">
              <div class="flex items-start justify-between gap-4">
                <div>
                  <p class="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                    Order Workspace
                  </p>
                  <h3 class="mt-2 text-2xl font-semibold text-slate-900">
                    Order {{ shortId(selectedOrder._id) }}
                  </h3>
                  <div class="mt-4 flex flex-wrap gap-2">
                    <span
                      class="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold"
                      :class="getOrderStatusMeta(selectedOrder).chipClass"
                    >
                      {{ getOrderStatusMeta(selectedOrder).label }}
                    </span>
                    <span
                      class="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold"
                      :class="getStatusMeta('payment', selectedOrder.paymentStatus).chipClass"
                    >
                      {{ getStatusMeta("payment", selectedOrder.paymentStatus).label }}
                    </span>
                    <span
                      class="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold"
                      :class="getStatusMeta('delivery', selectedOrder.deliveryPreference).chipClass"
                    >
                      {{ getStatusMeta("delivery", selectedOrder.deliveryPreference).label }}
                    </span>
                  </div>
                </div>

                <button
                  class="rounded-2xl bg-slate-100 p-3 text-slate-600 transition hover:bg-slate-900 hover:text-white"
                  @click="closeDrawer"
                >
                  <BaseIcon :path="mdiCloseCircleOutline" size="18" />
                </button>
              </div>
            </div>

            <div class="space-y-6 p-6">
              <section class="grid gap-4 lg:grid-cols-[1.15fr,0.85fr]">
                <article class="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
                  <div class="flex items-center justify-between gap-3">
                    <div>
                      <p class="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                        Order Items
                      </p>
                      <p class="mt-2 text-sm text-slate-500">
                        Review the medicines, total amount, and prescription linkage for this order.
                      </p>
                    </div>
                    <div class="text-right">
                      <p class="text-xs uppercase tracking-[0.16em] text-slate-500">Total</p>
                      <p class="mt-2 text-2xl font-semibold text-slate-900">
                        {{ formatMoney(selectedOrder.totalAmount) }}
                      </p>
                    </div>
                  </div>

                  <div class="mt-5 space-y-3">
                    <article
                      v-for="item in selectedOrder.items || []"
                      :key="item._id || item.medicine?._id || item.medicine"
                      class="rounded-3xl border border-slate-200 bg-slate-50 p-4"
                    >
                      <div class="flex items-start justify-between gap-4">
                        <div>
                          <p class="text-sm font-semibold text-slate-900">
                            {{ item.medicine?.name || "Medicine" }}
                          </p>
                          <p class="mt-1 text-xs text-slate-500">
                            {{ item.medicine?.generic_name || item.medicine?.strength || "No extra medicine detail" }}
                          </p>
                        </div>
                        <div class="text-right text-sm font-medium text-slate-700">
                          <p>Qty {{ item.quantity }}</p>
                          <p class="mt-1 text-xs text-slate-500">
                            {{ formatMoney(item.lineTotal || item.unitPrice) }}
                          </p>
                        </div>
                      </div>
                    </article>
                  </div>
                </article>

                <article class="space-y-4">
                  <div class="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
                    <p class="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                      Order Snapshot
                    </p>
                    <dl class="mt-4 space-y-3 text-sm">
                      <div class="flex items-start justify-between gap-4">
                        <dt class="text-slate-500">Pharmacy</dt>
                        <dd class="text-right font-medium text-slate-900">
                          {{ selectedOrder.pharmacy?.name || "Assigned pharmacy" }}
                        </dd>
                      </div>
                      <div class="flex items-start justify-between gap-4">
                        <dt class="text-slate-500">Created</dt>
                        <dd class="text-right font-medium text-slate-900">
                          {{ formatDateTime(selectedOrder.createdAt) }}
                        </dd>
                      </div>
                      <div class="flex items-start justify-between gap-4">
                        <dt class="text-slate-500">Payment method</dt>
                        <dd class="text-right font-medium text-slate-900">
                          {{ selectedOrder.paymentMethod || "Not paid yet" }}
                        </dd>
                      </div>
                      <div class="flex items-start justify-between gap-4">
                        <dt class="text-slate-500">Prescription</dt>
                        <dd class="text-right font-medium text-slate-900">
                          {{
                            selectedOrder.prescription
                              ? shortId(selectedOrder.prescription?._id)
                              : "OTC order"
                          }}
                        </dd>
                      </div>
                    </dl>

                    <div class="mt-5 rounded-[24px] border border-slate-200 bg-slate-50 p-4">
                      <div class="flex items-start justify-between gap-4">
                        <div>
                          <p class="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                            Receipt & transaction
                          </p>
                          <p class="mt-2 text-sm font-medium text-slate-900">
                            {{ getReceiptNumber(selectedOrder) }}
                          </p>
                          <p class="mt-1 text-xs text-slate-500">
                            {{
                              selectedOrder.paymentReference || "Receipt will be available after payment starts."
                            }}
                          </p>
                        </div>

                        <button
                          type="button"
                          class="inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold transition"
                          :class="
                            canPrintSelectedOrder
                              ? 'bg-slate-900 text-white hover:bg-primary'
                              : 'cursor-not-allowed bg-slate-200 text-slate-500'
                          "
                          :disabled="!canPrintSelectedOrder"
                          @click="openReceipt(selectedOrder)"
                        >
                          <BaseIcon :path="mdiReceiptTextOutline" size="18" />
                          Print receipt
                        </button>
                      </div>

                      <dl class="mt-4 space-y-3 text-sm">
                        <div class="flex items-start justify-between gap-4">
                          <dt class="text-slate-500">Transaction reference</dt>
                          <dd class="text-right font-medium text-slate-900">
                            {{ selectedOrder.paymentReference || "Pending transaction" }}
                          </dd>
                        </div>
                        <div class="flex items-start justify-between gap-4">
                          <dt class="text-slate-500">Payment provider</dt>
                          <dd class="text-right font-medium text-slate-900">
                            {{ selectedOrder.paymentProvider || selectedOrder.paymentMethod || "Not set" }}
                          </dd>
                        </div>
                        <div class="flex items-start justify-between gap-4">
                          <dt class="text-slate-500">Paid at</dt>
                          <dd class="text-right font-medium text-slate-900">
                            {{ selectedOrder.paidAt ? formatDateTime(selectedOrder.paidAt) : "Not set" }}
                          </dd>
                        </div>
                        <div class="flex items-start justify-between gap-4">
                          <dt class="text-slate-500">Verified at</dt>
                          <dd class="text-right font-medium text-slate-900">
                            {{
                              selectedOrder.paymentVerifiedAt
                                ? formatDateTime(selectedOrder.paymentVerifiedAt)
                                : "Not set"
                            }}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  </div>

                  <div class="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
                    <p class="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                      Delivery Details
                    </p>
                    <p class="mt-3 text-sm text-slate-600">
                      {{ getLocationLabel(selectedOrder.deliveryLocation) }}
                    </p>
                    <p class="mt-2 text-sm text-slate-500">
                      {{ selectedOrder.deliveryContactName || "No contact name" }}
                      <span v-if="selectedOrder.deliveryContactPhone">
                        · {{ selectedOrder.deliveryContactPhone }}
                      </span>
                    </p>
                    <p class="mt-3 text-xs leading-5 text-slate-500">
                      {{ selectedOrder.deliveryNote || "No delivery note provided." }}
                    </p>
                  </div>

                  <div
                    v-if="orderMapEmbedUrl"
                    class="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div class="flex items-center gap-3">
                      <div class="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
                        <BaseIcon :path="mdiMapMarkerOutline" size="20" />
                      </div>
                      <div>
                        <p class="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                          Google Map Tracking
                        </p>
                        <p class="text-sm text-slate-500">
                          {{
                            latestTrackingLocation
                              ? "Latest delivery update shown on the map."
                              : "Destination currently shown on the map."
                          }}
                        </p>
                      </div>
                    </div>

                    <div class="mt-4 overflow-hidden rounded-3xl border border-slate-200">
                      <iframe
                        :src="orderMapEmbedUrl"
                        title="Order tracking map"
                        class="h-64 w-full"
                        loading="lazy"
                        referrerpolicy="no-referrer-when-downgrade"
                      />
                    </div>

                    <p class="mt-3 text-sm text-slate-600">
                      {{ getLocationLabel(orderMapFocusLocation) }}
                    </p>

                    <a
                      v-if="orderDirectionsUrl"
                      :href="orderDirectionsUrl"
                      target="_blank"
                      rel="noreferrer"
                      class="mt-4 inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-primary/30 hover:text-primary"
                    >
                      <BaseIcon :path="mdiOpenInNew" size="18" />
                      Open route in Google Maps
                    </a>
                  </div>

                  <div class="flex flex-wrap gap-3">
                    <button
                      v-if="canPaySelectedOrder"
                      type="button"
                      class="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
                      @click="openPaymentModal()"
                    >
                      <BaseIcon :path="mdiCheckCircleOutline" size="18" />
                      Pay now
                    </button>
                    <button
                      v-if="canEditDeliverySelectedOrder"
                      type="button"
                      class="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-primary/30 hover:text-primary"
                      @click="openDeliveryModal()"
                    >
                      <BaseIcon :path="mdiRefresh" size="18" />
                      Update delivery
                    </button>
                  </div>
                </article>
              </section>

              <section class="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
                <p class="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Tracking Timeline
                </p>
                <div
                  v-if="tracking.length"
                  class="mt-5 space-y-4"
                >
                  <article
                    v-for="event in tracking"
                    :key="`${event.status}-${event.updatedAt}`"
                    class="flex gap-4 rounded-3xl border border-slate-200 bg-slate-50 p-4"
                  >
                    <div class="mt-1 h-3 w-3 rounded-full bg-primary" />
                    <div class="min-w-0 flex-1">
                      <div class="flex flex-wrap items-center gap-2">
                        <span
                          class="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold"
                          :class="getOrderStatusMeta(selectedOrder, event.status).chipClass"
                        >
                          {{ getOrderStatusMeta(selectedOrder, event.status).label }}
                        </span>
                        <span class="text-xs text-slate-400">
                          {{ formatDateTime(event.updatedAt) }}
                        </span>
                      </div>
                      <p class="mt-3 text-sm leading-6 text-slate-600">
                        {{ event.note || "Status updated by the pharmacy workflow." }}
                      </p>
                      <p v-if="event.location" class="mt-2 text-xs text-slate-500">
                        Location: {{ getLocationLabel(event.location) }}
                      </p>
                    </div>
                  </article>
                </div>
                <div
                  v-else
                  class="mt-5 rounded-3xl border border-dashed border-slate-200 bg-slate-50 px-6 py-8 text-center text-sm text-slate-500"
                >
                  Tracking details are not available for this order yet.
                </div>
              </section>
            </div>
          </aside>
        </div>
      </Transition>
    </Teleport>

    <OrderPaymentModal
      v-model="paymentModalOpen"
      :order="selectedOrder"
      :pending="paymentReq.pending.value"
      @submit="submitPayment"
    />

    <OrderDeliveryModal
      v-model="deliveryModalOpen"
      :order="selectedOrder"
      :form="deliveryForm"
      :location-state="deliveryLocationState"
      :pending="deliveryReq.pending.value"
      @submit="submitDeliveryUpdate"
      @use-location="useCurrentLocationForDeliveryUpdate"
    />

    <Teleport to="body">
      <Transition name="fade-overlay">
        <div
          v-if="otcModalOpen"
          class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 px-4 py-8 backdrop-blur-sm"
        >
          <div class="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-[32px] bg-white shadow-2xl">
            <div class="sticky top-0 z-10 border-b border-slate-100 bg-white/95 px-6 py-5 backdrop-blur">
              <div class="flex items-start justify-between gap-4">
                <div>
                  <p class="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                    OTC Order
                  </p>
                  <h3 class="mt-2 text-2xl font-semibold text-slate-900">
                    Build an over-the-counter order
                  </h3>
                  <p class="mt-2 text-sm text-slate-500">
                    Choose a pharmacy, then pick only the OTC medicines that are in stock there.
                  </p>
                </div>
                <button
                  class="rounded-2xl bg-slate-100 p-3 text-slate-600 transition hover:bg-slate-900 hover:text-white"
                  @click="otcModalOpen = false"
                >
                  <BaseIcon :path="mdiCloseCircleOutline" size="18" />
                </button>
              </div>
            </div>

            <div class="space-y-6 px-6 py-6">
              <section class="rounded-[28px] border border-slate-200 bg-slate-50 p-5">
                <div class="grid gap-5 md:grid-cols-2">
                  <label class="block md:col-span-2">
                    <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                      Pharmacy
                    </span>
                    <select
                      v-model="otcForm.pharmacy"
                      class="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                    >
                      <option value="">Select a pharmacy</option>
                      <option
                        v-for="pharmacy in activePharmacies"
                        :key="pharmacy._id"
                        :value="pharmacy._id"
                      >
                        {{ pharmacy.name }}
                      </option>
                    </select>
                  </label>

                  <label class="block md:col-span-2">
                    <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                      Order note
                    </span>
                    <textarea
                      v-model="otcForm.note"
                      rows="3"
                      class="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                      placeholder="Optional note for the pharmacy"
                    />
                  </label>
                </div>
              </section>

              <section class="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
                <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p class="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                      OTC Medicines
                    </p>
                    <p class="mt-2 text-sm text-slate-500">
                      The list below comes from the selected pharmacy inventory, so unavailable items stay hidden.
                    </p>
                  </div>

                  <button
                    type="button"
                    class="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-primary/30 hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
                    :disabled="!otcForm.pharmacy || !otcMedicineOptions.length"
                    @click="addOtcItem"
                  >
                    <BaseIcon :path="mdiCartOutline" size="18" />
                    Add another item
                  </button>
                </div>

                <div
                  v-if="!otcForm.pharmacy"
                  class="mt-5 rounded-3xl border border-dashed border-slate-200 bg-slate-50 px-6 py-8 text-center text-sm text-slate-500"
                >
                  Select a pharmacy first to view its OTC inventory.
                </div>

                <div
                  v-else-if="otcInventoryReq.pending.value"
                  class="mt-5 rounded-3xl border border-slate-200 bg-slate-50 px-6 py-8 text-center text-sm text-slate-500"
                >
                  Loading OTC medicines from the selected pharmacy...
                </div>

                <div
                  v-else-if="!otcMedicineOptions.length"
                  class="mt-5 rounded-3xl border border-dashed border-slate-200 bg-slate-50 px-6 py-8 text-center text-sm text-slate-500"
                >
                  This pharmacy does not have any in-stock OTC items right now.
                </div>

                <div v-else class="mt-5 space-y-4">
                  <article
                    v-for="(item, index) in otcForm.items"
                    :key="`${index}-${item.medicine || 'otc'}`"
                    class="rounded-3xl border border-slate-200 bg-slate-50 p-4"
                  >
                    <div class="grid gap-4 md:grid-cols-[1.6fr,0.7fr,auto] md:items-start">
                      <label class="block mr-8">
                        <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                          Medicine
                        </span>
                        <select
                          v-model="item.medicine"
                          class="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                        >
                          <option value="">Select OTC medicine</option>
                          <option
                            v-for="option in getAvailableOtcOptions(index)"
                            :key="option.value"
                            :value="option.value"
                          >
                            {{ option.label }} • {{ option.quantity }} available
                          </option>
                        </select>
                        <p
                          v-if="item.medicine && getOtcOption(item.medicine)"
                          class="mt-2 text-xs text-slate-500"
                        >
                          Available now:
                          {{ getOtcOption(item.medicine)?.quantity }}
                        </p>
                      </label>

                      <label class="block">
                        <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                          Quantity
                        </span>
                        <input
                          v-model.number="item.quantity"
                          type="number"
                          min="1"
                          :max="getOtcOption(item.medicine)?.quantity || undefined"
                          class="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                          placeholder="1"
                        />
                      </label>

                      <div class="flex items-end">
                        <button
                          type="button"
                          class="w-full rounded-2xl border border-rose-200 bg-white px-4 py-3 text-sm font-semibold text-rose-600 transition hover:bg-rose-50"
                          @click="removeOtcItem(index)"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </article>
                </div>
              </section>

              <section class="rounded-[28px] border border-slate-200 bg-slate-50 p-5">
                <div class="grid gap-5 md:grid-cols-2">
                  <label class="block md:col-span-2">
                    <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                      Fulfillment
                    </span>
                    <select
                      v-model="otcForm.deliveryPreference"
                      class="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                    >
                      <option value="pickup">Pickup from pharmacy</option>
                      <option value="delivery">Home delivery</option>
                    </select>
                  </label>

                  <label class="block">
                    <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                      Contact name
                    </span>
                    <input
                      v-model="otcForm.deliveryContactName"
                      type="text"
                      class="w-full  rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                      placeholder="Receiver name"
                    />
                  </label>

                  <label class="block ml-12 mr-12">
                    <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                      Contact phone
                    </span>
                    <input
                      v-model="otcForm.deliveryContactPhone"
                      type="text"
                      class="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                      placeholder="+2519..."
                    />
                  </label>

                  <template v-if="otcForm.deliveryPreference === 'delivery'">
                    <label class="block md:col-span-2">
                      <div class="mb-2 flex items-center justify-between gap-3">
                        <span class="block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                          Delivery address
                        </span>
                        <button
                          type="button"
                          class="inline-flex items-center gap-2 rounded-xl bg-primary/10 px-3 py-2 text-xs font-semibold text-primary transition hover:bg-primary/20"
                          :disabled="otcLocationState.isLoading"
                          @click="useCurrentLocationForOtcOrder"
                        >
                          <BaseIcon :path="mdiCrosshairsGps" size="16" />
                          {{ otcLocationState.isLoading ? "Getting location..." : "Use my current location" }}
                        </button>
                      </div>
                      <input
                        v-model="otcForm.deliveryAddress"
                        type="text"
                        class="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                        placeholder="Delivery address"
                      />
                    </label>

                    <div v-if="otcLocationState.error" class="md:col-span-2">
                      <p class="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
                        {{ otcLocationState.error }}
                      </p>
                    </div>

                    <label class="block">
                      <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                        Latitude
                      </span>
                      <input
                        v-model="otcForm.deliveryLatitude"
                        type="number"
                        step="any"
                        class="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                        placeholder="7.0621"
                      />
                    </label>

                    <label class="block">
                      <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                        Longitude
                      </span>
                      <input
                        v-model="otcForm.deliveryLongitude"
                        type="number"
                        step="any"
                        class="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                        placeholder="38.4763"
                      />
                    </label>
                  </template>

                  <label class="block md:col-span-2">
                    <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                      Delivery note
                    </span>
                    <textarea
                      v-model="otcForm.deliveryNote"
                      rows="3"
                      class="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                      placeholder="Optional note for pickup or delivery"
                    />
                  </label>
                </div>
              </section>
            </div>

            <div class="flex flex-col gap-3 border-t border-slate-100 px-6 py-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                class="rounded-2xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                @click="otcModalOpen = false"
              >
                Cancel
              </button>
              <button
                type="button"
                class="rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
                :disabled="otcOrderReq.pending.value"
                @click="submitOtcOrder"
              >
                {{ otcOrderReq.pending.value ? "Creating..." : "Create OTC order" }}
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.fade-overlay-enter-active,
.fade-overlay-leave-active {
  transition: opacity 0.2s ease;
}

.fade-overlay-enter-from,
.fade-overlay-leave-to {
  opacity: 0;
}
</style>
