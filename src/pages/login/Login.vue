<template>
  <div class="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 font-sans">
    <div class="relative min-h-screen">
      <div class="grid lg:grid-cols-2 min-h-screen">
        
        <!-- Left side - Brand section with enhanced design -->
        <div class="hidden lg:flex flex-col justify-between p-12 xl:p-16 relative overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-sky-900">
          <!-- Animated background elements -->
          <div class="absolute inset-0 overflow-hidden">
            <div class="absolute -top-40 -right-40 w-80 h-80 bg-sky-500/20 rounded-full blur-3xl animate-pulse"></div>
            <div class="absolute -bottom-40 -left-40 w-80 h-80 bg-blue-500/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
            <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl"></div>
          </div>
          
          <div class="relative z-10">
            <!-- Enhanced Logo -->
            <div class="flex items-center gap-3 mb-20 group cursor-pointer">
              <div class="w-12 h-12 bg-gradient-to-br from-white/20 to-white/5 rounded-2xl flex items-center justify-center ring-1 ring-white/20 backdrop-blur-sm transition-all duration-300 group-hover:scale-105 group-hover:ring-white/40">
                     <div class="w-12 h-12 bg-gradient-to-br from-slate-800 to-sky-800 rounded-2xl flex items-center justify-center shadow-lg ring-1 ring-white/20">
  <img src="../../assets/logotest.jpeg" alt="logo" class="w-12 h-12 rounded-full object-cover">
</div>
              </div>
              <div>
            <p class="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Yanet Hospital</p>
            <p class="text-lg font-bold bg-gradient-to-r from-slate-800 to-slate-600 bg-clip-text text-white">Location Based Drug Store Information System</p>
          </div>
            </div>

            <!-- Enhanced Hero content -->
            <div class="max-w-lg">
              <div class="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-full px-4 py-2 mb-8 border border-white/20 hover:bg-white/15 transition-all duration-300">
                <span class="relative flex h-2 w-2">
                  <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span class="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span class="text-xs font-medium text-white/80">Healthcare Platform</span>
              </div>
              
              <h1 class="text-5xl xl:text-6xl font-bold text-white leading-tight mb-6">
                Smart Pharmacy
                <span class="bg-gradient-to-r from-sky-400 via-blue-400 to-sky-300 bg-clip-text text-transparent animate-gradient">& DrugStore Management System</span>
              </h1>
              
              <p class="text-lg text-white/70 leading-relaxed mb-12">
                Upload prescriptions, track inventory, and coordinate deliveries in one unified platform.
              </p>

              <!-- Enhanced Stats with animations -->
              <div class="grid grid-cols-3 gap-6">
                <div class="group border-l-2 border-sky-500 pl-4 hover:border-sky-400 transition-all duration-300 hover:translate-x-1">
                  <p class="text-2xl font-bold text-white">500+</p>
                  <p class="text-sm text-white/50 group-hover:text-white/70 transition-colors">Active Users</p>
                </div>
                <div class="group border-l-2 border-blue-500 pl-4 hover:border-blue-400 transition-all duration-300 hover:translate-x-1">
                  <p class="text-2xl font-bold text-white">10k+</p>
                  <p class="text-sm text-white/50 group-hover:text-white/70 transition-colors">Prescriptions</p>
                </div>
                <div class="group border-l-2 border-sky-500 pl-4 hover:border-sky-400 transition-all duration-300 hover:translate-x-1">
                  <p class="text-2xl font-bold text-white">24/7</p>
                  <p class="text-sm text-white/50 group-hover:text-white/70 transition-colors">Support</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Right side - Enhanced Login form -->
        <div class="flex items-center justify-center p-6 lg:p-12">
          <div class="w-full max-w-md">
            <!-- Enhanced Card with glass morphism effect -->
              <!-- Enhanced Mobile logo -->
              <div class="lg:hidden text-center mb-8">
                <div class="w-20 h-20 bg-gradient-to-br from-slate-800 to-sky-800 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-xl animate-float">
                  <svg class="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                </div>
                <h2 class="text-2xl font-bold bg-gradient-to-r from-slate-800 to-slate-600 bg-clip-text text-transparent">Welcome Back</h2>
                <p class="text-slate-500 text-sm mt-1">Sign in to your account</p>
              </div>

              <!-- Desktop header -->
              <div class="hidden lg:block mb-8">
                <h2 class="text-3xl font-bold bg-gradient-to-r from-slate-800 to-slate-600 bg-clip-text text-transparent">Welcome Back</h2>
                <p class="text-slate-500 text-sm mt-2">Sign in to access your dashboard</p>
              </div>

              <!-- Login Form Component -->
              <LoginForm />

              <!-- Enhanced Sign up link for mobile -->
              <div class="mt-6 text-center lg:hidden">
                <p class="text-sm text-slate-600">
                  Don't have an account?
                  <button @click="goToSignup" class="text-slate-900 font-semibold hover:text-slate-700 transition-all duration-300 ml-1 hover:underline underline-offset-4">
                    Sign Up
                  </button>
                </p>
              </div>

            <!-- Enhanced Features list with animations -->
            <div class="mt-8 grid grid-cols-2 gap-3">
              <div class="flex items-center gap-2 text-xs text-slate-500 group hover:text-slate-700 transition-all duration-300 cursor-default">
                <svg class="w-4 h-4 text-emerald-500 group-hover:scale-110 transition-transform duration-300" fill="currentColor" viewBox="0 0 20 20">
                  <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"/>
                </svg>
                <span>Prescription Management</span>
              </div>
              <div class="flex items-center gap-2 text-xs text-slate-500 group hover:text-slate-700 transition-all duration-300 cursor-default">
                <svg class="w-4 h-4 text-emerald-500 group-hover:scale-110 transition-transform duration-300" fill="currentColor" viewBox="0 0 20 20">
                  <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"/>
                </svg>
                <span>Real-time Inventory</span>
              </div>
              <div class="flex items-center gap-2 text-xs text-slate-500 group hover:text-slate-700 transition-all duration-300 cursor-default">
                <svg class="w-4 h-4 text-emerald-500 group-hover:scale-110 transition-transform duration-300" fill="currentColor" viewBox="0 0 20 20">
                  <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"/>
                </svg>
                <span>Delivery Tracking</span>
              </div>
              <div class="flex items-center gap-2 text-xs text-slate-500 group hover:text-slate-700 transition-all duration-300 cursor-default">
                <svg class="w-4 h-4 text-emerald-500 group-hover:scale-110 transition-transform duration-300" fill="currentColor" viewBox="0 0 20 20">
                  <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"/>
                </svg>
                <span>Secure Payments</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import LoginForm from "./components/LoginForm.vue";
import { useRouter } from "vue-router";

const router = useRouter();
const goToSignup = () => router.push("/signUp");
</script>

<style scoped>
@keyframes ping {
  75%, 100% {
    transform: scale(2);
    opacity: 0;
  }
}

@keyframes float {
  0%, 100% {
    transform: translateY(0px);
  }
  50% {
    transform: translateY(-10px);
  }
}

@keyframes gradient {
  0%, 100% {
    background-position: 0% 50%;
  }
  50% {
    background-position: 100% 50%;
  }
}

.animate-ping {
  animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;
}

.animate-float {
  animation: float 3s ease-in-out infinite;
}

.animate-gradient {
  background-size: 200% auto;
  animation: gradient 3s linear infinite;
}

.delay-1000 {
  animation-delay: 1s;
}

/* Custom scrollbar for the entire page */
::-webkit-scrollbar {
  width: 8px;
}

::-webkit-scrollbar-track {
  background: #f1f1f1;
}

::-webkit-scrollbar-thumb {
  background: #cbd5e1;
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: #94a3b8;
}
</style>