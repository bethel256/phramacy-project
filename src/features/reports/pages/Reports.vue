<script setup>
import { computed, onMounted, reactive, ref, watch } from "vue";
import {
  mdiDownload,
  mdiFileDelimitedOutline,
  mdiFileExcelOutline,
  mdiFilePdfBox,
  mdiFilterVariant,
} from "@mdi/js";
import BaseIcon from "@/components/base/BaseIcon.vue";
import { useApiRequest } from "@/composables/useApiRequest";
import { useAuth } from "@/stores/auth";
import { normalizeRoleValue } from "@/utils/authNavigation";
import { getOperationalReport } from "../api/reportApi";
import {
  exportReportAsCsv,
  exportReportAsPdf,
  exportReportAsXls,
} from "../utils/reportExport";
import { formatDateTime, formatMoney } from "@/features/workflow/utils/workflowUi";
import { toasted } from "@/utils/utils";

const reportReq = useApiRequest();
const authStore = useAuth();

const report = ref(null);
const filters = reactive({
  type: "orders",
  dateFrom: "",
  dateTo: "",
  status: "",
});

const today = new Date();
const thirtyDaysAgo = new Date();
thirtyDaysAgo.setDate(today.getDate() - 30);

filters.dateFrom = thirtyDaysAgo.toISOString().slice(0, 10);
filters.dateTo = today.toISOString().slice(0, 10);

const userRole = computed(() =>
  normalizeRoleValue(
    authStore.auth?.user?.roleName ||
      authStore.auth?.user?.role ||
      authStore.auth?.user?.userRole
  )
);

const reportTypes = computed(() => {
  if (["DRUG STORE", "DRUG STORE STAFF"].includes(userRole.value)) {
    return [
      { value: "inventory", label: "Inventory" },
      { value: "performance", label: "Performance" },
    ];
  }

  return [
    { value: "orders", label: "Orders" },
    { value: "inventory", label: "Inventory" },
    { value: "deliveries", label: "Deliveries" },
    { value: "performance", label: "Performance" },
  ];
});

const statusOptions = computed(() => {
  if (filters.type === "inventory") return [];

  if (
    filters.type === "performance" &&
    ["DRUG STORE", "DRUG STORE STAFF"].includes(userRole.value)
  ) {
    return [
      { value: "", label: "All statuses" },
      { value: "pending", label: "Pending" },
      { value: "dispatched", label: "Dispatched" },
      { value: "received", label: "Received" },
      { value: "cancelled", label: "Cancelled" },
      { value: "rejected", label: "Rejected" },
    ];
  }

  return [
    { value: "", label: "All statuses" },
    { value: "pending_payment", label: "Pending payment" },
    { value: "paid", label: "Paid" },
    { value: "processing", label: "Processing" },
    { value: "ready_for_pickup", label: "Ready for pickup" },
    { value: "out_for_delivery", label: "Out for delivery" },
    { value: "delivered", label: "Delivered" },
    { value: "cancelled", label: "Cancelled" },
  ];
});

function formatMetricValue(value, label = "") {
  if (typeof value === "string") return value;
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) return "-";

  if (/(revenue|value|cost|amount|average)/i.test(label)) {
    return formatMoney(numericValue);
  }

  return new Intl.NumberFormat().format(numericValue);
}

function formatCellValue(column, value) {
  if (value == null || value === "") return "-";
  if (/(date|at)$/i.test(column.key)) {
    return formatDateTime(value);
  }
  if (typeof value === "number" && /(amount|cost|value)/i.test(column.key)) {
    return formatMoney(value);
  }
  return value;
}

function getMobileRowEntries(row) {
  return (report.value?.columns || []).map((column) => ({
    key: column.key,
    label: column.label,
    value: formatCellValue(column, row?.[column.key]),
  }));
}

function fetchReport() {
  reportReq.send(
    () =>
      getOperationalReport({
        type: filters.type,
        dateFrom: filters.dateFrom || undefined,
        dateTo: filters.dateTo || undefined,
        status: filters.status || undefined,
      }),
    (res) => {
      if (!res.success) {
        report.value = null;
        toasted(false, "", res.error || "Failed to generate report");
        return;
      }

      report.value = res.data?.data || null;
    }
  );
}

async function exportReport(type) {
  if (!report.value) return;

  try {
    if (type === "csv") {
      exportReportAsCsv(report.value);
    } else if (type === "xls") {
      exportReportAsXls(report.value);
    } else {
      await exportReportAsPdf(report.value);
    }
  } catch (error) {
    toasted(false, "", error.message || "Failed to export report");
  }
}

watch(
  reportTypes,
  (availableTypes) => {
    if (!availableTypes.some((type) => type.value === filters.type)) {
      filters.type = availableTypes[0]?.value || "orders";
    }
  },
  { immediate: true }
);

watch(
  () => filters.type,
  () => {
    filters.status = "";
  }
);

onMounted(() => {
  fetchReport();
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
            <BaseIcon :path="mdiFilterVariant" size="24" />
          </div>
          <h1 class="text-3xl font-semibold tracking-tight">Reports</h1>
          <p class="mt-2 max-w-2xl text-sm text-white/80 sm:text-base">
            Generate operational reports, inspect the result in-app, and export it as CSV, XLS, or a print-ready PDF.
          </p>
        </div>

        <div class="rounded-3xl border border-white/15 bg-white/10 px-5 py-4 backdrop-blur">
          <p class="text-xs uppercase tracking-[0.18em] text-white/60">Export note</p>
          <p class="mt-2 text-sm text-white/85">
            PDF export opens a print-ready view so the browser can save it as PDF.
          </p>
        </div>
      </div>
    </section>

    <section class="rounded-[28px] border border-slate-200/70 bg-white p-5 shadow-sm">
      <div class="flex items-center gap-3">
        <div class="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
          <BaseIcon :path="mdiFilterVariant" size="22" />
        </div>
        <div>
          <h2 class="text-lg font-semibold text-slate-900">Report filters</h2>
          <p class="text-sm text-slate-500">
            Choose a report type, set the date range, and optionally narrow the status.
          </p>
        </div>
      </div>

      <div class="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <label class="block mr-12">
          <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
            Report type
          </span>
          <select
            v-model="filters.type"
            class="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
          >
            <option v-for="type in reportTypes" :key="type.value" :value="type.value">
              {{ type.label }}
            </option>
          </select>
        </label>

        <label class="block mr-12">
          <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
            Date from
          </span>
          <input
            v-model="filters.dateFrom"
            type="date"
            class="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
          />
        </label>

        <label class="block mr-12">
          <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
            Date to
          </span>
          <input
            v-model="filters.dateTo"
            type="date"
            class="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
          />
        </label>
      </div>

<div class="mt-8 flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
  
  <button
    type="button"
    class="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-6 py-3.5 text-sm font-semibold text-white transition-all hover:bg-primary active:scale-95 disabled:cursor-not-allowed disabled:opacity-70"
    :disabled="reportReq.pending.value"
    @click="fetchReport"
  >
    <BaseIcon :path="mdiDownload" size="18" />
    {{ reportReq.pending.value ? "Generating..." : "Generate report" }}
  </button>

  <div class="flex mr-24 flex-wrap items-center gap-3">
    <p class="mr-2 hidden text-xs font-bold uppercase tracking-wider text-slate-400 sm:block">Export As:</p>
    
    <button
      type="button"
      class="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-primary/30 hover:bg-slate-50 hover:text-primary"
      @click="exportReport('csv')"
    >
      <BaseIcon :path="mdiFileDelimitedOutline" size="18" />
      CSV
    </button>

    <button
      type="button"
      class="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-primary/30 hover:bg-slate-50 hover:text-primary"
      @click="exportReport('xls')"
    >
      <BaseIcon :path="mdiFileExcelOutline" size="18" />
      XLS
    </button>

    <button
      type="button"
      class="inline-flex items-center gap-2 rounded-2xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700 active:scale-95"
      @click="exportReport('pdf')"
    >
      <BaseIcon :path="mdiFilePdfBox" size="18" />
      PDF
    </button>
  </div>
</div>
    </section>

    <section v-if="report" class="space-y-6">
      <div class="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h2 class="text-2xl font-semibold text-slate-900">{{ report.title }}</h2>
          <p class="mt-2 text-sm text-slate-500">{{ report.subtitle }}</p>
          <p class="mt-2 text-xs uppercase tracking-[0.18em] text-slate-400">
            Generated {{ formatDateTime(report.generatedAt) }} · {{ report.filters?.scopeLabel }}
          </p>
        </div>
      </div>

      <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <article
          v-for="summary in report.summary || []"
          :key="summary.label"
          class="rounded-[24px] border border-slate-200/70 bg-white p-5 shadow-sm"
        >
          <p class="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
            {{ summary.label }}
          </p>
          <p class="mt-3 text-3xl font-semibold tracking-tight text-slate-900">
            {{ formatMetricValue(summary.value, summary.label) }}
          </p>
          <p class="mt-2 text-sm text-slate-500">
            {{ summary.helper }}
          </p>
        </article>
      </div>

      <div class="overflow-hidden rounded-[28px] border border-slate-200/70 bg-white shadow-sm">
        <div class="border-b border-slate-100 px-6 py-5">
          <h3 class="text-lg font-semibold text-slate-900">Report results</h3>
          <p class="mt-1 text-sm text-slate-500">
            {{ report.rows?.length || 0 }} rows generated for the selected report.
          </p>
        </div>

        <div v-if="report.rows?.length" class="space-y-4 lg:hidden px-4 py-4">
          <article
            v-for="(row, index) in report.rows"
            :key="`${index}-${row[report.columns?.[0]?.key] || index}`"
            class="rounded-2xl border border-slate-200 bg-slate-50 p-4"
          >
            <div class="space-y-3">
              <div
                v-for="entry in getMobileRowEntries(row)"
                :key="entry.key"
                class="flex items-start justify-between gap-3"
              >
                <span class="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                  {{ entry.label }}
                </span>
                <span class="flex-1 text-right text-sm text-slate-700">
                  {{ entry.value }}
                </span>
              </div>
            </div>
          </article>
        </div>

        <div v-if="report.rows?.length" class="hidden overflow-x-auto lg:block">
          <table class="min-w-full divide-y divide-slate-200">
            <thead class="bg-slate-50">
              <tr>
                <th
                  v-for="column in report.columns || []"
                  :key="column.key"
                  class="px-5 py-3 text-left text-xs font-semibold uppercase tracking-[0.16em] text-slate-500"
                >
                  {{ column.label }}
                </th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="(row, index) in report.rows" :key="`${index}-${row[report.columns?.[0]?.key] || index}`">
                <td
                  v-for="column in report.columns || []"
                  :key="column.key"
                  class="px-5 py-4 text-sm text-slate-700"
                >
                  {{ formatCellValue(column, row[column.key]) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div
          v-else
          class="px-6 py-12 text-center text-sm text-slate-500"
        >
          No rows matched the selected report filters.
        </div>
      </div>
    </section>
  </div>
</template>
