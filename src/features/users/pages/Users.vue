<script setup>
import {
  mdiAccountGroup,
  mdiDeleteAlert,
  mdiPencil,
} from "@mdi/js";
import BaseIcon from "@/components/base/BaseIcon.vue";
import Table from "@/components/Table.vue";
import { useApiRequest } from "@/composables/useApiRequest";
import { usePaginations } from "@/composables/usePaginationTemp";
import { toasted } from "@/utils/utils";
import { getAllUser, removeUserById } from "../Api/UserApi";
// In Users.vue and EditUser.vue
import { useUsers } from "../store/userStore"; // Make sure this path is correct

const userStore = useUsers();

const pagination = usePaginations({
  store: userStore,
  cb: getAllUser,
});
const removeReq = useApiRequest();

function getUserRole(user) {
  return user?.role?.name || user?.role || "-";
}

function removeUser(user) {
  const userId = userStore.getUserId(user);
  if (!userId) return;

  if (!window.confirm(`Delete user "${user?.username || "selected"}"?`)) {
    return;
  }

  removeReq.send(() => removeUserById(userId), (res) => {
    if (res.success) {
      userStore.remove(userId);
    }
    toasted(res.success, "User removed successfully", res.error);
  });
}
</script>

<template>
  <div class="p-4 sm:p-7">
    <div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex items-center gap-3">
        <BaseIcon :path="mdiAccountGroup" size="28" />
        <div>
          <h1 class="text-2xl font-bold">Users</h1>
          <p class="text-sm text-gray-500">Create and manage backend users.</p>
        </div>
      </div>

      <router-link
        to="/users/new"
        class="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-white shadow-sm transition-colors hover:bg-primary/90"
      >
        Add User
      </router-link>
    </div>

    <div class="rounded-lg border border-gray-100 bg-white shadow-sm">
      <Table
        :rows="userStore.users"
        :pending="pagination.pending.value"
        :pagination="pagination.meta.value"
        :headers="{
          head: ['Username', 'Full Name', 'Email', 'Phone', 'Role', 'Status', 'Actions'],
          row: ['username', 'fullName', 'email', 'phone_number', 'role', 'status'],
        }"
        :cells="{
          fullName: (_, row) => [row?.first_name, row?.last_name].filter(Boolean).join(' ') || '-',
          phone_number: (val) => val || '-',
          role: (_, row) => getUserRole(row),
          status: (val) => val || '-',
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
              @click.stop="$router.push(`/users/${userStore.getUserId(row)}/edit`)"
            >
              <BaseIcon :path="mdiPencil" size="18" />
            </button>

            <button
              class="rounded bg-red-50 p-2 text-red-600 transition-colors hover:bg-red-600 hover:text-white"
              @click.stop="removeUser(row)"
            >
              <BaseIcon :path="mdiDeleteAlert" size="18" />
            </button>
          </div>
        </template>
      </Table>
    </div>
  </div>
</template>
