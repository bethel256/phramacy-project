<script setup>
import { computed, onMounted, reactive, ref, watch } from "vue";
import {
  mdiCheckCircleOutline,
  mdiClipboardTextClockOutline,
  mdiCloseCircleOutline,
  mdiFileDocumentOutline,
  mdiMagnifyScan,
  mdiOpenInNew,
  mdiPencil,
  mdiPlus,
  mdiRefresh,
  mdiShieldCheckOutline,
  mdiCrosshairsGps,
  mdiInformationOutline,
} from "@mdi/js";
import BaseIcon from "@/components/base/BaseIcon.vue";
import Table from "@/components/Table.vue";
import { useApiRequest } from "@/composables/useApiRequest";
import PrescriptionUploadModal from "@/features/customer/components/prescriptions/PrescriptionUploadModal.vue";
import { useBrowserLocation } from "@/features/customer/composables/useBrowserLocation";
import { createOrder } from "@/features/orders/api/orderApi";
import {
  getMyPrescriptions,
  getPrescriptionSuggestionsById,
  retryPrescriptionExtractionById,
  selectPrescriptionPharmacyById,
  updatePrescriptionById,
  uploadPrescription,
} from "@/features/prescriptions/api/prescriptionApi";
import {
  buildPaginationMeta,
  formatDateTime,
  getApprovedItemsCount,
  getLocationLabel,
  getStatusMeta,
  resolveBackendUrl,
  shortId,
} from "@/features/workflow/utils/workflowUi";
import { toasted } from "@/utils/utils";

const listReq = useApiRequest();
const uploadReq = useApiRequest();
const suggestionReq = useApiRequest();
const actionReq = useApiRequest();
const orderReq = useApiRequest();

const prescriptions = ref([]);
const suggestions = ref([]);
const selectedId = ref("");
const drawerOpen = ref(false);
const uploadModalOpen = ref(false);
const orderModalOpen = ref(false);
const editingPrescriptionId = ref("");

const filters = reactive({
  status: "",
});

const pagination = reactive({
  page: 1,
  totalPages: 1,
  totalElements: 0,
  size: 10,
});

const suggestionMeta = reactive({
  rankingMode: "default",
  requestedMedicinesCount: 0,
  selectedPharmacyId: "",
  extractionStatus: "",
  extractionError: "",
});

const uploadForm = reactive({
  prescriptionFile: null,
  note: "",
  runExtraction: true,
  assignmentMode: "manual",
  resetPharmacySelection: false,
  deliveryAddress: "",
  customerLatitude: "",
  customerLongitude: "",
});

const orderForm = reactive({
  items: [],
  note: "",
  deliveryPreference: "pickup",
  deliveryAddress: "",
  deliveryLatitude: "",
  deliveryLongitude: "",
  deliveryContactName: "",
  deliveryContactPhone: "",
  deliveryNote: "",
});
const uploadLocation = useBrowserLocation();
const orderLocation = useBrowserLocation();
const uploadLocationState = uploadLocation.state;
const orderLocationState = orderLocation.state;

const selectedPrescription = computed(
  () =>
    prescriptions.value.find(
      (item) => getPrescriptionId(item) === selectedId.value
    ) || null
);

const paginationMeta = computed(() => buildPaginationMeta(pagination));

const summaryCards = computed(() => {
  const rows = prescriptions.value;
  return [
    {
      title: "Uploaded",
      value: rows.filter((item) => item.status === "uploaded").length,
      note: "Fresh uploads waiting for pharmacy selection.",
      icon: mdiClipboardTextClockOutline,
      accent: "from-sky-500/15 via-sky-500/5 to-transparent text-sky-700",
      bg: "bg-sky-50",
    },
    {
      title: "Assigned",
      value: rows.filter((item) => item.status === "assigned").length,
      note: "These are already in a pharmacy review queue.",
      icon: mdiMagnifyScan,
      accent: "from-amber-500/15 via-amber-500/5 to-transparent text-amber-700",
      bg: "bg-amber-50",
    },
    {
      title: "Verified",
      value: rows.filter((item) => item.status === "verified").length,
      note: "Ready for prescription-backed order creation.",
      icon: mdiShieldCheckOutline,
      accent: "from-emerald-500/15 via-emerald-500/5 to-transparent text-emerald-700",
      bg: "bg-emerald-50",
    },
    {
      title: "Rejected",
      value: rows.filter((item) => item.status === "rejected").length,
      note: "Need follow-up before they can move forward.",
      icon: mdiCloseCircleOutline,
      accent: "from-rose-500/15 via-rose-500/5 to-transparent text-rose-700",
      bg: "bg-rose-50",
    },
  ];
});

const selectedDocumentUrl = computed(() =>
  resolveBackendUrl(selectedPrescription.value?.fileUrl)
);

const selectedDocumentIsImage = computed(() =>
  /\.(png|jpe?g|gif|webp|bmp)$/i.test(
    selectedPrescription.value?.fileName ||
      selectedPrescription.value?.fileUrl ||
      ""
  )
);

const canReviewSuggestions = computed(() =>
  ["uploaded", "assigned"].includes(selectedPrescription.value?.status) && !selectedPrescription.value?.pharmacy
);

const canRetryExtraction = computed(
  () =>
    canReviewSuggestions.value &&
    ["failed", "not_started"].includes(
      selectedPrescription.value?.extractionStatus
    )
);

const isEditingPrescription = computed(() => Boolean(editingPrescriptionId.value));

const canEditSelectedPrescription = computed(() => {
  const prescription = selectedPrescription.value;
  if (!prescription) return false;
  return prescription.status !== "verified" && !prescription.usedInOrder;
});

const canCreateOrder = computed(() => {
  const prescription = selectedPrescription.value;
  return (
    prescription?.status === "verified" &&
    !prescription?.usedInOrder &&
    Array.isArray(prescription?.approvedItems) &&
    prescription.approvedItems.length > 0
  );
});

function getPrescriptionId(record) {
  return record?._id || record?.prescriptionUuid || record?.id || "";
}

function ensureSelectedRecordStillVisible() {
  if (!selectedId.value) return;
  if (selectedPrescription.value) return;

  drawerOpen.value = false;
  orderModalOpen.value = false;
  selectedId.value = "";
}

function resetSuggestionState() {
  suggestions.value = [];
  suggestionMeta.rankingMode = "default";
  suggestionMeta.requestedMedicinesCount = 0;
  suggestionMeta.selectedPharmacyId = "";
  suggestionMeta.extractionStatus = "";
  suggestionMeta.extractionError = "";
}

function fetchPrescriptions(page = 1) {
  listReq.send(
    () =>
      getMyPrescriptions({
        status: filters.status || undefined,
        page,
        limit: pagination.size,
      }),
    (res) => {
      if (!res.success) {
        toasted(false, "", res.error || "Failed to load prescriptions");
        return;
      }

      prescriptions.value = res.data?.data || [];
      pagination.page = res.data?.pagination?.currentPage || page;
      pagination.totalPages = res.data?.pagination?.totalPages || 1;
      pagination.totalElements = res.data?.pagination?.totalItems || 0;
      ensureSelectedRecordStillVisible();

      if (selectedPrescription.value && !selectedPrescription.value?.pharmacy && canReviewSuggestions.value) {
        loadSuggestions(selectedPrescription.value);
      }
    }
  );
}

function loadSuggestions(row = selectedPrescription.value) {
  if (!row) return;
  if (!["uploaded", "assigned"].includes(row.status) || row.pharmacy) {
    resetSuggestionState();
    return;
  }

  suggestionReq.send(
    () => getPrescriptionSuggestionsById(getPrescriptionId(row)),
    (res) => {
      if (!res.success) {
        resetSuggestionState();
        toasted(false, "", res.error || "Failed to load pharmacy suggestions");
        return;
      }

      const payload = res.data?.data || {};
      suggestions.value = payload.suggestions || [];
      suggestionMeta.rankingMode = payload.rankingMode || "default";
      suggestionMeta.requestedMedicinesCount = payload.requestedMedicinesCount || 0;
      suggestionMeta.selectedPharmacyId = payload.selectedPharmacyId || "";
      suggestionMeta.extractionStatus = payload.extractionStatus || "";
      suggestionMeta.extractionError = payload.extractionError || "";
    }
  );
}

async function getCurrentLocationForUpload() {
  return uploadLocation.fillLocation(uploadForm, {
    addressField: "deliveryAddress",
    latitudeField: "customerLatitude",
    longitudeField: "customerLongitude",
    onlyFillAddressIfEmpty: true,
    successMessage: "Location detected successfully",
  });
}

async function getCurrentLocationForOrder() {
  return orderLocation.fillLocation(orderForm, {
    successMessage: "Location detected successfully",
  });
}

function resetUploadForm() {
  editingPrescriptionId.value = "";
  uploadForm.prescriptionFile = null;
  uploadForm.note = "";
  uploadForm.runExtraction = true;
  uploadForm.assignmentMode = "manual";
  uploadForm.resetPharmacySelection = false;
  uploadForm.deliveryAddress = "";
  uploadForm.customerLatitude = "";
  uploadForm.customerLongitude = "";
  uploadLocation.resetState();
}

function openUploadModal() {
  resetUploadForm();
  uploadModalOpen.value = true;
}

function openEditModal(row = selectedPrescription.value) {
  if (!row) return;

  editingPrescriptionId.value = getPrescriptionId(row);
  uploadForm.prescriptionFile = null;
  uploadForm.note = row.note || "";
  uploadForm.runExtraction = false;
  uploadForm.assignmentMode = "manual";
  uploadForm.resetPharmacySelection = false;
  uploadForm.deliveryAddress = row.customerLocation?.address || "";
  uploadForm.customerLatitude =
    row.customerLocation?.latitude != null
      ? String(row.customerLocation.latitude)
      : "";
  uploadForm.customerLongitude =
    row.customerLocation?.longitude != null
      ? String(row.customerLocation.longitude)
      : "";
  uploadLocation.resetState();
  uploadModalOpen.value = true;
}

function handlePrescriptionFileChange(event) {
  uploadForm.prescriptionFile = event.target.files?.[0] || null;
}

function submitPrescriptionForm() {
  if (!isEditingPrescription.value && !uploadForm.prescriptionFile) {
    toasted(false, "", "Choose a prescription image or PDF before uploading");
    return;
  }

  if (
    uploadForm.assignmentMode === "auto_nearest" &&
    !uploadForm.customerLatitude &&
    !uploadForm.customerLongitude
  ) {
    toasted(
      false,
      "",
      "Use your current location before selecting automatic nearby pharmacy assignment"
    );
    return;
  }

  const formData = new FormData();
  if (uploadForm.prescriptionFile) {
    formData.append("prescriptionFile", uploadForm.prescriptionFile);
  }
  if (isEditingPrescription.value || uploadForm.note.trim()) {
    formData.append("note", uploadForm.note.trim());
  }
  formData.append("runExtraction", uploadForm.runExtraction ? "true" : "false");
  if (uploadForm.assignmentMode === "auto_nearest") {
    formData.append("autoAssignNearest", "true");
  }
  if (isEditingPrescription.value) {
    const shouldResetPharmacy =
      uploadForm.resetPharmacySelection ||
      uploadForm.assignmentMode === "auto_nearest";
    formData.append(
      "resetPharmacySelection",
      shouldResetPharmacy ? "true" : "false"
    );
  }
  if (isEditingPrescription.value || uploadForm.deliveryAddress.trim()) {
    formData.append("deliveryAddress", uploadForm.deliveryAddress.trim());
  }
  if (isEditingPrescription.value || String(uploadForm.customerLatitude).trim()) {
    formData.append("customerLatitude", String(uploadForm.customerLatitude).trim());
  }
  if (isEditingPrescription.value || String(uploadForm.customerLongitude).trim()) {
    formData.append("customerLongitude", String(uploadForm.customerLongitude).trim());
  }

  uploadReq.send(
    () =>
      isEditingPrescription.value
        ? updatePrescriptionById(editingPrescriptionId.value, formData)
        : uploadPrescription(formData),
    (res) => {
      if (!res.success) {
        toasted(
          false,
          "",
          res.error ||
            (isEditingPrescription.value
              ? "Failed to update prescription"
              : "Failed to upload prescription")
        );
        return;
      }

      const createdRecord = res.data?.data || null;
      selectedId.value = getPrescriptionId(createdRecord);
      uploadModalOpen.value = false;
      drawerOpen.value = Boolean(selectedId.value);
      toasted(true, res.data?.message || "Prescription uploaded successfully");
      resetUploadForm();
      fetchPrescriptions(1);
    }
  );
}

function openDrawer(row) {
  selectedId.value = getPrescriptionId(row);
  drawerOpen.value = true;
  if (!row.pharmacy) {
    loadSuggestions(row);
  }
}

function closeDrawer() {
  drawerOpen.value = false;
}

function retryExtraction() {
  if (!selectedId.value) return;

  actionReq.send(
    () => retryPrescriptionExtractionById(selectedId.value),
    (res) => {
      if (!res.success) {
        toasted(false, "", res.error || "Failed to retry extraction");
        return;
      }

      toasted(true, res.data?.message || "Extraction retried successfully");
      fetchPrescriptions(pagination.page);
    }
  );
}

function assignPharmacy(pharmacyId) {
  if (!selectedId.value) return;

  actionReq.send(
    () => selectPrescriptionPharmacyById(selectedId.value, { pharmacy: pharmacyId }),
    (res) => {
      if (!res.success) {
        toasted(false, "", res.error || "Failed to assign pharmacy");
        return;
      }

      toasted(true, res.data?.message || "Pharmacy assigned successfully");
      fetchPrescriptions(pagination.page);
    }
  );
}

function autoAssignNearest() {
  if (!selectedId.value) return;

  actionReq.send(
    () =>
      selectPrescriptionPharmacyById(selectedId.value, {
        autoAssignNearest: true,
      }),
    (res) => {
      if (!res.success) {
        toasted(false, "", res.error || "Unable to auto-assign pharmacy");
        return;
      }

      toasted(true, res.data?.message || "Pharmacy assigned successfully");
      fetchPrescriptions(pagination.page);
    }
  );
}

function resetOrderForm() {
  orderForm.items = [];
  orderForm.note = "";
  orderForm.deliveryPreference = "pickup";
  orderForm.deliveryAddress = "";
  orderForm.deliveryLatitude = "";
  orderForm.deliveryLongitude = "";
  orderForm.deliveryContactName = "";
  orderForm.deliveryContactPhone = "";
  orderForm.deliveryNote = "";
  orderLocation.resetState();
}

function openOrderModal(row = selectedPrescription.value) {
  if (!row) return;

  selectedId.value = getPrescriptionId(row);
  resetOrderForm();

  orderForm.items = (row.approvedItems || []).map((item) => ({
    selected: true,
    medicine: item?.medicine?._id || item?.medicine || "",
    medicineName: item?.medicine?.name || item?.medicine?.generic_name || "Medicine",
    quantity: Number(item?.quantity || 1),
    note: item?.note || "",
  }));
  orderForm.deliveryAddress = row.customerLocation?.address || "";
  orderForm.deliveryLatitude =
    row.customerLocation?.latitude != null ? String(row.customerLocation.latitude) : "";
  orderForm.deliveryLongitude =
    row.customerLocation?.longitude != null ? String(row.customerLocation.longitude) : "";
  orderModalOpen.value = true;
}

function submitOrder() {
  if (!selectedId.value) return;

  const items = orderForm.items
    .filter((item) => item.selected)
    .map((item) => ({
      medicine: item.medicine,
      quantity: Number(item.quantity),
    }));

  if (!items.length) {
    toasted(false, "", "Select at least one approved medicine to create the order");
    return;
  }

  const payload = {
    prescriptionId: selectedId.value,
    items,
    note: orderForm.note || undefined,
    deliveryPreference: orderForm.deliveryPreference,
    deliveryContactName: orderForm.deliveryContactName || undefined,
    deliveryContactPhone: orderForm.deliveryContactPhone || undefined,
    deliveryNote: orderForm.deliveryNote || undefined,
  };

  if (orderForm.deliveryPreference === "delivery") {
    payload.deliveryAddress = orderForm.deliveryAddress || undefined;
    payload.deliveryLatitude = orderForm.deliveryLatitude || undefined;
    payload.deliveryLongitude = orderForm.deliveryLongitude || undefined;
  }

  orderReq.send(
    () => createOrder(payload),
    (res) => {
      if (!res.success) {
        toasted(false, "", res.error || "Failed to create order");
        return;
      }

      orderModalOpen.value = false;
      toasted(true, "Order created successfully");
      fetchPrescriptions(pagination.page);
    }
  );
}

function nextPage() {
  if (pagination.page >= pagination.totalPages) return;
  fetchPrescriptions(pagination.page + 1);
}

function previousPage() {
  if (pagination.page <= 1) return;
  fetchPrescriptions(pagination.page - 1);
}

function goToPage(page) {
  fetchPrescriptions(page);
}

function setPerPage(size) {
  pagination.size = Number(size) || 10;
  fetchPrescriptions(1);
}

watch(
  () => filters.status,
  () => {
    fetchPrescriptions(1);
  }
);

onMounted(() => {
  fetchPrescriptions(1);
});
</script>

<template>
  <div class="space-y-6 p-4 sm:p-6 lg:p-8">
    <!-- Hero Section -->
    <section
      class="overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-br from-[#16A085] via-[#1f586d] to-[#0D3B0F] px-4 sm:px-6 lg:px-8 py-6 sm:py-8 text-white shadow-xl"
    >
      <div class="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div class="max-w-3xl">
          <div
            class="mb-4 inline-flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl sm:rounded-2xl bg-white/10 ring-1 ring-white/15"
          >
            <BaseIcon :path="mdiFileDocumentOutline" size="24" />
          </div>
          <h1 class="text-2xl sm:text-3xl font-bold tracking-tight">My Prescriptions</h1>
          <p class="mt-2 max-w-2xl text-sm sm:text-base text-white/80">
            Upload your prescription, review ranked pharmacy suggestions, and
            create an order once the pharmacy verifies the final medicines.
          </p>
        </div>

        <div class="flex flex-wrap gap-3">
          <button
            type="button"
            class="inline-flex items-center gap-2 rounded-xl sm:rounded-2xl bg-white px-4 sm:px-5 py-2.5 sm:py-3 text-sm font-semibold text-[#16A085] shadow-lg transition-all hover:bg-gray-100 hover:scale-105"
            @click="openUploadModal"
          >
            <BaseIcon :path="mdiPlus" size="18" />
            Upload prescription
          </button>
          <button
            v-if="canCreateOrder"
            type="button"
            class="inline-flex items-center gap-2 rounded-xl sm:rounded-2xl border border-white/20 bg-white/10 px-4 sm:px-5 py-2.5 sm:py-3 text-sm font-semibold text-white transition-all hover:bg-white/20"
            @click="openOrderModal()"
          >
            <BaseIcon :path="mdiCheckCircleOutline" size="18" />
            Create verified order
          </button>
        </div>
      </div>
    </section>

    <!-- Summary Cards -->
    <section class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <article
        v-for="card in summaryCards"
        :key="card.title"
        class="group overflow-hidden rounded-xl sm:rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-1"
      >
        <div
          class="inline-flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl sm:rounded-2xl"
          :class="card.bg"
        >
          <BaseIcon :path="card.icon" size="20" :class="card.accent.split(' ').pop()" />
        </div>
        <p class="mt-4 text-xs sm:text-sm font-medium text-gray-500">{{ card.title }}</p>
        <p class="mt-1 text-2xl sm:text-3xl font-bold text-gray-900">
          {{ card.value }}
        </p>
        <p class="mt-2 text-xs leading-5 text-gray-500">{{ card.note }}</p>
      </article>
    </section>

    <!-- Prescription History Table -->
    <section class="rounded-xl sm:rounded-2xl border border-gray-200 bg-white shadow-sm">
      <div class="border-b border-gray-100 px-4 sm:px-6 py-4 sm:py-5">
        <div class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 class="text-lg sm:text-xl font-semibold text-gray-900">Prescription History</h2>
            <p class="mt-1 text-xs sm:text-sm text-gray-500">
              Track where each upload is in the review pipeline and open any row for more detail.
            </p>
          </div>

          <label class="block">
            <span class="mb-2 block text-xs font-semibold uppercase tracking-wide text-gray-500">
              Filter by Status
            </span>
            <select
              v-model="filters.status"
              class="w-full min-w-[200px] rounded-xl border border-gray-200 bg-gray-50 px-3 sm:px-4 py-2.5 text-sm text-gray-700 outline-none transition-all focus:border-[#16A085] focus:bg-white focus:ring-2 focus:ring-[#16A085]/20"
            >
              <option value="">All prescriptions</option>
              <option value="uploaded">Uploaded</option>
              <option value="assigned">Assigned</option>
              <option value="verified">Verified</option>
              <option value="rejected">Rejected</option>
            </select>
          </label>
        </div>
      </div>

      <div class="p-4 sm:p-6">
        <Table
          :rows="prescriptions"
          :pending="listReq.pending.value"
          :pagination="paginationMeta"
          :headers="{
            head: ['Prescription', 'Status', 'Pharmacy', 'Extraction', 'Approved Items', 'Updated', 'Actions'],
            row: ['prescription', 'status', 'pharmacy', 'extractionStatus', 'approvedItems', 'updatedAt'],
          }"
          :cells="{
            prescription: (_, row) => row?.fileName || shortId(row?._id),
            status: (value) => getStatusMeta('prescription', value).label,
            pharmacy: (_, row) => row?.pharmacy?.name || 'Not selected',
            extractionStatus: (value) => getStatusMeta('extraction', value).label,
            approvedItems: (_, row) => getApprovedItemsCount(row),
            updatedAt: (value) => formatDateTime(value),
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
                class="inline-flex items-center justify-center rounded-lg bg-gray-100 p-2 text-gray-600 transition-all hover:bg-gray-800 hover:text-white"
                title="Open prescription"
                @click.stop="openDrawer(row)"
              >
                <BaseIcon :path="mdiFileDocumentOutline" size="18" />
              </button>
              <button
                v-if="row?.status === 'verified' && !row?.usedInOrder"
                class="inline-flex items-center justify-center rounded-lg bg-emerald-50 p-2 text-emerald-700 transition-all hover:bg-emerald-600 hover:text-white"
                title="Create order"
                @click.stop="openOrderModal(row)"
              >
                <BaseIcon :path="mdiCheckCircleOutline" size="18" />
              </button>
              <button
                v-if="row?.status !== 'verified' && !row?.usedInOrder"
                class="inline-flex items-center justify-center rounded-lg bg-sky-50 p-2 text-sky-700 transition-all hover:bg-sky-600 hover:text-white"
                title="Edit prescription"
                @click.stop="openEditModal(row)"
              >
                <BaseIcon :path="mdiPencil" size="18" />
              </button>
            </div>
          </template>
        </Table>
      </div>
    </section>

    <!-- Prescription Detail Modal -->
    <Teleport to="body">
      <Transition name="fade-scale">
        <div
          v-if="drawerOpen && selectedPrescription"
          class="fixed inset-0 z-50 flex items-center justify-center px-4 py-8"
        >
          <div class="absolute inset-0 bg-black/50 backdrop-blur-sm" @click="closeDrawer" />

          <aside class="relative max-h-[90vh] w-full max-w-6xl overflow-y-auto rounded-2xl bg-gray-50 shadow-2xl">
            <div class="sticky top-0 z-10 border-b border-gray-200 bg-white/95 backdrop-blur px-4 sm:px-6 py-4 sm:py-5">
              <div class="flex items-start justify-between gap-4">
                <div class="flex-1">
                  <p class="text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Prescription Workspace
                  </p>
                  <h3 class="mt-2 text-xl sm:text-2xl font-semibold text-gray-900">
                    {{ selectedPrescription.fileName || "Prescription" }}
                  </h3>
                  <div class="mt-3 flex flex-wrap gap-2">
                    <span
                      class="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold"
                      :class="getStatusMeta('prescription', selectedPrescription.status).chipClass"
                    >
                      {{ getStatusMeta("prescription", selectedPrescription.status).label }}
                    </span>
                    <span
                      v-if="selectedPrescription.extractionStatus"
                      class="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold"
                      :class="getStatusMeta('extraction', selectedPrescription.extractionStatus).chipClass"
                    >
                      {{ getStatusMeta("extraction", selectedPrescription.extractionStatus).label }}
                    </span>
                    <span
                      v-if="selectedPrescription.usedInOrder"
                      class="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700"
                    >
                      Used in order
                    </span>
                  </div>
                </div>

                <button
                  class="rounded-xl bg-gray-100 p-2.5 text-gray-600 transition-all hover:bg-gray-800 hover:text-white flex-shrink-0"
                  @click="closeDrawer"
                >
                  <BaseIcon :path="mdiCloseCircleOutline" size="18" />
                </button>
              </div>
            </div>

            <div class="space-y-6 p-4 sm:p-6">
              <!-- Document and Status Section -->
              <section class="grid gap-4 lg:grid-cols-[1.2fr,0.8fr]">
                <article class="rounded-xl sm:rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 shadow-sm">
                  <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                      <p class="text-xs font-semibold uppercase tracking-wider text-gray-500">
                        Uploaded Document
                      </p>
                      <p class="mt-1 text-xs sm:text-sm text-gray-500">
                        Open the original file
                      </p>
                    </div>
                    <a
                      v-if="selectedDocumentUrl"
                      :href="selectedDocumentUrl"
                      target="_blank"
                      rel="noreferrer"
                      class="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-3 sm:px-4 py-2 text-sm font-semibold text-gray-700 transition-all hover:border-[#16A085]/30 hover:text-[#16A085]"
                    >
                      <BaseIcon :path="mdiOpenInNew" size="18" />
                      Open file
                    </a>
                  </div>

                  <div class="mt-4 overflow-hidden rounded-xl border border-dashed border-gray-200 bg-gray-50">
                    <img
                      v-if="selectedDocumentUrl && selectedDocumentIsImage"
                      :src="selectedDocumentUrl"
                      alt="Prescription upload"
                      class="h-64 w-full object-cover"
                    />
                    <div
                      v-else
                      class="flex h-64 flex-col items-center justify-center gap-3 px-6 text-center"
                    >
                      <BaseIcon :path="mdiFileDocumentOutline" size="40" class="text-gray-400" />
                      <p class="max-w-sm text-sm leading-6 text-gray-500">
                        Preview not available for this file type.
                      </p>
                    </div>
                  </div>
                </article>

                <article class="space-y-4">
                  <div class="rounded-xl sm:rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 shadow-sm">
                    <p class="text-xs font-semibold uppercase tracking-wider text-gray-500">
                      Status Snapshot
                    </p>
                    <dl class="mt-4 space-y-3 text-sm">
                      <div class="flex items-start justify-between gap-4">
                        <dt class="text-gray-500">Assigned pharmacy</dt>
                        <dd class="text-right font-medium text-gray-900">
                          {{ selectedPrescription.pharmacy?.name || "Not selected" }}
                        </dd>
                      </div>
                      <div class="flex items-start justify-between gap-4">
                        <dt class="text-gray-500">Location</dt>
                        <dd class="text-right font-medium text-gray-900">
                          {{ getLocationLabel(selectedPrescription.customerLocation) }}
                        </dd>
                      </div>
                      <div class="flex items-start justify-between gap-4">
                        <dt class="text-gray-500">Approved medicines</dt>
                        <dd class="text-right font-medium text-gray-900">
                          {{ getApprovedItemsCount(selectedPrescription) }}
                        </dd>
                      </div>
                      <div class="flex items-start justify-between gap-4">
                        <dt class="text-gray-500">Last updated</dt>
                        <dd class="text-right font-medium text-gray-900">
                          {{ formatDateTime(selectedPrescription.updatedAt) }}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div class="rounded-xl sm:rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 shadow-sm">
                    <p class="text-xs font-semibold uppercase tracking-wider text-gray-500">
                      Customer Note
                    </p>
                    <p class="mt-3 text-sm leading-6 text-gray-600">
                      {{ selectedPrescription.note || "No additional note provided." }}
                    </p>
                  </div>

                  <!-- Show assigned pharmacy info when pharmacy is already assigned -->
                  <div
                    v-if="selectedPrescription.pharmacy && selectedPrescription.status === 'assigned'"
                    class="rounded-xl sm:rounded-2xl border border-blue-200 bg-blue-50 p-4 sm:p-5"
                  >
                    <div class="flex items-start gap-3">
                      <BaseIcon :path="mdiInformationOutline" size="20" class="text-blue-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <p class="font-semibold text-blue-900">Prescription Assigned</p>
                        <p class="text-sm text-blue-800 mt-1">
                          Your prescription has been assigned to <strong>{{ selectedPrescription.pharmacy.name }}</strong>.
                        </p>
                        <p class="text-sm text-blue-800 mt-1">
                          The pharmacy team will review your document and verify the medicines.
                          You'll be notified once the review is complete.
                        </p>
                        <p class="text-xs text-blue-700 mt-3">
                          Assignment method: {{ selectedPrescription.assignmentMethod === 'auto_nearest' ? 'Auto-assigned (nearest location)' : 'Manually selected' }}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div
                    v-if="canCreateOrder"
                    class="rounded-xl sm:rounded-2xl border border-emerald-200 bg-emerald-50 p-4 sm:p-5"
                  >
                    <p class="text-sm font-semibold text-emerald-900">
                      ✓ This prescription is verified and ready for order creation.
                    </p>
                    <button
                      type="button"
                      class="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-all hover:bg-emerald-700"
                      @click="openOrderModal()"
                    >
                      <BaseIcon :path="mdiCheckCircleOutline" size="18" />
                      Create order now
                    </button>
                  </div>

                  <div
                    v-if="canEditSelectedPrescription"
                    class="rounded-xl sm:rounded-2xl border border-sky-200 bg-sky-50 p-4 sm:p-5"
                  >
                    <p class="text-sm font-semibold text-sky-900">
                      You can still edit this prescription before final verification.
                    </p>
                    <button
                      type="button"
                      class="mt-4 inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white transition-all hover:bg-sky-700"
                      @click="openEditModal()"
                    >
                      <BaseIcon :path="mdiPencil" size="18" />
                      Edit prescription
                    </button>
                  </div>
                </article>
              </section>

              <!-- Pharmacy Selection - Only show when NO pharmacy assigned -->
              <section
                v-if="!selectedPrescription.pharmacy && canReviewSuggestions"
                class="rounded-xl sm:rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 shadow-sm"
              >
                <div class="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <p class="text-xs font-semibold uppercase tracking-wider text-gray-500">
                      Select a Pharmacy
                    </p>
                    <p class="mt-1 text-xs sm:text-sm text-gray-500">
                      Choose a pharmacy to handle your prescription
                    </p>
                  </div>

                  <!-- <button
                    type="button"
                    class="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 transition-all hover:border-[#16A085]/30 hover:text-[#16A085]"
                    @click="autoAssignNearest"
                  >
                    <BaseIcon :path="mdiCrosshairsGps" size="16" />
                    Auto-pick nearest
                  </button> -->
                </div>

                <div
                  v-if="suggestionReq.pending.value"
                  class="mt-4 rounded-xl border border-gray-200 bg-gray-50 px-6 py-8 text-center text-sm text-gray-500"
                >
                  Loading pharmacy suggestions...
                </div>

                <div
                  v-else-if="suggestions.length"
                  class="mt-4 space-y-3"
                >
                  <article
                    v-for="suggestion in suggestions"
                    :key="suggestion.pharmacy?._id || suggestion.rank"
                    class="rounded-xl border border-gray-200 bg-gray-50 p-3 sm:p-4 hover:border-[#16A085]/30 transition-all"
                  >
                    <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                      <div class="flex-1">
                        <div class="flex flex-wrap items-center gap-2">
                          <h4 class="text-base font-semibold text-gray-900">
                            {{ suggestion.pharmacy?.name || "Pharmacy" }}
                          </h4>
                          <span
                            class="inline-flex rounded-full px-2 py-0.5 text-xs font-semibold"
                            :class="
                              String(suggestion.pharmacy?._id) === String(suggestionMeta.selectedPharmacyId)
                                ? 'border border-[#16A085]/20 bg-[#16A085]/10 text-[#0D3B0F]'
                                : 'border border-gray-200 bg-white text-gray-600'
                            "
                          >
                            Rank #{{ suggestion.rank || '-' }}
                          </span>
                        </div>
                        <p class="mt-2 text-sm text-gray-500">
                          {{ suggestion.pharmacy?.location?.address || "Address not available" }}
                        </p>
                        <div class="mt-3 flex flex-wrap gap-2 text-xs">
                          <span class="rounded-full bg-white px-3 py-1.5 text-gray-600">
                            📦 {{ suggestion.matchedMedicinesCount || 0 }}/{{ suggestion.requestedMedicinesCount || 0 }} medicines
                          </span>
                          <span v-if="suggestion.distanceKm != null" class="rounded-full bg-white px-3 py-1.5 text-gray-600">
                            📍 {{ suggestion.distanceKm }} km
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        class="inline-flex items-center justify-center rounded-xl bg-[#16A085] px-4 py-2.5 text-sm font-semibold text-white transition-all hover:bg-[#0D3B0F]"
                        @click="assignPharmacy(suggestion.pharmacy?._id)"
                      >
                        Select pharmacy
                      </button>
                    </div>
                  </article>
                </div>

                <div
                  v-else
                  class="mt-4 rounded-xl border border-dashed border-gray-200 bg-gray-50 px-6 py-8 text-center text-sm text-gray-500"
                >
                  No pharmacy suggestions available for this prescription.
                </div>
              </section>

              <!-- Approved Medicines - Only show when verified -->
              <section
                v-if="selectedPrescription.status === 'verified' && selectedPrescription.approvedItems?.length"
                class="rounded-xl sm:rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 shadow-sm"
              >
                <p class="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Approved Medicines
                </p>
                <div class="mt-4 grid gap-3 sm:grid-cols-2">
                  <article
                    v-for="item in selectedPrescription.approvedItems"
                    :key="item._id"
                    class="rounded-xl border border-gray-200 bg-gray-50 p-3 sm:p-4"
                  >
                    <p class="text-sm font-semibold text-gray-900">
                      {{ item.medicine?.name || "Medicine" }}
                    </p>
                    <p class="mt-1 text-xs text-gray-500">
                      Quantity: {{ item.quantity }}
                    </p>
                    <p v-if="item.note" class="mt-3 text-xs text-gray-500">
                      {{ item.note }}
                    </p>
                  </article>
                </div>
              </section>
            </div>
          </aside>
        </div>
      </Transition>
    </Teleport>

    <PrescriptionUploadModal
      v-model="uploadModalOpen"
      :is-editing="isEditingPrescription"
      :form="uploadForm"
      :location-state="uploadLocationState"
      :pending="uploadReq.pending.value"
      @file-change="handlePrescriptionFileChange"
      @use-location="getCurrentLocationForUpload"
      @submit="submitPrescriptionForm"
    />

    <!-- Order Modal with Location Permission -->
    <Teleport to="body">
      <Transition name="fade-scale">
        <div
          v-if="orderModalOpen && selectedPrescription"
          class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 py-8 backdrop-blur-sm"
        >
          <div class="w-full max-w-3xl rounded-2xl bg-white shadow-2xl max-h-[90vh] overflow-y-auto">
            <div class="sticky top-0 bg-white z-10 border-b border-gray-100 px-4 sm:px-6 py-4 sm:py-5">
              <div class="flex items-start justify-between gap-4">
                <div>
                  <p class="text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Verified Order
                  </p>
                  <h3 class="mt-2 text-xl sm:text-2xl font-semibold text-gray-900">
                    Create an order from approved medicines
                  </h3>
                </div>
                <button
                  class="rounded-xl bg-gray-100 p-2.5 text-gray-600 transition-all hover:bg-gray-800 hover:text-white flex-shrink-0"
                  @click="orderModalOpen = false"
                >
                  <BaseIcon :path="mdiCloseCircleOutline" size="18" />
                </button>
              </div>
            </div>

            <div class="space-y-6 px-4 sm:px-6 py-6">
              <section class="rounded-xl border border-gray-200 bg-gray-50 p-4 sm:p-5">
                <p class="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Approved medicines
                </p>
                <div class="mt-4 space-y-3">
                  <label
                    v-for="item in orderForm.items"
                    :key="item.medicine"
                    class="flex items-start gap-3 rounded-xl border border-gray-200 bg-white px-3 sm:px-4 py-3 cursor-pointer hover:border-[#16A085]/30 transition-all"
                  >
                    <input
                      v-model="item.selected"
                      type="checkbox"
                      class="mt-1 h-4 w-4 rounded border-gray-300 text-[#16A085] focus:ring-[#16A085]"
                    />
                    <div class="min-w-0 flex-1">
                      <p class="text-sm font-semibold text-gray-900">
                        {{ item.medicineName }}
                      </p>
                      <p class="mt-1 text-xs text-gray-500">
                        Quantity: {{ item.quantity }}
                      </p>
                      <p v-if="item.note" class="mt-2 text-xs text-gray-500">
                        {{ item.note }}
                      </p>
                    </div>
                  </label>
                </div>
              </section>

              <section class="grid gap-4 sm:grid-cols-2">
                <label class="block sm:col-span-2">
                  <span class="mb-2 block text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Order note
                  </span>
                  <textarea
                    v-model="orderForm.note"
                    rows="3"
                    class="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 sm:px-4 py-2.5 sm:py-3 text-sm text-gray-700 outline-none transition-all focus:border-[#16A085] focus:bg-white focus:ring-2 focus:ring-[#16A085]/20"
                    placeholder="Optional note for the pharmacy"
                  />
                </label>

                <label class="block">
                  <span class="mb-2 block text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Fulfillment *
                  </span>
                  <select
                    v-model="orderForm.deliveryPreference"
                    class="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 sm:px-4 py-2.5 sm:py-3 text-sm text-gray-700 outline-none transition-all focus:border-[#16A085] focus:bg-white focus:ring-2 focus:ring-[#16A085]/20"
                  >
                    <option value="pickup">Pickup from pharmacy</option>
                    <option value="delivery">Home delivery</option>
                  </select>
                </label>

                <label class="block">
                  <span class="mb-2 block text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Contact name
                  </span>
                  <input
                    v-model="orderForm.deliveryContactName"
                    type="text"
                    class="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 sm:px-4 py-2.5 sm:py-3 text-sm text-gray-700 outline-none transition-all focus:border-[#16A085] focus:bg-white focus:ring-2 focus:ring-[#16A085]/20"
                    placeholder="Receiver name"
                  />
                </label>

                <label class="block sm:col-span-2">
                  <span class="mb-2 block text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Contact phone
                  </span>
                  <input
                    v-model="orderForm.deliveryContactPhone"
                    type="tel"
                    class="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 sm:px-4 py-2.5 sm:py-3 text-sm text-gray-700 outline-none transition-all focus:border-[#16A085] focus:bg-white focus:ring-2 focus:ring-[#16A085]/20"
                    placeholder="+2519XXXXXXXX"
                  />
                </label>

                <template v-if="orderForm.deliveryPreference === 'delivery'">
                  <div
                    v-if="selectedPrescription.customerLocation?.address || (selectedPrescription.customerLocation?.latitude != null && selectedPrescription.customerLocation?.longitude != null)"
                    class="sm:col-span-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs text-sky-700"
                  >
                    Delivery starts with the location saved on this prescription. You can refresh it with your current location below.
                  </div>

                  <label class="block sm:col-span-2">
                    <div class="flex items-center justify-between mb-2">
                      <span class="text-xs font-semibold uppercase tracking-wider text-gray-500">
                        Delivery address *
                      </span>
                      <button
                        type="button"
                        class="inline-flex items-center gap-2 rounded-lg bg-[#16A085]/10 px-3 py-1.5 text-xs font-semibold text-[#16A085] transition-all hover:bg-[#16A085]/20"
                        @click="getCurrentLocationForOrder"
                        :disabled="orderLocationState.isLoading"
                      >
                        <BaseIcon :path="mdiCrosshairsGps" size="16" />
                        {{ orderLocationState.isLoading ? "Getting location..." : "Use my current location" }}
                      </button>
                    </div>
                    <input
                      v-model="orderForm.deliveryAddress"
                      type="text"
                      class="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 sm:px-4 py-2.5 sm:py-3 text-sm text-gray-700 outline-none transition-all focus:border-[#16A085] focus:bg-white focus:ring-2 focus:ring-[#16A085]/20"
                      placeholder="Full delivery address"
                    />
                  </label>

                  <!-- Hidden location fields -->
                  <input type="hidden" v-model="orderForm.deliveryLatitude" />
                  <input type="hidden" v-model="orderForm.deliveryLongitude" />

                  <!-- Location status for order -->
                  <div v-if="orderLocationState.error" class="sm:col-span-2">
                    <p class="text-xs text-amber-600 bg-amber-50 rounded-lg px-3 py-2">
                      ⚠️ {{ orderLocationState.error }}
                    </p>
                  </div>
                  <div v-else-if="orderForm.deliveryLatitude && orderForm.deliveryLongitude" class="sm:col-span-2">
                    <p class="text-xs text-green-600 bg-green-50 rounded-lg px-3 py-2">
                      ✓ Delivery location detected
                    </p>
                  </div>
                </template>

                <label class="block sm:col-span-2">
                  <span class="mb-2 block text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Delivery note
                  </span>
                  <textarea
                    v-model="orderForm.deliveryNote"
                    rows="3"
                    class="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 sm:px-4 py-2.5 sm:py-3 text-sm text-gray-700 outline-none transition-all focus:border-[#16A085] focus:bg-white focus:ring-2 focus:ring-[#16A085]/20"
                    placeholder="Special instructions for delivery"
                  />
                </label>
              </section>
            </div>

            <div class="sticky bottom-0 bg-white border-t border-gray-100 px-4 sm:px-6 py-4 sm:py-5">
              <div class="flex flex-col gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  class="rounded-xl border border-gray-200 px-4 sm:px-5 py-2.5 sm:py-3 text-sm font-semibold text-gray-700 transition-all hover:bg-gray-50"
                  @click="orderModalOpen = false"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  class="rounded-xl bg-gray-800 px-4 sm:px-5 py-2.5 sm:py-3 text-sm font-semibold text-white transition-all hover:bg-[#16A085] disabled:opacity-50 disabled:cursor-not-allowed"
                  :disabled="orderReq.pending.value"
                  @click="submitOrder"
                >
                  {{ orderReq.pending.value ? "Creating..." : "Create order" }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.fade-scale-enter-active,
.fade-scale-leave-active {
  transition: all 0.2s ease;
}

.fade-scale-enter-from,
.fade-scale-leave-to {
  opacity: 0;
  transform: scale(0.95);
}

/* Responsive table fixes */
@media (max-width: 768px) {
  :deep(table) {
    font-size: 0.875rem;
  }
  
  :deep(th),
  :deep(td) {
    padding: 0.75rem 0.5rem;
  }
}

/* Custom scrollbar */
.overflow-y-auto::-webkit-scrollbar {
  width: 6px;
}

.overflow-y-auto::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 10px;
}

.overflow-y-auto::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 10px;
}

.overflow-y-auto::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}
</style>