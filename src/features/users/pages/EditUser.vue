<script setup>
import { onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useApiRequest } from "@/composables/useApiRequest";
import { useForm } from "@/components/new_form_builder/useForm";
import { removeUndefined, toasted } from "@/utils/utils";
import { getAllRole } from "@/features/roles/Api/RoleApi";
import { getUserById, updateUserById } from "../Api/UserApi";
import { useUsers } from "../store/userStore";
import UserForm from "../form/userForm.vue";

const route = useRoute();
const router = useRouter();
const userStore = useUsers();
const userId = route.params.userId;
const roles = ref([]);
const user = ref(
  userStore.users.find((item) => userStore.getUserId(item) === userId) || {}
);
const loadReq = useApiRequest();
const updateReq = useApiRequest();
const { submit } = useForm("userForm");

onMounted(() => {
  loadReq.send(
    () => Promise.all([getUserById(userId), getAllRole()]),
    ([userRes, rolesRes]) => {
      if (userRes?.success) {
        user.value = userRes.data || {};
      } else {
        toasted(false, "", userRes?.error);
      }

      if (rolesRes?.success) {
        roles.value = rolesRes.data?.roles || [];
      } else {
        toasted(false, "", rolesRes?.error);
      }
    }
  );
});

function updateUser({ values }) {
  const payload = removeUndefined({
    ...values,
    password: values.password || undefined,
  });

  updateReq.send(() => updateUserById(userId, payload), (res) => {
    if (res.success) {
      user.value = {
        ...user.value,
        ...payload,
        _id: userId,
      };

      if (payload.role) {
        const selectedRole = roles.value.find((role) => role._id === payload.role);
        if (selectedRole) {
          user.value.role = selectedRole;
        }
      }

      userStore.update(userId, user.value);
      toasted(true, "User updated successfully");
      router.push("/users");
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
        <h1 class="text-xl font-bold">Edit User</h1>
      </div>

      <div v-if="loadReq.pending.value" class="p-6 text-sm text-gray-500">
        Loading user details...
      </div>

      <UserForm v-else :roles="roles" :user="user" :is-edit="true" />

      <div class="border-t border-gray-100 px-6 py-4">
        <button
          class="inline-flex items-center justify-center rounded-md bg-primary px-5 py-2.5 text-white transition-colors hover:bg-primary/90"
          :disabled="updateReq.pending.value || loadReq.pending.value"
          @click.prevent="submit(updateUser)"
        >
          {{ updateReq.pending.value ? 'Saving...' : 'Update User' }}
        </button>
      </div>
    </div>
  </div>
</template>
