<script setup>
import { computed, onMounted, reactive, ref, watch } from "vue";
import {
  mdiDeleteAlert,
  mdiMagnify,
  mdiPackageVariantClosed,
  mdiPencil,
  mdiPlus,
  mdiStorefrontOutline,
  mdiChevronDown,
  mdiCross,
} from "@mdi/js";
import { useAuth } from "@/stores/auth";
import BaseIcon from "@/components/base/BaseIcon.vue";
import Table from "@/components/Table.vue";
import { useApiRequest } from "@/composables/useApiRequest";
import { toasted } from "@/utils/utils";
import { getAllDrugStores } from "@/features/drugStore/api/drugStoreApi";
import { getAllMedicines } from "@/features/medicine/api/medicineApi";
import { getAllPharmacy } from "@/features/pharmacy/api/pharmacyApi";
import {
  createInventoryItem,
  getInventory,
  removeInventoryItem,
  updateInventoryItem,
} from "../api/inventoryApi";
import { useInventoryStore } from "../store/inventoryStore";
import {
  buildPaginationMeta,
  extractRows,
  filterManagedDrugStores,
  filterManagedPharmacies,
  getAuthUser,
  getPrimaryManagedDrugStore,
  getPrimaryManagedPharmacy,
  isAdminUser,
  isDrugStoreUser,
} from "@/features/workflow/utils/workflowUi";

const inventoryStore = useInventoryStore();
const authStore = useAuth();

const supportReq = useApiRequest();
const inventoryReq = useApiRequest();
const saveReq = useApiRequest();

const medicines = ref([]);
const pharmacies = ref([]);
const drugStores = ref([]);

const search = ref("");
const ownerType = ref("pharmacy");
const ownerId = ref("");
const showAddModal = ref(false);
const showEditModal = ref(false); // New edit modal state
const editingItem = ref(null); // Store the item being edited

const createForm = reactive({
  medicine: "",
  quantity: "",
  unit_cost: "",
  expiryDate: "",
});

const editForm = reactive({
  id: null,
  medicine: "",
  medicineName: "",
  quantity: "",
  unit_cost: "",
  expiryDate: "",
});

const pagination = reactive({
  page: 1,
  totalPages: 1,
  totalElements: 0,
  size: 20,
});

const currentUser = computed(() => getAuthUser(authStore));
const isAdmin = computed(() => isAdminUser(currentUser.value));
const isDrugStoreStaff = computed(
  () => !isAdmin.value && isDrugStoreUser(currentUser.value)
);
const accessiblePharmacies = computed(() =>
  isAdmin.value
    ? pharmacies.value
    : filterManagedPharmacies(pharmacies.value, currentUser.value)
);
const accessibleDrugStores = computed(() =>
  isAdmin.value
    ? drugStores.value
    : filterManagedDrugStores(drugStores.value, currentUser.value)
);
const ownerOptions = computed(() => {
  const source =
    ownerType.value === "drugstore"
      ? accessibleDrugStores.value
      : accessiblePharmacies.value;

  return source.map((item) => ({
    value: item._id,
    label: item.name,
    status: item.status,
  }));
});
const selectedOwner = computed(() =>
  (ownerType.value === "drugstore"
    ? accessibleDrugStores.value
    : accessiblePharmacies.value
  ).find((item) => String(item._id) === String(ownerId.value)) || null
);
const canManageInventory = computed(
  () => isAdmin.value || ownerType.value === "drugstore"
);
const medicineOptions = computed(() =>
  medicines.value.map((medicine) => ({
    value: medicine._id,
    label: `${medicine.name}${
      medicine.generic_name ? ` (${medicine.generic_name})` : ""
    }`,
  }))
);
const paginationMeta = computed(() => buildPaginationMeta(pagination));
const pageHeadline = computed(() =>
  ownerType.value === "drugstore" ? "Drug Store Inventory" : "Pharmacy Inventory"
);
const pageDescription = computed(() => {
  if (canManageInventory.value) {
    return "Track stock, update quantities, and keep active inventory accurate.";
  }

  return "Review current pharmacy stock. Pharmacy inventory changes now flow through approved drug-store requests instead of manual edits.";
});
const scopeSummary = computed(() => {
  if (!selectedOwner.value) {
    return "No organization is linked to this account yet.";
  }

  return `${selectedOwner.value.name} • ${ownerType.value === "drugstore" ? "Drug store" : "Pharmacy"} scope`;
});

function toDateInputValue(value) {
  if (!value) return "";
  return String(value).slice(0, 10);
}

function resetCreateForm() {
  createForm.medicine = "";
  createForm.quantity = "";
  createForm.unit_cost = "";
  createForm.expiryDate = "";
}

function resetEditForm() {
  editForm.id = null;
  editForm.medicine = "";
  editForm.medicineName = "";
  editForm.quantity = "";
  editForm.unit_cost = "";
  editForm.expiryDate = "";
  editingItem.value = null;
}

function syncOwnerScope() {
  if (isAdmin.value) {
    const nextOwnerOptions =
      ownerType.value === "drugstore"
        ? accessibleDrugStores.value
        : accessiblePharmacies.value;

    if (!nextOwnerOptions.length) {
      const fallbackType = ownerType.value === "drugstore" ? "pharmacy" : "drugstore";
      const fallbackOptions =
        fallbackType === "drugstore"
          ? accessibleDrugStores.value
          : accessiblePharmacies.value;

      if (fallbackOptions.length) {
        ownerType.value = fallbackType;
      }
    }
  } else if (isDrugStoreStaff.value) {
    ownerType.value = "drugstore";
  } else {
    ownerType.value = "pharmacy";
  }

  const validIds = ownerOptions.value.map((option) => String(option.value));
  if (!validIds.includes(String(ownerId.value))) {
    ownerId.value = ownerOptions.value[0]?.value || "";
  }
}

function loadInventory(page = 1) {
  if (!ownerId.value) {
    inventoryStore.set([]);
    pagination.page = 1;
    pagination.totalPages = 1;
    pagination.totalElements = 0;
    return;
  }

  inventoryReq.send(
    () =>
      getInventory(ownerType.value, ownerId.value, {
        page,
        limit: pagination.size,
        search: search.value || undefined,
      }),
    (res) => {
      if (!res.success) {
        if (res.status === 404) {
          inventoryStore.set([]);
          pagination.page = 1;
          pagination.totalPages = 1;
          pagination.totalElements = 0;
          return;
        }

        toasted(false, "", res.error || "Failed to load inventory");
        return;
      }

      inventoryStore.set(res.data?.data || []);
      pagination.page = res.data?.pagination?.currentPage || page;
      pagination.totalPages = res.data?.pagination?.totalPages || 1;
      pagination.totalElements = res.data?.pagination?.totalItems || 0;
    }
  );
}

function loadSupportData() {
  supportReq.send(
    () => Promise.all([getAllMedicines(), getAllPharmacy(), getAllDrugStores()]),
    ([medicineRes, pharmacyRes, drugStoreRes]) => {
      medicines.value = medicineRes?.success ? extractRows(medicineRes.data) : [];
      pharmacies.value = pharmacyRes?.success ? extractRows(pharmacyRes.data) : [];
      drugStores.value = drugStoreRes?.success ? extractRows(drugStoreRes.data) : [];

      if (!isAdmin.value && !isDrugStoreStaff.value) {
        const primaryPharmacy = getPrimaryManagedPharmacy(
          pharmacies.value,
          currentUser.value
        );
        ownerType.value = "pharmacy";
        ownerId.value = primaryPharmacy?._id || "";
      } else if (!isAdmin.value) {
        const primaryDrugStore = getPrimaryManagedDrugStore(
          drugStores.value,
          currentUser.value
        );
        ownerType.value = "drugstore";
        ownerId.value = primaryDrugStore?._id || "";
      }

      syncOwnerScope();
      loadInventory(1);
    }
  );
}

function openAddModal() {
  if (!canManageInventory.value) return;
  resetCreateForm();
  showAddModal.value = true;
}

function closeAddModal() {
  showAddModal.value = false;
  resetCreateForm();
}

function openEditModal(row) {
  if (!canManageInventory.value) return;
  
  console.log("Opening edit modal for row:", row);
  
  // Get the inventory item ID
  const itemId = row._id || row.id;
  
  if (!itemId) {
    console.error("No ID found for inventory item", row);
    toasted(false, "", "Could not find item ID");
    return;
  }
  
  // Populate edit form with current values
  editForm.id = itemId;
  editForm.medicine = row.medicine?._id || row.medicine;
  editForm.medicineName = row.medicine?.name || "Unknown Medicine";
  editForm.quantity = row.quantity?.toString() || "";
  editForm.unit_cost = row.unit_cost?.toString() || "";
  editForm.expiryDate = toDateInputValue(row.expiryDate);
  
  editingItem.value = row;
  showEditModal.value = true;
  
  console.log("Edit modal opened with form:", editForm);
}

function closeEditModal() {
  showEditModal.value = false;
  resetEditForm();
}

function createItem() {
  if (!canManageInventory.value || !ownerId.value) {
    toasted(false, "", "Inventory changes are not allowed for this scope");
    return;
  }

  const payload = {
    medicine: createForm.medicine,
    quantity: Number(createForm.quantity),
    unit_cost:
      createForm.unit_cost !== "" ? Number(createForm.unit_cost) : undefined,
    expiryDate: createForm.expiryDate,
    ...(ownerType.value === "drugstore"
      ? { drugStore: ownerId.value }
      : { pharmacy: ownerId.value }),
  };

  saveReq.send(() => createInventoryItem(ownerType.value, payload), (res) => {
    if (!res.success) {
      toasted(false, "", res.error || "Failed to save inventory");
      return;
    }

    closeAddModal();
    toasted(true, "Inventory saved successfully");
    loadInventory(1);
  });
}

function updateItem() {
  if (!editForm.id || !canManageInventory.value) {
    toasted(false, "", "No item selected for editing");
    return;
  }

  const payload = {
    quantity: Number(editForm.quantity),
    unit_cost:
      editForm.unit_cost !== "" ? Number(editForm.unit_cost) : undefined,
    expiryDate: editForm.expiryDate || undefined,
  };

  saveReq.send(
    () => updateInventoryItem(ownerType.value, editForm.id, payload),
    (res) => {
      if (!res.success) {
        toasted(false, "", res.error || "Failed to update inventory");
        return;
      }

      // Update the store with the new data
      if (res.data?.data) {
        inventoryStore.update(editForm.id, res.data.data);
      }
      
      closeEditModal();
      toasted(true, "Inventory updated successfully");
      
      // Reload the current page to ensure consistency
      loadInventory(pagination.page);
    }
  );
}

function deleteItem(row) {
  if (!canManageInventory.value) return;

  const itemId = row._id || row.id;
  if (!itemId) return;
  
  if (!window.confirm(`Delete inventory item "${row.medicine?.name || 'Unknown'}"?`)) return;

  saveReq.send(() => removeInventoryItem(ownerType.value, itemId), (res) => {
    if (!res.success) {
      toasted(false, "", res.error || "Failed to delete inventory item");
      return;
    }

    inventoryStore.remove(itemId);
    toasted(true, "Inventory deleted successfully");
    loadInventory(pagination.page);
  });
}

function nextPage() {
  if (pagination.page < pagination.totalPages) {
    loadInventory(pagination.page + 1);
  }
}

function previousPage() {
  if (pagination.page > 1) {
    loadInventory(pagination.page - 1);
  }
}

function goToPage(page) {
  loadInventory(page);
}

function setPerPage(size) {
  pagination.size = Number(size) || 20;
  loadInventory(1);
}

watch(ownerType, () => {
  syncOwnerScope();
});

watch(ownerId, () => {
  loadInventory(1);
});

watch(search, () => {
  loadInventory(1);
});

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
            <BaseIcon :path="mdiPackageVariantClosed" size="26" />
          </div>
          <h1 class="text-3xl font-semibold tracking-tight">{{ pageHeadline }}</h1>
          <p class="mt-2 max-w-2xl text-sm text-white/75 sm:text-base">
            {{ pageDescription }}
          </p>
        </div>

        <div class="rounded-3xl border border-white/10 bg-white/5 px-4 py-4 text-sm text-white/80 shadow-lg backdrop-blur">
          <p class="text-xs uppercase tracking-[0.18em] text-white/50">Current scope</p>
          <p class="mt-2 text-lg font-semibold text-white">{{ scopeSummary }}</p>
          <p class="mt-1 text-sm text-white/65">
            {{ pagination.totalElements }} stock lines available in this view
          </p>
        </div>
      </div>
    </section>

    <section class="rounded-[28px] border border-slate-200/70 bg-white shadow-sm">
      <div class="border-b border-slate-100 bg-white px-6 py-6 lg:px-12">
        <div class="grid grid-cols-1 gap-y-6 gap-x-4 xl:grid-cols-12 xl:items-end">
          
          <div class="xl:col-span-8">
            <label class="block">
              <span class="mb-2 block text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
                Search medicine
              </span>
              <div class="relative group">
                <input
                  v-model="search"
                  type="text"
                  placeholder="Search by medicine name, generic name..."
                  class="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3.5 pl-11 pr-4 text-sm text-slate-700 outline-none transition-all duration-200 focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
                />
                <span class="absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400 group-focus-within:text-primary transition-colors">
                  <BaseIcon :path="mdiMagnify" size="20" />
                </span>
              </div>
            </label>
          </div>

          <div class="xl:col-span-4 ml-24 mr-12 flex items-end">
            <button
              v-if="canManageInventory"
              class="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-6 py-3.5 text-sm font-bold text-white transition-all hover:bg-primary hover:shadow-lg hover:shadow-primary/20 active:scale-95"
              @click="openAddModal"
            >
              <BaseIcon :path="mdiPlus" size="24" />
              <span>Add inventory</span>
            </button>
          </div>

          <template v-if="isAdmin">
            <div class="xl:col-span-4">
              <label class="block">
                <span class="mb-2 block text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
                  Inventory type
                </span>
                <div class="relative">
                  <select
                    v-model="ownerType"
                    class="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm text-slate-700 outline-none transition-all focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10 appearance-none"
                  >
                    <option value="pharmacy">Pharmacy</option>
                    <option value="drugstore">Drug store</option>
                  </select>
                  <span class="pointer-events-none absolute inset-y-0 right-4 flex items-center text-slate-400">
                     <BaseIcon :path="mdiChevronDown" size="20" />
                  </span>
                </div>
              </label>
            </div>

            <div class="xl:col-span-8 ml-36">
              <label class="block">
                <span class="mb-2 block text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
                  Organization
                </span>
                <div class="relative">
                  <select
                    v-model="ownerId"
                    class="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm text-slate-700 outline-none transition-all focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10 appearance-none"
                  >
                    <option value="">Select organization</option>
                    <option v-for="option in ownerOptions" :key="option.value" :value="option.value">
                      {{ option.label }}
                    </option>
                  </select>
                  <span class="pointer-events-none absolute inset-y-0 right-4 flex items-center text-slate-400">
                     <BaseIcon :path="mdiChevronDown" size="20" />
                  </span>
                </div>
              </label>
            </div>
          </template>
        </div>
      </div>
      
      <div class="p-4 sm:p-6">
        <div
          v-if="!ownerId && !supportReq.pending.value"
          class="rounded-[28px] border border-dashed border-slate-200 bg-slate-50 px-6 py-10 text-center text-sm text-slate-500"
        >
          No pharmacy or drug store is linked to this account yet.
        </div>

        <Table
          v-else
          :rows="inventoryStore.items"
          :pending="inventoryReq.pending.value || supportReq.pending.value"
          :pagination="paginationMeta"
          :headers="{
            head: ['Medicine', 'Generic Name', 'Quantity', 'Unit Cost', 'Expiry Date', 'OTC', 'Actions'],
            row: ['medicine', 'generic_name', 'quantity', 'unit_cost', 'expiryDate', 'otc'],
          }"
          :cells="{
            medicine: (_, row) => row?.medicine?.name || '-',
            generic_name: (_, row) => row?.medicine?.generic_name || '-',
            quantity: (value) => value ?? 0,
            unit_cost: (value) => value ?? 0,
            expiryDate: (value) => toDateInputValue(value) || '-',
            otc: (_, row) => (row?.medicine?.otc ? 'Yes' : 'No'),
          }"
          @next-page="nextPage"
          @prev-page="previousPage"
          @page-change="goToPage"
          @page-size-change="setPerPage"
        >
          <template #actions="{ row }">
            <div class="flex items-center gap-2">
              <button
                v-if="canManageInventory"
                class="inline-flex items-center justify-center rounded-xl bg-slate-100 p-2 text-slate-600 transition hover:bg-slate-900 hover:text-white"
                @click.stop="openEditModal(row)"
              >
                <BaseIcon :path="mdiPencil" size="18" />
              </button>

              <button
                v-if="canManageInventory"
                class="inline-flex items-center justify-center rounded-xl bg-rose-50 p-2 text-rose-700 transition hover:bg-rose-600 hover:text-white"
                @click.stop="deleteItem(row)"
              >
                <BaseIcon :path="mdiDeleteAlert" size="18" />
              </button>

              <span
                v-if="!canManageInventory"
                class="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-600"
              >
                Read only
              </span>
            </div>
          </template>
        </Table>
      </div>
    </section>

    <!-- Add Modal -->
    <Teleport to="body">
      <Transition name="modal-fade">
        <div
          v-if="showAddModal"
          class="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            class="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
            @click="closeAddModal"
          />

          <div
            class="relative z-10 w-full max-w-2xl overflow-hidden rounded-[30px] bg-white shadow-2xl"
          >
            <div class="border-b border-slate-100 px-6 py-5">
              <div class="flex items-start justify-between gap-4">
                <div>
                  <p class="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                    New Stock Entry
                  </p>
                  <h3 class="mt-1 text-2xl font-semibold text-slate-900">
                    Add Inventory
                  </h3>
                  <p class="mt-2 text-sm text-slate-500">
                    {{ selectedOwner?.name || "Selected organization" }}
                  </p>
                </div>
                <button
                  class="rounded-2xl bg-slate-100 p-3 text-slate-600 transition hover:bg-slate-900 hover:text-white"
                  @click="closeAddModal"
                >
                  <BaseIcon :path="mdiCross" size="18" class="rotate-45" />
                </button>
              </div>
            </div>

            <div class="space-y-5 px-6 py-6">
              <label class="block mr-12">
                <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Medicine
                </span>
                <select
                  v-model="createForm.medicine"
                  class="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
                >
                  <option value="">Select medicine</option>
                  <option
                    v-for="option in medicineOptions"
                    :key="option.value"
                    :value="option.value"
                  >
                    {{ option.label }}
                  </option>
                </select>
              </label>

              <div class="grid gap-6 md:grid-cols-2">
                <label class="block mr-12">
                  <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                    Quantity
                  </span>
                  <input
                    v-model="createForm.quantity"
                    type="number"
                    min="1"
                    class="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
                  />
                </label>

                <label class="block mr-12">
                  <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                    Unit cost
                  </span>
                  <input
                    v-model="createForm.unit_cost"
                    type="number"
                    min="0"
                    step="0.01"
                    class="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
                  />
                </label>
              </div>
              <label class="block mr-12">
                <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Expiry date
                </span>
                <input
                  v-model="createForm.expiryDate"
                  type="date"
                  class="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
                />
              </label>
            </div>

            <div class="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50 px-6 py-5 sm:flex-row sm:justify-end">
              <button
                class="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                @click="closeAddModal"
              >
                Cancel
              </button>
              <button
                class="rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
                :disabled="saveReq.pending.value"
                @click="createItem"
              >
                {{ saveReq.pending.value ? "Saving..." : "Save inventory" }}
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- Edit Modal -->
    <Teleport to="body">
      <Transition name="modal-fade">
        <div
          v-if="showEditModal"
          class="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            class="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
            @click="closeEditModal"
          />

          <div
            class="relative z-10 w-full max-w-2xl overflow-hidden rounded-[30px] bg-white shadow-2xl"
          >
            <div class="border-b border-slate-100 px-6 py-5">
              <div class="flex items-start justify-between gap-4">
                <div>
                  <p class="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                    Edit Stock Entry
                  </p>
                  <h3 class="mt-1 text-2xl font-semibold text-slate-900">
                    Edit Inventory
                  </h3>
                  <p class="mt-2 text-sm text-slate-500">
                    Medicine: <strong>{{ editForm.medicineName }}</strong>
                  </p>
                </div>
                <button
                  class="rounded-2xl bg-slate-100 p-3 text-slate-600 transition hover:bg-slate-900 hover:text-white"
                  @click="closeEditModal"
                >
                  <BaseIcon :path="mdiCross" size="18" class="rotate-45" />
                </button>
              </div>
            </div>

            <div class="space-y-5 px-6 py-6">
              <div class="grid gap-6 md:grid-cols-2">
                <label class="block mr-12">
                  <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                    Quantity
                  </span>
                  <input
                    v-model="editForm.quantity"
                    type="number"
                    min="0"
                    class="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
                  />
                </label>

                <label class="block mr-12">
                  <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                    Unit cost
                  </span>
                  <input
                    v-model="editForm.unit_cost"
                    type="number"
                    min="0"
                    step="0.01"
                    class="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
                  />
                </label>
              </div>
              
              <label class="block mr-12">
                <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Expiry date
                </span>
                <input
                  v-model="editForm.expiryDate"
                  type="date"
                  class="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
                />
              </label>
            </div>

            <div class="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50 px-6 py-5 sm:flex-row sm:justify-end">
              <button
                class="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                @click="closeEditModal"
              >
                Cancel
              </button>
              <button
                class="rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
                :disabled="saveReq.pending.value"
                @click="updateItem"
              >
                {{ saveReq.pending.value ? "Updating..." : "Update inventory" }}
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.25s ease;
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}
</style>