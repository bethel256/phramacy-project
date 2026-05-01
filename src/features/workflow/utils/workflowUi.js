import {
  formatCurrency as baseFormatCurrency,
  secondDateFormat,
  secondDateFormatWithTime,
} from "@/utils/utils";
import { normalizeRoleValue } from "@/utils/authNavigation";

const backendApiUrl =
  import.meta.env.VITE_API_URL ||
  import.meta.env.v_API_URL ||
  import.meta.env.VITE_AUTH_API ||
  import.meta.env.v_AUTH_API ||
  "";

const STATUS_META = {
  prescription: {
    uploaded: {
      label: "Uploaded",
      chipClass: "border border-slate-200 bg-slate-100 text-slate-700",
    },
    assigned: {
      label: "Assigned",
      chipClass: "border border-sky-200 bg-sky-50 text-sky-700",
    },
    verified: {
      label: "Verified",
      chipClass: "border border-emerald-200 bg-emerald-50 text-emerald-700",
    },
    rejected: {
      label: "Rejected",
      chipClass: "border border-rose-200 bg-rose-50 text-rose-700",
    },
  },
  extraction: {
    not_started: {
      label: "Not started",
      chipClass: "border border-slate-200 bg-slate-100 text-slate-700",
    },
    pending: {
      label: "Pending",
      chipClass: "border border-amber-200 bg-amber-50 text-amber-700",
    },
    completed: {
      label: "Completed",
      chipClass: "border border-emerald-200 bg-emerald-50 text-emerald-700",
    },
    reviewed: {
      label: "Reviewed",
      chipClass: "border border-cyan-200 bg-cyan-50 text-cyan-700",
    },
    failed: {
      label: "Failed",
      chipClass: "border border-rose-200 bg-rose-50 text-rose-700",
    },
  },
  order: {
    pending_payment: {
      label: "Pending payment",
      chipClass: "border border-amber-200 bg-amber-50 text-amber-700",
    },
    paid: {
      label: "Paid",
      chipClass: "border border-sky-200 bg-sky-50 text-sky-700",
    },
    processing: {
      label: "Processing",
      chipClass: "border border-indigo-200 bg-indigo-50 text-indigo-700",
    },
    ready_for_pickup: {
      label: "Ready for pickup",
      chipClass: "border border-violet-200 bg-violet-50 text-violet-700",
    },
    out_for_delivery: {
      label: "Out for delivery",
      chipClass: "border border-cyan-200 bg-cyan-50 text-cyan-700",
    },
    delivered: {
      label: "Delivered",
      chipClass: "border border-emerald-200 bg-emerald-50 text-emerald-700",
    },
    cancelled: {
      label: "Cancelled",
      chipClass: "border border-rose-200 bg-rose-50 text-rose-700",
    },
  },
  payment: {
    unpaid: {
      label: "Unpaid",
      chipClass: "border border-amber-200 bg-amber-50 text-amber-700",
    },
    paid: {
      label: "Paid",
      chipClass: "border border-emerald-200 bg-emerald-50 text-emerald-700",
    },
    failed: {
      label: "Failed",
      chipClass: "border border-rose-200 bg-rose-50 text-rose-700",
    },
    refunded: {
      label: "Refunded",
      chipClass: "border border-slate-200 bg-slate-100 text-slate-700",
    },
  },
  request: {
    pending: {
      label: "Pending",
      chipClass: "border border-amber-200 bg-amber-50 text-amber-700",
    },
    rejected: {
      label: "Rejected",
      chipClass: "border border-rose-200 bg-rose-50 text-rose-700",
    },
    dispatched: {
      label: "Dispatched",
      chipClass: "border border-sky-200 bg-sky-50 text-sky-700",
    },
    delivered: {
      label: "Delivered",
      chipClass: "border border-cyan-200 bg-cyan-50 text-cyan-700",
    },
    received: {
      label: "Received",
      chipClass: "border border-emerald-200 bg-emerald-50 text-emerald-700",
    },
    cancelled: {
      label: "Cancelled",
      chipClass: "border border-slate-200 bg-slate-100 text-slate-700",
    },
  },
  delivery: {
    pickup: {
      label: "Pickup",
      chipClass: "border border-slate-200 bg-slate-100 text-slate-700",
    },
    delivery: {
      label: "Delivery",
      chipClass: "border border-cyan-200 bg-cyan-50 text-cyan-700",
    },
  },
};

function titleize(value) {
  return String(value || "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
    .trim();
}

export function getStatusMeta(group, status) {
  const normalizedStatus = String(status || "").toLowerCase();
  const meta = STATUS_META[group]?.[normalizedStatus];

  return (
    meta || {
      label: titleize(status) || "Unknown",
      chipClass: "border border-slate-200 bg-slate-100 text-slate-700",
    }
  );
}

export function getOrderStatusMetaForRecord(record, statusOverride) {
  const status = statusOverride || record?.status;
  const base = getStatusMeta("order", status);

  if (status === "ready_for_pickup") {
    return {
      ...base,
      label: "Ready for collection",
    };
  }

  if (status === "delivered" && record?.deliveryPreference !== "delivery") {
    return {
      ...base,
      label: "Collected",
    };
  }

  return base;
}

export function getOrderTransitionLabel(status, record) {
  if (status === "ready_for_pickup") {
    return "Ready for collection";
  }

  if (status === "delivered" && record?.deliveryPreference !== "delivery") {
    return "Mark collected";
  }

  return getOrderStatusMetaForRecord(record, status).label;
}

export function getAuthUser(authStore) {
  const storeUser = authStore?.auth?.user;
  if (storeUser) return storeUser;

  try {
    const stored = JSON.parse(localStorage.getItem("userDetail") || "{}");
    return stored?.user || stored || null;
  } catch {
    return null;
  }
}

export function getUserId(user) {
  return user?._id || user?.userUuid || user?.id || "";
}

function getRoleLabel(userOrRole) {
  if (typeof userOrRole === "string") {
    return normalizeRoleValue(userOrRole);
  }

  return normalizeRoleValue(
    userOrRole?.roleName || userOrRole?.role || userOrRole?.userRole
  );
}

function matchesUserReference(value, userId) {
  if (!value || !userId) return false;
  return String(value?._id || value?.id || value) === String(userId);
}

function filterManagedEntities(items, user, staffField) {
  const rows = Array.isArray(items) ? items : [];
  const userId = getUserId(user);

  if (!userId) return [];
  if (isAdminUser(user)) return rows;

  return rows.filter(
    (item) =>
      matchesUserReference(item?.createdBy, userId) ||
      matchesUserReference(item?.[staffField], userId)
  );
}

export function isAdminUser(userOrRole) {
  return ["ADMIN", "SUPER ADMIN"].includes(getRoleLabel(userOrRole));
}

export function isPharmacyUser(userOrRole) {
  return ["PHARMACY", "PHARMACIST", "PHARMACY STAFF"].includes(
    getRoleLabel(userOrRole)
  );
}

export function isDrugStoreUser(userOrRole) {
  return ["DRUG STORE", "DRUG STORE STAFF"].includes(getRoleLabel(userOrRole));
}

export function filterManagedPharmacies(items, user) {
  return filterManagedEntities(items, user, "pharmacyStaff");
}

export function filterManagedDrugStores(items, user) {
  return filterManagedEntities(items, user, "drugStoreStaff");
}

export function getPrimaryManagedPharmacy(items, user) {
  return filterManagedPharmacies(items, user)[0] || null;
}

export function getPrimaryManagedDrugStore(items, user) {
  return filterManagedDrugStores(items, user)[0] || null;
}

export function getUserDisplayName(user) {
  if (!user) return "-";

  return (
    user.username ||
    [user.first_name, user.last_name].filter(Boolean).join(" ") ||
    user.email ||
    "-"
  );
}

export function formatDate(value) {
  if (!value) return "-";
  const formatted = secondDateFormat(value);
  return String(formatted || "").trim() || "-";
}

export function formatDateTime(value) {
  if (!value) return "-";
  const formatted = secondDateFormatWithTime(value);
  return String(formatted || "").trim() || "-";
}

export function formatMoney(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "-";
  return baseFormatCurrency(amount) || `ETB ${amount.toFixed(2)}`;
}

export function shortId(value) {
  const normalized = String(value || "").trim();
  if (!normalized) return "-";
  if (normalized.length <= 12) return normalized;
  return `${normalized.slice(0, 6)}...${normalized.slice(-4)}`;
}

export function sumNumbers(list, getter) {
  return (Array.isArray(list) ? list : []).reduce((total, item) => {
    const value = Number(typeof getter === "function" ? getter(item) : item?.[getter]);
    return total + (Number.isFinite(value) ? value : 0);
  }, 0);
}

export function getLocationLabel(location) {
  if (!location) return "-";

  const parts = [location.address, location.city].filter(Boolean);
  if (parts.length) return parts.join(", ");

  if (
    Number.isFinite(Number(location.latitude)) &&
    Number.isFinite(Number(location.longitude))
  ) {
    return `${Number(location.latitude).toFixed(4)}, ${Number(location.longitude).toFixed(4)}`;
  }

  return "-";
}

export function hasCoordinates(location) {
  return (
    Number.isFinite(Number(location?.latitude)) &&
    Number.isFinite(Number(location?.longitude))
  );
}

export function getLocationQuery(location) {
  if (!location) return "";

  if (hasCoordinates(location)) {
    return `${Number(location.latitude)},${Number(location.longitude)}`;
  }

  return String(location.address || location.city || "").trim();
}

export function buildGoogleMapsEmbedUrl(location) {
  const query = getLocationQuery(location);
  if (!query) return "";

  return `https://maps.google.com/maps?output=embed&q=${encodeURIComponent(query)}`;
}

export function buildGoogleMapsDirectionsUrl({ origin, destination, waypoint } = {}) {
  const destinationQuery = getLocationQuery(destination);
  if (!destinationQuery) return "";

  const params = new URLSearchParams({
    api: "1",
    destination: destinationQuery,
    travelmode: "driving",
  });

  const originQuery = getLocationQuery(origin);
  if (originQuery) {
    params.set("origin", originQuery);
  }

  const waypointQuery = getLocationQuery(waypoint);
  if (waypointQuery) {
    params.set("waypoints", waypointQuery);
  }

  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function getLatestTrackingLocation(tracking = []) {
  return [...(Array.isArray(tracking) ? tracking : [])]
    .reverse()
    .map((event) => event?.location || null)
    .find((location) => getLocationQuery(location));
}

export function getItemsCount(record) {
  return Array.isArray(record?.items) ? record.items.length : 0;
}

export function getApprovedItemsCount(record) {
  return Array.isArray(record?.approvedItems) ? record.approvedItems.length : 0;
}

export function joinMedicineNames(items = []) {
  const names = (Array.isArray(items) ? items : [])
    .map((item) => item?.medicine?.name || item?.name || item?.rawText)
    .filter(Boolean);

  return names.length ? names.join(", ") : "-";
}

export function resolveBackendUrl(value) {
  if (!value) return "";
  if (/^https?:\/\//i.test(value)) return value;
  if (!backendApiUrl) return value;

  try {
    return new URL(value, backendApiUrl).toString();
  } catch {
    return value;
  }
}

export function getPrescriptionSuggestedItems(prescription) {
  const seen = new Set();

  return (Array.isArray(prescription?.extractedMedicines)
    ? prescription.extractedMedicines
    : []
  )
    .filter((item) => item?.medicine?._id || item?.medicine)
    .map((item) => ({
      medicine: item?.medicine?._id || item?.medicine || "",
      quantity: 1,
      note: item?.note || "",
    }))
    .filter((item) => {
      if (!item.medicine) return false;
      const normalized = String(item.medicine);
      if (seen.has(normalized)) return false;
      seen.add(normalized);
      return true;
    });
}

export function buildPaginationMeta(pagination) {
  return {
    page: pagination.page,
    number: Math.max((pagination.page || 1) - 1, 0),
    totalPages: pagination.totalPages || 1,
    totalElements: pagination.totalElements || 0,
    size: pagination.size || 10,
  };
}

export function extractRows(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}
