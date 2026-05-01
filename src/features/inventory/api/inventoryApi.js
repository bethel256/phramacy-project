import ApiService from "@/service/ApiService";
import { getQueryFormObject } from "@/utils/utils.js";

const api = new ApiService();
const basePath = "/inventory";

function getOwnerSegment(ownerType = "pharmacy") {
  return String(ownerType || "pharmacy").toLowerCase() === "drugstore"
    ? "drugstore"
    : "pharmacy";
}

export function getInventory(ownerType, ownerId, query = {}) {
  const segment = getOwnerSegment(ownerType);
  const qr = getQueryFormObject(query);
  return api
    .addAuthenticationHeader()
    .get(`${basePath}/${segment}/${ownerId}${qr}`);
}

export function createInventoryItem(ownerType, data) {
  const segment = getOwnerSegment(ownerType);
  return api.addAuthenticationHeader().post(`${basePath}/${segment}`, data);
}

export function updateInventoryItem(ownerType, inventoryId, data) {
  const segment = getOwnerSegment(ownerType);
  return api
    .addAuthenticationHeader()
    .put(`${basePath}/${segment}/item/${inventoryId}`, data);
}

export function removeInventoryItem(ownerType, inventoryId) {
  const segment = getOwnerSegment(ownerType);
  return api
    .addAuthenticationHeader()
    .delete(`${basePath}/${segment}/item/${inventoryId}`);
}
