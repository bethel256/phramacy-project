import { ref } from "vue";
import { defineStore } from "pinia";

export const usePrescriptionStore = defineStore("prescriptionStore", () => {
  const prescriptions = ref([]);

  function getPrescriptionId(record) {
    return record?._id || record?.prescriptionUuid || record?.id;
  }

  function set(data) {
    prescriptions.value = Array.isArray(data) ? data : [];
  }

  function getAll() {
    return prescriptions.value;
  }

  function update(id, data) {
    const index = prescriptions.value.findIndex(
      (item) => getPrescriptionId(item) == id
    );
    if (index === -1) return;
    prescriptions.value.splice(index, 1, data);
  }

  function upsert(data) {
    const id = getPrescriptionId(data);
    if (!id) return;

    const index = prescriptions.value.findIndex(
      (item) => getPrescriptionId(item) == id
    );

    if (index === -1) {
      prescriptions.value.unshift(data);
      return;
    }

    prescriptions.value.splice(index, 1, data);
  }

  function remove(id) {
    const index = prescriptions.value.findIndex(
      (item) => getPrescriptionId(item) == id
    );
    if (index === -1) return;
    prescriptions.value.splice(index, 1);
  }

  return {
    prescriptions,
    set,
    getAll,
    update,
    upsert,
    remove,
    getPrescriptionId,
  };
});
