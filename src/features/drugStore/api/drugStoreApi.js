import ApiService from "@/service/ApiService";
import { getQueryFormObject } from "@/utils/utils.js";

const api = new ApiService();
const path = "/drugstores";

export function createDrugStore(data) {
  return api.addAuthenticationHeader().post(path, data);
}

export function getAllDrugStores(query = {}) {
  const qr = getQueryFormObject(query);
  return api.addAuthenticationHeader().get(`${path}${qr}`);
}

export function getDrugStoreById(id) {
  return api.addAuthenticationHeader().get(`${path}/${id}`);
}

export function updateDrugStoreById(id, data) {
  return api.addAuthenticationHeader().patch(`${path}/${id}`, data);
}

export function removeDrugStoreById(id) {
  return api.addAuthenticationHeader().delete(`${path}/${id}`);
}
