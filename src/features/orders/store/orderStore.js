import { ref } from "vue";
import { defineStore } from "pinia";

export const useOrdersStore = defineStore("ordersStore", () => {
  const orders = ref([]);

  function getOrderId(order) {
    return order?._id || order?.orderUuid || order?.id;
  }

  function set(data) {
    orders.value = Array.isArray(data) ? data : [];
  }

  function getAll() {
    return orders.value;
  }

  function update(id, data) {
    const index = orders.value.findIndex((item) => getOrderId(item) == id);
    if (index === -1) return;
    orders.value.splice(index, 1, data);
  }

  function upsert(data) {
    const id = getOrderId(data);
    if (!id) return;

    const index = orders.value.findIndex((item) => getOrderId(item) == id);
    if (index === -1) {
      orders.value.unshift(data);
      return;
    }

    orders.value.splice(index, 1, data);
  }

  function remove(id) {
    const index = orders.value.findIndex((item) => getOrderId(item) == id);
    if (index === -1) return;
    orders.value.splice(index, 1);
  }

  return {
    orders,
    set,
    getAll,
    update,
    upsert,
    remove,
    getOrderId,
  };
});
