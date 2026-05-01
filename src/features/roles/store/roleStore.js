import { ref } from "vue";
import { defineStore } from "pinia";

export const useRoles = defineStore("allRoleStore", () => {
  const roles = ref([]);

  function getRoleId(role) {
    return role?._id || role?.roleUuid || role?.id;
  }

  function set(data) {
    roles.value = Array.isArray(data) ? data : [];
  }

  function getAll() {
    return roles.value;
  }
  function add(data) {
    if (!data) return;
    roles.value.unshift(data);
  }

  function update(id, data) {
    const idx = roles.value.findIndex((el) => getRoleId(el) == id);
    if (idx == -1) return;

    roles.value.splice(idx, 1, data);
  }
  function remove(id) {
    const idx = roles.value.findIndex((el) => getRoleId(el) == id);
    if (idx == -1) return;

    roles.value.splice(idx, 1);
  }

  // function updateStatus(id, status) {
  //   const idx = roles.value.findIndex((el) => el.roleUuid == id);
  //   if (idx == -1) return;

  //   roles.value[idx].roleStatus = status;
  // }

  return {
    roles,
    getAll,
    update,
    remove,
    add,
    set,
    getRoleId,
  };
});
