<script setup>
import { computed, onMounted, reactive, ref } from "vue";
import {
  mdiAccountCircleOutline,
  mdiCardAccountDetailsOutline,
  mdiLockReset,
  mdiShieldAccountOutline,
  mdiAccountDetails,
} from "@mdi/js";
import BaseIcon from "@/components/base/BaseIcon.vue";
import { useApiRequest } from "@/composables/useApiRequest";
import { useAuth } from "@/stores/auth";
import { getUserDisplayName } from "@/features/workflow/utils/workflowUi";
import { toasted } from "@/utils/utils";
import {
  changeCurrentPassword,
  getCurrentProfile,
  updateCurrentProfile,
} from "../api/profileApi";

const authStore = useAuth();

// Toggle state for sections
const activeSection = ref("profile"); // 'profile' or 'security'

const loadReq = useApiRequest();
const saveReq = useApiRequest();
const passwordReq = useApiRequest();

const profileForm = reactive({
  first_name: "",
  last_name: "",
  email: "",
  phone_number: "",
});

const passwordForm = reactive({
  oldPassword: "",
  newPassword: "",
  confirmPassword: "",
});

const currentUser = computed(() => authStore.auth?.user || null);
const roleLabel = computed(() => {
  const role = currentUser.value?.role;
  if (role && typeof role === "object") {
    return role.name || role.roleName || "-";
  }

  return currentUser.value?.roleName || role || "-";
});

const profileInitials = computed(() => {
  const fullName = getUserDisplayName(currentUser.value);
  return String(fullName)
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
});

function hydrateProfileForm(user) {
  profileForm.first_name = user?.first_name || "";
  profileForm.last_name = user?.last_name || "";
  profileForm.email = user?.email || "";
  profileForm.phone_number = user?.phone_number || "";
}

function persistAuthUser(user) {
  const normalizedRole =
    (typeof user?.role === "object" ? user?.role?.name : user?.role) ||
    user?.roleName ||
    currentUser.value?.role ||
    "";

  const nextUser = {
    ...(currentUser.value || {}),
    ...(user || {}),
    role: normalizedRole,
    roleName: normalizedRole,
  };

  const nextAuth = {
    ...(authStore.auth || {}),
    user: nextUser,
  };

  authStore.setAuth(nextAuth);

  try {
    const stored = JSON.parse(localStorage.getItem("userDetail") || "{}");
    localStorage.setItem(
      "userDetail",
      JSON.stringify({
        user: nextUser,
        access: nextAuth.accessToken || stored?.access || stored?.accessToken || null,
        refresh: nextAuth.refreshToken || stored?.refresh || stored?.refreshToken || null,
      })
    );
  } catch {
    localStorage.setItem(
      "userDetail",
      JSON.stringify({
        user: nextUser,
        access: nextAuth.accessToken || null,
        refresh: nextAuth.refreshToken || null,
      })
    );
  }
}

function loadProfile() {
  hydrateProfileForm(currentUser.value);

  loadReq.send(() => getCurrentProfile(), (res) => {
    if (!res.success) {
      toasted(false, "", res.error || "Failed to load your profile");
      return;
    }

    const user = res.data?.user || res.data || null;
    if (!user) return;

    persistAuthUser(user);
    hydrateProfileForm(user);
  });
}

function submitProfileUpdate() {
  saveReq.send(() => updateCurrentProfile({ ...profileForm }), (res) => {
    if (!res.success) {
      toasted(false, "", res.error || "Failed to update your profile");
      return;
    }

    const user = res.data?.user || currentUser.value;
    if (user) {
      persistAuthUser(user);
      hydrateProfileForm(user);
    }

    toasted(true, "Profile updated successfully");
  });
}

function resetPasswordForm() {
  passwordForm.oldPassword = "";
  passwordForm.newPassword = "";
  passwordForm.confirmPassword = "";
}

function submitPasswordChange() {
  if (
    !passwordForm.oldPassword ||
    !passwordForm.newPassword ||
    !passwordForm.confirmPassword
  ) {
    toasted(false, "", "Fill in all password fields");
    return;
  }

  if (passwordForm.newPassword !== passwordForm.confirmPassword) {
    toasted(false, "", "New password and confirmation do not match");
    return;
  }

  passwordReq.send(() => changeCurrentPassword({ ...passwordForm }), (res) => {
    if (!res.success) {
      toasted(false, "", res.error || "Failed to change your password");
      return;
    }

    resetPasswordForm();
    toasted(true, "Password changed successfully");
  });
}

onMounted(() => {
  loadProfile();
});
</script>

<template>
  <div class="space-y-6 p-4 sm:p-6 lg:p-8">
    <!-- Header Section -->
    <section
      class="overflow-hidden rounded-[30px] border border-white/60 bg-gradient-to-br from-secondary via-[#1f586d] to-primary-dark px-6 py-7 text-white shadow-2xl shadow-slate-900/10"
    >
      <div class="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div class="max-w-3xl">
          <div
            class="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/15"
          >
            <BaseIcon :path="mdiAccountCircleOutline" size="26" />
          </div>
          <h1 class="text-3xl font-semibold tracking-tight">My Profile</h1>
          <p class="mt-2 max-w-2xl text-sm text-white/78 sm:text-base">
            Review your account details, keep contact information up to date,
            and change your password from one place.
          </p>
        </div>

        <div class="flex items-center gap-4 rounded-3xl border border-white/15 bg-white/10 px-5 py-4 backdrop-blur">
          <div
            class="grid h-14 w-14 place-items-center rounded-2xl bg-white/15 text-lg font-semibold text-white"
          >
            {{ profileInitials || "U" }}
          </div>
          <div>
            <p class="text-xs uppercase tracking-[0.18em] text-white/60">
              Signed in as
            </p>
            <p class="mt-1 text-base font-semibold text-white">
              {{ getUserDisplayName(currentUser) }}
            </p>
            <p class="text-sm text-white/70">{{ roleLabel }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- Toggle Buttons -->
    <div class="flex gap-3 border-b border-slate-200">
      <button
        @click="activeSection = 'profile'"
        class="flex items-center gap-2 px-4 py-3 text-sm font-medium transition-all duration-200"
        :class="[
          activeSection === 'profile'
            ? 'border-b-2 border-primary text-primary'
            : 'text-slate-500 hover:text-slate-700 hover:border-b-2 hover:border-slate-300'
        ]"
      >
        <BaseIcon :path="mdiAccountDetails" size="20" />
        Profile Details
      </button>
      
      <button
        @click="activeSection = 'security'"
        class="flex items-center gap-2 px-4 py-3 text-sm font-medium transition-all duration-200"
        :class="[
          activeSection === 'security'
            ? 'border-b-2 border-primary text-primary'
            : 'text-slate-500 hover:text-slate-700 hover:border-b-2 hover:border-slate-300'
        ]"
      >
        <BaseIcon :path="mdiShieldAccountOutline" size="20" />
        Security Settings
      </button>
    </div>

    <!-- Dynamic Content Section -->
    <div class="transition-all duration-300">
      <!-- Profile Details Section -->
      <div v-if="activeSection === 'profile'" class="animate-fadeIn ml-24 mr-24">
        <article class="rounded-[28px] border border-slate-200/70 bg-white p-6 shadow-sm">
          <div class="flex items-center gap-3">
            <div class="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
              <BaseIcon :path="mdiCardAccountDetailsOutline" size="22" />
            </div>
            <div>
              <h2 class="text-lg font-semibold text-slate-900">Profile Details</h2>
              <p class="text-sm text-slate-500">
                These values are used across orders, prescriptions, and account recovery.
              </p>
            </div>
          </div>

          <form class="mt-6 ml-6 mr-12 grid gap-4 md:grid-cols-2" @submit.prevent="submitProfileUpdate">
            <label class="block mr-12">
              <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                First name
              </span>
              <input
                v-model="profileForm.first_name"
                type="text"
                class="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
              />
            </label>

            <label class="block">
              <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                Last name
              </span>
              <input
                v-model="profileForm.last_name"
                type="text"
                class="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
              />
            </label>

            <label class="block mr-12">
              <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                Email
              </span>
              <input
                v-model="profileForm.email"
                type="email"
                class="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
              />
            </label>

            <label class="block">
              <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                Phone number
              </span>
              <input
                v-model="profileForm.phone_number"
                type="text"
                class="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
              />
            </label>

            <label class="block mr-12">
              <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                Username
              </span>
              <input
                :value="currentUser?.username || '-'"
                type="text"
                readonly
                class="w-full rounded-2xl border border-slate-200 bg-slate-100 px-4 py-3 text-sm text-slate-500 outline-none"
              />
            </label>

            <label class="block">
              <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                Account status
              </span>
              <input
                :value="currentUser?.status || '-'"
                type="text"
                readonly
                class="w-full rounded-2xl border border-slate-200 bg-slate-100 px-4 py-3 text-sm text-slate-500 outline-none"
              />
            </label>

            <div class="md:col-span-2 flex justify-end">
              <button
                type="submit"
                class="inline-flex items-center justify-center rounded-2xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-primary disabled:cursor-not-allowed disabled:opacity-70"
                :disabled="saveReq.pending.value || loadReq.pending.value"
              >
                {{ saveReq.pending.value ? "Saving..." : "Save profile" }}
              </button>
            </div>
          </form>
        </article>
      </div>

      <!-- Security Settings Section -->
      <div v-else-if="activeSection === 'security'" class="animate-fadeIn ml-48 mr-24">
        <article class="rounded-[28px] border border-slate-200/70 bg-white p-6 shadow-sm">
          <div class="flex items-center gap-3">
            <div class="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
              <BaseIcon :path="mdiLockReset" size="22" />
            </div>
            <div>
              <h2 class="text-lg font-semibold text-slate-900">Security Settings</h2>
              <p class="text-sm text-slate-500">
                Change your login password and manage security preferences.
              </p>
            </div>
          </div>

          <form class="mt-6 space-y-4" @submit.prevent="submitPasswordChange">
            <label class="block mr-12">
              <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                Current password
              </span>
              <input
                v-model="passwordForm.oldPassword"
                type="password"
                class="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
              />
            </label>

            <label class="block mr-12">
              <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                New password
              </span>
              <input
                v-model="passwordForm.newPassword"
                type="password"
                class="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
              />
            </label>

            <label class="block mr-12">
              <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                Confirm new password
              </span>
              <input
                v-model="passwordForm.confirmPassword"
                type="password"
                class="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
              />
            </label>

            <div class="flex justify-end gap-3 pt-2">
              <button
                type="button"
                @click="resetPasswordForm"
                class="inline-flex items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
              >
                Clear
              </button>
              <button
                type="submit"
                class="inline-flex items-center justify-center rounded-2xl bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-70"
                :disabled="passwordReq.pending.value"
              >
                {{ passwordReq.pending.value ? "Updating..." : "Change password" }}
              </button>
            </div>
          </form>
        </article>
      </div>
    </div>
  </div>
</template>

<style scoped>
@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.animate-fadeIn {
  animation: fadeIn 0.3s ease-out;
}
</style>