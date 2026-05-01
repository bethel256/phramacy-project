import ApiService from "@/service/ApiService";
import { getQueryFormObject } from "@/utils/utils";

const api = new ApiService();
const path = "/prescriptions";

export function getPendingPrescriptions(query = {}) {
  const qr = getQueryFormObject(query);
  return api.addAuthenticationHeader().get(`${path}/pending${qr}`);
}

export function verifyPrescriptionById(id, data) {
  return api.addAuthenticationHeader().patch(`${path}/${id}/verify`, data);
}

export function rejectPrescriptionById(id, data) {
  return api.addAuthenticationHeader().patch(`${path}/${id}/reject`, data);
}

export function uploadPrescription(data) {
  return api.addAuthenticationHeader().post(path, data);
}

export function updatePrescriptionById(id, data) {
  return api.addAuthenticationHeader().patch(`${path}/${id}`, data);
}

export function getMyPrescriptions(query = {}) {
  const qr = getQueryFormObject(query);
  return api.addAuthenticationHeader().get(`${path}/me${qr}`);
}

export function getPrescriptionSuggestionsById(id, query = {}) {
  const qr = getQueryFormObject(query);
  return api.addAuthenticationHeader().get(`${path}/${id}/suggestions${qr}`);
}

export function retryPrescriptionExtractionById(id) {
  return api.addAuthenticationHeader().post(`${path}/${id}/extract`);
}

export function selectPrescriptionPharmacyById(id, data) {
  return api.addAuthenticationHeader().patch(`${path}/${id}/select-pharmacy`, data);
}
