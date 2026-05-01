import ApiService from "@/service/ApiService";

const api = new ApiService();
const basePath = "/users/me";

export function getCurrentProfile() {
  return api.addAuthenticationHeader().get(basePath);
}

export function updateCurrentProfile(data) {
  return api.addAuthenticationHeader().put(basePath, data);
}

export function changeCurrentPassword(data) {
  return api.addAuthenticationHeader().put(`${basePath}/password`, data);
}

export const updateProfileData = updateCurrentProfile;
export const changePassword = changeCurrentPassword;

export function getProfilePicture() {
  return Promise.resolve({
    success: false,
    data: null,
    status: 400,
    error: "Profile picture uploads are not available in the current backend",
  });
}

export function uploadProfilePicture() {
  return Promise.resolve({
    success: false,
    data: null,
    status: 400,
    error: "Profile picture uploads are not available in the current backend",
  });
}
