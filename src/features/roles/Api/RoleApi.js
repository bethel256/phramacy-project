import ApiService from "@/service/ApiService";
import { getQueryFormObject } from "@/utils/utils.js";

const api = new ApiService();
const path = "/roles";

export function getAllRole(query = {}) {
  const qr = getQueryFormObject(query);
  return api.addAuthenticationHeader().get(`${path}${qr}`);
}

export function craeteRole(data) {
  return api.addAuthenticationHeader().post(path, data);
}

export function getRoleById(id) {
  return getAllRole().then((res) => {
    if (!res?.success) {
      return res;
    }

    const role = (res.data?.roles || []).find((item) => item?._id === id);
    if (!role) {
      return {
        success: false,
        data: null,
        status: 404,
        error: "Role not found",
      };
    }

    return {
      success: true,
      data: role,
      status: 200,
      error: "",
    };
  });
}

export function updateRolebyId(id, data) {
  return api.addAuthenticationHeader().patch(`${path}/${id}`, data);
}

export function removeRoleById(id) {
  return api.addAuthenticationHeader().delete(`${path}/${id}`);
}
