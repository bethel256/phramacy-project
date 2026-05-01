const drugRequestRoles = [
  "ADMIN",
  "SUPER ADMIN",
  "PHARMACY STAFF",
  "DRUG STORE STAFF",
];

export default [
  {
    path: "/drug-requests",
    name: "Drug Requests",
    component: () => import("@/features/drugRequest/pages/DrugRequests.vue"),
    meta: { requiresAuth: true, roles: drugRequestRoles },
  },
];
