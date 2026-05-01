<script setup>
import { computed, onMounted, reactive, ref, watch } from "vue";
import {
  mdiCashCheck,
  mdiCartOutline,
  mdiCheckCircleOutline,
  mdiCloseCircleOutline,
  mdiClockOutline,
  mdiFileDocumentOutline,
  mdiMapMarkerOutline,
  mdiPackageVariantClosed,
  mdiProgressClock,
  mdiStorefrontOutline,
  mdiTruckDeliveryOutline,
} from "@mdi/js";
import { useAuth } from "@/stores/auth";
import BaseIcon from "@/components/base/BaseIcon.vue";
import Table from "@/components/Table.vue";
import { useApiRequest } from "@/composables/useApiRequest";
import { getAllPharmacy } from "@/features/pharmacy/api/pharmacyApi";
import {
  buildPaginationMeta,
  extractRows,
  filterManagedPharmacies,
  formatDateTime,
  formatMoney,
  getAuthUser,
  getLocationLabel,
  getOrderStatusMetaForRecord,
  getOrderTransitionLabel,
  getPrimaryManagedPharmacy,
  getStatusMeta,
  getUserDisplayName,
  isAdminUser,
  shortId,
  sumNumbers,
} from "@/features/workflow/utils/workflowUi";
import { toasted } from "@/utils/utils";
import {
  getOrders,
  payOrderById,
  updateOrderStatusById,
} from "../api/orderApi";
import { useOrdersStore } from "../store/orderStore";

const orderStore = useOrdersStore();
const authStore = useAuth();

const listReq = useApiRequest();
const supportReq = useApiRequest();
const actionReq = useApiRequest();

const pharmacies = ref([]);

const filters = reactive({
  status: "",
  pharmacy: "",
  search: "",
});

const pagination = reactive({
  page: 1,
  totalPages: 1,
  totalElements: 0,
  size: 10,
});

const drawerOpen = ref(false);
const payModalOpen = ref(false);
const statusModalOpen = ref(false);
const selectedId = ref("");

const payForm = reactive({
  paymentMethod: "cash",
  paymentReference: "",
});

const statusForm = reactive({
  status: "",
  note: "",
  trackingAddress: "",
  trackingLatitude: "",
  trackingLongitude: "",
});

const statusOptions = [
  { value: "", label: "All statuses" },
  { value: "pending_payment", label: "Pending payment" },
  { value: "paid", label: "Paid" },
  { value: "processing", label: "Processing" },
  { value: "ready_for_pickup", label: "Ready for collection" },
  { value: "out_for_delivery", label: "Out for delivery" },
  { value: "delivered", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

const paymentMethods = [
  { value: "cash", label: "Cash" },
  { value: "card", label: "Card" },
  { value: "mobile_money", label: "Mobile money" },
  { value: "bank_transfer", label: "Bank transfer" },
];

const selectedOrder = computed(
  () =>
    orderStore.orders.find((item) => orderStore.getOrderId(item) === selectedId.value) ||
    null
);
const currentUser = computed(() => getAuthUser(authStore));
const isAdmin = computed(() => isAdminUser(currentUser.value));
const visiblePharmacies = computed(() =>
  isAdmin.value
    ? pharmacies.value
    : filterManagedPharmacies(pharmacies.value, currentUser.value)
);

const paginationMeta = computed(() => buildPaginationMeta(pagination));

const summaryCards = computed(() => {
  const rows = orderStore.orders;
  const inFulfillment = rows.filter((item) =>
    ["paid", "processing", "ready_for_pickup", "out_for_delivery"].includes(
      item.status
    )
  ).length;

  return [
    {
      title: "Orders in scope",
      value: pagination.totalElements,
      note: "Orders returned by the current backend filter.",
      icon: mdiCartOutline,
      accent: "from-sky-500/15 via-sky-500/5 to-transparent text-sky-700",
    },
    {
      title: "Awaiting payment",
      value: rows.filter((item) => item.status === "pending_payment").length,
      note: "These can be paid before fulfillment starts.",
      icon: mdiClockOutline,
      accent:
        "from-amber-500/15 via-amber-500/5 to-transparent text-amber-700",
    },
    {
      title: "In fulfillment",
      value: inFulfillment,
      note: "Paid orders actively moving through preparation or delivery.",
      icon: mdiTruckDeliveryOutline,
      accent:
        "from-violet-500/15 via-violet-500/5 to-transparent text-violet-700",
    },
    {
      title: "Current page value",
      value: formatMoney(sumNumbers(rows, (item) => item.totalAmount)),
      note: "Total amount across the orders visible on this page.",
      icon: mdiCashCheck,
      accent:
        "from-emerald-500/15 via-emerald-500/5 to-transparent text-emerald-700",
    },
  ];
});

const allowedActions = computed(() => getAllowedNextStatuses(selectedOrder.value));

function getAllowedNextStatuses(order) {
  if (!order) return [];

  switch (order.status) {
    case "pending_payment":
      return ["cancelled"];
    case "paid":
      return ["processing", "cancelled"];
    case "processing":
      return order.deliveryPreference === "delivery"
        ? ["out_for_delivery", "cancelled"]
        : ["ready_for_pickup", "cancelled"];
    case "ready_for_pickup":
    case "out_for_delivery":
      return ["delivered", "cancelled"];
    default:
      return [];
  }
}

function canPayOrder(order) {
  return (
    order?.status === "pending_payment" && order?.paymentStatus === "unpaid"
  );
}

function getOrderStatusMeta(order, status = order?.status) {
  return getOrderStatusMetaForRecord(order, status);
}

function getActionLabel(status, order = selectedOrder.value) {
  return getOrderTransitionLabel(status, order);
}

function ensureSelectedOrderStillVisible() {
  if (!selectedId.value) return;
  if (selectedOrder.value) return;

  drawerOpen.value = false;
  payModalOpen.value = false;
  statusModalOpen.value = false;
  selectedId.value = "";
}

function fetchOrdersPage(page = 1) {
  listReq.send(
    () =>
      getOrders({
        page,
        limit: pagination.size,
        status: filters.status || undefined,
        pharmacy: filters.pharmacy || undefined,
        search: filters.search || undefined,
      }),
    (res) => {
      if (!res.success) {
        toasted(false, "", res.error);
        return;
      }

      orderStore.set(res.data?.data || []);
      pagination.page = res.data?.pagination?.currentPage || page;
      pagination.totalPages = res.data?.pagination?.totalPages || 1;
      pagination.totalElements = res.data?.pagination?.totalItems || 0;
      ensureSelectedOrderStillVisible();
    }
  );
}

function loadSupportData() {
  supportReq.send(() => Promise.all([getAllPharmacy()]), ([pharmacyRes]) => {
    pharmacies.value = pharmacyRes?.success ? extractRows(pharmacyRes.data) : [];

    if (!isAdmin.value) {
      const primaryPharmacy = getPrimaryManagedPharmacy(
        pharmacies.value,
        currentUser.value
      );
      filters.pharmacy = primaryPharmacy?._id || "";
    }

    fetchOrdersPage(1);
  });
}

function selectOrder(row) {
  selectedId.value = orderStore.getOrderId(row);
  drawerOpen.value = true;
}

function openPayModal(row = selectedOrder.value) {
  if (!row) return;
  selectedId.value = orderStore.getOrderId(row);
  payForm.paymentMethod = "cash";
  payForm.paymentReference = "";
  payModalOpen.value = true;
}

function openStatusModal(status, row = selectedOrder.value) {
  if (!row) return;
  selectedId.value = orderStore.getOrderId(row);
  statusForm.status = status;
  statusForm.note = "";
  statusForm.trackingAddress = "";
  statusForm.trackingLatitude = "";
  statusForm.trackingLongitude = "";

  if (status === "out_for_delivery") {
    statusForm.trackingAddress = row?.pharmacy?.location?.address || "";
    statusForm.trackingLatitude =
      row?.pharmacy?.location?.latitude != null
        ? String(row.pharmacy.location.latitude)
        : "";
    statusForm.trackingLongitude =
      row?.pharmacy?.location?.longitude != null
        ? String(row.pharmacy.location.longitude)
        : "";
  } else if (status === "delivered" && row?.deliveryPreference === "delivery") {
    statusForm.trackingAddress = row?.deliveryLocation?.address || "";
    statusForm.trackingLatitude =
      row?.deliveryLocation?.latitude != null
        ? String(row.deliveryLocation.latitude)
        : "";
    statusForm.trackingLongitude =
      row?.deliveryLocation?.longitude != null
        ? String(row.deliveryLocation.longitude)
        : "";
  }
  statusModalOpen.value = true;
}

function submitPayment() {
  if (!selectedId.value) return;

  actionReq.send(
    () =>
      payOrderById(selectedId.value, {
        paymentMethod: payForm.paymentMethod,
        paymentReference: payForm.paymentReference || undefined,
      }),
    (res) => {
      if (!res.success) {
        toasted(false, "", res.error);
        return;
      }

      payModalOpen.value = false;
      toasted(true, "Order payment completed successfully");
      fetchOrdersPage(pagination.page);
    }
  );
}

function submitStatusChange() {
  if (!selectedId.value || !statusForm.status) return;

  actionReq.send(
    () =>
      updateOrderStatusById(selectedId.value, {
        status: statusForm.status,
        note: statusForm.note || undefined,
        trackingAddress: statusForm.trackingAddress || undefined,
        trackingLatitude: statusForm.trackingLatitude || undefined,
        trackingLongitude: statusForm.trackingLongitude || undefined,
      }),
    (res) => {
      if (!res.success) {
        toasted(false, "", res.error);
        return;
      }

      statusModalOpen.value = false;
      toasted(true, "Order status updated successfully");
      fetchOrdersPage(pagination.page);
    }
  );
}

function nextPage() {
  if (pagination.page >= pagination.totalPages) return;
  fetchOrdersPage(pagination.page + 1);
}

function previousPage() {
  if (pagination.page <= 1) return;
  fetchOrdersPage(pagination.page - 1);
}

function goToPage(page) {
  fetchOrdersPage(page);
}

function setPerPage(size) {
  pagination.size = Number(size) || 10;
  fetchOrdersPage(1);
}

watch(
  () => [filters.status, filters.pharmacy, filters.search],
  () => {
    fetchOrdersPage(1);
  }
);

onMounted(() => {
  loadSupportData();
});
</script>

<template>
  <div class="space-y-6 p-4 sm:p-7">
    <section
      class="overflow-hidden rounded-[28px] border border-white/70 bg-gradient-to-br from-white via-slate-50 to-sky-50 px-6 py-7 shadow-sm"
    >
      <div class="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div class="max-w-3xl">
          <div
            class="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-100 text-sky-700"
          >
            <BaseIcon :path="mdiCartOutline" size="26" />
          </div>
          <h1 class="text-3xl font-semibold tracking-tight text-slate-900">Order Operations</h1>
          <p class="mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">
            Track payment, preparation, pickup, and delivery from one workspace
            built around the backend order lifecycle.
          </p>
        </div>

        <div class="grid gap-3 rounded-3xl border border-slate-200 bg-white p-4 text-sm text-slate-600 shadow-sm sm:grid-cols-3">
          <div>
            <p class="text-xs uppercase tracking-[0.18em] text-slate-400">Visible orders</p>
            <p class="mt-1 text-xl font-semibold text-slate-900">{{ pagination.totalElements }}</p>
          </div>
          <div>
            <p class="text-xs uppercase tracking-[0.18em] text-slate-400">Current page</p>
            <p class="mt-1 text-xl font-semibold text-slate-900">{{ pagination.page }}</p>
          </div>
          <div>
            <p class="text-xs uppercase tracking-[0.18em] text-slate-400">Page size</p>
            <p class="mt-1 text-xl font-semibold text-slate-900">{{ pagination.size }}</p>
          </div>
        </div>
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

          <div class="grid gap-3 md:grid-cols-3">
            <label class="block">
              <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                Customer search
              </span>
              <input
                v-model="filters.search"
                type="text"
                class="w-full min-w-[210px] rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
                placeholder="Search customer name or email"
              />
            </label>

            <label class="block mr-12 ml-12">
              <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                Status
              </span>
              <select
                v-model="filters.status"
                class="w-full min-w-[210px] rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
              >
                <option
                  v-for="option in statusOptions"
                  :key="option.value || 'all-statuses'"
                  :value="option.value"
                >
                  {{ option.label }}
                </option>
              </select>
            </label>

            <label v-if="isAdmin" class="block">
              <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                Pharmacy
              </span>
              <select
                v-model="filters.pharmacy"
                class="w-full min-w-[210px] rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
              >
                <option value="">All pharmacies</option>
                <option
                  v-for="pharmacy in visiblePharmacies"
                  :key="pharmacy._id"
                  :value="pharmacy._id"
                >
                  {{ pharmacy.name }}
                </option>
              </select>
            </label>
          </div>
        </div>
      </div>

      <div class="p-4 sm:p-6">
        <Table
          :rows="orderStore.orders"
          :pending="listReq.pending.value || supportReq.pending.value"
          :pagination="paginationMeta"
          :headers="{
            head: [ 'Customer', 'Pharmacy', 'Items', 'Total', 'Status', 'Delivery', 'Created', 'Actions'],
            row: ['customer', 'pharmacy', 'items', 'totalAmount', 'status', 'deliveryPreference', 'createdAt'],
          }"
          :cells="{
            customer: (_, row) => getUserDisplayName(row?.customer),
            pharmacy: (_, row) => row?.pharmacy?.name || '-',
            items: (_, row) => row?.items?.length || 0,
            totalAmount: (value) => formatMoney(value),
            status: (_, row) => getOrderStatusMeta(row).label,
            deliveryPreference: (value) => getStatusMeta('delivery', value).label,
            createdAt: (value) => formatDateTime(value),
          }"
          @row="selectOrder"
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
                @click.stop="selectOrder(row)"
              >
                <BaseIcon :path="mdiFileDocumentOutline" size="18" />
              </button>

              <button
                v-if="canPayOrder(row)"
                class="inline-flex items-center justify-center rounded-xl bg-emerald-50 p-2 text-emerald-700 transition hover:bg-emerald-600 hover:text-white"
                title="Mark paid"
                @click.stop="openPayModal(row)"
              >
                <BaseIcon :path="mdiCashCheck" size="18" />
              </button>

              <button
                v-else-if="getAllowedNextStatuses(row).length"
                class="inline-flex items-center justify-center rounded-xl bg-sky-50 p-2 text-sky-700 transition hover:bg-sky-600 hover:text-white"
                title="Update status"
                @click.stop="openStatusModal(getAllowedNextStatuses(row)[0], row)"
              >
                <BaseIcon :path="mdiProgressClock" size="18" />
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
          <div class="absolute inset-0 bg-slate-950/45 backdrop-blur-sm" @click="drawerOpen = false" />

          <aside class="relative max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-[30px] bg-slate-50 shadow-2xl">
            <div class="sticky top-0 z-10 border-b border-slate-200 bg-white/95 px-6 py-5 backdrop-blur">
              <div class="flex items-start justify-between gap-4">
                <div>
                  <div class="flex items-center gap-3">
                    <div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-100 text-sky-700">
                      <BaseIcon :path="mdiPackageVariantClosed" size="24" />
                    </div>
                    <div>
                      <p class="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                        Order Workspace
                      </p>
                      <h3 class="text-2xl font-semibold text-slate-900">
                        Order {{ shortId(selectedOrder._id) }}
                      </h3>
                    </div>
                  </div>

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
                  @click="drawerOpen = false"
                >
                  <BaseIcon :path="mdiCloseCircleOutline" size="18" />
                </button>
              </div>
            </div>

            <div class="space-y-6 p-6">
              <section class="grid gap-4 rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-2">
                <div>
                  <p class="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Customer</p>
                  <p class="mt-2 text-lg font-semibold text-slate-900">
                    {{ getUserDisplayName(selectedOrder.customer) }}
                  </p>
                  <p class="mt-1 text-sm text-slate-500">
                    {{ selectedOrder.customer?.email || "No email provided" }}
                  </p>
                </div>
                <div>
                  <p class="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Pharmacy</p>
                  <p class="mt-2 text-lg font-semibold text-slate-900">
                    {{ selectedOrder.pharmacy?.name || "Unknown pharmacy" }}
                  </p>
                  <p class="mt-1 text-sm text-slate-500">
                    {{ getLocationLabel(selectedOrder.pharmacy?.location) }}
                  </p>
                </div>
                <div>
                  <p class="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Total amount</p>
                  <p class="mt-2 text-lg font-semibold text-slate-900">
                    {{ formatMoney(selectedOrder.totalAmount) }}
                  </p>
                </div>
                <div>
                  <p class="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Created</p>
                  <p class="mt-2 text-lg font-semibold text-slate-900">
                    {{ formatDateTime(selectedOrder.createdAt) }}
                  </p>
                </div>
              </section>

              <section class="grid gap-4 sm:grid-cols-2">
                <article class="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
                  <div class="flex items-center gap-3">
                    <div class="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
                      <BaseIcon :path="mdiTruckDeliveryOutline" size="20" />
                    </div>
                    <div>
                      <h4 class="text-lg font-semibold text-slate-900">Delivery</h4>
                      <p class="text-sm text-slate-500">
                        {{ getStatusMeta("delivery", selectedOrder.deliveryPreference).label }}
                      </p>
                    </div>
                  </div>
                  <p class="mt-4 text-sm leading-6 text-slate-600">
                    {{ getLocationLabel(selectedOrder.deliveryLocation) }}
                  </p>
                  <p class="mt-2 text-sm text-slate-500">
                    {{ selectedOrder.deliveryContactName || "No contact name" }}
                    <span v-if="selectedOrder.deliveryContactPhone">
                      · {{ selectedOrder.deliveryContactPhone }}
                    </span>
                  </p>
                  <p v-if="selectedOrder.deliveryNote" class="mt-2 text-sm text-slate-500">
                    {{ selectedOrder.deliveryNote }}
                  </p>
                </article>

                <article class="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
                  <div class="flex items-center gap-3">
                    <div class="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
                      <BaseIcon :path="mdiFileDocumentOutline" size="20" />
                    </div>
                    <div>
                      <h4 class="text-lg font-semibold text-slate-900">Prescription Link</h4>
                      <p class="text-sm text-slate-500">
                        {{ selectedOrder.requiresPrescription ? "Prescription-backed order" : "OTC-only order" }}
                      </p>
                    </div>
                  </div>
                  <p class="mt-4 text-sm leading-6 text-slate-600">
                    {{
                      selectedOrder.prescription
                        ? `Prescription ${shortId(selectedOrder.prescription?._id)} from ${selectedOrder.prescription?.pharmacy?.name || "assigned pharmacy"}`
                        : "This order does not require a verified prescription."
                    }}
                  </p>
                </article>
              </section>

              <section class="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
                <div class="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <h4 class="text-lg font-semibold text-slate-900">Order Items</h4>
                    <p class="mt-1 text-sm text-slate-500">
                      Item quantities and pricing captured in the order.
                    </p>
                  </div>
                  <p class="text-sm font-medium text-slate-500">
                    {{ selectedOrder.items?.length || 0 }} items
                  </p>
                </div>

                <div class="space-y-3">
                  <article
                    v-for="item in selectedOrder.items"
                    :key="item._id"
                    class="rounded-3xl border border-slate-200 bg-slate-50 p-4"
                  >
                    <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p class="text-lg font-semibold text-slate-900">
                          {{ item.medicine?.name || "Medicine" }}
                        </p>
                        <p class="mt-1 text-sm text-slate-500">
                          {{ item.medicine?.generic_name || item.medicine?.strength || "No extra medicine details" }}
                        </p>
                      </div>

                      <div class="flex flex-wrap gap-2">
                        <span
                          class="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600"
                        >
                          Qty {{ item.quantity }}
                        </span>
                        <span
                          class="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600"
                        >
                          {{ formatMoney(item.unitPrice) }}
                        </span>
                        <span
                          class="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold"
                          :class="item.otc ? 'border border-emerald-200 bg-emerald-50 text-emerald-700' : 'border border-violet-200 bg-violet-50 text-violet-700'"
                        >
                          {{ item.otc ? "OTC" : "Prescription" }}
                        </span>
                      </div>
                    </div>

                    <p class="mt-3 text-sm font-medium text-slate-700">
                      Line total: {{ formatMoney(item.lineTotal) }}
                    </p>
                  </article>
                </div>
              </section>

              <section class="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
                <div class="mb-4 flex items-center gap-3">
                  <div class="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
                    <BaseIcon :path="mdiProgressClock" size="20" />
                  </div>
                  <div>
                    <h4 class="text-lg font-semibold text-slate-900">Tracking Timeline</h4>
                    <p class="text-sm text-slate-500">
                      Every backend status update and note on this order.
                    </p>
                  </div>
                </div>

                <div class="space-y-3">
                  <article
                    v-for="(event, index) in selectedOrder.tracking || []"
                    :key="`${event.status}-${index}`"
                    class="rounded-3xl border border-slate-200 bg-slate-50 p-4"
                  >
                    <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div class="flex items-center gap-2">
                        <span
                          class="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold"
                          :class="getOrderStatusMeta(selectedOrder, event.status).chipClass"
                        >
                          {{ getOrderStatusMeta(selectedOrder, event.status).label }}
                        </span>
                        <span class="text-sm text-slate-500">
                          {{ getUserDisplayName(event.updatedBy) }}
                        </span>
                      </div>
                      <span class="text-sm text-slate-500">
                        {{ formatDateTime(event.updatedAt) }}
                      </span>
                    </div>
                    <p v-if="event.note" class="mt-3 text-sm leading-6 text-slate-600">
                      {{ event.note }}
                    </p>
                    <p v-if="event.location" class="mt-2 text-xs text-slate-500">
                      Location: {{ getLocationLabel(event.location) }}
                    </p>
                  </article>
                </div>
              </section>

              <section class="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
                <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h4 class="text-lg font-semibold text-slate-900">Actions</h4>
                    <p class="mt-1 text-sm text-slate-500">
                      Mark payment or advance the order through its allowed next states.
                    </p>
                  </div>

                  <div class="flex flex-wrap gap-3">
                    <button
                      v-if="canPayOrder(selectedOrder)"
                      class="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700"
                      @click="openPayModal()"
                    >
                      <BaseIcon :path="mdiCashCheck" size="18" />
                      Mark paid
                    </button>

                    <button
                      v-for="status in allowedActions"
                      :key="status"
                      class="inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold text-white transition"
                      :class="status === 'cancelled' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-sky-600 hover:bg-sky-700'"
                      @click="openStatusModal(status)"
                    >
                      <BaseIcon :path="status === 'cancelled' ? mdiCloseCircleOutline : mdiCheckCircleOutline" size="18" />
                      {{ getActionLabel(status) }}
                    </button>
                  </div>
                </div>
              </section>
            </div>
          </aside>
        </div>
      </Transition>
    </Teleport>

    <Teleport to="body">
      <Transition name="fade-overlay">
        <div
          v-if="payModalOpen && selectedOrder"
          class="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div class="absolute inset-0 bg-slate-950/55 backdrop-blur-sm" @click="payModalOpen = false" />

          <div class="relative z-10 w-full max-w-xl overflow-hidden rounded-[30px] bg-white shadow-2xl">
            <div class="border-b border-slate-100 px-6 py-5">
              <h3 class="text-2xl font-semibold text-slate-900">Complete Payment</h3>
              <p class="mt-2 text-sm text-slate-500">
                Confirm the payment method used for order {{ shortId(selectedOrder._id) }}.
              </p>
            </div>

            <div class="space-y-5 px-6 py-6">
              <label class="block">
                <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Payment method
                </span>
                <select
                  v-model="payForm.paymentMethod"
                  class="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                >
                  <option
                    v-for="method in paymentMethods"
                    :key="method.value"
                    :value="method.value"
                  >
                    {{ method.label }}
                  </option>
                </select>
              </label>

              <label class="block">
                <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Payment reference
                </span>
                <input
                  v-model="payForm.paymentReference"
                  type="text"
                  placeholder="Optional receipt number or transaction ID"
                  class="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                />
              </label>
            </div>

            <div class="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50 px-6 py-5 sm:flex-row sm:justify-end">
              <button
                class="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                @click="payModalOpen = false"
              >
                Cancel
              </button>
              <button
                class="rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                :disabled="actionReq.pending.value"
                @click="submitPayment"
              >
                {{ actionReq.pending.value ? "Saving..." : "Confirm payment" }}
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <Teleport to="body">
      <Transition name="fade-overlay">
        <div
          v-if="statusModalOpen && selectedOrder"
          class="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div class="absolute inset-0 bg-slate-950/55 backdrop-blur-sm" @click="statusModalOpen = false" />

          <div class="relative z-10 w-full max-w-xl overflow-hidden rounded-[30px] bg-white shadow-2xl">
            <div class="border-b border-slate-100 px-6 py-5">
              <h3 class="text-2xl font-semibold text-slate-900">
                Update Order Status
              </h3>
              <p class="mt-2 text-sm text-slate-500">
                Move order {{ shortId(selectedOrder._id) }} to
                {{ getActionLabel(statusForm.status, selectedOrder).toLowerCase() }}.
              </p>
            </div>

            <div class="space-y-5 px-6 py-6">
              <div class="rounded-3xl border border-slate-200 bg-slate-50 px-4 py-4 text-sm text-slate-600">
                Current status:
                <span
                  class="ml-2 inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold"
                  :class="getOrderStatusMeta(selectedOrder).chipClass"
                >
                  {{ getOrderStatusMeta(selectedOrder).label }}
                </span>
              </div>

              <label class="block">
                <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Status note
                </span>
                <textarea
                  v-model="statusForm.note"
                  rows="4"
                  placeholder="Optional note for this status change"
                  class="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-500/10"
                />
              </label>
<div>
  <template v-if="false">
    <label class="block">
      <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
        Tracking address
      </span>
      <input
        v-model="statusForm.trackingAddress"
        type="text"
        placeholder="Optional current delivery location"
        class="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-500/10"
      />
    </label>

    <div class="grid gap-4 sm:grid-cols-2">
      <label class="block">
        <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
          Tracking latitude
        </span>
        <input
          v-model="statusForm.trackingLatitude"
          type="number"
          step="any"
          class="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-500/10"
          placeholder="Optional latitude"
        />
      </label>

      <label class="block">
        <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
          Tracking longitude
        </span>
        <input
          v-model="statusForm.trackingLongitude"
          type="number"
          step="any"
          class="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-500/10"
          placeholder="Optional longitude"
        />
      </label>
    </div>
  </template>
</div>
            </div>

            <div class="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50 px-6 py-5 sm:flex-row sm:justify-end">
              <button
                class="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                @click="statusModalOpen = false"
              >
                Cancel
              </button>
              <button
                class="rounded-2xl px-5 py-3 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-60"
                :class="statusForm.status === 'cancelled' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-sky-600 hover:bg-sky-700'"
                :disabled="actionReq.pending.value"
                @click="submitStatusChange"
              >
                {{ actionReq.pending.value ? "Saving..." : getActionLabel(statusForm.status, selectedOrder) }}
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
  transition: opacity 0.25s ease;
}

.fade-overlay-enter-from,
.fade-overlay-leave-to {
  opacity: 0;
}
</style>
