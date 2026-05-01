import ApiService from "@/service/ApiService";
import { getQueryFormObject } from "@/utils/utils.js";

const api = new ApiService();
const path = "/medicines";

export function createMedicine(data) {
  return api.addAuthenticationHeader().post(path, data);
}

export function getAllMedicines(query = {}) {
  const qr = getQueryFormObject(query);
  return api.addAuthenticationHeader().get(`${path}${qr}`);
}

export function getMedicineById(id) {
  return api.addAuthenticationHeader().get(`${path}/${id}`);
}

export function updateMedicineById(id, data) {
  return api.addAuthenticationHeader().put(`${path}/${id}`, data);
}

export function removeMedicineById(id) {
  return api.addAuthenticationHeader().delete(`${path}/${id}`);
}

export function importMedicines(file) {
  const formData = new FormData();
  formData.append("file", file);
  return api.addAuthenticationHeader().post(`${path}/import`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
}

export function downloadSampleMedicines() {
  return api.addAuthenticationHeader().get(`${path}/sample`, {
    responseType: "blob",
  });
}
