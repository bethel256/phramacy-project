<script setup>
import { mdiDeleteAlert, mdiPencil, mdiShieldAccount } from "@mdi/js";
import BaseIcon from "@/components/base/BaseIcon.vue";
import Table from "@/components/Table.vue";
import { useApiRequest } from "@/composables/useApiRequest";
import { usePaginations } from "@/composables/usePaginationTemp";
import { secondDateFormat, toasted } from "@/utils/utils";
import { removeRoleById, getAllRole } from "../Api/RoleApi";
import { useRoles } from "../store/roleStore";

const roleStore = useRoles();
const pagination = usePaginations({
  store: roleStore,
  cb: getAllRole,
});
const removeReq = useApiRequest();

function removeRole(role) {
  const roleId = roleStore.getRoleId(role);
  if (!roleId) return;

  if (!window.confirm(`Delete the "${role?.name || "selected"}" role?`)) {
    return;
  }

  removeReq.send(() => removeRoleById(roleId), (res) => {
    if (res.success) {
      roleStore.remove(roleId);
    }
    toasted(res.success, "Role removed successfully", res.error);
  });
}
</script>

<template>
  <div class="p-4 sm:p-7">
    <div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex items-center gap-3">
        <BaseIcon :path="mdiShieldAccount" size="28" />
        <div>
          <h1 class="text-2xl font-bold">Role Management</h1>
          <p class="text-sm text-gray-500">Manage system roles used by the backend.</p>
        </div>
      </div>

      <router-link
        to="/roles/new"
        class="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-white shadow-sm transition-colors hover:bg-primary/90"
      >
        Add Role
      </router-link>
    </div>

    <div class="rounded-lg border border-gray-100 bg-white shadow-sm">
      <Table
        :rows="roleStore.roles"
        :pending="pagination.pending.value"
        :pagination="pagination.meta.value"
        :headers="{
          head: ['Role Name', 'Description', 'Created At', 'Actions'],
          row: ['name', 'description', 'createdAt'],
        }"
        :cells="{
          description: (val) => val || '-',
          createdAt: (val) => secondDateFormat(val),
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
              @click.stop="$router.push(`/roles/${roleStore.getRoleId(row)}/edit`)"
            >
              <BaseIcon :path="mdiPencil" size="18" />
            </button>

            <button
              class="rounded bg-red-50 p-2 text-red-600 transition-colors hover:bg-red-600 hover:text-white"
              @click.stop="removeRole(row)"
            >
              <BaseIcon :path="mdiDeleteAlert" size="18" />
            </button>
          </div>
        </template>
      </Table>
    </div>
  </div>
</template>
