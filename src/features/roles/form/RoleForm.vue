<script setup>
import Input from "@/components/new_form_elements/Input.vue";
import Textarea from "@/components/new_form_elements/Textarea.vue";
import Form from "@/components/new_form_builder/Form.vue";

defineProps({
  role: {
    type: Object,
    default: () => ({}),
  },
});
</script>

<template>
  <Form
    id="roleForm"
    :inner="false"
    class="grid grid-cols-1 gap-4 p-4 sm:p-6"
  >
    <Input
      name="name"
      label="Role Name"
      validation="required"
      :value="role?.name || ''"
      :attributes="{ placeholder: 'Enter role name' }"
    />

    <Textarea
      name="description"
      label="Description"
      :value="role?.description || ''"
      :attributes="{ placeholder: 'Describe this role' }"
    />
  </Form>
</template>
