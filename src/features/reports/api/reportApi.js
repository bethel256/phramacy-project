import ApiService from "@/service/ApiService";
import { getQueryFormObject } from "@/utils/utils";

const api = new ApiService();
const path = "/reports";

export function getDashboardReportOverview() {
  return api.addAuthenticationHeader().get(`${path}/dashboard`);
}

export function getOperationalReport(query = {}) {
  const qr = getQueryFormObject(query);
  return api.addAuthenticationHeader().get(`${path}${qr}`);
}
