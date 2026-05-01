<script setup>
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { useApiRequest } from "@/composables/useApiRequest";
import { useForm } from "@/components/new_form_builder/useForm";
import { removeUndefined, toasted } from "@/utils/utils";
import { getAllUser } from "@/features/users/Api/UserApi";
import { createDrugStore } from "../api/drugStoreApi";
import { useDrugStores } from "../store/drugStore";
import DrugStoreForm from "../form/drugStoreForm.vue";

const router = useRouter();
const drugStoreStore = useDrugStores();
const users = ref([]);
const usersReq = useApiRequest();
const createReq = useApiRequest();
const { submit } = useForm("drugStoreForm");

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

function createStore({ values }) {
  const payload = removeUndefined({
    ...values,
    latitude: values.latitude !== "" ? Number(values.latitude) : undefined,
    longitude: values.longitude !== "" ? Number(values.longitude) : undefined,
  });

  createReq.send(() => createDrugStore(payload), (res) => {
    if (res.success) {
      if (res.data?.store) {
        drugStoreStore.add(res.data.store);
      }
      toasted(true, "Drug store created successfully");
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
        <h1 class="text-xl font-bold">Add Drug Store</h1>
      </div>

      <div v-if="usersReq.pending.value" class="p-6 text-sm text-gray-500">
        Loading staff options...
      </div>

      <DrugStoreForm v-else :staff-options="staffOptions" />

      <div class="border-t border-gray-100 px-6 py-4">
        <button
          class="inline-flex items-center justify-center rounded-md bg-primary px-5 py-2.5 text-white transition-colors hover:bg-primary/90"
          :disabled="createReq.pending.value || usersReq.pending.value"
          @click.prevent="submit(createStore)"
        >
          {{ createReq.pending.value ? 'Saving...' : 'Create Drug Store' }}
        </button>
      </div>
    </div>
  </div>
</template>
