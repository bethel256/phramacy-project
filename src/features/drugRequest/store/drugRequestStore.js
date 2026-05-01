import { ref } from "vue";
import { defineStore } from "pinia";

export const useDrugRequestStore = defineStore("drugRequestStore", () => {
  const requests = ref([]);

  function getRequestId(record) {
    return record?._id || record?.requestUuid || record?.id;
  }

  function set(data) {
    requests.value = Array.isArray(data) ? data : [];
  }

  function getAll() {
    return requests.value;
  }

  function update(id, data) {
    const index = requests.value.findIndex((item) => getRequestId(item) == id);
    if (index === -1) return;
    requests.value.splice(index, 1, data);
  }

  function upsert(data) {
    const id = getRequestId(data);
    if (!id) return;

    const index = requests.value.findIndex((item) => getRequestId(item) == id);
    if (index === -1) {
      requests.value.unshift(data);
      return;
    }

    requests.value.splice(index, 1, data);
  }

  function remove(id) {
    const index = requests.value.findIndex((item) => getRequestId(item) == id);
    if (index === -1) return;
    requests.value.splice(index, 1);
  }

  return {
    requests,
    set,
    getAll,
    update,
    upsert,
    remove,
    getRequestId,
  };
});
