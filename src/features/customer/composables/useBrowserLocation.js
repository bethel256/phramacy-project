import { reactive } from "vue";
import { toasted } from "@/utils/utils";

function getLocationErrorMessage(error) {
  if (error?.code === 1) {
    return "Location permission denied. Please enable location access in your browser settings.";
  }
  if (error?.code === 2) {
    return "Location unavailable. Please check your device settings.";
  }
  if (error?.code === 3) {
    return "Location request timed out. Please try again.";
  }

  return "Failed to get your location. Please try again.";
}

async function reverseGeocode(lat, lng) {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`
    );

    if (!response.ok) return "";
    const data = await response.json();
    return data?.display_name || "";
  } catch {
    return "";
  }
}

export function useBrowserLocation() {
  const state = reactive({
    isLoading: false,
    error: "",
    permissionGranted: false,
  });

  function resetState() {
    state.isLoading = false;
    state.error = "";
    state.permissionGranted = false;
  }

  async function requestCoordinates() {
    if (!navigator.geolocation) {
      state.error = "Geolocation is not supported by your browser";
      toasted(false, "", state.error);
      return null;
    }

    state.isLoading = true;
    state.error = "";

    try {
      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        });
      });

      state.permissionGranted = true;
      return {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      };
    } catch (error) {
      state.error = getLocationErrorMessage(error);
      state.permissionGranted = false;
      toasted(false, "", state.error);
      return null;
    } finally {
      state.isLoading = false;
    }
  }

  async function fillLocation(
    form,
    {
      addressField = "deliveryAddress",
      latitudeField = "deliveryLatitude",
      longitudeField = "deliveryLongitude",
      onlyFillAddressIfEmpty = false,
      successMessage = "Location detected successfully",
    } = {}
  ) {
    const location = await requestCoordinates();
    if (!location) return null;

    form[latitudeField] = String(location.latitude);
    form[longitudeField] = String(location.longitude);

    const address = await reverseGeocode(location.latitude, location.longitude);
    if (address && (!onlyFillAddressIfEmpty || !form[addressField])) {
      form[addressField] = address;
    }

    toasted(true, successMessage);
    return location;
  }

  return {
    state,
    resetState,
    fillLocation,
  };
}
