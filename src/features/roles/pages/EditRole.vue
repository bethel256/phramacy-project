<script setup>
import { onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useApiRequest } from "@/composables/useApiRequest";
import { useForm } from "@/components/new_form_builder/useForm";
import { toasted } from "@/utils/utils";
import { getRoleById, updateRolebyId } from "../Api/RoleApi";
import { useRoles } from "../store/roleStore";
import RoleForm from "../form/RoleForm.vue";

const route = useRoute();
const router = useRouter();
const roleStore = useRoles();
const roleId = route.params.roleId;
const role = ref(
  roleStore.roles.find((item) => roleStore.getRoleId(item) === roleId) || {}
);
const loadReq = useApiRequest();
const updateReq = useApiRequest();
const { submit } = useForm("roleForm");

onMounted(() => {
  if (role.value?._id) {
    return;
  }

  loadReq.send(() => getRoleById(roleId), (res) => {
    if (res.success) {
      role.value = res.data || {};
      return;
    }

    toasted(false, "", res.error);
  });
});

function updateRole({ values }) {
  updateReq.send(() => updateRolebyId(roleId, values), (res) => {
    if (res.success) {
      role.value = { ...role.value, ...values, _id: roleId };
      roleStore.update(roleId, role.value);
      toasted(true, "Role updated successfully");
      router.push("/roles");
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

    <div class="mx-auto max-w-3xl rounded-lg border border-gray-100 bg-white shadow-sm">
      <div class="border-b border-gray-100 px-6 py-4">
        <h1 class="text-xl font-bold">Edit Role</h1>
      </div>

      <div v-if="loadReq.pending.value" class="p-6 text-sm text-gray-500">
        Loading role details...
      </div>

      <RoleForm v-else :role="role" />

      <div class="border-t border-gray-100 px-6 py-4">
        <button
          class="inline-flex items-center justify-center rounded-md bg-primary px-5 py-2.5 text-white transition-colors hover:bg-primary/90"
          :disabled="updateReq.pending.value || loadReq.pending.value"
          @click.prevent="submit(updateRole)"
        >
          {{ updateReq.pending.value ? 'Saving...' : 'Update Role' }}
        </button>
      </div>
    </div>
  </div>
</template>
