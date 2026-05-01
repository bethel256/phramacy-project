export default [
  {
    path: "/medicine",
    name: "Medicine",
    component: () => import("@/features/medicine/pages/Medicine.vue"),
    meta: { requiresAuth: true, roles: ["ADMIN", "DRUG STORE STAFF"] },
  },
  {
    path: "/medicine/new",
    name: "Add Medicine",
    component: () => import("@/features/medicine/pages/AddMedicine.vue"),
    meta: { requiresAuth: true, roles: ["ADMIN", "DRUG STORE STAFF"] },
  },
  {
    path: "/medicine/:medicineId/edit",
    name: "Edit Medicine",
    component: () => import("@/features/medicine/pages/EditMedicine.vue"),
    meta: { requiresAuth: true, roles: ["ADMIN", "DRUG STORE STAFF"] },
  },
];
