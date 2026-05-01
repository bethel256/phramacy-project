import ApiService from "@/service/ApiService";
import { getQueryFormObject } from "@/utils/utils";

const api = new ApiService();
const path = "/orders";

export function getOrders(query = {}) {
  const qr = getQueryFormObject(query);
  return api.addAuthenticationHeader().get(`${path}${qr}`);
}

export function createOrder(data) {
  return api.addAuthenticationHeader().post(path, data);
}

export function getOrderById(id) {
  return api.addAuthenticationHeader().get(`${path}/${id}`);
}

export function payOrderById(id, data) {
  return api.addAuthenticationHeader().post(`${path}/${id}/pay`, data);
}

export function initializeChapaPaymentByOrderId(id, data = {}) {
  return api
    .addAuthenticationHeader()
    .post(`${path}/${id}/payments/chapa/initialize`, data);
}

export function verifyChapaPaymentByOrderId(id, query = {}) {
  const qr = getQueryFormObject(query);
  return api
    .addAuthenticationHeader()
    .get(`${path}/${id}/payments/chapa/verify${qr}`);
}

export function updateOrderStatusById(id, data) {
  return api.addAuthenticationHeader().patch(`${path}/${id}/status`, data);
}

export function updateOrderDeliveryById(id, data) {
  return api.addAuthenticationHeader().patch(`${path}/${id}/delivery`, data);
}

export function trackOrderById(id) {
  return api.addAuthenticationHeader().get(`${path}/${id}/track`);
}
