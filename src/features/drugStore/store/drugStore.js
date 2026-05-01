import { ref } from "vue";
import { defineStore } from "pinia";

export const useDrugStores = defineStore("drugStoreStore", () => {
  const drugStores = ref([]);

  function getDrugStoreId(store) {
    return store?._id || store?.drugStoreUuid || store?.id;
  }

  function set(data) {
    drugStores.value = Array.isArray(data) ? data : [];
  }

  function add(data) {
    if (!data) return;
    drugStores.value.unshift(data);
  }

  function getAll() {
    return drugStores.value;
  }

  function update(id, data) {
    const idx = drugStores.value.findIndex((el) => getDrugStoreId(el) == id);
    if (idx === -1) return;
    drugStores.value.splice(idx, 1, data);
  }

  function remove(id) {
    const idx = drugStores.value.findIndex((el) => getDrugStoreId(el) == id);
    if (idx === -1) return;
    drugStores.value.splice(idx, 1);
  }

  return {
    drugStores,
    getAll,
    set,
    add,
    update,
    remove,
    getDrugStoreId,
  };
});

export const useMaterials = useDrugStores;
