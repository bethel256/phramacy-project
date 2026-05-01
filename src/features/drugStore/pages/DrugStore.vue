<script setup>
import {
  mdiDeleteAlert,
  mdiPencil,
  mdiStore,
} from "@mdi/js";
import BaseIcon from "@/components/base/BaseIcon.vue";
import Table from "@/components/Table.vue";
import { useApiRequest } from "@/composables/useApiRequest";
import { usePaginations } from "@/composables/usePaginationTemp";
import { toasted } from "@/utils/utils";
import {
  getAllDrugStores,
  removeDrugStoreById,
} from "../api/drugStoreApi";
import { useDrugStores } from "../store/drugStore";

const drugStoreStore = useDrugStores();
const pagination = usePaginations({
  store: drugStoreStore,
  cb: getAllDrugStores,
});
const removeReq = useApiRequest();

function getStaffName(store) {
  const staff = store?.drugStoreStaff;
  if (!staff) return "-";
  return staff?.username || [staff?.first_name, staff?.last_name].filter(Boolean).join(" ") || "-";
}

function removeDrugStore(store) {
  const storeId = drugStoreStore.getDrugStoreId(store);
  if (!storeId) return;

  if (!window.confirm(`Delete drug store "${store?.name || "selected"}"?`)) {
    return;
  }

  removeReq.send(() => removeDrugStoreById(storeId), (res) => {
    if (res.success) {
      drugStoreStore.remove(storeId);
    }
    toasted(res.success, "Drug store removed successfully", res.error);
  });
}
</script>

<template>
  <div class="p-4 sm:p-7">
    <div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex items-center gap-3">
        <BaseIcon :path="mdiStore" size="28" />
        <div>
          <h1 class="text-2xl font-bold">Drug Stores</h1>
          <p class="text-sm text-gray-500">Manage the drug stores registered in the backend.</p>
        </div>
      </div>

      <router-link
        to="/drugStore/new"
        class="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-white shadow-sm transition-colors hover:bg-primary/90"
      >
        Add Drug Store
      </router-link>
    </div>

    <div class="rounded-lg border border-gray-100 bg-white shadow-sm">
      <Table
        :rows="drugStoreStore.drugStores"
        :pending="pagination.pending.value"
        :pagination="pagination.meta.value"
        :headers="{
          head: ['Name', 'Address', 'Phone', 'Email', 'Status', 'Staff', 'Actions'],
          row: ['name', 'address', 'phone', 'email', 'status', 'staff'],
        }"
        :cells="{
          address: (_, row) => row?.location?.address || '-',
          phone: (_, row) => row?.contactInfo?.phone || '-',
          email: (_, row) => row?.contactInfo?.email || '-',
          status: (val) => val || '-',
          staff: (_, row) => getStaffName(row),
        }"
        @next-page="pagination.next"
        @prev-page="pagination.previous"
        @page-change="pagination.goToPage"
        @page-size-change="pagination.setPerPage"
      >
        <template #actions="{ row }">
          <div class="flex items-center gap-2">
            <button
              class="rounded bg-primary-soft p-2 text-primary-dark transition-colors hover:bg-primary hover:text-white"
              @click.stop="$router.push(`/drugStore/${drugStoreStore.getDrugStoreId(row)}/edit`)"
            >
              <BaseIcon :path="mdiPencil" size="18" />
            </button>

            <button
              class="rounded bg-red-50 p-2 text-red-600 transition-colors hover:bg-red-600 hover:text-white"
              @click.stop="removeDrugStore(row)"
            >
              <BaseIcon :path="mdiDeleteAlert" size="18" />
            </button>
          </div>
        </template>
      </Table>
    </div>
  </div>
</template>
