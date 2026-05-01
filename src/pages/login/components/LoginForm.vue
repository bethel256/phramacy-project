<template>
  <div class="h-full flex items-center justify-center px-4 sm:pr-20">
    <div class="bg-white px-6 sm:px-10 py-8 w-full max-w-sm rounded-xl shadow-2xl flex flex-col gap-6 relative z-10">
      <!-- Logo -->
      <div class="flex justify-center">
        <img src="@/assets/logotest.jpeg" alt="Logo" class="h-[60px] sm:h-[80px]" />
      </div>

      <!-- Form -->
      <NewFormLayout v-slot="{ submit }" id="login-form">
        <div class="flex flex-col gap-5">
          <Input
            label="Username"
            name="username"
            validation="required"
            :attributes="{ placeholder: 'Username' }"
          />
          <InputPassword
            label="Password"
            name="password"
            validation="required"
            :attributes="{ placeholder: 'Password' }"
          />

          <div class="flex flex-col sm:flex-row justify-between text-sm text-gray-500 gap-2 sm:gap-0">
            <label class="flex gap-2 items-center cursor-pointer">
              <i v-html="icons.checkBox" />
              Keep me logged in
            </label>
            <span
              class="text-primary font-medium cursor-pointer hover:underline transition-all"
              @click="openForgotPasswordModal"
            >
              Forgot Password?
            </span>
          </div>

          <FormSubmitButton
            class="w-full"
            @click.prevent="submit(handleLogin)"
            btn-text="Login"
            :pending="loginReq.pending.value"
          />
        </div>
      </NewFormLayout>

      <!-- Signup Link -->
      <div class="text-center text-sm text-gray-600">
        Don't have an account?
        <span @click="goToSignup" class="text-primary font-medium cursor-pointer hover:underline transition-all">
          Sign up
        </span>
      </div>
    </div>

    <!-- Account Verification Modal -->
    <div
      v-if="showVerificationModal"
      class="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn"
      @click.self="closeVerificationModal"
    >
      <div class="bg-white rounded-3xl w-full max-w-md shadow-2xl p-8 relative transform transition-all duration-300 animate-slideUp">
        <!-- Close Button -->
        <button
          @click="closeVerificationModal"
          class="absolute top-5 right-5 text-gray-400 hover:text-gray-600 transition-colors duration-200"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <div class="text-center mb-6">
          <div class="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
            <svg class="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <h3 class="text-2xl font-bold text-gray-800 mb-2">Verify Your Account</h3>
          <p class="text-gray-500 text-sm">Enter the 6-digit code sent to your phone</p>
        </div>

        <!-- Phone Input -->
        <div class="mb-5">
          <label class="block text-sm font-semibold text-gray-700 mb-2">Phone Number</label>
          <div class="flex gap-3">
            <input
              type="tel"
              v-model="phoneNumber"
              placeholder="Enter phone number"
              class="flex-1 px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200"
            />
            <button
              @click="sendVerification"
              :disabled="!phoneNumber.trim() || verifyReq.pending.value"
              class="px-5 py-3 rounded-xl font-semibold text-sm transition-all duration-200 transform hover:scale-105
                     bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-md hover:shadow-lg
                     disabled:from-gray-400 disabled:to-gray-400 disabled:transform-none disabled:cursor-not-allowed"
            >
              <span v-if="verifyReq.pending.value">
                <svg class="inline w-4 h-4 animate-spin mr-2" fill="none" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Sending...
              </span>
              <span v-else>Send Code</span>
            </button>
          </div>
        </div>

        <!-- OTP Input -->
        <div class="mb-6">
          <label class="block text-sm font-semibold text-gray-700 mb-3 text-center">Verification Code</label>
          <div class="flex justify-center gap-3">
            <input
              v-for="(digit, index) in 6"
              :key="index"
              type="text"
              maxlength="1"
              v-model="otpInputs[index]"
              @input="focusNext(index)"
              ref="otpInputs"
              class="w-12 h-14 text-center text-xl font-bold border-2 border-gray-200 rounded-xl
                     focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none
                     transition-all duration-200"
              :class="{ 'border-indigo-500 ring-2 ring-indigo-200': otpInputs[index] }"
            />
          </div>
          <p class="text-center text-xs text-gray-400 mt-3">
            Didn't receive code? 
            <button @click="resendCode" class="text-indigo-600 font-medium hover:underline">Resend</button>
          </p>
        </div>

        <div class="flex gap-3">
          <button
            @click="closeVerificationModal"
            class="flex-1 bg-gray-100 text-gray-700 px-6 py-3 text-sm font-semibold hover:bg-gray-200 rounded-xl transition-all duration-200"
          >
            Cancel
          </button>
          <button
            @click="submitVerification"
            :disabled="otpInputs.join('').length < 6 || verifyReq.pending.value"
            class="flex-1 bg-gradient-to-r from-indigo-600 to-blue-600 text-white px-6 py-3 text-sm font-semibold rounded-xl 
                   transition-all duration-200 transform hover:scale-105 shadow-md hover:shadow-lg
                   disabled:from-gray-400 disabled:to-gray-400 disabled:transform-none disabled:cursor-not-allowed"
          >
            <span v-if="verifyReq.pending.value">
              <svg class="inline w-4 h-4 animate-spin mr-2" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Verifying...
            </span>
            <span v-else>Verify Account</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Forgot Password Modal -->
    <div
      v-if="showForgotPasswordModal"
      class="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn"
      @click.self="closeForgotPasswordModal"
    >
      <div class="bg-white rounded-3xl w-full max-w-md shadow-2xl p-8 relative transform transition-all duration-300 animate-slideUp">
        <!-- Close Button -->
        <button
          @click="closeForgotPasswordModal"
          class="absolute top-5 right-5 text-gray-400 hover:text-gray-600 transition-colors duration-200"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <!-- Step 1: Email -->
        <div v-if="forgotStep === 1" class="text-center">
          <div class="w-16 h-16 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
            <svg class="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>
          <h3 class="text-2xl font-bold text-gray-800 mb-2">Reset Password</h3>
          <p class="text-gray-500 text-sm mb-6">Enter your email to receive a password reset OTP</p>
          
          <div class="space-y-4">
            <input
              type="email"
              v-model="forgotEmail"
              placeholder="Email address"
              class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
            />
            <button
              @click="sendForgotPassword"
              :disabled="!forgotEmail.trim() || forgotReq.pending.value"
              class="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white py-3 rounded-xl font-semibold
                     transition-all duration-200 transform hover:scale-105 shadow-md hover:shadow-lg
                     disabled:from-gray-400 disabled:to-gray-400 disabled:transform-none disabled:cursor-not-allowed"
            >
              <span v-if="forgotReq.pending.value">
                <svg class="inline w-4 h-4 animate-spin mr-2" fill="none" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Sending OTP...
              </span>
              <span v-else>Send Reset OTP</span>
            </button>
          </div>
        </div>

        <!-- Step 2: OTP -->
        <div v-if="forgotStep === 2" class="text-center">
          <div class="w-16 h-16 bg-gradient-to-br from-green-500 to-teal-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
            <svg class="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
          </div>
          <h3 class="text-2xl font-bold text-gray-800 mb-2">Verify OTP</h3>
          <p class="text-gray-500 text-sm mb-6">We've sent a 6-digit code to {{ forgotEmail }}</p>
          
          <div class="space-y-4">
            <input
              v-model="forgotOtp"
              type="text"
              inputmode="numeric"
              maxlength="6"
              placeholder="Enter 6-digit OTP"
              class="w-full px-4 py-3 border border-gray-200 rounded-xl text-center text-lg tracking-[0.3em] font-mono
                     focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200"
            />
            <button
              @click="verifyForgotOtp"
              :disabled="forgotOtp.trim().length !== 6 || forgotReq.pending.value"
              class="w-full bg-gradient-to-r from-green-600 to-teal-600 text-white py-3 rounded-xl font-semibold
                     transition-all duration-200 transform hover:scale-105 shadow-md hover:shadow-lg
                     disabled:from-gray-400 disabled:to-gray-400 disabled:transform-none disabled:cursor-not-allowed"
            >
              <span v-if="forgotReq.pending.value">
                <svg class="inline w-4 h-4 animate-spin mr-2" fill="none" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Verifying...
              </span>
              <span v-else>Verify OTP</span>
            </button>
            <p class="text-center text-xs text-gray-400">
              Didn't receive code? 
              <button @click="resendForgotOtp" class="text-green-600 font-medium hover:underline">Resend</button>
            </p>
          </div>
        </div>

        <!-- Step 3: Reset Password -->
        <div v-if="forgotStep === 3" class="text-center">
          <div class="w-16 h-16 bg-gradient-to-br from-orange-500 to-red-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
            <svg class="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
            </svg>
          </div>
          <h3 class="text-2xl font-bold text-gray-800 mb-2">Create New Password</h3>
          <p class="text-gray-500 text-sm mb-6">Enter your new password below</p>
          
          <div class="space-y-4">
            <input
              v-model="newPassword"
              type="password"
              placeholder="New password"
              class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-200"
            />
            <input
              v-model="confirmPassword"
              type="password"
              placeholder="Confirm new password"
              class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-200"
            />
            <div v-if="newPassword && confirmPassword && newPassword !== confirmPassword" class="text-red-500 text-xs text-left">
              Passwords do not match
            </div>
            <button
              @click="submitResetPassword"
              :disabled="!newPassword.trim() || !confirmPassword.trim() || newPassword !== confirmPassword || forgotReq.pending.value"
              class="w-full bg-gradient-to-r from-orange-600 to-red-600 text-white py-3 rounded-xl font-semibold
                     transition-all duration-200 transform hover:scale-105 shadow-md hover:shadow-lg
                     disabled:from-gray-400 disabled:to-gray-400 disabled:transform-none disabled:cursor-not-allowed"
            >
              <span v-if="forgotReq.pending.value">
                <svg class="inline w-4 h-4 animate-spin mr-2" fill="none" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Resetting...
              </span>
              <span v-else>Reset Password</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>



<script setup>
import FormSubmitButton from "@/components/FormSubmitButton.vue";
import Input from "@/components/new_form_elements/Input.vue";
import InputPassword from "@/components/new_form_elements/InputPassword.vue";
import NewFormLayout from "@/components/NewFormLayout.vue";
import icons from "@/utils/icons";
import { useApiRequest } from "@/composables/useApiRequest";
import { useAuth } from "@/stores/auth";
import { useRoute, useRouter } from "vue-router";
import { toasted } from "@/utils/utils";
import { getDefaultLandingPath } from "@/utils/authNavigation";
import { login } from "../api/LoginApi";
import {
  sendVerificationCode,
  verifyUser,
  forgotPassword,
  enterVerificationCode,
  resetPassword,
} from "@/features/users/Api/UserApi";
import { ref } from "vue";

const router = useRouter();
const route = useRoute();
const auth = useAuth();
let detiail = localStorage.getItem("userDetail");

const loginReq = useApiRequest();
const verifyReq = useApiRequest();

const showVerificationModal = ref(false);
const phoneNumber = ref("");
const verificationCode = ref("");
const pendingLoginData = ref(null);

function reRoute() {
  if (route.query.redirect && route.query?.from == "other")
    location.href = route.query.redirect;
  else if (route.query.redirect) router.replace(route.query.redirect);
  else router.replace(getDefaultLandingPath(auth.auth?.user));
}

if (detiail) {
  try {
    detiail = JSON.parse(detiail);
    const storedUser = detiail?.user || detiail;
    const storedAccessToken = detiail?.access || detiail?.accessToken || detiail?.token;
    const storedRefreshToken = detiail?.refresh || detiail?.refreshToken;

    if (storedUser && storedAccessToken) {
      auth.setAuth({
        user: storedUser,
        accessToken: storedAccessToken,
        refreshToken: storedRefreshToken,
      });
      reRoute();
    }
  } catch (e) {
    console.error("Invalid userDetail in localStorage:", e);
  }
}

function handleLogin({ values }) {
  if (loginReq.pending.value) return;
  loginReq.send(() => login(values), (res) => {
    if (res.success) {
      const data = res?.data || {};
      const accessToken = data?.accessToken || data?.token;
      const refreshToken = data?.refreshToken;
      const user = data?.user || data;

      if (!accessToken || !user) {
        toasted(false, "Login failed", "Invalid login response from server");
        return;
      }

      const authPayload = { user, accessToken, refreshToken };
      auth.setAuth(authPayload);
      localStorage.setItem(
        "userDetail",
        JSON.stringify({
          user,
          access: accessToken,
          refresh: refreshToken,
        })
      );
      reRoute();
    } else {
      const errorMsg = res?.error?.toLowerCase?.() || "";
      if (res.status === 404 && errorMsg.includes("not  active")) {
        pendingLoginData.value = values;
        showVerificationModal.value = true;
        toasted(false, "", "Account verification required");
        return;
      }
      toasted(false, "Login failed", res.error || res.message || "Something went wrong");
    }
  });
}

function sendVerification() {
  verifyReq.send(() => sendVerificationCode(phoneNumber.value), (res) => {
    let parsed = null;
    if (typeof res.data === "string" && res.data.startsWith("Success:")) {
      try {
        parsed = JSON.parse(res.data.replace("Success: ", ""));
      } catch (e) {
        console.error("Failed to parse verification response:", e);
      }
    }
    if (parsed && parsed.acknowledge === "success") {
      toasted(true, "Verification code sent successfully");
    } else {
      const errorMsg =
        parsed?.response?.errors?.[0] || parsed?.acknowledge || res.error || "Verification failed";
      toasted(false, "Send Code Failed", errorMsg);
    }
  });
}

function submitVerification() {
  if (!verificationCode.value.trim() || !phoneNumber.value.trim()) {
    toasted(false, "", "Please enter both phone number and verification code");
    return;
  }
  verifyReq.send(() => verifyUser(phoneNumber.value, verificationCode.value), (res) => {
    if (res.success) {
      toasted(true, "Account verified successfully");
      closeVerificationModal();
      if (pendingLoginData.value) handleLogin({ values: pendingLoginData.value });
    } else {
      toasted(false, "", res.error || "Verification failed");
    }
  });
}

function closeVerificationModal() {
  showVerificationModal.value = false;
  phoneNumber.value = "";
  verificationCode.value = "";
  pendingLoginData.value = null;
}

const showForgotPasswordModal = ref(false);
const forgotStep = ref(1);
const forgotEmail = ref("");
const forgotOtp = ref("");
const forgotResetToken = ref("");
const newPassword = ref("");
const confirmPassword = ref("");
const forgotReq = useApiRequest();

function openForgotPasswordModal() {
  showForgotPasswordModal.value = true;
  forgotStep.value = 1;
}

function closeForgotPasswordModal() {
  showForgotPasswordModal.value = false;
  forgotEmail.value = "";
  forgotOtp.value = "";
  forgotResetToken.value = "";
  newPassword.value = "";
  confirmPassword.value = "";
  forgotStep.value = 1;
}

function sendForgotPassword() {
  forgotReq.send(() => forgotPassword(forgotEmail.value.trim()), (res) => {
    if (res.success) {
      toasted(true, "OTP sent successfully");
      forgotStep.value = 2;
    } else {
      toasted(false, "", res.error || "Failed to send OTP");
    }
  });
}

function verifyForgotOtp() {
  forgotReq.send(() => enterVerificationCode(forgotEmail.value.trim(), forgotOtp.value.trim()), (res) => {
    if (res.success) {
      toasted(true, "OTP verified");
      forgotResetToken.value = res.data?.resetToken || "";
      forgotStep.value = 3;
    } else {
      toasted(false, "", res.error || "Invalid OTP");
    }
  });
}

function submitResetPassword() {
  if (newPassword.value !== confirmPassword.value) {
    toasted(false, "", "Passwords do not match");
    return;
  }
  if (!forgotResetToken.value) {
    toasted(false, "", "Verify the OTP before resetting your password");
    return;
  }
  const data = {
    resetToken: forgotResetToken.value,
    newPassword: newPassword.value,
    confirmPassword: confirmPassword.value,
  };
  forgotReq.send(() => resetPassword(data), (res) => {
    if (res.success) {
      toasted(true, "Password reset successfully");
      closeForgotPasswordModal();
    } else {
      toasted(false, "", res.error || "Reset failed");
    }
  });
}

function goToSignup() {
  router.push("/signUp");
}

const otpInputs = ref(["", "", "", ""]);

function focusNext(index) {
  if (otpInputs.value[index].length === 1 && index < 3) {
    const next = document.querySelectorAll('input[type="text"]')[index + 1];
    next?.focus();
  }
  verificationCode.value = otpInputs.value.join("");
}
</script>
<style scoped>
@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.animate-fadeIn {
  animation: fadeIn 0.3s ease-out;
}

.animate-slideUp {
  animation: slideUp 0.4s ease-out;
}
</style>