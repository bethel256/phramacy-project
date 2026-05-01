const orderRoles = [
  "ADMIN",
  "SUPER ADMIN",
  "PHARMACY STAFF",
];

export default [
  {
    path: "/orders",
    name: "Orders",
    component: () => import("@/features/orders/pages/Orders.vue"),
    meta: { requiresAuth: true, roles: orderRoles },
  },
];
