<script setup>
import { computed, onMounted, reactive, ref, watch } from "vue";
import {
  mdiClipboardTextClockOutline,
  mdiCloseCircleOutline,
  mdiFileDocumentOutline,
  mdiHospitalBuilding,
  mdiMagnifyScan,
  mdiOpenInNew,
  mdiPlus,
  mdiShieldCheckOutline,
  mdiTrashCanOutline,
} from "@mdi/js";
import { useAuth } from "@/stores/auth";
import BaseIcon from "@/components/base/BaseIcon.vue";
import Table from "@/components/Table.vue";
import { useApiRequest } from "@/composables/useApiRequest";
import { getAllPharmacy } from "@/features/pharmacy/api/pharmacyApi";
import { getInventory } from "@/features/inventory/api/inventoryApi";
import {
  buildPaginationMeta,
  extractRows,
  filterManagedPharmacies,
  formatDate,
  formatDateTime,
  getAuthUser,
  getApprovedItemsCount,
  getLocationLabel,
  getPrimaryManagedPharmacy,
  getPrescriptionSuggestedItems,
  getStatusMeta,
  getUserDisplayName,
  isAdminUser,
  resolveBackendUrl,
  shortId,
} from "@/features/workflow/utils/workflowUi";
import { toasted } from "@/utils/utils";
import {
  getPendingPrescriptions,
  rejectPrescriptionById,
  verifyPrescriptionById,
} from "../api/prescriptionApi";
import { usePrescriptionStore } from "../store/prescriptionStore";

const prescriptionStore = usePrescriptionStore();
const authStore = useAuth();

const listReq = useApiRequest();
const supportReq = useApiRequest();
const inventoryReq = useApiRequest();
const actionReq = useApiRequest();

const pharmacies = ref([]);
const verificationInventoryItems = ref([]);

const filters = reactive({
  status: "assigned",
  extractionStatus: "",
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
const verifyModalOpen = ref(false);
const rejectModalOpen = ref(false);
const selectedId = ref("");

const verifyForm = reactive({
  verificationNote: "",
  approvedItems: [],
});

const rejectForm = reactive({
  rejectionReason: "",
});

const selectedPrescription = computed(() =>
  prescriptionStore.prescriptions.find(
    (item) => prescriptionStore.getPrescriptionId(item) === selectedId.value
  ) || null
);
const currentUser = computed(() => getAuthUser(authStore));
const isAdmin = computed(() => isAdminUser(currentUser.value));
const visiblePharmacies = computed(() =>
  isAdmin.value
    ? pharmacies.value
    : filterManagedPharmacies(pharmacies.value, currentUser.value)
);

const paginationMeta = computed(() => buildPaginationMeta(pagination));
const medicineOptions = computed(() =>
  verificationInventoryItems.value
    .filter((item) => Number(item.quantity || 0) > 0)
    .map((item) => ({
      value: item?.medicine?._id || item?.medicine,
      label: `${item?.medicine?.name || "Medicine"}${
        item?.medicine?.generic_name ? ` (${item.medicine.generic_name})` : ""
      }`,
      quantity: Number(item?.quantity || 0),
    }))
);
const statusOptions = [
  { value: "assigned", label: "Assigned" },
  { value: "verified", label: "Verified" },
  { value: "rejected", label: "Rejected" },
];
const extractionStatusOptions = [
  { value: "", label: "All extraction states" },
  { value: "completed", label: "Completed" },
  { value: "failed", label: "Failed" },
  { value: "not_started", label: "Not started" },
  { value: "reviewed", label: "Reviewed" },
];

const summaryCards = computed(() => {
  const rows = prescriptionStore.prescriptions;
  const extractionCompleted = rows.filter(
    (item) => item.extractionStatus === "completed"
  ).length;
  const extractionFailed = rows.filter(
    (item) => item.extractionStatus === "failed"
  ).length;
  const matchedMedicines = rows.reduce((total, item) => {
    const count = Array.isArray(item.extractedMedicines)
      ? item.extractedMedicines.filter((entry) => entry?.medicine).length
      : 0;
    return total + count;
  }, 0);

  return [
    {
      title: "In scope",
      value: pagination.totalElements,
      note: "Prescriptions returned by the current pharmacy queue filters.",
      icon: mdiClipboardTextClockOutline,
      accent: "from-sky-500/15 via-sky-500/5 to-transparent text-sky-700",
    },
    {
      title: "Extraction completed",
      value: extractionCompleted,
      note: "Current page items with OCR/extraction ready for review.",
      icon: mdiMagnifyScan,
      accent:
        "from-emerald-500/15 via-emerald-500/5 to-transparent text-emerald-700",
    },
    {
      title: "Extraction failed",
      value: extractionFailed,
      note: "These will likely need fully manual approval.",
      icon: mdiCloseCircleOutline,
      accent: "from-rose-500/15 via-rose-500/5 to-transparent text-rose-700",
    },
    {
      title: "Matched medicines",
      value: matchedMedicines,
      note: "Medicine matches surfaced from extracted items on this page.",
      icon: mdiShieldCheckOutline,
      accent:
        "from-violet-500/15 via-violet-500/5 to-transparent text-violet-700",
    },
  ];
});

function ensureSelectedRecordStillVisible() {
  if (!selectedId.value) return;
  if (selectedPrescription.value) return;

  drawerOpen.value = false;
  verifyModalOpen.value = false;
  rejectModalOpen.value = false;
  selectedId.value = "";
}

function fetchPrescriptions(page = 1) {
  listReq.send(
    () =>
      getPendingPrescriptions({
        page,
        limit: pagination.size,
        status: filters.status || undefined,
        extractionStatus: filters.extractionStatus || undefined,
        pharmacy: filters.pharmacy || undefined,
        search: filters.search || undefined,
      }),
    (res) => {
      if (!res.success) {
        toasted(false, "", res.error);
        return;
      }

      prescriptionStore.set(res.data?.data || []);
      pagination.page = res.data?.pagination?.currentPage || page;
      pagination.totalPages = res.data?.pagination?.totalPages || 1;
      pagination.totalElements = res.data?.pagination?.totalItems || 0;
      ensureSelectedRecordStillVisible();
    }
  );
}

function loadSupportData() {
  supportReq.send(
    () => Promise.all([getAllPharmacy()]),
    ([pharmacyRes]) => {
      pharmacies.value = pharmacyRes?.success ? extractRows(pharmacyRes.data) : [];

      if (!isAdmin.value) {
        const primaryPharmacy = getPrimaryManagedPharmacy(
          pharmacies.value,
          currentUser.value
        );
        filters.pharmacy = primaryPharmacy?._id || "";
      }

      fetchPrescriptions(1);
    }
  );
}

function selectPrescription(row) {
  selectedId.value = prescriptionStore.getPrescriptionId(row);
  drawerOpen.value = true;
}

function closeDrawer() {
  drawerOpen.value = false;
}

function resetVerifyForm() {
  verifyForm.verificationNote = "";
  verifyForm.approvedItems = [];
  verificationInventoryItems.value = [];
}

function buildSuggestedApprovedItems(row, inventoryRows = verificationInventoryItems.value) {
  const allowedMedicineIds = new Set(
    inventoryRows.map((item) => String(item?.medicine?._id || item?.medicine))
  );
  const suggestedItems = getPrescriptionSuggestedItems(row).filter((item) =>
    allowedMedicineIds.has(String(item.medicine))
  );

  return suggestedItems.length
    ? suggestedItems.map((item) => ({
        medicine: item.medicine,
        quantity: item.quantity,
        note: item.note || "",
      }))
    : [{ medicine: "", quantity: 1, note: "" }];
}

function loadVerificationInventory(row, { preserveSelections = false } = {}) {
  const pharmacyId = row?.pharmacy?._id || row?.pharmacy;
  if (!pharmacyId) {
    verificationInventoryItems.value = [];
    if (!preserveSelections) {
      verifyForm.approvedItems = [{ medicine: "", quantity: 1, note: "" }];
    }
    return;
  }

  inventoryReq.send(
    () =>
      getInventory("pharmacy", pharmacyId, {
        page: 1,
        limit: 250,
        availableOnly: true,
      }),
    (res) => {
      if (!res.success) {
        verificationInventoryItems.value = [];
        if (!preserveSelections) {
          verifyForm.approvedItems = [{ medicine: "", quantity: 1, note: "" }];
        }
        toasted(
          false,
          "",
          res.error || "Failed to load the pharmacy inventory for verification"
        );
        return;
      }

      verificationInventoryItems.value = res.data?.data || [];
      if (!preserveSelections) {
        verifyForm.approvedItems = buildSuggestedApprovedItems(
          row,
          verificationInventoryItems.value
        );
      }
    }
  );
}

function openVerifyModal(row = selectedPrescription.value) {
  if (!row) return;

  selectedId.value = prescriptionStore.getPrescriptionId(row);
  verifyForm.verificationNote = "";
  verifyForm.approvedItems = [{ medicine: "", quantity: 1, note: "" }];
  verifyModalOpen.value = true;
  loadVerificationInventory(row);
}

function openRejectModal(row = selectedPrescription.value) {
  if (!row) return;
  selectedId.value = prescriptionStore.getPrescriptionId(row);
  rejectForm.rejectionReason = "";
  rejectModalOpen.value = true;
}

function addApprovedItem() {
  verifyForm.approvedItems.push({
    medicine: "",
    quantity: 1,
    note: "",
  });
}

function removeApprovedItem(index) {
  verifyForm.approvedItems.splice(index, 1);
  if (!verifyForm.approvedItems.length) {
    addApprovedItem();
  }
}

function submitVerification() {
  const prescriptionId = selectedId.value;
  if (!prescriptionId) return;

  const approvedItems = verifyForm.approvedItems
    .filter((item) => item.medicine && Number(item.quantity) > 0)
    .map((item) => ({
      medicine: item.medicine,
      quantity: Number(item.quantity),
      note: item.note || undefined,
    }));

  if (!approvedItems.length) {
    toasted(false, "", "Add at least one approved medicine with quantity");
    return;
  }

  actionReq.send(
    () =>
      verifyPrescriptionById(prescriptionId, {
        verificationNote: verifyForm.verificationNote || undefined,
        approvedItems,
      }),
    (res) => {
      if (!res.success) {
        toasted(false, "", res.error);
        return;
      }

      verifyModalOpen.value = false;
      resetVerifyForm();
      toasted(true, "Prescription verified successfully");
      fetchPrescriptions(pagination.page);
    }
  );
}

function submitRejection() {
  const prescriptionId = selectedId.value;
  if (!prescriptionId) return;

  actionReq.send(
    () =>
      rejectPrescriptionById(prescriptionId, {
        rejectionReason: rejectForm.rejectionReason || undefined,
      }),
    (res) => {
      if (!res.success) {
        toasted(false, "", res.error);
        return;
      }

      rejectModalOpen.value = false;
      rejectForm.rejectionReason = "";
      toasted(true, "Prescription rejected successfully");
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
  () => [filters.status, filters.extractionStatus, filters.pharmacy, filters.search],
  () => {
    fetchPrescriptions(1);
  }
);

onMounted(() => {
  loadSupportData();
});
</script>

<template>
  <div class="space-y-6 p-4 sm:p-7">
    <section
      class="overflow-hidden rounded-[28px] border border-white/70 bg-gradient-to-br from-slate-900 via-slate-800 to-primary-dark px-6 py-7 text-white shadow-2xl shadow-slate-900/10"
    >
      <div class="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div class="max-w-3xl">
          <div
            class="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/15"
          >
            <BaseIcon :path="mdiFileDocumentOutline" size="26" />
          </div>
          <h1 class="text-3xl font-semibold tracking-tight">Prescription Review</h1>
          <p class="mt-2 max-w-2xl text-sm text-white/75 sm:text-base">
            Review assigned prescriptions, inspect extraction results, and
            finalize approved medicines before order creation.
          </p>
        </div>

        <div class="grid gap-3 rounded-3xl border border-white/10 bg-white/5 p-4 text-sm text-white/80 shadow-lg backdrop-blur sm:grid-cols-3">
          <div>
            <p class="text-xs uppercase tracking-[0.18em] text-white/50">Queue</p>
            <p class="mt-1 text-xl font-semibold text-white">{{ pagination.totalElements }}</p>
          </div>
          <div>
            <p class="text-xs uppercase tracking-[0.18em] text-white/50">Current page</p>
            <p class="mt-1 text-xl font-semibold text-white">{{ pagination.page }}</p>
          </div>
          <div>
            <p class="text-xs uppercase tracking-[0.18em] text-white/50">Updated with backend</p>
            <p class="mt-1 text-xl font-semibold text-white">Live</p>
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

          <div class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            <label class="block">
              <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                Customer search
              </span>
              <input
                v-model="filters.search"
                type="text"
                class="w-full min-w-[220px] rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
                placeholder="Search customer name, email, or prescription file"
              />
            </label>

            <label class="block ml-12">
              <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                 status
              </span>
              <select
                v-model="filters.status"
                class="w-full min-w-[220px] rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
              >
                <option
                  v-for="option in statusOptions"
                  :key="option.value"
                  :value="option.value"
                >
                  {{ option.label }}
                </option>
              </select>
            </label>


            <label v-if="isAdmin" class="block ml-12">
              <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                Pharmacy
              </span>
              <select
                v-model="filters.pharmacy"
                class="w-full min-w-[220px] rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
              >
                <option value="">All assigned pharmacies</option>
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
          :rows="prescriptionStore.prescriptions"
          :pending="listReq.pending.value || supportReq.pending.value"
          :pagination="paginationMeta"
          :headers="{
            head: ['Prescription', 'Status', 'Customer', 'Pharmacy', 'Approved Items', 'Uploaded', 'Actions'],
            row: ['prescription', 'status', 'customer', 'pharmacy',  'approvedItems', 'createdAt'],
          }"
          :cells="{
            prescription: (_, row) => row?.fileName || shortId(row?._id),
            status: (_, row) => getStatusMeta('prescription', row?.status).label,
            customer: (_, row) => getUserDisplayName(row?.customer),
            pharmacy: (_, row) => row?.pharmacy?.name || '-',
            extractionStatus: (value) => getStatusMeta('extraction', value).label,
            approvedItems: (_, row) => getApprovedItemsCount(row),
            createdAt: (value) => formatDateTime(value),
          }"
          @row="selectPrescription"
          @next-page="nextPage"
          @prev-page="previousPage"
          @page-change="goToPage"
          @page-size-change="setPerPage"
        >
          <template #actions="{ row }">
            <div class="flex items-center gap-2">
              <button
                class="inline-flex items-center justify-center rounded-xl bg-slate-100 p-2 text-slate-600 transition hover:bg-slate-900 hover:text-white"
                title="Open review"
                @click.stop="selectPrescription(row)"
              >
                <BaseIcon :path="mdiFileDocumentOutline" size="18" />
              </button>
              <button
                v-if="row?.status === 'assigned'"
                class="inline-flex items-center justify-center rounded-xl bg-emerald-50 p-2 text-emerald-700 transition hover:bg-emerald-600 hover:text-white"
                title="Verify prescription"
                @click.stop="openVerifyModal(row)"
              >
                <BaseIcon :path="mdiShieldCheckOutline" size="18" />
              </button>
              <button
                v-if="row?.status === 'assigned'"
                class="inline-flex items-center justify-center rounded-xl bg-rose-50 p-2 text-rose-700 transition hover:bg-rose-600 hover:text-white"
                title="Reject prescription"
                @click.stop="openRejectModal(row)"
              >
                <BaseIcon :path="mdiCloseCircleOutline" size="18" />
              </button>
            </div>
          </template>
        </Table>
      </div>
    </section>

    <Teleport to="body">
      <Transition name="fade-overlay">
        <div
          v-if="drawerOpen && selectedPrescription"
          class="fixed inset-0 z-40 flex items-center justify-center p-4"
        >
          <div class="absolute inset-0 bg-slate-950/45 backdrop-blur-sm" @click="closeDrawer" />

          <aside class="relative max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-[30px] bg-slate-50 shadow-2xl">
            <div class="sticky top-0 z-10 border-b border-slate-200 bg-white/95 px-6 py-5 backdrop-blur">
              <div class="flex items-start justify-between gap-4">
                <div>
                  <div class="flex items-center gap-3">
                    <div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                      <BaseIcon :path="mdiHospitalBuilding" size="24" />
                    </div>
                    <div>
                      <p class="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                        Review Workspace
                      </p>
                      <h3 class="text-2xl font-semibold text-slate-900">
                        {{ selectedPrescription.fileName || "Prescription" }}
                      </h3>
                    </div>
                  </div>

                  <div class="mt-4 flex flex-wrap gap-2">
                    <span
                      class="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold"
                      :class="getStatusMeta('prescription', selectedPrescription.status).chipClass"
                    >
                      {{ getStatusMeta("prescription", selectedPrescription.status).label }}
                    </span>
                    <!-- <span
                      class="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold"
                      :class="getStatusMeta('extraction', selectedPrescription.extractionStatus).chipClass"
                    >
                      {{ getStatusMeta("extraction", selectedPrescription.extractionStatus).label }}
                    </span> -->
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
              <section class="grid gap-4 rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-2">
                <div>
                  <p class="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Customer</p>
                  <p class="mt-2 text-lg font-semibold text-slate-900">
                    {{ getUserDisplayName(selectedPrescription.customer) }}
                  </p>
                  <p class="mt-1 text-sm text-slate-500">
                    {{ selectedPrescription.customer?.email || "No email provided" }}
                  </p>
                </div>
                <div>
                  <p class="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Assigned pharmacy</p>
                  <p class="mt-2 text-lg font-semibold text-slate-900">
                    {{ selectedPrescription.pharmacy?.name || "Not assigned" }}
                  </p>
                  <p class="mt-1 text-sm text-slate-500">
                    {{ getLocationLabel(selectedPrescription.pharmacy?.location) }}
                  </p>
                </div>
                <div>
                  <p class="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Uploaded</p>
                  <p class="mt-2 text-base font-semibold text-slate-900">
                    {{ formatDateTime(selectedPrescription.createdAt) }}
                  </p>
                </div>
                <div>
                  <p class="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Customer location</p>
                  <p class="mt-2 text-base font-semibold text-slate-900">
                    {{ getLocationLabel(selectedPrescription.customerLocation) }}
                  </p>
                </div>
              </section>

              <section class="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
                <div class="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h4 class="text-lg font-semibold text-slate-900">Prescription File</h4>
                    <p class="mt-1 text-sm text-slate-500">
                      Open the uploaded document in a separate tab while reviewing medicines.
                    </p>
                  </div>

                  <a
                    :href="resolveBackendUrl(selectedPrescription.fileUrl)"
                    target="_blank"
                    rel="noreferrer"
                    class="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-700"
                  >
                    <BaseIcon :path="mdiOpenInNew" size="18" />
                    Open file
                  </a>
                </div>
              </section>

              <section class="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
                <div class="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <h4 class="text-lg font-semibold text-slate-900">Extracted Medicines</h4>
                    <p class="mt-1 text-sm text-slate-500">
                      Candidate medicines found from OCR or seeded during upload.
                    </p>
                  </div>
                  <p class="text-sm font-medium text-slate-500">
                    {{ selectedPrescription.extractedMedicines?.length || 0 }} items
                  </p>
                </div>

                <div
                  v-if="selectedPrescription.extractedMedicines?.length"
                  class="grid gap-3"
                >
                  <article
                    v-for="item in selectedPrescription.extractedMedicines"
                    :key="item._id"
                    class="rounded-3xl border border-slate-200 bg-slate-50 p-4"
                  >
                    <div class="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p class="text-sm font-semibold uppercase tracking-[0.16em] text-slate-500">
                          Raw text
                        </p>
                        <p class="mt-2 text-lg font-semibold text-slate-900">
                          {{ item.rawText }}
                        </p>
                        <p class="mt-2 text-sm text-slate-500">
                          Matched medicine:
                          <span class="font-medium text-slate-700">
                            {{ item.medicine?.name || "No direct match yet" }}
                          </span>
                        </p>
                      </div>

                      <div class="flex flex-wrap gap-2">
                        <span
                          class="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold"
                          :class="item.medicine ? 'border border-emerald-200 bg-emerald-50 text-emerald-700' : 'border border-amber-200 bg-amber-50 text-amber-700'"
                        >
                          {{ item.medicine ? "Matched" : "Manual review" }}
                        </span>
                        <span
                          v-if="item.confidence != null"
                          class="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600"
                        >
                          {{ Math.round(Number(item.confidence) * 100) }}% confidence
                        </span>
                      </div>
                    </div>

                    <p v-if="item.note" class="mt-3 text-sm text-slate-500">
                      {{ item.note }}
                    </p>
                  </article>
                </div>

                <div
                  v-else
                  class="rounded-3xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-sm text-slate-500"
                >
                  No extracted medicines were returned for this prescription. You can
                  still approve medicines manually in the verification modal.
                </div>
              </section>

              <section
                v-if="selectedPrescription.ocrText || selectedPrescription.note"
                class="grid gap-4 sm:grid-cols-2"
              >
                <article
                  v-if="selectedPrescription.note"
                  class="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <h4 class="text-lg font-semibold text-slate-900">Customer Note</h4>
                  <p class="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                    {{ selectedPrescription.note }}
                  </p>
                </article>

                <article
                  v-if="selectedPrescription.ocrText"
                  class="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <h4 class="text-lg font-semibold text-slate-900">OCR Text</h4>
                  <p class="mt-3 max-h-56 overflow-y-auto whitespace-pre-wrap text-sm leading-6 text-slate-600">
                    {{ selectedPrescription.ocrText }}
                  </p>
                </article>
              </section>

              <section class="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
                <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h4 class="text-lg font-semibold text-slate-900">Review Actions</h4>
                    <p class="mt-1 text-sm text-slate-500">
                      Approve the final medicines with exact quantity, or reject
                      the prescription if it cannot be fulfilled.
                    </p>
                  </div>

                  <div
                    v-if="selectedPrescription.status === 'assigned'"
                    class="flex flex-wrap gap-3"
                  >
                    <button
                      class="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700"
                      @click="openVerifyModal()"
                    >
                      <BaseIcon :path="mdiShieldCheckOutline" size="18" />
                      Verify
                    </button>
                    <button
                      class="inline-flex items-center gap-2 rounded-2xl bg-rose-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-rose-700"
                      @click="openRejectModal()"
                    >
                      <BaseIcon :path="mdiCloseCircleOutline" size="18" />
                      Reject
                    </button>
                  </div>
                  <p
                    v-else
                    class="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500"
                  >
                    This record is already {{ getStatusMeta("prescription", selectedPrescription.status).label.toLowerCase() }}.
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
          v-if="verifyModalOpen && selectedPrescription"
          class="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div class="absolute inset-0 bg-slate-950/55 backdrop-blur-sm" @click="verifyModalOpen = false" />

          <div class="relative z-10 w-full max-w-3xl overflow-hidden rounded-[30px] bg-white shadow-2xl">
            <div class="border-b border-slate-100 px-6 py-5">
              <div class="flex items-start justify-between gap-4">
                <div>
                  <p class="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                    Verification
                  </p>
                  <h3 class="mt-1 text-2xl font-semibold text-slate-900">
                    Finalize Approved Medicines
                  </h3>
                </div>
                <button
                  class="rounded-2xl bg-slate-100 p-3 text-slate-600 transition hover:bg-slate-900 hover:text-white"
                  @click="verifyModalOpen = false"
                >
                  <BaseIcon :path="mdiCloseCircleOutline" size="18" />
                </button>
              </div>
            </div>

            <div class="max-h-[70vh] space-y-5 overflow-y-auto px-6 py-6">
              <div class="rounded-3xl border border-emerald-100 bg-emerald-50 px-4 py-4 text-sm text-emerald-800">
                The quantities you enter here become the exact prescription-backed
                quantities allowed for ordering. Only medicines currently available
                in this pharmacy inventory appear in the selector.
              </div>

              <div
                v-if="inventoryReq.pending.value"
                class="rounded-3xl border border-slate-200 bg-slate-50 px-4 py-4 text-sm text-slate-500"
              >
                Loading the assigned pharmacy inventory...
              </div>

              <div
                v-else-if="!medicineOptions.length"
                class="rounded-3xl border border-amber-200 bg-amber-50 px-4 py-4 text-sm text-amber-800"
              >
                No in-stock medicines are available in this pharmacy right now.
                Request stock from the drug store or try again after inventory is received.
              </div>

              <div class="space-y-3">
                <div
                  v-for="(item, index) in verifyForm.approvedItems"
                  :key="`approved-${index}`"
                  class="grid gap-3 rounded-3xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-[1.3fr_160px_1fr_auto]"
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
                      <option
                        v-for="option in medicineOptions"
                        :key="option.value"
                        :value="option.value"
                      >
                        {{ option.label }} • {{ option.quantity }} available
                      </option>
                    </select>
                  </label>

                  <label class="block mr-12">
                    <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                      Quantity
                    </span>
                    <input
                      v-model="item.quantity"
                      type="number"
                      min="1"
                      step="1"
                      class="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                    />
                  </label>

                  <label class="block">
                    <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                      Note
                    </span>
                    <input
                      v-model="item.note"
                      type="text"
                      placeholder="Optional dispensing note"
                      class="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                    />
                  </label>

                  <div class="flex items-end">
                    <button
                      class="inline-flex h-[50px] w-[50px] items-center justify-center rounded-2xl bg-rose-50 text-rose-700 transition hover:bg-rose-600 hover:text-white"
                      @click="removeApprovedItem(index)"
                    >
                      <BaseIcon :path="mdiTrashCanOutline" size="18" />
                    </button>
                  </div>
                </div>
              </div>

              <button
                class="inline-flex items-center gap-2 rounded-2xl border border-dashed border-primary/40 px-4 py-3 text-sm font-semibold text-primary transition hover:border-primary hover:bg-primary/5"
                @click="addApprovedItem"
              >
                <BaseIcon :path="mdiPlus" size="18" />
                Add medicine
              </button>

              <label class="block">
                <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Verification note
                </span>
                <textarea
                  v-model="verifyForm.verificationNote"
                  rows="4"
                  placeholder="Add any clarification for the customer or order team"
                  class="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
                />
              </label>
            </div>

            <div class="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50 px-6 py-5 sm:flex-row sm:justify-end">
              <button
                class="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                @click="verifyModalOpen = false"
              >
                Cancel
              </button>
              <button
                class="rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                :disabled="actionReq.pending.value"
                @click="submitVerification"
              >
                {{ actionReq.pending.value ? "Saving..." : "Verify prescription" }}
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <Teleport to="body">
      <Transition name="fade-overlay">
        <div
          v-if="rejectModalOpen && selectedPrescription"
          class="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div class="absolute inset-0 bg-slate-950/55 backdrop-blur-sm" @click="rejectModalOpen = false" />

          <div class="relative z-10 w-full max-w-xl overflow-hidden rounded-[30px] bg-white shadow-2xl">
            <div class="border-b border-slate-100 px-6 py-5">
              <h3 class="text-2xl font-semibold text-slate-900">Reject Prescription</h3>
              <p class="mt-2 text-sm text-slate-500">
                Explain why this prescription cannot move forward.
              </p>
            </div>

            <div class="px-6 py-6">
              <label class="block">
                <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Rejection reason
                </span>
                <textarea
                  v-model="rejectForm.rejectionReason"
                  rows="5"
                  placeholder="For example: prescription image is unreadable, required medicine is missing, or prescriber details are incomplete"
                  class="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-rose-400 focus:bg-white focus:ring-4 focus:ring-rose-500/10"
                />
              </label>
            </div>

            <div class="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50 px-6 py-5 sm:flex-row sm:justify-end">
              <button
                class="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                @click="rejectModalOpen = false"
              >
                Cancel
              </button>
              <button
                class="rounded-2xl bg-rose-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
                :disabled="actionReq.pending.value"
                @click="submitRejection"
              >
                {{ actionReq.pending.value ? "Saving..." : "Reject prescription" }}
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
