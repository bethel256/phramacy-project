export default [
  {
    path: "/users",
    name: "Users",
    component: () => import("@/features/users/pages/Users.vue"),
    meta: { requiresAuth: true, roles: ["ADMIN"] },
  },
  {
    path: "/users/new",
    name: "Add User",
    component: () => import("@/features/users/pages/AddUser.mdl.vue"),
    meta: { requiresAuth: true, roles: ["ADMIN"] },
  },
  {
    path: "/users/:userId/edit",
    name: "Edit User",
    component: () => import("@/features/users/pages/EditUser.vue"),
    meta: { requiresAuth: true, roles: ["ADMIN"] },
  },
];
