export default [
  {
    path: "/drugStore",
    name: "Drug Store",
    component: () => import("@/features/drugStore/pages/DrugStore.vue"),
    meta: { requiresAuth: true, roles: ["ADMIN"] },
  },
  {
    path: "/drugStore/new",
    name: "Add Drug Store",
    component: () => import("@/features/drugStore/pages/AddDrugStore.mdl.vue"),
    meta: { requiresAuth: true, roles: ["ADMIN"] },
  },
  {
    path: "/drugStore/:drugStoreId/edit",
    name: "Edit Drug Store",
    component: () => import("@/features/drugStore/pages/EditDrugStore.vue"),
    meta: { requiresAuth: true, roles: ["ADMIN"] },
  },
];
