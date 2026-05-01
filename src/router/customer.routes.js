const customerRoles = ["CLIENT", "CUSTOMER"];

export default [
  {
    path: "/medicine-availability",
    name: "Medicine Availability",
    component: () => import("@/features/customer/pages/MedicineAvailability.vue"),
    meta: { requiresAuth: true, roles: customerRoles },
  },
  {
    path: "/my-prescriptions",
    name: "My Prescriptions",
    component: () => import("@/features/customer/pages/CustomerPrescriptions.vue"),
    meta: { requiresAuth: true, roles: customerRoles },
  },
  {
    path: "/my-orders",
    name: "My Orders",
    component: () => import("@/features/customer/pages/CustomerOrders.vue"),
    meta: { requiresAuth: true, roles: customerRoles },
  },
];
