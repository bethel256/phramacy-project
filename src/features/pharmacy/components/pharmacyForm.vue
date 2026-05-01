<script setup>
import Input from "@/components/new_form_elements/Input.vue";
import Select from "@/components/new_form_elements/Select.vue";
import Form from "@/components/new_form_builder/Form.vue";

defineProps({
  staffOptions: {
    type: Array,
    default: () => [],
  },
  pharmacy: {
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
  <Form class="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 sm:p-6" id="pharmacyForm" :inner="false">
    <Input
      name="name"
      label="Pharmacy Name"
      validation="required"
      :value="pharmacy?.name || ''"
      :attributes="{ placeholder: 'Enter pharmacy name' }"
    />

    <Input
      name="licenseNumber"
      label="License Number"
      validation="required"
      :value="pharmacy?.licenseNumber || ''"
      :attributes="{ placeholder: 'Enter license number' }"
    />

    <Input
      name="address"
      label="Address"
      validation="required"
      :value="pharmacy?.location?.address || ''"
      :attributes="{ placeholder: 'Enter street address' }"
    />

    <Input
      name="city"
      label="City"
      :value="pharmacy?.location?.city || ''"
      :attributes="{ placeholder: 'Enter city' }"
    />

    <Input
      name="phone"
      label="Phone"
      validation="required"
      :value="pharmacy?.contactInfo?.phone || ''"
      :attributes="{ placeholder: 'Enter phone number' }"
    />

    <Input
      name="email"
      label="Email"
      :value="pharmacy?.contactInfo?.email || ''"
      :attributes="{ placeholder: 'Enter email address' }"
    />

    <Input
      name="latitude"
      label="Latitude"
      :value="pharmacy?.location?.latitude ?? ''"
      :attributes="{ type: 'number', step: 'any', placeholder: 'Optional latitude' }"
    />

    <Input
      name="longitude"
      label="Longitude"
      :value="pharmacy?.location?.longitude ?? ''"
      :attributes="{ type: 'number', step: 'any', placeholder: 'Optional longitude' }"
    />

    <Select
      name="type"
      label="Type"
      :value="pharmacy?.type || 'internal'"
      :options="['internal', 'external']"
      :attributes="{ placeholder: 'Select pharmacy type' }"
    />

    <Select
      :obj="true"
      name="pharmacyStaff"
      label="Assigned Staff"
      :value="pharmacy?.pharmacyStaff?._id || pharmacy?.pharmacyStaff || ''"
      :options="staffOptions"
      :attributes="{ placeholder: 'Select a user' }"
    />

    <Select
      v-if="isEdit"
      name="status"
      label="Status"
      :value="pharmacy?.status || 'active'"
      :options="['active', 'inactive']"
      :attributes="{ placeholder: 'Select status' }"
    />
  </Form>
</template>
