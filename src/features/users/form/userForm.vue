<script setup>
import Input from "@/components/new_form_elements/Input.vue";
import InputPassword from "@/components/new_form_elements/InputPassword.vue";
import Select from "@/components/new_form_elements/Select.vue";
import Form from "@/components/new_form_builder/Form.vue";

defineProps({
  roles: {
    type: Array,
    default: () => [],
  },
  user: {
    type: Object,
    default: () => ({}),
  },
  isEdit: {
    type: Boolean,
    default: false,
  },
});
</script>

<template>
  <Form
    class="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 sm:p-6"
    id="userForm"
    :inner="false"
  >
    <Input
      name="username"
      label="Username"
      validation="required"
      :value="user?.username || ''"
      :attributes="{ placeholder: 'Enter username' }"
    />

    <Input
      name="email"
      label="Email"
      validation="required|email"
      :value="user?.email || ''"
      :attributes="{ placeholder: 'Enter email address' }"
    />

    <Input
      name="first_name"
      label="First Name"
      validation="required"
      :value="user?.first_name || ''"
      :attributes="{ placeholder: 'Enter first name' }"
    />

    <Input
      name="last_name"
      label="Last Name"
      validation="required"
      :value="user?.last_name || ''"
      :attributes="{ placeholder: 'Enter last name' }"
    />

    <Input
      name="phone_number"
      label="Phone Number"
      validation="required"
      :value="user?.phone_number || ''"
      :attributes="{ placeholder: 'Enter phone number' }"
    />

    <Select
      :obj="true"
      name="role"
      label="Role"
      validation="required"
      :value="user?.role?._id || user?.role || ''"
      :options="roles.map((role) => ({ label: role.name, value: role._id }))"
      :attributes="{ placeholder: 'Select a role' }"
    />

    <Select
      name="status"
      label="Status"
      :value="user?.status || 'active'"
      :options="['active', 'inactive']"
      :attributes="{ placeholder: 'Select status' }"
    />

    <InputPassword
      name="password"
      :label="isEdit ? 'New Password (optional)' : 'Password'"
      :validation="isEdit ? '' : 'required'"
      :attributes="{ placeholder: isEdit ? 'Leave blank to keep the current password' : 'Enter password' }"
    />
  </Form>
</template>
