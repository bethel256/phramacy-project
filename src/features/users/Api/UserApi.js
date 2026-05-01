import ApiService from "@/service/ApiService";
import { getQueryFormObject } from "@/utils/utils.js";

const api = new ApiService();
const path = "/users";
const authPath = "/auth";

export function CreateUser(data) {
  return api.addAuthenticationHeader().post(path, data);
}

export function getAllUser(query = {}) {
  const qr = getQueryFormObject(query);
  return api.addAuthenticationHeader().get(`${path}${qr}`);
}

export function getUserById(id) {
  return api.addAuthenticationHeader().get(`${path}/${id}`);
}

export function updateUserById(id, data) {
  return api.addAuthenticationHeader().patch(`${path}/${id}`, data);
}

export function removeUserById(id) {
  return api.addAuthenticationHeader().delete(`${path}/${id}`);
}

export function fetchUserFilesView() {
  return getAllUser();
}

export function fetchUserFiles() {
  return getAllUser();
}

export function forgotPassword(email) {
  return api.post(`${authPath}/forgot-password`, { email });
}

export function enterVerificationCode(email, otp) {
  return api.post(`${authPath}/verify-otp`, { email, otp });
}

export function resetPassword(data) {
  return api.post(`${authPath}/reset-password`, data);
}

export function verifyUser() {
  return Promise.resolve({
    success: false,
    data: null,
    status: 400,
    error: "Account verification is not available in the current backend",
  });
}

export function sendVerificationCode() {
  return Promise.resolve({
    success: false,
    data: null,
    status: 400,
    error: "Account verification is not available in the current backend",
  });
}
