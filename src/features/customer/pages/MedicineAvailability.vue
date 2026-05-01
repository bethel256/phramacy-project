<script setup>
import { computed, onMounted, ref, watch } from "vue";
import {
  mdiMagnify,
  mdiMapMarkerOutline,
  mdiPill,
  mdiStorefrontOutline,
} from "@mdi/js";
import BaseIcon from "@/components/base/BaseIcon.vue";
import Table from "@/components/Table.vue";
import { useApiRequest } from "@/composables/useApiRequest";
import { getInventory } from "@/features/inventory/api/inventoryApi";
import { getAllPharmacy } from "@/features/pharmacy/api/pharmacyApi";
import {
  buildPaginationMeta,
  extractRows,
  formatMoney,
} from "@/features/workflow/utils/workflowUi";
import { toasted } from "@/utils/utils";

const pharmacyReq = useApiRequest();
const availabilityReq = useApiRequest();

const pharmacies = ref([]);
const inventoryItems = ref([]);
const selectedPharmacyId = ref("");
const search = ref("");
const otcOnly = ref(false);

const pagination = ref({
  page: 1,
  totalPages: 1,
  totalElements: 0,
  size: 15,
});

const paginationMeta = computed(() =>
  buildPaginationMeta({
    page: pagination.value.page,
    totalPages: pagination.value.totalPages,
    totalElements: pagination.value.totalElements,
    size: pagination.value.size,
  })
);

const activePharmacies = computed(() =>
  pharmacies.value.filter((pharmacy) => pharmacy?.status === "active")
);

const selectedPharmacy = computed(
  () =>
    activePharmacies.value.find(
      (pharmacy) => String(pharmacy._id) === String(selectedPharmacyId.value)
    ) || null
);

const summaryCards = computed(() => {
  const rows = inventoryItems.value;
  return [
    {
      title: "Available medicines",
      value: rows.length,
      note: "Visible medicines in the selected pharmacy inventory.",
    },
    {
      title: "In stock",
      value: rows.filter((item) => Number(item.quantity || 0) > 10).length,
      note: "Comfortably stocked medicines.",
    },
    {
      title: "Low stock",
      value: rows.filter((item) => {
        const quantity = Number(item.quantity || 0);
        return quantity > 0 && quantity <= 10;
      }).length,
      note: "Available now, but stock is getting limited.",
    },
    {
      title: "OTC items",
      value: rows.filter((item) => item?.medicine?.otc).length,
      note: "Medicines that can be ordered without a prescription.",
    },
  ];
});

function getStockLabel(quantity) {
  const normalized = Number(quantity || 0);
  if (normalized <= 0) return "Out of stock";
  if (normalized <= 10) return "Low stock";
  return "In stock";
}

function fetchPharmacies() {
  pharmacyReq.send(() => getAllPharmacy({ status: "active" }), (res) => {
    if (!res.success) {
      toasted(false, "", res.error || "Failed to load pharmacies");
      return;
    }

    pharmacies.value = extractRows(res.data) || [];

    if (!selectedPharmacyId.value && activePharmacies.value.length > 0) {
      selectedPharmacyId.value = activePharmacies.value[0]._id;
    }
  });
}

function fetchAvailability(page = 1) {
  if (!selectedPharmacyId.value) {
    inventoryItems.value = [];
    return;
  }

  availabilityReq.send(
    () =>
      getInventory("pharmacy", selectedPharmacyId.value, {
        page,
        limit: pagination.value.size,
        search: search.value || undefined,
        availableOnly: true,
        otcOnly: otcOnly.value ? true : undefined,
      }),
    (res) => {
      if (!res.success) {
        inventoryItems.value = [];
        toasted(false, "", res.error || "Failed to load medicine availability");
        return;
      }

      inventoryItems.value = res.data?.data || [];
      pagination.value = {
        page: res.data?.pagination?.currentPage || page,
        totalPages: res.data?.pagination?.totalPages || 1,
        totalElements: res.data?.pagination?.totalItems || 0,
        size: res.data?.pagination?.itemsPerPage || pagination.value.size,
      };
    }
  );
}

function nextPage() {
  if (pagination.value.page >= pagination.value.totalPages) return;
  fetchAvailability(pagination.value.page + 1);
}

function previousPage() {
  if (pagination.value.page <= 1) return;
  fetchAvailability(pagination.value.page - 1);
}

function goToPage(page) {
  fetchAvailability(page);
}

function setPerPage(size) {
  pagination.value.size = Number(size) || 15;
  fetchAvailability(1);
}

watch(selectedPharmacyId, () => {
  fetchAvailability(1);
});

watch(otcOnly, () => {
  fetchAvailability(1);
});

onMounted(() => {
  fetchPharmacies();
});
</script>

<template>
  <div class="space-y-6">
    <section
      class="overflow-hidden rounded-[30px] border border-slate-200/70 bg-gradient-to-br from-[#0f766e] via-[#155e75] to-slate-900 px-6 py-7 text-white shadow-xl"
    >
      <div class="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div class="max-w-3xl">
          <div
            class="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20"
          >
            <BaseIcon :path="mdiPill" size="24" />
          </div>
          <h1 class="text-3xl font-semibold tracking-tight">Medicine Availability</h1>
          <p class="mt-2 max-w-2xl text-sm text-white/80 sm:text-base">
            Compare what is available at each pharmacy before you travel or place an order.
          </p>
        </div>

        <div class="rounded-3xl border border-white/15 bg-white/10 px-5 py-4 backdrop-blur">
          <p class="text-xs uppercase tracking-[0.18em] text-white/60">Selected pharmacy</p>
          <p class="mt-2 text-lg font-semibold text-white">
            {{ selectedPharmacy?.name || "Choose a pharmacy" }}
          </p>
          <p class="mt-1 text-sm text-white/75">
            {{ selectedPharmacy?.location?.address || "Pick a pharmacy to view stock" }}
          </p>
        </div>
      </div>
    </section>

    <section class="rounded-[28px] border border-slate-200/70 bg-white p-5 shadow-sm">
      <div class="grid gap-4 lg:grid-cols-[1.1fr,1fr,0.7fr,auto]">
        <label class="block mr-8">
          <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
            Pharmacy
          </span>
          <select
            v-model="selectedPharmacyId"
            class="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
          >
            <option value="">Choose a pharmacy</option>
            <option v-for="pharmacy in activePharmacies" :key="pharmacy._id" :value="pharmacy._id">
              {{ pharmacy.name }}
            </option>
          </select>
        </label>

        <label class="block mr-8">
          <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
            Search medicine
          </span>
          <input
            v-model="search"
            type="text"
            class="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
            placeholder="Paracetamol, amoxicillin..."
            @keyup.enter="fetchAvailability(1)"
          />
        </label>

        <label class="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-2 py-3 text-sm text-slate-700 lg:mt-7">
          <input
            v-model="otcOnly"
            type="checkbox"
            class="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary"
          />
          Show OTC only
        </label>

        <button
          type="button"
          class="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary lg:mt-7"
          @click="fetchAvailability(1)"
        >
          <BaseIcon :path="mdiMagnify" size="18" />
          Search
        </button>
      </div>

      <div v-if="selectedPharmacy" class="mt-5 rounded-[24px] border border-slate-200 bg-slate-50 p-4">
        <div class="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div>
            <p class="text-sm font-semibold text-slate-900">{{ selectedPharmacy.name }}</p>
            <p class="mt-1 text-sm text-slate-500">
              {{ selectedPharmacy.location?.address || "Address not available" }}
            </p>
          </div>
          <div class="flex flex-wrap gap-3 text-xs text-slate-500">
            <span class="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5">
              <BaseIcon :path="mdiStorefrontOutline" size="14" />
              {{ selectedPharmacy.type || "Pharmacy" }}
            </span>
            <span class="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5">
              <BaseIcon :path="mdiMapMarkerOutline" size="14" />
              {{ selectedPharmacy.contactInfo?.phone || "No phone number" }}
            </span>
          </div>
        </div>
      </div>
    </section>

    <section class="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <article
        v-for="card in summaryCards"
        :key="card.title"
        class="rounded-[24px] border border-slate-200/70 bg-white p-5 shadow-sm"
      >
        <p class="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
          {{ card.title }}
        </p>
        <p class="mt-3 text-3xl font-semibold tracking-tight text-slate-900">
          {{ card.value }}
        </p>
        <p class="mt-2 text-sm text-slate-500">
          {{ card.note }}
        </p>
      </article>
    </section>

    <section class="rounded-[28px] border border-slate-200/70 bg-white shadow-sm">
      <div class="border-b border-slate-100 px-6 py-5">
        <h2 class="text-xl font-semibold text-slate-900">Availability results</h2>
        <p class="mt-1 text-sm text-slate-500">
          Medicines shown here are currently available in the selected pharmacy inventory.
        </p>
      </div>

      <div class="p-4 sm:p-6">
        <Table
          :rows="inventoryItems"
          :pending="availabilityReq.pending.value || pharmacyReq.pending.value"
          :pagination="paginationMeta"
          :headers="{
            head: ['Medicine', 'Generic', 'Stock', 'Price', 'Prescription', 'Expiry'],
            row: ['medicineName', 'genericName', 'stockStatus', 'price', 'otc', 'expiryDate'],
          }"
          :cells="{
            medicineName: (_, row) => row?.medicine?.name || 'Medicine',
            genericName: (_, row) => row?.medicine?.generic_name || '-',
            stockStatus: (_, row) => `${getStockLabel(row?.quantity)} (${row?.quantity || 0})`,
            price: (_, row) => formatMoney(Number(row?.unit_cost || 0)),
            otc: (_, row) => (row?.medicine?.otc ? 'Not required' : 'Required'),
            expiryDate: (value) => value ? new Date(value).toLocaleDateString() : '-',
          }"
          placeholder="No medicines matched the selected pharmacy and search filters."
          @next-page="nextPage"
          @prev-page="previousPage"
          @page-change="goToPage"
          @page-size-change="setPerPage"
        />
      </div>
    </section>
  </div>
</template>
