import { ref } from "vue";
import { defineStore } from "pinia";

export const useInventoryStore = defineStore("inventoryStore", () => {
  const items = ref([]);

  function getInventoryId(item) {
    return item?._id || item?.inventoryId || item?.id;
  }

  function set(data) {
    items.value = Array.isArray(data) ? data : [];
  }

  function getAll() {
    return items.value;
  }

  function add(data) {
    if (!data) return;
    items.value.unshift(data);
  }

  function update(id, data) {
    const idx = items.value.findIndex((el) => getInventoryId(el) == id);
    if (idx === -1) return;
    items.value.splice(idx, 1, data);
  }

  function remove(id) {
    const idx = items.value.findIndex((el) => getInventoryId(el) == id);
    if (idx === -1) return;
    items.value.splice(idx, 1);
  }

  return {
    items,
    set,
    getAll,
    add,
    update,
    remove,
    getInventoryId,
  };
});
