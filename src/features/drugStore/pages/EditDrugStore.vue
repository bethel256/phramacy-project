<script setup>
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useApiRequest } from "@/composables/useApiRequest";
import { useForm } from "@/components/new_form_builder/useForm";
import { removeUndefined, toasted } from "@/utils/utils";
import { getAllUser } from "@/features/users/Api/UserApi";
import {
  getDrugStoreById,
  updateDrugStoreById,
} from "../api/drugStoreApi";
import { useDrugStores } from "../store/drugStore";
import DrugStoreForm from "../form/drugStoreForm.vue";

const route = useRoute();
const router = useRouter();
const drugStoreStore = useDrugStores();
const drugStoreId = route.params.drugStoreId;
const drugStore = ref(
  drugStoreStore.drugStores.find(
    (item) => drugStoreStore.getDrugStoreId(item) === drugStoreId
  ) || {}
);
const users = ref([]);
const loadReq = useApiRequest();
const updateReq = useApiRequest();
const { submit } = useForm("drugStoreForm");

onMounted(() => {
  loadReq.send(
    () => Promise.all([getDrugStoreById(drugStoreId), getAllUser()]),
    ([storeRes, usersRes]) => {
      if (storeRes?.success) {
        drugStore.value = storeRes.data || {};
      } else {
        toasted(false, "", storeRes?.error);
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

function updateStore({ values }) {
  const payload = removeUndefined({
    ...values,
    latitude: values.latitude !== "" ? Number(values.latitude) : undefined,
    longitude: values.longitude !== "" ? Number(values.longitude) : undefined,
  });

  updateReq.send(() => updateDrugStoreById(drugStoreId, payload), (res) => {
    if (res.success) {
      drugStore.value = {
        ...drugStore.value,
        ...payload,
        _id: drugStoreId,
      };

      if (payload.address !== undefined) {
        drugStore.value.location = {
          ...drugStore.value.location,
          address: payload.address,
          city: payload.city ?? drugStore.value.location?.city,
          latitude: payload.latitude ?? drugStore.value.location?.latitude,
          longitude: payload.longitude ?? drugStore.value.location?.longitude,
        };
      }

      if (payload.phone !== undefined || payload.email !== undefined) {
        drugStore.value.contactInfo = {
          ...drugStore.value.contactInfo,
          phone: payload.phone ?? drugStore.value.contactInfo?.phone,
          email: payload.email ?? drugStore.value.contactInfo?.email,
        };
      }

      if (payload.drugStoreStaff) {
        const selectedUser = users.value.find((user) => user._id === payload.drugStoreStaff);
        if (selectedUser) {
          drugStore.value.drugStoreStaff = selectedUser;
        }
      }

      drugStoreStore.update(drugStoreId, drugStore.value);
      toasted(true, "Drug store updated successfully");
      router.push("/drugStore");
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
        <h1 class="text-xl font-bold">Edit Drug Store</h1>
      </div>

      <div v-if="loadReq.pending.value" class="p-6 text-sm text-gray-500">
        Loading drug store details...
      </div>

      <DrugStoreForm
        v-else
        :drug-store="drugStore"
        :staff-options="staffOptions"
        :is-edit="true"
      />

      <div class="border-t border-gray-100 px-6 py-4">
        <button
          class="inline-flex items-center justify-center rounded-md bg-primary px-5 py-2.5 text-white transition-colors hover:bg-primary/90"
          :disabled="updateReq.pending.value || loadReq.pending.value"
          @click.prevent="submit(updateStore)"
        >
          {{ updateReq.pending.value ? 'Saving...' : 'Update Drug Store' }}
        </button>
      </div>
    </div>
  </div>
</template>
