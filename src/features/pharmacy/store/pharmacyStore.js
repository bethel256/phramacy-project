import { ref } from "vue";
import { defineStore } from "pinia";

export const usePharmacy = defineStore("allPharmacyStore", () => {
  const pharmacies = ref([]);

  function getPharmacyId(pharmacy) {
    return pharmacy?._id || pharmacy?.pharmacyUuid || pharmacy?.id;
  }

  function set(data) {
    pharmacies.value = Array.isArray(data) ? data : [];
  }

  function getAll() {
    return pharmacies.value;
  }
  function add(data) {
    if (!data) return;
    pharmacies.value.unshift(data);
  }

  function update(id, data) {
    const idx = pharmacies.value.findIndex((el) => getPharmacyId(el) == id);
    if (idx == -1) return;

    pharmacies.value.splice(idx, 1, data);
  }
  function remove(id) {
    const idx = pharmacies.value.findIndex((el) => getPharmacyId(el) == id);
    if (idx == -1) return;
    pharmacies.value.splice(idx, 1);
  }

  function updateStatus(id, status) {
    const idx = pharmacies.value.findIndex((el) => getPharmacyId(el) == id);
    if (idx == -1) return;

    pharmacies.value[idx].status = status;
  }

  return {
    pharmacies,
    getAll,
    update,
    remove,
    updateStatus,
    set,
    add,
    getPharmacyId,
  };
});
