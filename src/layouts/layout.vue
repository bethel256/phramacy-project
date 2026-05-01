<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { RouterLink, RouterView, useRoute } from "vue-router";
import NavBar from "@/components/NavBar.vue";
import navs from "@/config/navs";
import { useAuth } from "@/stores/auth";
import { normalizeRoleValue } from "@/utils/authNavigation";
import icons from "@/utils/icons";

const authStore = useAuth();
const route = useRoute();

const search = ref("");
const inputData = ref("");
const isMobileMenuOpen = ref(false);
const openDropdowns = ref(new Set());

const currentUser = computed(() => authStore.auth?.user || null);
const currentRole = computed(() =>
  normalizeRoleValue(
    currentUser.value?.roleName ||
      currentUser.value?.role ||
      currentUser.value?.userRole
  )
);
const displayName = computed(
  () =>
    currentUser.value?.fullName ||
    currentUser.value?.name ||
    currentUser.value?.username ||
    currentUser.value?.email ||
    "Guest"
);
const displayRole = computed(() =>
  currentRole.value
    ? currentRole.value.toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase())
    : "User"
);

function canAccessNav(nav) {
  if (!currentUser.value) return false;

  const requiredRoles = Array.isArray(nav?.roles)
    ? nav.roles.map((role) => normalizeRoleValue(role))
    : nav?.role
    ? [normalizeRoleValue(nav.role)]
    : [];

  if (!requiredRoles.length) return true;
  return requiredRoles.includes(currentRole.value);
}

const filteredNavs = computed(() => navs.filter((nav) => canAccessNav(nav)));

const groupedNavs = computed(() =>
  filteredNavs.value.reduce((groups, nav) => {
    const groupName = nav.type || "Workspace";
    if (!groups[groupName]) groups[groupName] = [];
    groups[groupName].push(nav);
    return groups;
  }, {})
);

function isRouteActive(path) {
  if (!path) return false;
  const currentPath = route.path.toLowerCase();
  const targetPath = path.toLowerCase();
  return currentPath === targetPath || currentPath.startsWith(`${targetPath}/`);
}

function isChildRouteActive(path) {
  return isRouteActive(path);
}

function isDropdownOpen(path) {
  return openDropdowns.value.has(path);
}

function initializeDropdowns() {
  const next = new Set();
  for (const nav of filteredNavs.value) {
    if (!nav.children?.length) continue;
    const hasActiveChild = nav.children.some((child) =>
      isChildRouteActive(child.path)
    );
    if (hasActiveChild) next.add(nav.path);
  }
  openDropdowns.value = next;
}

function toggleDropdown(path, event) {
  event?.stopPropagation();
  event?.preventDefault();

  const next = new Set(openDropdowns.value);
  if (next.has(path)) {
    next.delete(path);
  } else {
    next.add(path);
  }
  openDropdowns.value = next;
}

function closeMobileMenu() {
  isMobileMenuOpen.value = false;
}

function toggleMobileMenu() {
  isMobileMenuOpen.value = !isMobileMenuOpen.value;
}

function handleEscape(event) {
  if (event.key === "Escape") closeMobileMenu();
}

watch(
  () => route.fullPath,
  () => {
    closeMobileMenu();
    initializeDropdowns();
  },
  { immediate: true }
);

watch(
  () => filteredNavs.value,
  () => {
    initializeDropdowns();
  }
);

watch(isMobileMenuOpen, (open) => {
  document.body.style.overflow = open ? "hidden" : "";
});

onMounted(() => {
  document.addEventListener("keydown", handleEscape);
});

onUnmounted(() => {
  document.removeEventListener("keydown", handleEscape);
  document.body.style.overflow = "";
});
</script>

<template>
  <div class="h-screen w-full overflow-hidden bg-[radial-gradient(circle_at_top,_rgba(72,201,176,0.14),transparent_36%),linear-gradient(180deg,rgb(var(--base-clr)),rgb(var(--base-clr2)))] text-text-clr">
    
    <div
      v-if="isMobileMenuOpen"
      class="fixed inset-0 z-30 bg-slate-950/45 backdrop-blur-sm lg:hidden"
      @click="closeMobileMenu"
    />

    <div class="flex h-full overflow-hidden">
      <aside
        class="fixed inset-y-0 left-0 z-40 flex w-80 max-w-[86vw] flex-col border-r border-white/10 bg-gradient-to-b from-secondary via-[#1e566a] to-primary-dark text-white shadow-2xl transition-transform duration-300 lg:relative lg:translate-x-0"
        :class="isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'"
      >
        <div class="shrink-0 border-b border-white/10 px-6 py-6">
          <div class="flex items-center gap-4">
            <div class="flex h-16 w-16 shrink-0 items-center justify-center rounded-3xl bg-white text-primary shadow-xl shadow-black/15">
              <svg class="h-9 w-9" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                <circle cx="12" cy="12" r="3" fill="white" />
              </svg>
            </div>
            <div class="min-w-0">
              <p class="text-[11px] uppercase tracking-[0.24em] text-white/55">Yanet Hospital</p>
              <h1 class="mt-1 text-xl font-bold tracking-tight">Pharmacy</h1>
            </div>
          </div>
        </div>

        <nav class="scroll-area flex-1 space-y-6 overflow-y-auto px-4 py-6">
          <section v-for="(items, groupName) in groupedNavs" :key="groupName" class="space-y-3">
            <p class="px-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-white/45">{{ groupName }}</p>
            <div class="space-y-1.5">
              <div v-for="nav in items" :key="nav.path || nav.name">
                <RouterLink
                  v-if="!nav.children"
                  :to="nav.path"
                  class="group flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition-all duration-200"
                  :class="isRouteActive(nav.path) ? 'bg-white text-primary-dark shadow-lg' : 'text-white/82 hover:bg-white/10'"
                  @click="closeMobileMenu"
                >
                  <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/8" v-html="nav.icon" />
                  <span class="truncate">{{ nav.name }}</span>
                </RouterLink>

                <div v-else class="space-y-2">
                  <button
                    class="group flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm font-medium transition-all duration-200"
                    :class="isRouteActive(nav.path) ? 'bg-white text-primary-dark' : 'text-white/82 hover:bg-white/10'"
                    @click="toggleDropdown(nav.path, $event)"
                  >
                    <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/8" v-html="nav.icon" />
                    <span class="flex-1 truncate">{{ nav.name }}</span>
                    <span class="h-4 w-4 transition-transform" :class="isDropdownOpen(nav.path) ? 'rotate-180' : ''" v-html="icons.down" />
                  </button>
                  <div v-if="isDropdownOpen(nav.path)" class="space-y-1 border-l border-white/15 pl-4">
                    <RouterLink
                      v-for="child in nav.children"
                      :key="child.path"
                      :to="child.path"
                      class="flex items-center gap-3 rounded-2xl px-4 py-2.5 text-sm transition-all"
                      :class="isChildRouteActive(child.path) ? 'bg-white text-primary-dark' : 'text-white/75 hover:bg-white/8'"
                      @click="closeMobileMenu"
                    >
                      <span class="h-1.5 w-1.5 rounded-full bg-current/70" />
                      <span class="truncate">{{ child.name }}</span>
                    </RouterLink>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </nav>

        <div class="shrink-0 border-t border-white/10 px-5 py-4 text-xs text-white/55">
          Pharmacy Management System © 2026
        </div>
      </aside>

      <div class="flex h-full min-w-0 flex-1 flex-col overflow-hidden">
        <header class="shrink-0 border-b border-slate-200/70 bg-white/88 backdrop-blur">
          <div class="flex items-center gap-3 px-4 py-3 sm:px-6">
            <button
              class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white lg:hidden"
              @click="toggleMobileMenu"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <NavBar v-model="search" class="w-full" :title="$route.name || 'Workspace'" />
          </div>
        </header>

        <main class="flex-1 overflow-y-auto overflow-x-auto scroll-smooth">
          <div class="mx-auto w-full max-w-[1600px] min-w-fit p-4 sm:p-6">
            <RouterView :search="search" :inputData="inputData" />
          </div>
        </main>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Ensure the body doesn't bounce on mobile */
:global(body) {
  margin: 0;
  padding: 0;
  overflow: hidden;
  height: 100%;
  width: 100%;
}

.scroll-area {
  scrollbar-width: thin;
  scrollbar-color: rgba(255, 255, 255, 0.25) transparent;
}

.scroll-area::-webkit-scrollbar {
  width: 6px;
}

.scroll-area::-webkit-scrollbar-thumb {
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.2);
}

/* Custom scrollbar for main content (Vertical & Horizontal) */
main::-webkit-scrollbar {
  width: 8px;
  height: 8px; /* Height for horizontal scrollbar */
}

main::-webkit-scrollbar-track {
  background: transparent;
}

main::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.1);
  border-radius: 10px;
}

main::-webkit-scrollbar-thumb:hover {
  background: rgba(0, 0, 0, 0.2);
}

@media (min-width: 1024px) {
  aside {
    transform: translateX(0) !important;
  }
}
</style>   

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
    alias: ["/landing", "/public"],
    name: "Home",
    component: HomePage,
  },
  {
    path: "",
    name: "Root",
    component: MainLayout,
    meta: { requiresAuth: true },
    children: [
      {
        path: "/dashboard",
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
  { path: "/login", name: "Login", component: Login },
  { path: "/signUp", name: "SignUp", component: SignUp },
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
      }
    }
  }

  const isAuthenticated = !!auth.auth?.accessToken;
  const user = auth.auth?.user || {};
  const userRole = normalizeRoleValue(user?.roleName || user?.role || user?.userRole);

  // Allow access to login/signup pages
  if (to.path === '/login' || to.path === '/signUp') {
    if (isAuthenticated) {
      // If already authenticated, redirect to their default landing page
      return next(getDefaultLandingPath(user));
    }
    return next();
  }

  // Check authentication for protected routes
  if (!isAuthenticated && to.meta?.requiresAuth) {
    return next({
      path: '/login',
      query: { redirect: to.path },
    });
  }

  // If not authenticated, stop here
  if (!isAuthenticated) {
    return next();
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
  return next(getDefaultLandingPath(user));
});

export default router;
