const prescriptionRoles = [
  "ADMIN",
  "SUPER ADMIN",
  "PHARMACY",
  "PHARMACIST",
  "PHARMACY STAFF",
  "STAFF",
];

export default [
  {
    path: "/prescriptions",
    name: "Prescriptions",
    component: () => import("@/features/prescriptions/pages/Prescriptions.vue"),
    meta: { requiresAuth: true, roles: prescriptionRoles },
  },
];
