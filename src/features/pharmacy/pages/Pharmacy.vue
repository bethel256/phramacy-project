<script setup>
import {
  mdiDeleteAlert,
  mdiHospitalBuilding,
  mdiPencil,
} from "@mdi/js";
import BaseIcon from "@/components/base/BaseIcon.vue";
import Table from "@/components/Table.vue";
import { useApiRequest } from "@/composables/useApiRequest";
import { usePaginations } from "@/composables/usePaginationTemp";
import { toasted } from "@/utils/utils";
import { getAllPharmacy, removePharmacyById } from "../api/pharmacyApi";
import { usePharmacy } from "../store/pharmacyStore";

const pharmacyStore = usePharmacy();
const pagination = usePaginations({
  store: pharmacyStore,
  cb: getAllPharmacy,
});
const removeReq = useApiRequest();

function getStaffName(pharmacy) {
  const staff = pharmacy?.pharmacyStaff;
  if (!staff) return "-";
  return staff?.username || [staff?.first_name, staff?.last_name].filter(Boolean).join(" ") || "-";
}

function removePharmacy(pharmacy) {
  const pharmacyId = pharmacyStore.getPharmacyId(pharmacy);
  if (!pharmacyId) return;

  if (!window.confirm(`Delete pharmacy "${pharmacy?.name || "selected"}"?`)) {
    return;
  }

  removeReq.send(() => removePharmacyById(pharmacyId), (res) => {
    if (res.success) {
      pharmacyStore.remove(pharmacyId);
    }
    toasted(res.success, "Pharmacy removed successfully", res.error);
  });
}
</script>

<template>
  <div class="p-4 sm:p-7">
    <div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex items-center gap-3">
        <BaseIcon :path="mdiHospitalBuilding" size="28" />
        <div>
          <h1 class="text-2xl font-bold">Pharmacies</h1>
          <p class="text-sm text-gray-500">Manage pharmacy branches registered in the backend.</p>
        </div>
      </div>

      <router-link
        to="/pharmacy/new"
        class="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-white shadow-sm transition-colors hover:bg-primary/90"
      >
        Add Pharmacy
      </router-link>
    </div>

    <div class="rounded-lg border border-gray-100 bg-white shadow-sm">
      <Table
        :rows="pharmacyStore.pharmacies"
        :pending="pagination.pending.value"
        :pagination="pagination.meta.value"
        :headers="{
          head: ['Name', 'Address', 'Phone', 'License', 'Type', 'Status', 'Staff', 'Actions'],
          row: ['name', 'address', 'phone', 'licenseNumber', 'type', 'status', 'staff'],
        }"
        :cells="{
          address: (_, row) => row?.location?.address || '-',
          phone: (_, row) => row?.contactInfo?.phone || '-',
          licenseNumber: (val) => val || '-',
          type: (val) => val || '-',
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
              @click.stop="$router.push(`/pharmacy/${pharmacyStore.getPharmacyId(row)}/edit`)"
            >
              <BaseIcon :path="mdiPencil" size="18" />
            </button>

            <button
              class="rounded bg-red-50 p-2 text-red-600 transition-colors hover:bg-red-600 hover:text-white"
              @click.stop="removePharmacy(row)"
            >
              <BaseIcon :path="mdiDeleteAlert" size="18" />
            </button>
          </div>
        </template>
      </Table>
    </div>
  </div>
</template>
