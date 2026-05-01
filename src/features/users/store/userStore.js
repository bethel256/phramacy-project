// userStore.js
import { ref } from "vue";
import { defineStore } from "pinia";

export const useUsers = defineStore("allUserStore", () => {
  const users = ref([]);

  function set(data) {
    users.value = Array.isArray(data) ? data : [];
  }

  function getAll() {
    return users.value;
  }
  
  function add(data) {
    if (!data) return;
    users.value.unshift(data);
  }

  function getUserId(user) {
    return user?._id || user?.id;
  }

  function update(id, data) {
    const idx = users.value.findIndex((el) => getUserId(el) == id);
    if (idx == -1) return;
    users.value.splice(idx, 1, data);
  }
  
  function remove(id) {
    const idx = users.value.findIndex((el) => getUserId(el) == id);
    if (idx == -1) return;
    users.value.splice(idx, 1);
  }

  function updateStatus(id, status) {
    const idx = users.value.findIndex((el) => getUserId(el) == id);
    if (idx == -1) return;
    users.value[idx].status = status;
  }

  function updateVerification(userId, isVerified) {
    const user = users.value.find((u) => getUserId(u) === userId);
    if (user) {
      user.isVerified = isVerified;
    }
  }

  return {
    users,
    getAll,
    update,
    remove,
    updateStatus,
    set,
    add,
    updateVerification,
    getUserId,
  };
});