import ApiService from "@/service/ApiService";
import { getQueryFormObject } from "@/utils/utils.js";

const api = new ApiService();
const path = "/pharmacies";

export function CreatePharmacy(data) {
  return api.addAuthenticationHeader().post(path, data);
}

export function getAllPharmacy(query = {}) {
  const qr = getQueryFormObject(query);
  return api.addAuthenticationHeader().get(`${path}${qr}`);
}

export function getPharmacyById(id) {
  return api.addAuthenticationHeader().get(`${path}/${id}`);
}

export function updatePharmacyById(id, data) {
  return api.addAuthenticationHeader().patch(`${path}/${id}`, data);
}

export function removePharmacyById(id) {
  return api.addAuthenticationHeader().delete(`${path}/${id}`);
}
