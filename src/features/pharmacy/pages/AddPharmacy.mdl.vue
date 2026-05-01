<script setup>
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { useApiRequest } from "@/composables/useApiRequest";
import { useForm } from "@/components/new_form_builder/useForm";
import { removeUndefined, toasted } from "@/utils/utils";
import { getAllUser } from "@/features/users/Api/UserApi";
import { CreatePharmacy } from "../api/pharmacyApi";
import { usePharmacy } from "../store/pharmacyStore";
import PharmacyForm from "../components/pharmacyForm.vue";

const router = useRouter();
const pharmacyStore = usePharmacy();
const users = ref([]);
const usersReq = useApiRequest();
const createReq = useApiRequest();
const { submit } = useForm("pharmacyForm");

onMounted(() => {
  usersReq.send(() => getAllUser(), (res) => {
    if (res.success) {
      users.value = res.data?.users || [];
      return;
    }

    toasted(false, "", res.error);
  });
});

const staffOptions = computed(() =>
  users.value.map((user) => ({
    label: `${user.username}${user?.role?.name ? ` (${user.role.name})` : ""}`,
    value: user._id,
  }))
);

function createPharmacy({ values }) {
  const payload = removeUndefined({
    ...values,
    latitude: values.latitude !== "" ? Number(values.latitude) : undefined,
    longitude: values.longitude !== "" ? Number(values.longitude) : undefined,
  });

  createReq.send(() => CreatePharmacy(payload), (res) => {
    if (res.success) {
      if (res.data?.pharmacy) {
        pharmacyStore.add(res.data.pharmacy);
      }
      toasted(true, "Pharmacy created successfully");
      router.push("/pharmacy");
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

    <div class="mx-auto max-w-5xl rounded-lg border border-gray-100 bg-white shadow-sm">
      <div class="border-b border-gray-100 px-6 py-4">
        <h1 class="text-xl font-bold">Add Pharmacy</h1>
      </div>

      <div v-if="usersReq.pending.value" class="p-6 text-sm text-gray-500">
        Loading staff options...
      </div>

      <PharmacyForm v-else :staff-options="staffOptions" />

      <div class="border-t border-gray-100 px-6 py-4">
        <button
          class="inline-flex items-center justify-center rounded-md bg-primary px-5 py-2.5 text-white transition-colors hover:bg-primary/90"
          :disabled="createReq.pending.value || usersReq.pending.value"
          @click.prevent="submit(createPharmacy)"
        >
          {{ createReq.pending.value ? 'Saving...' : 'Create Pharmacy' }}
        </button>
      </div>
    </div>
  </div>
</template>
