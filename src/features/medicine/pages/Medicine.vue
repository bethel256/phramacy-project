<script setup>
import {
  mdiDeleteAlert,
  mdiMagnify,
  mdiMedicalBag,
  mdiPencil,
  mdiFileImport,
  mdiFileDownload,
} from "@mdi/js";
import BaseIcon from "@/components/base/BaseIcon.vue";
import Table from "@/components/Table.vue";
import { useApiRequest } from "@/composables/useApiRequest";
import { usePaginations } from "@/composables/usePaginationTemp";
import { toasted } from "@/utils/utils";
import { getAllMedicines, removeMedicineById, importMedicines, downloadSampleMedicines } from "../api/medicineApi";
import { useMedicines } from "../store/medicineStore";
import { ref } from "vue";

const medicineStore = useMedicines();
const pagination = usePaginations({
  store: medicineStore,
  cb: getAllMedicines,
});
const search = pagination.search;
const removeReq = useApiRequest();
const importFile = ref(null);
const importPending = ref(false);

function removeMedicine(medicine) {
  const medicineId = medicineStore.getMedicineId(medicine);
  if (!medicineId) return;

  if (!window.confirm(`Delete medicine "${medicine?.name || "selected"}"?`)) {
    return;
  }

  removeReq.send(() => removeMedicineById(medicineId), (res) => {
    if (res.success) {
      medicineStore.remove(medicineId);
    }
    toasted(res.success, "Medicine removed successfully", res.error);
  });
}

function handleFileUpload(event) {
  const file = event.target.files?.[0];
  if (!file) return;

  importPending.value = true;
  importMedicines(file)
    .then((res) => {
      if (res.success) {
        toasted(true, "Medicines imported successfully");
        pagination.refresh();
      } else {
        toasted(false, res.error?.message || "Failed to import medicines");
      }
    })
    .catch((err) => {
      toasted(false, err.message || "Failed to import medicines");
    })
    .finally(() => {
      importPending.value = false;
      importFile.value = null;
      event.target.value = "";
    });
}

function downloadSample() {
  downloadSampleMedicines()
    .then((res) => {
      if (res.status === 200) {
        const url = window.URL.createObjectURL(new Blob([res.data]));
        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", "medicines_sample.xlsx");
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
      }
    })
    .catch((err) => {
      toasted(false, "Failed to download sample");
    });
}
</script>

<template>
  <div class="p-4 sm:p-7">
    <div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex items-center gap-3">
        <BaseIcon :path="mdiMedicalBag" size="28" />
        <div>
          <h1 class="text-2xl font-bold">Medicines</h1>
          <p class="text-sm text-gray-500">Manage medicines and their catalog details.</p>
        </div>
      </div>

      <router-link
        to="/medicine/new"
        class="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-white shadow-sm transition-colors hover:bg-primary/90"
      >
        Add Medicine
      </router-link>
    </div>

    <div class="mb-4 flex items-center gap-3">
      <label class="cursor-pointer inline-flex items-center gap-2 rounded-md bg-green-600 px-4 py-2 text-white shadow-sm transition-colors hover:bg-green-700">
        <BaseIcon :path="mdiFileImport" size="18" />
        <span>Import Medicines</span>
        <input
          type="file"
          accept=".xlsx,.xls,.csv"
          class="hidden"
          @change="handleFileUpload"
        />
      </label>

      <button
        class="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-white shadow-sm transition-colors hover:bg-blue-700"
        @click="downloadSample"
      >
        <BaseIcon :path="mdiFileDownload" size="18" />
        <span>Download Sample</span>
      </button>
    </div>

    <div class="rounded-lg border border-gray-100 bg-white shadow-sm">
      <div class="border-b border-gray-100 px-4 py-4 sm:px-6">
        <label class="block max-w-md">
          <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-gray-500">
            Search Medicines
          </span>
          <div class="flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3">
            <BaseIcon :path="mdiMagnify" size="18" class="text-gray-400" />
            <input
              v-model="search"
              type="text"
              class="w-full bg-transparent text-sm text-gray-700 outline-none"
              placeholder="Search by name, generic name, category, strength, or dosage form"
            />
          </div>
        </label>
      </div>

      <Table
        :rows="medicineStore.medicines"
        :pending="pagination.pending.value"
        :pagination="pagination.meta.value"
        :headers="{
          head: ['Name', 'Generic Name', 'Category', 'Dosage Form', 'Strength', 'Unit', 'OTC', 'Actions'],
          row: ['name', 'generic_name', 'category', 'dosage_form', 'strength', 'unit', 'otc'],
        }"
        :cells="{
          generic_name: (val) => val || '-',
          category: (val) => val || '-',
          dosage_form: (val) => val || '-',
          strength: (val) => val || '-',
          unit: (val) => val || '-',
          otc: (val) => (val ? 'Yes' : 'No'),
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
              @click.stop="$router.push(`/medicine/${medicineStore.getMedicineId(row)}/edit`)"
            >
              <BaseIcon :path="mdiPencil" size="18" />
            </button>

            <button
              class="rounded bg-red-50 p-2 text-red-600 transition-colors hover:bg-red-600 hover:text-white"
              @click.stop="removeMedicine(row)"
            >
              <BaseIcon :path="mdiDeleteAlert" size="18" />
            </button>
          </div>
        </template>
      </Table>
    </div>
  </div>
</template>
