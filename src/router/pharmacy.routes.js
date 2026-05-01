export default [
  {
    path: "/pharmacy",
    name: "Pharmacy",
    component: () => import("@/features/pharmacy/pages/Pharmacy.vue"),
    meta: { requiresAuth: true, roles: ["ADMIN"] },
  },
  {
    path: "/pharmacy/new",
    name: "Add Pharmacy",
    component: () => import("@/features/pharmacy/pages/AddPharmacy.mdl.vue"),
    meta: { requiresAuth: true, roles: ["ADMIN"] },
  },
  {
    path: "/pharmacy/:pharmacyId/edit",
    name: "Edit Pharmacy",
    component: () => import("@/features/pharmacy/pages/EditPharmacy.vue"),
    meta: { requiresAuth: true, roles: ["ADMIN"] },
  },
];
