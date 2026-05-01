<script setup>
import { computed, onMounted, reactive, ref, watch } from "vue";
import {
  mdiMapMarkerOutline,
  mdiCheckCircleOutline,
  mdiCloseCircleOutline,
  mdiFileDocumentOutline,
  mdiOpenInNew,
  mdiPackageVariantClosed,
  mdiPlus,
  mdiProgressClock,
  mdiStorefrontOutline,
  mdiTrashCanOutline,
  mdiTruckDeliveryOutline,
} from "@mdi/js";
import { useAuth } from "@/stores/auth";
import BaseIcon from "@/components/base/BaseIcon.vue";
import Table from "@/components/Table.vue";
import { useApiRequest } from "@/composables/useApiRequest";
import { getAllDrugStores } from "@/features/drugStore/api/drugStoreApi";
import { getInventory } from "@/features/inventory/api/inventoryApi";
import { getAllMedicines } from "@/features/medicine/api/medicineApi";
import { getAllPharmacy } from "@/features/pharmacy/api/pharmacyApi";
import {
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsEmbedUrl,
  buildPaginationMeta,
  extractRows,
  filterManagedDrugStores,
  filterManagedPharmacies,
  formatDate,
  formatDateTime,
  formatMoney,
  getAuthUser,
  getLatestTrackingLocation,
  getLocationLabel,
  getPrimaryManagedDrugStore,
  getPrimaryManagedPharmacy,
  getStatusMeta,
  getUserDisplayName,
  isAdminUser,
  isDrugStoreUser,
  isPharmacyUser,
  shortId,
} from "@/features/workflow/utils/workflowUi";
import { toasted } from "@/utils/utils";
import {
  cancelDrugRequestById,
  createDrugRequest,
  deliverDrugRequestById,
  dispatchDrugRequestById,
  getDrugRequests,
  receiveDrugRequestById,
  rejectDrugRequestById,
} from "../api/drugRequestApi";
import { useDrugRequestStore } from "../store/drugRequestStore";

const requestStore = useDrugRequestStore();
const authStore = useAuth();

const listReq = useApiRequest();
const supportReq = useApiRequest();
const inventoryReq = useApiRequest();
const actionReq = useApiRequest();

const pharmacies = ref([]);
const drugStores = ref([]);
const medicines = ref([]);
const requestableInventoryRows = ref([]);

const filters = reactive({
  status: "",
  pharmacy: "",
  drugStore: "",
});

const pagination = reactive({
  page: 1,
  totalPages: 1,
  totalElements: 0,
  size: 10,
});

const drawerOpen = ref(false);
const createModalOpen = ref(false);
const actionModalOpen = ref(false);
const selectedId = ref("");

const createForm = reactive({
  pharmacy: "",
  drugStore: "",
  requestNote: "",
  items: [{ medicine: "", requestedQuantity: 1 }],
});

const actionForm = reactive({
  type: "",
  note: "",
  items: [],
  trackingAddress: "",
  trackingLatitude: "",
  trackingLongitude: "",
});

const statusOptions = [
  { value: "", label: "All statuses" },
  { value: "pending", label: "Pending" },
  { value: "rejected", label: "Rejected" },
  { value: "dispatched", label: "Dispatched" },
  { value: "delivered", label: "Delivered" },
  { value: "received", label: "Received" },
  { value: "cancelled", label: "Cancelled" },
];

const selectedRequest = computed(
  () =>
    requestStore.requests.find(
      (item) => requestStore.getRequestId(item) === selectedId.value
    ) || null
);
const currentUser = computed(() => getAuthUser(authStore));
const currentUserId = computed(
  () => currentUser.value?._id || currentUser.value?.userUuid || currentUser.value?.id || ""
);
const isAdmin = computed(() => isAdminUser(currentUser.value));
const isPharmacyRequester = computed(
  () => !isAdmin.value && isPharmacyUser(currentUser.value)
);
const isDrugStoreStaff = computed(
  () => !isAdmin.value && isDrugStoreUser(currentUser.value)
);
const visiblePharmacies = computed(() =>
  isAdmin.value
    ? pharmacies.value
    : filterManagedPharmacies(pharmacies.value, currentUser.value)
);
const visibleDrugStores = computed(() => {
  if (isAdmin.value) return drugStores.value;
  if (isDrugStoreStaff.value) {
    return filterManagedDrugStores(drugStores.value, currentUser.value);
  }

  return drugStores.value.filter((store) => store?.status === "active");
});

const medicineMap = computed(
  () => new Map(medicines.value.map((medicine) => [String(medicine._id), medicine]))
);

const createMedicineOptions = computed(() =>
  requestableInventoryRows.value
    .filter((item) => Number(item.quantity || 0) > 0)
    .map((item) => ({
      value: item?.medicine?._id || item?.medicine,
      label: `${item?.medicine?.name || "Medicine"}${
        item?.medicine?.generic_name ? ` (${item.medicine.generic_name})` : ""
      }`,
      quantity: Number(item?.quantity || 0),
    }))
);

const paginationMeta = computed(() => buildPaginationMeta(pagination));
const latestRequestTrackingLocation = computed(() =>
  getLatestTrackingLocation(selectedRequest.value?.tracking || [])
);
const requestMapFocusLocation = computed(() =>
  latestRequestTrackingLocation.value ||
  (selectedRequest.value?.status === "delivered" ||
  selectedRequest.value?.status === "received"
    ? selectedRequest.value?.pharmacy?.location
    : selectedRequest.value?.drugStore?.location) ||
  selectedRequest.value?.pharmacy?.location ||
  selectedRequest.value?.drugStore?.location ||
  null
);
const requestMapEmbedUrl = computed(() =>
  buildGoogleMapsEmbedUrl(requestMapFocusLocation.value)
);
const requestDirectionsUrl = computed(() =>
  buildGoogleMapsDirectionsUrl({
    origin: selectedRequest.value?.drugStore?.location,
    destination: selectedRequest.value?.pharmacy?.location,
    waypoint: latestRequestTrackingLocation.value,
  })
);
const canCreateRequest = computed(() => isAdmin.value || isPharmacyRequester.value);

const summaryCards = computed(() => {
  const rows = requestStore.requests;
  const lineItems = rows.reduce((total, row) => total + getRequestItems(row).length, 0);
  const inTransit = rows.filter((row) =>
    ["dispatched", "delivered"].includes(row.status)
  ).length;

  return [
    {
      title: "Requests in scope",
      value: pagination.totalElements,
      note: "Requests returned by the current server filter.",
      icon: mdiPackageVariantClosed,
      accent: "from-sky-500/15 via-sky-500/5 to-transparent text-sky-700",
    },
    {
      title: "Pending",
      value: rows.filter((row) => row.status === "pending").length,
      note: "Requests still waiting for a drug store decision.",
      icon: mdiProgressClock,
      accent:
        "from-amber-500/15 via-amber-500/5 to-transparent text-amber-700",
    },
    {
      title: "In transit",
      value: inTransit,
      note: "Dispatched requests that have not been fully received yet.",
      icon: mdiTruckDeliveryOutline,
      accent:
        "from-violet-500/15 via-violet-500/5 to-transparent text-violet-700",
    },
    {
      title: "Medicine lines",
      value: lineItems,
      note: "Requested medicine lines on the current page.",
      icon: mdiCheckCircleOutline,
      accent:
        "from-emerald-500/15 via-emerald-500/5 to-transparent text-emerald-700",
    },
  ];
});

function getRequestItems(record) {
  if (Array.isArray(record?.items) && record.items.length) {
    return record.items;
  }

  if (record?.medicine) {
    return [
      {
        _id: `${record._id || record.medicine}-legacy`,
        medicine: record.medicine,
        requestedQuantity: record.requestedQuantity,
        dispatchedQuantity: record.dispatchedQuantity,
        receivedQuantity: record.receivedQuantity,
        availableQuantityAtRequest: record.availableQuantityAtRequest,
        unit_cost: record.unit_cost,
        expiryDate: record.expiryDate,
      },
    ];
  }

  return [];
}

function getMedicineId(medicine) {
  return medicine?._id || medicine || "";
}

function getMedicineName(medicine) {
  if (!medicine) return "-";
  if (typeof medicine === "object") {
    return medicine.name || medicine.generic_name || "-";
  }
  return medicineMap.value.get(String(medicine))?.name || shortId(medicine);
}

function ensureSelectedRequestStillVisible() {
  if (!selectedId.value) return;
  if (selectedRequest.value) return;

  drawerOpen.value = false;
  actionModalOpen.value = false;
  selectedId.value = "";
}

function fetchRequests(page = 1) {
  listReq.send(
    () =>
      getDrugRequests({
        page,
        limit: pagination.size,
        status: filters.status || undefined,
        pharmacy: filters.pharmacy || undefined,
        drugStore: filters.drugStore || undefined,
      }),
    (res) => {
      if (!res.success) {
        toasted(false, "", res.error);
        return;
      }

      requestStore.set(res.data?.data || []);
      pagination.page = res.data?.pagination?.currentPage || page;
      pagination.totalPages = res.data?.pagination?.totalPages || 1;
      pagination.totalElements = res.data?.pagination?.totalItems || 0;
      ensureSelectedRequestStillVisible();
    }
  );
}

function loadSupportData() {
  supportReq.send(
    () => Promise.all([getAllPharmacy(), getAllDrugStores(), getAllMedicines()]),
    ([pharmacyRes, drugStoreRes, medicineRes]) => {
      pharmacies.value = pharmacyRes?.success ? extractRows(pharmacyRes.data) : [];
      drugStores.value = drugStoreRes?.success ? extractRows(drugStoreRes.data) : [];
      medicines.value = medicineRes?.success ? extractRows(medicineRes.data) : [];

      if (!isAdmin.value) {
        if (isPharmacyRequester.value) {
          const primaryPharmacy = getPrimaryManagedPharmacy(
            pharmacies.value,
            currentUser.value
          );
          filters.pharmacy = primaryPharmacy?._id || "";
        }

        if (isDrugStoreStaff.value) {
          const primaryDrugStore = getPrimaryManagedDrugStore(
            drugStores.value,
            currentUser.value
          );
          filters.drugStore = primaryDrugStore?._id || "";
        }
      }

      fetchRequests(1);
    }
  );
}

function matchesCurrentUser(value) {
  return String(value?._id || value || "") === String(currentUserId.value || "");
}

function hasPharmacyAccess(record) {
  if (isAdmin.value) return true;

  return (
    matchesCurrentUser(record?.requestedBy) ||
    matchesCurrentUser(record?.pharmacy?.createdBy) ||
    matchesCurrentUser(record?.pharmacy?.pharmacyStaff)
  );
}

function hasDrugStoreAccess(record) {
  if (isAdmin.value) return true;

  return (
    matchesCurrentUser(record?.drugStore?.createdBy) ||
    matchesCurrentUser(record?.drugStore?.drugStoreStaff)
  );
}

function getQuickAction(record) {
  return getAvailableActions(record)[0] || "";
}

function getAvailableActions(record) {
  if (!record) return [];

  switch (record.status) {
    case "pending":
      return [
        ...(hasDrugStoreAccess(record) ? ["dispatch", "reject"] : []),
        ...(hasPharmacyAccess(record) ? ["cancel"] : []),
      ];
    case "dispatched":
      return hasDrugStoreAccess(record) ? ["deliver"] : [];
    case "delivered":
      return hasPharmacyAccess(record) ? ["receive"] : [];
    default:
      return [];
  }
}

function getActionTitle(type) {
  const titles = {
    dispatch: "Dispatch request",
    reject: "Reject request",
    cancel: "Cancel request",
    deliver: "Mark as delivered",
    receive: "Receive request",
  };
  return titles[type] || "Update request";
}

function getActionNoteLabel(type) {
  const labels = {
    dispatch: "Dispatch note",
    reject: "Rejection reason",
    cancel: "Cancellation reason",
    deliver: "Delivery note",
    receive: "Receive note",
  };
  return labels[type] || "Note";
}

function getActionButtonClass(type) {
  return ["reject", "cancel"].includes(type)
    ? "bg-rose-600 hover:bg-rose-700"
    : type === "receive"
    ? "bg-emerald-600 hover:bg-emerald-700"
    : "bg-sky-600 hover:bg-sky-700";
}

function selectRequest(row) {
  selectedId.value = requestStore.getRequestId(row);
  drawerOpen.value = true;
}

function loadRequestableInventory(drugStoreId) {
  if (!drugStoreId) {
    requestableInventoryRows.value = [];
    return;
  }

  inventoryReq.send(
    () =>
      getInventory("drugstore", drugStoreId, {
        page: 1,
        limit: 250,
        availableOnly: true,
      }),
    (res) => {
      if (!res.success) {
        requestableInventoryRows.value = [];
        toasted(
          false,
          "",
          res.error || "Failed to load the selected drug store inventory"
        );
        return;
      }

      requestableInventoryRows.value = res.data?.data || [];
    }
  );
}

function openCreateModal() {
  if (!canCreateRequest.value) return;

  createForm.pharmacy = isAdmin.value ? filters.pharmacy || "" : filters.pharmacy || "";
  createForm.drugStore = filters.drugStore || "";
  createForm.requestNote = "";
  createForm.items = [{ medicine: "", requestedQuantity: 1 }];
  requestableInventoryRows.value = [];
  createModalOpen.value = true;
  loadRequestableInventory(createForm.drugStore);
}

function addCreateItem() {
  createForm.items.push({ medicine: "", requestedQuantity: 1 });
}

function removeCreateItem(index) {
  createForm.items.splice(index, 1);
  if (!createForm.items.length) {
    addCreateItem();
  }
}

function submitCreateRequest() {
  const items = createForm.items
    .filter((item) => item.medicine && Number(item.requestedQuantity) > 0)
    .map((item) => ({
      medicine: item.medicine,
      requestedQuantity: Number(item.requestedQuantity),
    }));

  if (!createForm.drugStore || (isAdmin.value && !createForm.pharmacy)) {
    toasted(
      false,
      "",
      isAdmin.value
        ? "Select both the pharmacy and the drug store"
        : "Select a drug store before creating the request"
    );
    return;
  }

  if (!items.length) {
    toasted(false, "", "Add at least one medicine request line");
    return;
  }

  const uniqueMedicineCount = new Set(items.map((item) => item.medicine)).size;
  if (uniqueMedicineCount !== items.length) {
    toasted(false, "", "Each medicine can only appear once in a request");
    return;
  }

  actionReq.send(
    () =>
      createDrugRequest({
        pharmacy: createForm.pharmacy || undefined,
        drugStore: createForm.drugStore,
        requestNote: createForm.requestNote || undefined,
        items,
      }),
    (res) => {
      if (!res.success) {
        toasted(false, "", res.error);
        return;
      }

      createModalOpen.value = false;
      requestableInventoryRows.value = [];
      toasted(true, "Drug request created successfully");
      fetchRequests(1);
    }
  );
}

function openActionModal(type, row = selectedRequest.value) {
  if (!row) return;

  selectedId.value = requestStore.getRequestId(row);
  actionForm.type = type;
  actionForm.note = "";
  actionForm.trackingAddress = "";
  actionForm.trackingLatitude = "";
  actionForm.trackingLongitude = "";
  actionForm.items =
    type === "dispatch"
      ? getRequestItems(row).map((item) => ({
          medicine: getMedicineId(item.medicine),
          medicineName: getMedicineName(item.medicine),
          requestedQuantity: Number(item.requestedQuantity || 0),
          dispatchedQuantity: Number(
            item.dispatchedQuantity || item.requestedQuantity || 0
          ),
        }))
      : [];

  if (type === "dispatch") {
    actionForm.trackingAddress = row?.drugStore?.location?.address || "";
    actionForm.trackingLatitude =
      row?.drugStore?.location?.latitude != null
        ? String(row.drugStore.location.latitude)
        : "";
    actionForm.trackingLongitude =
      row?.drugStore?.location?.longitude != null
        ? String(row.drugStore.location.longitude)
        : "";
  } else if (type === "deliver") {
    actionForm.trackingAddress = row?.pharmacy?.location?.address || "";
    actionForm.trackingLatitude =
      row?.pharmacy?.location?.latitude != null
        ? String(row.pharmacy.location.latitude)
        : "";
    actionForm.trackingLongitude =
      row?.pharmacy?.location?.longitude != null
        ? String(row.pharmacy.location.longitude)
        : "";
  }
  actionModalOpen.value = true;
}

function submitAction() {
  if (!selectedId.value || !actionForm.type) return;

  let request;

  switch (actionForm.type) {
    case "dispatch":
      request = dispatchDrugRequestById(selectedId.value, {
        dispatchNote: actionForm.note || undefined,
        trackingAddress: actionForm.trackingAddress || undefined,
        trackingLatitude: actionForm.trackingLatitude || undefined,
        trackingLongitude: actionForm.trackingLongitude || undefined,
        items: actionForm.items.map((item) => ({
          medicine: item.medicine,
          dispatchedQuantity: Number(item.dispatchedQuantity),
        })),
      });
      break;
    case "reject":
      request = rejectDrugRequestById(selectedId.value, {
        rejectionReason: actionForm.note || undefined,
      });
      break;
    case "cancel":
      request = cancelDrugRequestById(selectedId.value, {
        cancellationReason: actionForm.note || undefined,
      });
      break;
    case "deliver":
      request = deliverDrugRequestById(selectedId.value, {
        deliveryNote: actionForm.note || undefined,
        trackingAddress: actionForm.trackingAddress || undefined,
        trackingLatitude: actionForm.trackingLatitude || undefined,
        trackingLongitude: actionForm.trackingLongitude || undefined,
      });
      break;
    case "receive":
      request = receiveDrugRequestById(selectedId.value, {
        receiveNote: actionForm.note || undefined,
      });
      break;
    default:
      return;
  }

  actionReq.send(() => request, (res) => {
    if (!res.success) {
      toasted(false, "", res.error);
      return;
    }

    actionModalOpen.value = false;
    toasted(true, "Drug request updated successfully");
    fetchRequests(pagination.page);
  });
}

function nextPage() {
  if (pagination.page >= pagination.totalPages) return;
  fetchRequests(pagination.page + 1);
}

function previousPage() {
  if (pagination.page <= 1) return;
  fetchRequests(pagination.page - 1);
}

function goToPage(page) {
  fetchRequests(page);
}

function setPerPage(size) {
  pagination.size = Number(size) || 10;
  fetchRequests(1);
}

watch(
  () => [filters.status, filters.pharmacy, filters.drugStore],
  () => {
    fetchRequests(1);
  }
);

watch(
  () => createForm.drugStore,
  (drugStoreId) => {
    if (!createModalOpen.value) return;
    loadRequestableInventory(drugStoreId);
    createForm.items = [{ medicine: "", requestedQuantity: 1 }];
  }
);

onMounted(() => {
  loadSupportData();
});
</script>

<template>
  <div class="space-y-6 p-4 sm:p-7">
    <section
      class="overflow-hidden rounded-[28px] border border-white/70 bg-gradient-to-br from-slate-900 via-slate-800 to-sky-900 px-6 py-7 text-white shadow-2xl shadow-slate-900/10"
    >
      <div class="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div class="max-w-3xl">
          <div
            class="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/15"
          >
            <BaseIcon :path="mdiStorefrontOutline" size="26" />
          </div>
          <h1 class="text-3xl font-semibold tracking-tight">Drug Requests</h1>
          <p class="mt-2 max-w-2xl text-sm text-white/75 sm:text-base">
            Manage medicine supply requests between pharmacies and the drug store,
            from initial request through dispatch, delivery, and receipt.
          </p>
        </div>

        <button
          v-if="canCreateRequest"
          class="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-slate-900 transition hover:bg-slate-100"
          @click="openCreateModal"
        >
          <BaseIcon :path="mdiPlus" size="18" />
          New request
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
         

          <div class="grid gap-3 md:grid-cols-3">
            <label class="block mr-12">
              <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                Status
              </span>
              <select
                v-model="filters.status"
                class="w-full min-w-[180px] rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
              >
                <option
                  v-for="option in statusOptions"
                  :key="option.value || 'all-request-statuses'"
                  :value="option.value"
                >
                  {{ option.label }}
                </option>
              </select>
            </label>

            <label v-if="isAdmin || isDrugStoreStaff" class="block mr-12">
              <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                Pharmacy
              </span>
              <select
                v-model="filters.pharmacy"
                class="w-full min-w-[180px] rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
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

            <label v-if="isAdmin || isPharmacyRequester" class="block">
              <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                Drug store
              </span>
              <select
                v-model="filters.drugStore"
                class="w-full min-w-[180px] rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
              >
                <option value="">All drug stores</option>
                <option
                  v-for="store in visibleDrugStores"
                  :key="store._id"
                  :value="store._id"
                >
                  {{ store.name }}
                </option>
              </select>
            </label>
          </div>
        </div>
      </div>

      <div class="p-4 sm:p-6">
        <Table
          :rows="requestStore.requests"
          :pending="listReq.pending.value || supportReq.pending.value"
          :pagination="paginationMeta"
          :headers="{
            head: ['Request', 'Pharmacy', 'Drug Store', 'Items', 'Requested By', 'Status', 'Created', 'Actions'],
            row: ['request', 'pharmacy', 'drugStore', 'items', 'requestedBy', 'status', 'createdAt'],
          }"
          :cells="{
            request: (_, row) => shortId(row?._id),
            pharmacy: (_, row) => row?.pharmacy?.name || '-',
            drugStore: (_, row) => row?.drugStore?.name || '-',
            items: (_, row) => getRequestItems(row).length,
            requestedBy: (_, row) => getUserDisplayName(row?.requestedBy),
            status: (value) => getStatusMeta('request', value).label,
            createdAt: (value) => formatDateTime(value),
          }"
          @row="selectRequest"
          @next-page="nextPage"
          @prev-page="previousPage"
          @page-change="goToPage"
          @page-size-change="setPerPage"
        >
          <template #actions="{ row }">
            <div class="flex items-center gap-2">
              <button
                class="inline-flex items-center justify-center rounded-xl bg-slate-100 p-2 text-slate-600 transition hover:bg-slate-900 hover:text-white"
                title="Open request"
                @click.stop="selectRequest(row)"
              >
                <BaseIcon :path="mdiFileDocumentOutline" size="18" />
              </button>

              <button
                v-if="getQuickAction(row)"
                class="inline-flex items-center justify-center rounded-xl bg-sky-50 p-2 text-sky-700 transition hover:bg-sky-600 hover:text-white"
                title="Advance request"
                @click.stop="openActionModal(getQuickAction(row), row)"
              >
                <BaseIcon
                  :path="getQuickAction(row) === 'receive' ? mdiCheckCircleOutline : mdiTruckDeliveryOutline"
                  size="18"
                />
              </button>
            </div>
          </template>
        </Table>
      </div>
    </section>

    <Teleport to="body">
      <Transition name="fade-overlay">
        <div
          v-if="drawerOpen && selectedRequest"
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
                        Supply Workflow
                      </p>
                      <h3 class="text-2xl font-semibold text-slate-900">
                        Request {{ shortId(selectedRequest._id) }}
                      </h3>
                    </div>
                  </div>

                  <div class="mt-4 flex flex-wrap gap-2">
                    <span
                      class="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold"
                      :class="getStatusMeta('request', selectedRequest.status).chipClass"
                    >
                      {{ getStatusMeta("request", selectedRequest.status).label }}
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
                  <p class="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Pharmacy</p>
                  <p class="mt-2 text-lg font-semibold text-slate-900">
                    {{ selectedRequest.pharmacy?.name || "Unknown pharmacy" }}
                  </p>
                  <p class="mt-1 text-sm text-slate-500">
                    {{ getLocationLabel(selectedRequest.pharmacy?.location) }}
                  </p>
                </div>
                <div>
                  <p class="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Drug store</p>
                  <p class="mt-2 text-lg font-semibold text-slate-900">
                    {{ selectedRequest.drugStore?.name || "Unknown store" }}
                  </p>
                  <p class="mt-1 text-sm text-slate-500">
                    {{ getLocationLabel(selectedRequest.drugStore?.location) }}
                  </p>
                </div>
                <div>
                  <p class="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Requested by</p>
                  <p class="mt-2 text-lg font-semibold text-slate-900">
                    {{ getUserDisplayName(selectedRequest.requestedBy) }}
                  </p>
                </div>
                <div>
                  <p class="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Created</p>
                  <p class="mt-2 text-lg font-semibold text-slate-900">
                    {{ formatDateTime(selectedRequest.createdAt) }}
                  </p>
                </div>
              </section>

              <section
                v-if="requestMapEmbedUrl"
                class="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div class="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div class="flex items-center gap-3">
                    <div class="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
                      <BaseIcon :path="mdiMapMarkerOutline" size="20" />
                    </div>
                    <div>
                      <h4 class="text-lg font-semibold text-slate-900">Route Map</h4>
                      <p class="mt-1 text-sm text-slate-500">
                        The latest tracked shipment point is shown here when available.
                      </p>
                    </div>
                  </div>

                  <a
                    v-if="requestDirectionsUrl"
                    :href="requestDirectionsUrl"
                    target="_blank"
                    rel="noreferrer"
                    class="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-primary/30 hover:text-primary"
                  >
                    <BaseIcon :path="mdiOpenInNew" size="18" />
                    Open route in Google Maps
                  </a>
                </div>

                <div class="mt-5 overflow-hidden rounded-3xl border border-slate-200">
                  <iframe
                    :src="requestMapEmbedUrl"
                    title="Drug request route map"
                    class="h-72 w-full"
                    loading="lazy"
                    referrerpolicy="no-referrer-when-downgrade"
                  />
                </div>

                <p class="mt-4 text-sm text-slate-600">
                  {{ getLocationLabel(requestMapFocusLocation) }}
                </p>
              </section>

              <section class="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
                <div class="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <h4 class="text-lg font-semibold text-slate-900">Requested Medicines</h4>
                    <p class="mt-1 text-sm text-slate-500">
                      Requested, dispatched, and received quantities for each medicine line.
                    </p>
                  </div>
                  <p class="text-sm font-medium text-slate-500">
                    {{ getRequestItems(selectedRequest).length }} lines
                  </p>
                </div>

                <div class="space-y-3">
                  <article
                    v-for="item in getRequestItems(selectedRequest)"
                    :key="item._id"
                    class="rounded-3xl border border-slate-200 bg-slate-50 p-4"
                  >
                    <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p class="text-lg font-semibold text-slate-900">
                          {{ getMedicineName(item.medicine) }}
                        </p>
                        <p class="mt-1 text-sm text-slate-500">
                          Available at request: {{ item.availableQuantityAtRequest ?? 0 }}
                        </p>
                      </div>

                      <div class="flex flex-wrap gap-2">
                        <span class="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600">
                          Requested {{ item.requestedQuantity ?? 0 }}
                        </span>
                        <span class="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600">
                          Dispatched {{ item.dispatchedQuantity ?? 0 }}
                        </span>
                        <span class="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600">
                          Received {{ item.receivedQuantity ?? 0 }}
                        </span>
                      </div>
                    </div>

                    <div class="mt-3 flex flex-wrap gap-4 text-sm text-slate-500">
                      <span>Unit cost: {{ formatMoney(item.unit_cost) }}</span>
                      <span>Expiry: {{ formatDate(item.expiryDate) }}</span>
                    </div>
                  </article>
                </div>
              </section>

              <section
                v-if="selectedRequest.tracking?.length"
                class="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div class="mb-4 flex items-center gap-3">
                  <div class="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
                    <BaseIcon :path="mdiProgressClock" size="20" />
                  </div>
                  <div>
                    <h4 class="text-lg font-semibold text-slate-900">Tracking Timeline</h4>
                    <p class="text-sm text-slate-500">
                      Every recorded supply event for this request.
                    </p>
                  </div>
                </div>

                <div class="space-y-3">
                  <article
                    v-for="(event, index) in selectedRequest.tracking"
                    :key="`${event.status}-${index}`"
                    class="rounded-3xl border border-slate-200 bg-slate-50 p-4"
                  >
                    <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div class="flex items-center gap-2">
                        <span
                          class="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold"
                          :class="getStatusMeta('request', event.status).chipClass"
                        >
                          {{ getStatusMeta("request", event.status).label }}
                        </span>
                        <span class="text-xs text-slate-500">
                          {{ getUserDisplayName(event.updatedBy) }}
                        </span>
                      </div>
                      <span class="text-xs text-slate-500">
                        {{ formatDateTime(event.updatedAt) }}
                      </span>
                    </div>
                    <p class="mt-3 text-sm text-slate-600">
                      {{ event.note || "Workflow status updated." }}
                    </p>
                    <p v-if="event.location" class="mt-2 text-xs text-slate-500">
                      Location: {{ getLocationLabel(event.location) }}
                    </p>
                  </article>
                </div>
              </section>

              <section class="grid gap-4 sm:grid-cols-2">
                <article
                  v-if="selectedRequest.requestNote"
                  class="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <h4 class="text-lg font-semibold text-slate-900">Request Note</h4>
                  <p class="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                    {{ selectedRequest.requestNote }}
                  </p>
                </article>

                <article
                  v-if="selectedRequest.dispatchNote || selectedRequest.deliveryNote || selectedRequest.receiveNote"
                  class="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <h4 class="text-lg font-semibold text-slate-900">Workflow Notes</h4>
                  <div class="mt-3 space-y-3 text-sm leading-6 text-slate-600">
                    <p v-if="selectedRequest.dispatchNote">
                      <span class="font-semibold text-slate-900">Dispatch:</span>
                      {{ selectedRequest.dispatchNote }}
                    </p>
                    <p v-if="selectedRequest.deliveryNote">
                      <span class="font-semibold text-slate-900">Delivery:</span>
                      {{ selectedRequest.deliveryNote }}
                    </p>
                    <p v-if="selectedRequest.receiveNote">
                      <span class="font-semibold text-slate-900">Receive:</span>
                      {{ selectedRequest.receiveNote }}
                    </p>
                  </div>
                </article>

                <article
                  v-if="selectedRequest.rejectionReason || selectedRequest.cancellationReason"
                  class="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm sm:col-span-2"
                >
                  <h4 class="text-lg font-semibold text-slate-900">Outcome Details</h4>
                  <div class="mt-3 space-y-3 text-sm leading-6 text-slate-600">
                    <p v-if="selectedRequest.rejectionReason">
                      <span class="font-semibold text-slate-900">Rejection:</span>
                      {{ selectedRequest.rejectionReason }}
                    </p>
                    <p v-if="selectedRequest.cancellationReason">
                      <span class="font-semibold text-slate-900">Cancellation:</span>
                      {{ selectedRequest.cancellationReason }}
                    </p>
                  </div>
                </article>
              </section>

              <section class="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
                <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h4 class="text-lg font-semibold text-slate-900">Actions</h4>
                    <p class="mt-1 text-sm text-slate-500">
                      Trigger the next valid supply action for this request.
                    </p>
                  </div>

                  <div
                    v-if="getAvailableActions(selectedRequest).length"
                    class="flex flex-wrap gap-3"
                  >
                    <button
                      v-for="action in getAvailableActions(selectedRequest)"
                      :key="action"
                      class="inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold text-white transition"
                      :class="getActionButtonClass(action)"
                      @click="openActionModal(action)"
                    >
                      <BaseIcon
                        :path="action === 'reject' || action === 'cancel' ? mdiCloseCircleOutline : mdiCheckCircleOutline"
                        size="18"
                      />
                      {{ getActionTitle(action) }}
                    </button>
                  </div>
                  <p
                    v-else
                    class="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500"
                  >
                    No actions are available for your side of this request right now.
                  </p>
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
          v-if="createModalOpen"
          class="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div class="absolute inset-0 bg-slate-950/55 backdrop-blur-sm" @click="createModalOpen = false" />

          <div class="relative z-10 w-full max-w-4xl overflow-hidden rounded-[30px] bg-white shadow-2xl">
            <div class="border-b border-slate-100 px-6 py-5">
              <div class="flex items-start justify-between gap-4">
                <div>
                  <p class="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                    New Supply Request
                  </p>
                  <h3 class="mt-1 text-2xl font-semibold text-slate-900">
                    Create Drug Request
                  </h3>
                </div>
                <button
                  class="rounded-2xl bg-slate-100 p-3 text-slate-600 transition hover:bg-slate-900 hover:text-white"
                  @click="createModalOpen = false"
                >
                  <BaseIcon :path="mdiCloseCircleOutline" size="18" />
                </button>
              </div>
            </div>

            <div class="max-h-[72vh] space-y-5 overflow-y-auto px-6 py-6">
              <div class="grid gap-4 md:grid-cols-2">
                <label v-if="isAdmin" class="block">
                  <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                    Pharmacy
                  </span>
                  <select
                    v-model="createForm.pharmacy"
                    class="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
                  >
                    <option value="">Select pharmacy</option>
                    <option v-for="pharmacy in visiblePharmacies" :key="pharmacy._id" :value="pharmacy._id">
                      {{ pharmacy.name }}
                    </option>
                  </select>
                </label>

                <div
                  v-else
                  class="rounded-3xl border border-slate-200 bg-slate-50 px-4 py-4 text-sm text-slate-600"
                >
                  <p class="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                    Requesting pharmacy
                  </p>
                  <p class="mt-2 text-base font-semibold text-slate-900">
                    {{
                      visiblePharmacies.find((pharmacy) => String(pharmacy._id) === String(createForm.pharmacy))?.name ||
                      "Your assigned pharmacy"
                    }}
                  </p>
                  <p class="mt-1 text-sm text-slate-500">
                    The pharmacy is taken from the logged-in staff account.
                  </p>
                </div>

                <label class="block">
                  <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                    Drug store
                  </span>
                  <select
                    v-model="createForm.drugStore"
                    class="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
                  >
                    <option value="">Select drug store</option>
                    <option v-for="store in visibleDrugStores" :key="store._id" :value="store._id">
                      {{ store.name }}
                    </option>
                  </select>
                </label>
              </div>

              <div class="rounded-3xl border border-emerald-100 bg-emerald-50 px-4 py-4 text-sm text-emerald-800">
                Only medicines currently available in the selected drug store appear in the list below, so unavailable items cannot be requested.
              </div>

              <div
                v-if="inventoryReq.pending.value"
                class="rounded-3xl border border-slate-200 bg-slate-50 px-4 py-4 text-sm text-slate-500"
              >
                Loading the selected drug store inventory...
              </div>

              <div
                v-else-if="createForm.drugStore && !createMedicineOptions.length"
                class="rounded-3xl border border-amber-200 bg-amber-50 px-4 py-4 text-sm text-amber-800"
              >
                No in-stock medicines are available in that drug store right now.
              </div>

              <div class="space-y-3">
                <div
                  v-for="(item, index) in createForm.items"
                  :key="`create-item-${index}`"
                  class="grid gap-3 rounded-3xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-[1.4fr_160px_auto]"
                >
                  <label class="block mr-12">
                    <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                      Medicine
                    </span>
                    <select
                      v-model="item.medicine"
                      class="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                    >
                      <option value="">Select medicine</option>
                      <option v-for="option in createMedicineOptions" :key="option.value" :value="option.value">
                        {{ option.label }} • {{ option.quantity }} available
                      </option>
                    </select>
                  </label>

                  <label class="block mr-12">
                    <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                       quantity
                    </span>
                    <input
                      v-model="item.requestedQuantity"
                      type="number"
                      min="1"
                      step="1"
                      class="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                    />
                  </label>

                  <div class="flex items-end">
                    <button
                      class="inline-flex h-[50px] w-[50px] items-center justify-center rounded-2xl bg-rose-50 text-rose-700 transition hover:bg-rose-600 hover:text-white"
                      @click="removeCreateItem(index)"
                    >
                      <BaseIcon :path="mdiTrashCanOutline" size="18" />
                    </button>
                  </div>
                </div>
              </div>

              <button
                class="inline-flex items-center gap-2 rounded-2xl border border-dashed border-primary/40 px-4 py-3 text-sm font-semibold text-primary transition hover:border-primary hover:bg-primary/5"
                @click="addCreateItem"
              >
                <BaseIcon :path="mdiPlus" size="18" />
                Add medicine
              </button>

              <label class="block">
                <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Request note
                </span>
                <textarea
                  v-model="createForm.requestNote"
                  rows="4"
                  placeholder="Optional message for the receiving drug store"
                  class="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
                />
              </label>
            </div>

            <div class="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50 px-6 py-5 sm:flex-row sm:justify-end">
              <button
                class="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                @click="createModalOpen = false"
              >
                Cancel
              </button>
              <button
                class="rounded-2xl bg-sky-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
                :disabled="actionReq.pending.value"
                @click="submitCreateRequest"
              >
                {{ actionReq.pending.value ? "Saving..." : "Create request" }}
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <Teleport to="body">
      <Transition name="fade-overlay">
        <div
          v-if="actionModalOpen && selectedRequest"
          class="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div class="absolute inset-0 bg-slate-950/55 backdrop-blur-sm" @click="actionModalOpen = false" />

          <div class="relative z-10 w-full max-w-2xl overflow-hidden rounded-[30px] bg-white shadow-2xl">
            <div class="border-b border-slate-100 px-6 py-5">
              <h3 class="text-2xl font-semibold text-slate-900">
                {{ getActionTitle(actionForm.type) }}
              </h3>
              <p class="mt-2 text-sm text-slate-500">
                Update request {{ shortId(selectedRequest._id) }}.
              </p>
            </div>

            <div class="max-h-[70vh] space-y-5 overflow-y-auto px-6 py-6">
              <div
                v-if="actionForm.type === 'dispatch'"
                class="space-y-3"
              >
                <article
                  v-for="(item, index) in actionForm.items"
                  :key="`dispatch-item-${index}`"
                  class="grid gap-3 rounded-3xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-[1fr_170px]"
                >
                  <div>
                    <p class="text-lg font-semibold text-slate-900">
                      {{ item.medicineName }}
                    </p>
                    <p class="mt-1 text-sm text-slate-500">
                      Requested quantity: {{ item.requestedQuantity }}
                    </p>
                  </div>

                  <label class="block">
                    <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                      Dispatched quantity
                    </span>
                    <input
                      v-model="item.dispatchedQuantity"
                      type="number"
                      min="0"
                      :max="item.requestedQuantity"
                      step="1"
                      class="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10"
                    />
                  </label>
                </article>
              </div>

              <label class="block">
                <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                  {{ getActionNoteLabel(actionForm.type) }}
                </span>
                <textarea
                  v-model="actionForm.note"
                  rows="4"
                  :placeholder="`Add ${getActionNoteLabel(actionForm.type).toLowerCase()}`"
                  class="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-500/10"
                />
              </label>

            <template v-if="false">
  <label class="block">
    <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
      Tracking address
    </span>
    <input
      v-model="actionForm.trackingAddress"
      type="text"
      placeholder="Optional current shipment location"
      class="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-500/10"
    />
  </label>

  <div class="grid gap-4 sm:grid-cols-2">
    <label class="block">
      <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
        Tracking latitude
      </span>
      <input
        v-model="actionForm.trackingLatitude"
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
        v-model="actionForm.trackingLongitude"
        type="number"
        step="any"
        class="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-500/10"
        placeholder="Optional longitude"
      />
    </label>
  </div>
</template>
            </div>

            <div class="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50 px-6 py-5 sm:flex-row sm:justify-end">
              <button
                class="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                @click="actionModalOpen = false"
              >
                Cancel
              </button>
              <button
                class="rounded-2xl px-5 py-3 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-60"
                :class="getActionButtonClass(actionForm.type)"
                :disabled="actionReq.pending.value"
                @click="submitAction"
              >
                {{ actionReq.pending.value ? "Saving..." : getActionTitle(actionForm.type) }}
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
