import ApiService from "@/service/ApiService";

const api = new ApiService(import.meta.env?.VITE_AUTH_API || import.meta.env?.v_AUTH_API);
const path = "auth";

export function signup(data, config = {}) {
  return api.post(`${path}/register`, data, config);
}

export function login(data, config = {}) {
  return api.post(`${path}/login`, data, config);
}
