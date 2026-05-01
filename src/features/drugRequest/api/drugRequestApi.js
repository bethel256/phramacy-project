import ApiService from "@/service/ApiService";
import { getQueryFormObject } from "@/utils/utils";

const api = new ApiService();
const path = "/drug-requests";

export function getDrugRequests(query = {}) {
  const qr = getQueryFormObject(query);
  return api.addAuthenticationHeader().get(`${path}${qr}`);
}

export function getDrugRequestById(id) {
  return api.addAuthenticationHeader().get(`${path}/${id}`);
}

export function createDrugRequest(data) {
  return api.addAuthenticationHeader().post(path, data);
}

export function rejectDrugRequestById(id, data) {
  return api.addAuthenticationHeader().patch(`${path}/${id}/reject`, data);
}

export function cancelDrugRequestById(id, data) {
  return api.addAuthenticationHeader().patch(`${path}/${id}/cancel`, data);
}

export function dispatchDrugRequestById(id, data) {
  return api.addAuthenticationHeader().patch(`${path}/${id}/dispatch`, data);
}

export function deliverDrugRequestById(id, data) {
  return api.addAuthenticationHeader().patch(`${path}/${id}/deliver`, data);
}

export function receiveDrugRequestById(id, data) {
  return api.addAuthenticationHeader().patch(`${path}/${id}/receive`, data);
}
