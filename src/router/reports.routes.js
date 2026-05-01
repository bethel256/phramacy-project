const reportRoles = [
  "ADMIN",
  "SUPER ADMIN",
  "PHARMACY STAFF",
  "PHARMACY",
  "PHARMACIST",
  "DRUG STORE",
  "DRUG STORE STAFF",
];

export default [
  {
    path: "/reports",
    name: "Reports",
    component: () => import("@/features/reports/pages/Reports.vue"),
    meta: { requiresAuth: true, roles: reportRoles },
  },
];
