<script setup>
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useApiRequest } from "@/composables/useApiRequest";
import { useForm } from "@/components/new_form_builder/useForm";
import { removeUndefined, toasted } from "@/utils/utils";
import { getAllUser } from "@/features/users/Api/UserApi";
import { getPharmacyById, updatePharmacyById } from "../api/pharmacyApi";
import { usePharmacy } from "../store/pharmacyStore";
import PharmacyForm from "../components/pharmacyForm.vue";

const route = useRoute();
const router = useRouter();
const pharmacyStore = usePharmacy();
const pharmacyId = route.params.pharmacyId;
const pharmacy = ref(
  pharmacyStore.pharmacies.find((item) => pharmacyStore.getPharmacyId(item) === pharmacyId) || {}
);
const users = ref([]);
const loadReq = useApiRequest();
const updateReq = useApiRequest();
const { submit } = useForm("pharmacyForm");

onMounted(() => {
  loadReq.send(
    () => Promise.all([getPharmacyById(pharmacyId), getAllUser()]),
    ([pharmacyRes, usersRes]) => {
      if (pharmacyRes?.success) {
        pharmacy.value = pharmacyRes.data || {};
      } else {
        toasted(false, "", pharmacyRes?.error);
      }

      if (usersRes?.success) {
        users.value = usersRes.data?.users || [];
      } else {
        toasted(false, "", usersRes?.error);
      }
    }
  );
});

const staffOptions = computed(() =>
  users.value.map((user) => ({
    label: `${user.username}${user?.role?.name ? ` (${user.role.name})` : ""}`,
    value: user._id,
  }))
);

function updatePharmacy({ values }) {
  const payload = removeUndefined({
    ...values,
    latitude: values.latitude !== "" ? Number(values.latitude) : undefined,
    longitude: values.longitude !== "" ? Number(values.longitude) : undefined,
  });

  updateReq.send(() => updatePharmacyById(pharmacyId, payload), (res) => {
    if (res.success) {
      pharmacy.value = {
        ...pharmacy.value,
        ...payload,
        _id: pharmacyId,
      };

      if (payload.address !== undefined) {
        pharmacy.value.location = {
          ...pharmacy.value.location,
          address: payload.address,
          city: payload.city ?? pharmacy.value.location?.city,
          latitude: payload.latitude ?? pharmacy.value.location?.latitude,
          longitude: payload.longitude ?? pharmacy.value.location?.longitude,
        };
      }

      if (payload.phone !== undefined || payload.email !== undefined) {
        pharmacy.value.contactInfo = {
          ...pharmacy.value.contactInfo,
          phone: payload.phone ?? pharmacy.value.contactInfo?.phone,
          email: payload.email ?? pharmacy.value.contactInfo?.email,
        };
      }

      if (payload.pharmacyStaff) {
        const selectedUser = users.value.find((user) => user._id === payload.pharmacyStaff);
        if (selectedUser) {
          pharmacy.value.pharmacyStaff = selectedUser;
        }
      }

      pharmacyStore.update(pharmacyId, pharmacy.value);
      toasted(true, "Pharmacy updated successfully");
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
        <h1 class="text-xl font-bold">Edit Pharmacy</h1>
      </div>

      <div v-if="loadReq.pending.value" class="p-6 text-sm text-gray-500">
        Loading pharmacy details...
      </div>

      <PharmacyForm v-else :pharmacy="pharmacy" :staff-options="staffOptions" :is-edit="true" />

      <div class="border-t border-gray-100 px-6 py-4">
        <button
          class="inline-flex items-center justify-center rounded-md bg-primary px-5 py-2.5 text-white transition-colors hover:bg-primary/90"
          :disabled="updateReq.pending.value || loadReq.pending.value"
          @click.prevent="submit(updatePharmacy)"
        >
          {{ updateReq.pending.value ? 'Saving...' : 'Update Pharmacy' }}
        </button>
      </div>
    </div>
  </div>
</template>
