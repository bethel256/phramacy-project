<script setup>
import { computed, onMounted, ref } from "vue";
import { RouterLink } from "vue-router";
import {
  mdiChartBoxOutline,
  mdiClipboardPulseOutline,
  mdiClipboardTextClockOutline,
  mdiFileDocumentOutline,
  mdiPill,
  mdiStorefrontOutline,
  mdiTruckDeliveryOutline,
} from "@mdi/js";
import BaseIcon from "@/components/base/BaseIcon.vue";
import { useApiRequest } from "@/composables/useApiRequest";
import { useAuth } from "@/stores/auth";
import { getDashboardReportOverview } from "@/features/reports/api/reportApi";
import {
  formatDateTime,
  formatMoney,
  getStatusMeta,
  shortId,
} from "@/features/workflow/utils/workflowUi";
import { normalizeRoleValue } from "@/utils/authNavigation";
import { toasted } from "@/utils/utils";

const dashboardReq = useApiRequest();
const authStore = useAuth();
const dashboard = ref(null);

const currentUser = computed(() => authStore.auth?.user || null);
const displayName = computed(() => {
  const user = currentUser.value;
  return (
    user?.fullName ||
    [user?.first_name, user?.last_name].filter(Boolean).join(" ") ||
    user?.username ||
    user?.email ||
    "Workspace user"
  );
});
const userRole = computed(() =>
  normalizeRoleValue(
    currentUser.value?.roleName ||
      currentUser.value?.role ||
      currentUser.value?.userRole
  )
);

const quickActions = computed(() => {
  if (dashboard.value?.role === "customer") {
    return [
      { to: "/my-prescriptions", label: "Manage prescriptions", icon: mdiFileDocumentOutline },
      { to: "/my-orders", label: "Track orders", icon: mdiClipboardTextClockOutline },
      { to: "/medicine-availability", label: "Check availability", icon: mdiPill },
    ];
  }

  if (dashboard.value?.role === "pharmacy") {
    return [
      { to: "/prescriptions", label: "Review prescriptions", icon: mdiFileDocumentOutline },
      { to: "/orders", label: "Manage orders", icon: mdiClipboardPulseOutline },
      { to: "/reports", label: "Open reports", icon: mdiChartBoxOutline },
    ];
  }

  if (dashboard.value?.role === "drug_store") {
    return [
      { to: "/drug-requests", label: "Supply requests", icon: mdiTruckDeliveryOutline },
      { to: "/inventory", label: "Check inventory", icon: mdiStorefrontOutline },
      { to: "/reports", label: "Open reports", icon: mdiChartBoxOutline },
    ];
  }

  return [
    { to: "/pharmacy", label: "Manage pharmacies", icon: mdiStorefrontOutline },
    { to: "/users", label: "Manage users", icon: mdiClipboardPulseOutline },
    { to: "/reports", label: "Open reports", icon: mdiChartBoxOutline },
  ];
});

function getRecentStatusMeta(item) {
  if (item?.type === "prescription") {
    return getStatusMeta("prescription", item.status);
  }
  if (item?.type === "drug_request") {
    return getStatusMeta("request", item.status);
  }
  return getStatusMeta("order", item.status);
}

function formatStatValue(value, label = "") {
  if (typeof value === "string") return value;
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) return "-";

  if (/(revenue|value|average)/i.test(label)) {
    return formatMoney(numericValue);
  }

  return new Intl.NumberFormat().format(numericValue);
}

function fetchDashboard() {
  dashboardReq.send(() => getDashboardReportOverview(), (res) => {
    if (!res.success) {
      toasted(false, "", res.error || "Failed to load dashboard");
      return;
    }

    dashboard.value = res.data?.data || null;
  });
}

onMounted(() => {
  fetchDashboard();
});
</script>

<template>
  <div class="space-y-6">
    <section
      class="overflow-hidden rounded-[30px] border border-slate-200/70 bg-gradient-to-br from-slate-900 via-[#17475d] to-[#0c7b63] px-6 py-7 text-white shadow-xl"
    >
      <div class="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div class="max-w-3xl">
          <div
            class="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20"
          >
            <BaseIcon :path="mdiChartBoxOutline" size="24" />
          </div>
          <p class="text-sm text-white/70">Welcome back, {{ displayName }}</p>
          <h1 class="mt-2 text-3xl font-semibold tracking-tight">
            {{ dashboard?.title || "Dashboard" }}
          </h1>
          <p class="mt-2 max-w-2xl text-sm text-white/80 sm:text-base">
            {{ dashboard?.subtitle || "Loading the role-based overview for your workspace." }}
          </p>
        </div>

        <div class="rounded-3xl border border-white/15 bg-white/10 px-5 py-4 backdrop-blur">
          <p class="text-xs uppercase tracking-[0.18em] text-white/60">Current role</p>
          <p class="mt-2 text-lg font-semibold text-white">
            {{ userRole || "User" }}
          </p>
          <p class="mt-1 text-sm text-white/75">
            {{ dashboard?.scopeLabel || "Scoped to your current access" }}
          </p>
        </div>
      </div>
    </section>

    <section class="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <article
        v-for="stat in dashboard?.stats || []"
        :key="stat.label"
        class="rounded-[24px] border border-slate-200/70 bg-white p-5 shadow-sm"
      >
        <p class="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
          {{ stat.label }}
        </p>
        <p class="mt-3 text-3xl font-semibold tracking-tight text-slate-900">
          {{ formatStatValue(stat.value, stat.label) }}
        </p>
        <p class="mt-2 text-sm text-slate-500">
          {{ stat.helper }}
        </p>
      </article>
    </section>

    <section class="grid gap-6 xl:grid-cols-[1.1fr,0.9fr]">
      <div class="rounded-[28px] border border-slate-200/70 bg-white p-5 shadow-sm">
        <div class="flex items-center justify-between gap-4">
          <div>
            <h2 class="text-lg font-semibold text-slate-900">Quick actions</h2>
            <p class="mt-1 text-sm text-slate-500">
              Jump straight into the next workspace based on your role.
            </p>
          </div>
          <button
            type="button"
            class="rounded-2xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            :disabled="dashboardReq.pending.value"
            @click="fetchDashboard"
          >
            {{ dashboardReq.pending.value ? "Refreshing..." : "Refresh" }}
          </button>
        </div>

        <div class="mt-5 grid gap-4 md:grid-cols-3">
          <RouterLink
            v-for="action in quickActions"
            :key="action.to"
            :to="action.to"
            class="group rounded-[24px] border border-slate-200 bg-slate-50 p-4 transition hover:border-primary/30 hover:bg-white hover:shadow-sm"
          >
            <div class="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-slate-700 shadow-sm transition group-hover:bg-primary group-hover:text-white">
              <BaseIcon :path="action.icon" size="22" />
            </div>
            <p class="mt-4 text-base font-semibold text-slate-900">{{ action.label }}</p>
            <p class="mt-1 text-sm text-slate-500">Open this workspace</p>
          </RouterLink>
        </div>

        <div v-if="dashboard?.focus?.length" class="mt-6 space-y-3">
          <article
            v-for="item in dashboard.focus"
            :key="item.label"
            class="rounded-[24px] border border-emerald-200 bg-emerald-50 p-4"
          >
            <p class="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700">
              {{ item.label }}
            </p>
            <p class="mt-2 text-lg font-semibold text-emerald-950">
              {{ item.value }}
            </p>
            <p class="mt-2 text-sm text-emerald-800">
              {{ item.helper }}
            </p>
          </article>
        </div>
      </div>

      <div class="rounded-[28px] border border-slate-200/70 bg-white p-5 shadow-sm">
        <h2 class="text-lg font-semibold text-slate-900">Recent activity</h2>
        <p class="mt-1 text-sm text-slate-500">
          The most recent records inside your current role scope.
        </p>

        <div
          v-if="dashboard?.recent?.length"
          class="mt-5 space-y-3"
        >
          <RouterLink
            v-for="item in dashboard.recent"
            :key="`${item.type}-${item.id}`"
            :to="item.href || '/dashboard'"
            class="block rounded-[24px] border border-slate-200 bg-slate-50 p-4 transition hover:border-primary/30 hover:bg-white"
          >
            <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p class="text-sm font-semibold text-slate-900">
                  {{ item.title || shortId(item.id) }}
                </p>
                <p class="mt-1 text-xs uppercase tracking-[0.16em] text-slate-400">
                  {{ item.type?.replace(/_/g, " ") }}
                </p>
                <p v-if="item.amount != null" class="mt-2 text-sm text-slate-500">
                  {{ formatMoney(item.amount) }}
                </p>
              </div>

              <div class="text-left sm:text-right">
                <span
                  class="inline-flex rounded-full px-3 py-1 text-xs font-semibold"
                  :class="getRecentStatusMeta(item).chipClass"
                >
                  {{ getRecentStatusMeta(item).label }}
                </span>
                <p class="mt-2 text-xs text-slate-400">
                  {{ formatDateTime(item.updatedAt) }}
                </p>
              </div>
            </div>
          </RouterLink>
        </div>

        <div
          v-else
          class="mt-5 rounded-[24px] border border-dashed border-slate-200 bg-slate-50 px-6 py-10 text-center text-sm text-slate-500"
        >
          No recent activity is available yet for this dashboard.
        </div>
      </div>
    </section>
  </div>
</template>
