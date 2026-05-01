<script setup>
import { onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useApiRequest } from "@/composables/useApiRequest";
import { useForm } from "@/components/new_form_builder/useForm";
import { removeUndefined, toasted } from "@/utils/utils";
import { getMedicineById, updateMedicineById } from "../api/medicineApi";
import MedicineForm from "../components/MedicineForm.vue";
import { useMedicines } from "../store/medicineStore";

const route = useRoute();
const router = useRouter();
const medicineStore = useMedicines();
const medicineId = route.params.medicineId;
const medicine = ref(
  medicineStore.medicines.find(
    (item) => medicineStore.getMedicineId(item) === medicineId
  ) || {}
);
const loadReq = useApiRequest();
const updateReq = useApiRequest();
const { submit } = useForm("medicineForm");

onMounted(() => {
  if (medicine.value?._id) {
    return;
  }

  loadReq.send(() => getMedicineById(medicineId), (res) => {
    if (res.success) {
      medicine.value = res.data || {};
      return;
    }

    toasted(false, "", res.error);
  });
});

function updateItem({ values }) {
  const payload = removeUndefined({
    ...values,
    otc: values.otc === "true",
  });

  updateReq.send(() => updateMedicineById(medicineId, payload), (res) => {
    if (res.success) {
      medicine.value = res.data || { ...medicine.value, ...payload, _id: medicineId };
      medicineStore.update(medicineId, medicine.value);
      toasted(true, "Medicine updated successfully");
      router.push("/medicine");
      return;
    }

    toasted(false, "", res.error);
  });
}
</script>

<template>
  <div class="p-4 sm:p-7">
    <button class="mb-4 text-sm font-medium text-primary-dark" @click="router.back()">
      Back
    </button>

    <div class="mx-auto max-w-4xl rounded-lg border border-gray-100 bg-white shadow-sm">
      <div class="border-b border-gray-100 px-6 py-4">
        <h1 class="text-xl font-bold">Edit Medicine</h1>
      </div>

      <div v-if="loadReq.pending.value" class="p-6 text-sm text-gray-500">
        Loading medicine details...
      </div>

      <MedicineForm v-else :medicine="medicine" />

      <div class="border-t border-gray-100 px-6 py-4">
        <button
          class="inline-flex items-center justify-center rounded-md bg-primary px-5 py-2.5 text-white transition-colors hover:bg-primary/90"
          :disabled="updateReq.pending.value || loadReq.pending.value"
          @click.prevent="submit(updateItem)"
        >
          {{ updateReq.pending.value ? 'Saving...' : 'Update Medicine' }}
        </button>
      </div>
    </div>
  </div>
</template>
