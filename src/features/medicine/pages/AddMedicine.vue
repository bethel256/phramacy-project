<script setup>
import { useRouter } from "vue-router";
import { useApiRequest } from "@/composables/useApiRequest";
import { useForm } from "@/components/new_form_builder/useForm";
import { removeUndefined, toasted } from "@/utils/utils";
import { createMedicine } from "../api/medicineApi";
import MedicineForm from "../components/MedicineForm.vue";
import { useMedicines } from "../store/medicineStore";

const router = useRouter();
const medicineStore = useMedicines();
const createReq = useApiRequest();
const { submit } = useForm("medicineForm");

function createItem({ values }) {
  const payload = removeUndefined({
    ...values,
    otc: values.otc === "true",
  });

  createReq.send(() => createMedicine(payload), (res) => {
    if (res.success) {
      medicineStore.add(res.data);
      toasted(true, "Medicine created successfully");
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
        <h1 class="text-xl font-bold">Add Medicine</h1>
      </div>

      <MedicineForm />

      <div class="border-t border-gray-100 px-6 py-4">
        <button
          class="inline-flex items-center justify-center rounded-md bg-primary px-5 py-2.5 text-white transition-colors hover:bg-primary/90"
          :disabled="createReq.pending.value"
          @click.prevent="submit(createItem)"
        >
          {{ createReq.pending.value ? 'Saving...' : 'Create Medicine' }}
        </button>
      </div>
    </div>
  </div>
</template>
