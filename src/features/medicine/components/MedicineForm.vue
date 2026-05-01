<script setup>
import Input from "@/components/new_form_elements/Input.vue";
import Select from "@/components/new_form_elements/Select.vue";
import Form from "@/components/new_form_builder/Form.vue";

defineProps({
  medicine: {
    type: Object,
    default: () => ({}),
  },
});
</script>

<template>
  <Form class="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 sm:p-6" id="medicineForm" :inner="false">
    <Input
      name="name"
      label="Medicine Name"
      validation="required"
      :value="medicine?.name || ''"
      :attributes="{ placeholder: 'Enter medicine name' }"
    />

    <Input
      name="generic_name"
      label="Generic Name"
      :value="medicine?.generic_name || ''"
      :attributes="{ placeholder: 'Enter generic name' }"
    />

    <Input
      name="category"
      label="Category"
      :value="medicine?.category || ''"
      :attributes="{ placeholder: 'Enter category' }"
    />

    <Input
      name="dosage_form"
      label="Dosage Form"
      :value="medicine?.dosage_form || ''"
      :attributes="{ placeholder: 'Tablet, syrup, injection...' }"
    />

    <Input
      name="strength"
      label="Strength"
      :value="medicine?.strength || ''"
      :attributes="{ placeholder: '500mg, 100mg/5ml...' }"
    />

    <Input
      name="unit"
      label="Unit"
      :value="medicine?.unit || ''"
      :attributes="{ placeholder: 'strip, bottle, vial...' }"
    />

    <Select
      name="otc"
      label="Over the Counter"
      :value="medicine?.otc === true ? 'true' : medicine?.otc === false ? 'false' : ''"
      :options="['true', 'false']"
      :attributes="{ placeholder: 'Select OTC status' }"
    />
  </Form>
</template>
