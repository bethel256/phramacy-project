<script setup>
import Input from "@/components/new_form_elements/Input.vue";
import Select from "@/components/new_form_elements/Select.vue";
import Form from "@/components/new_form_builder/Form.vue";

defineProps({
  staffOptions: {
    type: Array,
    default: () => [],
  },
  drugStore: {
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
  <Form class="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 sm:p-6" id="drugStoreForm" :inner="false">
    <Input
      name="name"
      label="Drug Store Name"
      validation="required"
      :value="drugStore?.name || ''"
      :attributes="{ placeholder: 'Enter drug store name' }"
    />

    <Input
      name="address"
      label="Address"
      validation="required"
      :value="drugStore?.location?.address || ''"
      :attributes="{ placeholder: 'Enter street address' }"
    />

    <Input
      name="city"
      label="City"
      :value="drugStore?.location?.city || ''"
      :attributes="{ placeholder: 'Enter city' }"
    />

    <Input
      name="phone"
      label="Phone"
      validation="required"
      :value="drugStore?.contactInfo?.phone || ''"
      :attributes="{ placeholder: 'Enter phone number' }"
    />

    <Input
      name="email"
      label="Email"
      :value="drugStore?.contactInfo?.email || ''"
      :attributes="{ placeholder: 'Enter email address' }"
    />

    <Input
      name="latitude"
      label="Latitude"
      :value="drugStore?.location?.latitude ?? ''"
      :attributes="{ type: 'number', step: 'any', placeholder: 'Optional latitude' }"
    />

    <Input
      name="longitude"
      label="Longitude"
      :value="drugStore?.location?.longitude ?? ''"
      :attributes="{ type: 'number', step: 'any', placeholder: 'Optional longitude' }"
    />

    <Select
      :obj="true"
      name="drugStoreStaff"
      label="Assigned Staff"
      :value="drugStore?.drugStoreStaff?._id || drugStore?.drugStoreStaff || ''"
      :options="staffOptions"
      :attributes="{ placeholder: 'Select a user' }"
    />

    <Select
      v-if="isEdit"
      name="status"
      label="Status"
      :value="drugStore?.status || 'active'"
      :options="['active', 'inactive']"
      :attributes="{ placeholder: 'Select status' }"
    />
  </Form>
</template>
