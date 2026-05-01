export default [
  {
    path: "/inventory",
    name: "Inventory",
    component: () => import("@/features/inventory/pages/Inventory.vue"),
    meta: {
      requiresAuth: true,
      roles: ["ADMIN", "PHARMACY STAFF", "DRUG STORE STAFF"],
    },
  },
];
