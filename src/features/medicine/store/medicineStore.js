import { ref } from "vue";
import { defineStore } from "pinia";

export const useMedicines = defineStore("medicineStore", () => {
  const medicines = ref([]);

  function getMedicineId(medicine) {
    return medicine?._id || medicine?.medicineUuid || medicine?.id;
  }

  function set(data) {
    medicines.value = Array.isArray(data) ? data : [];
  }

  function getAll() {
    return medicines.value;
  }

  function add(data) {
    if (!data) return;
    medicines.value.unshift(data);
  }

  function update(id, data) {
    const idx = medicines.value.findIndex((el) => getMedicineId(el) == id);
    if (idx === -1) return;
    medicines.value.splice(idx, 1, data);
  }

  function remove(id) {
    const idx = medicines.value.findIndex((el) => getMedicineId(el) == id);
    if (idx === -1) return;
    medicines.value.splice(idx, 1);
  }

  return {
    medicines,
    getAll,
    set,
    add,
    update,
    remove,
    getMedicineId,
  };
});
