<script setup>
import { onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { useApiRequest } from "@/composables/useApiRequest";
import { useForm } from "@/components/new_form_builder/useForm";
import { toasted } from "@/utils/utils";
import { getAllRole } from "@/features/roles/Api/RoleApi";
import { CreateUser } from "../Api/UserApi";
import { useUsers } from "../store/userStore";
import UserForm from "../form/userForm.vue";

const router = useRouter();
const userStore = useUsers();
const roles = ref([]);
const rolesReq = useApiRequest();
const createReq = useApiRequest();
const { submit } = useForm("userForm");

onMounted(() => {
  rolesReq.send(() => getAllRole(), (res) => {
    if (res.success) {
      roles.value = res.data?.roles || [];
      return;
    }

    toasted(false, "", res.error);
  });
});

function createUser({ values }) {
  createReq.send(() => CreateUser(values), (res) => {
    if (res.success) {
      if (res.data?.user) {
        userStore.add(res.data.user);
      }
      toasted(true, "User created successfully");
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
        <h1 class="text-xl font-bold">Add User</h1>
      </div>

      <div v-if="rolesReq.pending.value" class="p-6 text-sm text-gray-500">
        Loading roles...
      </div>

      <UserForm v-else :roles="roles" />

      <div class="border-t border-gray-100 px-6 py-4">
        <button
          class="inline-flex items-center justify-center rounded-md bg-primary px-5 py-2.5 text-white transition-colors hover:bg-primary/90"
          :disabled="createReq.pending.value || rolesReq.pending.value"
          @click.prevent="submit(createUser)"
        >
          {{ createReq.pending.value ? 'Saving...' : 'Create User' }}
        </button>
      </div>
    </div>
  </div>
</template>
