import { createRouter, createWebHistory } from "vue-router";
import MainLayout from '@/layouts/MainLayout.vue';
import { useAuth } from '@/stores/auth';
import { getDefaultLandingPath, normalizeRoleValue } from '@/utils/authNavigation';

// Lazy-loaded page components
const HomePage = () => import('@/pages/HomePage.vue');
const Dashboard = () => import('@/features/dashboard/pages/Dashboard.vue');
const Login = () => import('@/pages/login/Login.vue');
const SignUp = () => import('@/pages/signUp.vue');

import rolesRoutes from './roles.routes';
import usersRoutes from './users.routes';
import profileRoutes from './profile.routes';
import pharmacyRoutes from './pharmacy.routes';
import drugStoreRoutes from './drugStore.routes';
import medicinesRoutes from './medicines.routes';
import inventoryRoutes from './inventory.routes';
import prescriptionsRoutes from './prescriptions.routes';
import ordersRoutes from './orders.routes';
import drugRequestsRoutes from './drugRequests.routes';
import customerRoutes from './customer.routes';
import reportsRoutes from "./reports.routes";

const routes = [
  {
    path: "/",
    name: "Home",
    component: HomePage,
    meta: { requiresAuth: false, isPublic: true }, // Public route
  },
  {
    path: "/login",
    name: "Login",
    component: Login,
    meta: { requiresAuth: false, isPublic: true, guestOnly: true },
  },
  {
    path: "/signUp",
    name: "SignUp",
    component: SignUp,
    meta: { requiresAuth: false, isPublic: true, guestOnly: true },
  },
  {
    path: "/app",
    component: MainLayout,
    meta: { requiresAuth: true },
    children: [
      {
        path: "",
        redirect: "/app/dashboard",
      },
      {
        path: "dashboard",
        name: "dashboard",
        component: Dashboard,
        meta: { requiresAuth: true },
      },
      ...rolesRoutes,
      ...usersRoutes,
      ...pharmacyRoutes,
      ...drugStoreRoutes,
      ...medicinesRoutes,
      ...inventoryRoutes,
      ...prescriptionsRoutes,
      ...ordersRoutes,
      ...drugRequestsRoutes,
      ...reportsRoutes,
      ...customerRoutes,
      ...profileRoutes,
    ],
  },
  // Catch all route for 404 - redirect to home or 404 page
  {
    path: "/:pathMatch(.*)*",
    name: "NotFound",
    redirect: "/",
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

router.beforeEach(async (to, from, next) => {
  const auth = useAuth();
  
  // Try to restore auth from localStorage if not in store
  if (!auth.auth?.accessToken) {
    let detail = localStorage.getItem('userDetail');
    if (detail) {
      try {
        detail = JSON.parse(detail);
        const storedUser = detail?.user || detail;
        const storedAccessToken = detail?.access || detail?.accessToken || detail?.token;
        const storedRefreshToken = detail?.refresh || detail?.refreshToken;

        if (storedUser && storedAccessToken) {
          auth.setAuth({
            user: storedUser,
            accessToken: storedAccessToken,
            refreshToken: storedRefreshToken,
          });
        }
      } catch (e) {
        console.error('Invalid userDetail in localStorage:', e);
        localStorage.removeItem('userDetail'); // Clear invalid data
      }
    }
  }

  const isAuthenticated = !!auth.auth?.accessToken;
  const user = auth.auth?.user || {};
  const userRole = normalizeRoleValue(user?.roleName || user?.role || user?.userRole);

  // Check if route is public (accessible without authentication)
  const isPublicRoute = to.meta?.isPublic === true;
  
  // Check if route is guest-only (only accessible when not logged in)
  const isGuestOnlyRoute = to.meta?.guestOnly === true;

  // Handle guest-only routes (login, signup) - redirect to dashboard if already logged in
  if (isGuestOnlyRoute && isAuthenticated) {
    const defaultPath = getDefaultLandingPath(user);
    return next(defaultPath);
  }

  // Handle public routes - allow access without authentication
  if (isPublicRoute) {
    return next();
  }

  // Handle protected routes
  if (!isAuthenticated && to.meta?.requiresAuth !== false) {
    // Store the intended destination for post-login redirect
    return next({
      path: '/login',
      query: { redirect: to.fullPath },
    });
  }

  // If not authenticated and route is not public, redirect to login
  if (!isAuthenticated) {
    return next({
      path: '/login',
      query: { redirect: to.fullPath },
    });
  }

  // SUPER ADMIN has access to everything
  if (userRole === 'SUPER ADMIN') {
    return next();
  }

  // Get roles required for this route
  const routeRoles = [
    ...(Array.isArray(to.meta?.roles) ? to.meta.roles : []),
    ...(to.meta?.role ? [to.meta.role] : []),
  ]
    .map((role) => normalizeRoleValue(role))
    .filter(Boolean);

  // If route doesn't require specific roles, allow access
  if (routeRoles.length === 0) {
    return next();
  }

  // Check if user has required role
  if (routeRoles.includes(userRole)) {
    return next();
  }

  // User doesn't have required role - redirect to their default landing page
  console.warn(`User with role ${userRole} attempted to access restricted route ${to.path}`);
  const defaultPath = getDefaultLandingPath(user);
  return next(defaultPath);
});

export default router;