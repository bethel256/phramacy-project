<template>
  <div class="landing-page">
    <!-- Modern Navigation Bar - Matching login page style -->
    <nav class="fixed top-0 left-0 w-full z-50 backdrop-blur-xl bg-white/90 shadow-lg border-b border-gray-100">
      <div class="container mx-auto px-6 py-4 flex justify-between items-center">
        <div class="flex items-center space-x-2">
         <div class="w-12 h-12 bg-gradient-to-br from-slate-800 to-sky-800 rounded-2xl flex items-center justify-center shadow-lg ring-1 ring-white/20">
  <img src="../assets/logotest.jpeg" alt="logo" class="w-12 h-12 rounded-full object-cover">
</div>
          <div>
            <p class="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Yanet Hospital</p>
            <p class="text-lg font-bold bg-gradient-to-r from-slate-800 to-slate-600 bg-clip-text text-transparent">Location Based Drug Store Information System</p>
          </div>
        </div>
       
        <div class="flex space-x-3 mr-24">
          <button @click="goLogin" class="px-5 py-2 text-slate-700 font-medium hover:text-sky-600 transition">Login</button>
          <button @click="goRegister" class="px-6 py-2 bg-gradient-to-r from-slate-800 to-sky-800 text-white rounded-full font-medium shadow-md hover:shadow-xl transition-all duration-300 transform hover:-translate-y-0.5">Sign Up</button>
        </div>
      </div>
    </nav>

    <!-- Hero Section with Search - Matching login page gradient -->
    <section class="relative pt-32 pb-20 px-6 bg-gradient-to-br from-slate-50 via-white to-slate-100 overflow-hidden">
      <div class="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg%20width%3D%2260%22%20height%3D%2260%22%20viewBox%3D%220%200%2060%2060%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cg%20fill%3D%22none%22%20fill-rule%3D%22evenodd%22%3E%3Cg%20fill%3D%22%23000000%22%20fill-opacity%3D%220.03%22%3E%3Cpath%20d%3D%22M36%2034v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6%2034v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6%204V0H4v4H0v2h4v4h2V6h4V4H6z%22%2F%3E%3C%2Fg%3E%3C%2Fg%3E%3C%2Fsvg%3E')] opacity-50"></div>
      
      <div class="container mx-auto relative z-10">
        <!-- Enhanced Search Bar -->
      

        <div class="grid md:grid-cols-2 gap-12 items-center">
          <!-- Left Content -->
          <div>
            <div class="inline-flex items-center gap-2 bg-white/80 backdrop-blur-sm rounded-full px-4 py-2 mb-6 border border-white/50">
              <span class="relative flex h-2 w-2">
                <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span class="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span class="text-xs font-medium text-slate-700">Healthcare Platform</span>
            </div>
            <h1 class="text-5xl md:text-6xl font-extrabold leading-tight mb-6">
              Location Based 
              <span class="bg-gradient-to-r from-slate-800 via-sky-700 to-slate-800 bg-clip-text text-transparent">Drug Store Information System</span>
            </h1>
            <p class="text-slate-600 text-lg mb-8">
              Upload prescriptions, track inventory, and coordinate deliveries in one unified platform.
            </p>
            
            <div class="flex gap-4 mb-8">
              <button @click="goRegister" class="group px-8 py-3 bg-gradient-to-r from-slate-800 to-sky-800 text-white rounded-full font-semibold shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 flex items-center gap-2">
                Get Started
                <span class="group-hover:translate-x-1 transition">→</span>
              </button>
              <button @click="scrollToAbout" class="px-8 py-3 bg-white text-slate-700 rounded-full font-semibold shadow-md hover:shadow-lg transition-all duration-300 border border-slate-200">
                Learn More
              </button>
            </div>

            <!-- Stats -->
            <div class="grid grid-cols-3 gap-6">
              <div class="group border-l-2 border-sky-500 pl-4">
                <p class="text-2xl font-bold text-slate-800">500+</p>
                <p class="text-sm text-slate-500">Active Users</p>
              </div>
              <div class="group border-l-2 border-slate-500 pl-4">
                <p class="text-2xl font-bold text-slate-800">10k+</p>
                <p class="text-sm text-slate-500">Prescriptions</p>
              </div>
              <div class="group border-l-2 border-sky-500 pl-4">
                <p class="text-2xl font-bold text-slate-800">24/7</p>
                <p class="text-sm text-slate-500">Support</p>
              </div>
            </div>
          </div>

          <!-- Right Image -->
          <div class="relative">
            <div class="absolute inset-0 bg-gradient-to-br from-sky-400 to-slate-400 rounded-full filter blur-3xl opacity-20 animate-pulse"></div>
            <div class="relative rounded-3xl shadow-2xl overflow-hidden ring-1 ring-white/20">
             <img
  src="https://img.freepik.com/free-photo/young-doctor-holding-medicine_23-2148827773.jpg"
  class="w-full h-full object-cover"
  alt="Doctor holding medicine"
/>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Categories Section -->
    <!-- <section class="py-16 px-6 bg-white">
      <div class="container mx-auto">
        <div class="flex justify-between items-center mb-10">
          <div>
            <h2 class="text-3xl font-bold text-slate-800 mb-2">Shop by Category</h2>
            <p class="text-slate-500">Find what you need from our wide range of categories</p>
          </div>
          <span class="text-sky-600 cursor-pointer font-semibold hover:underline">View All →</span>
        </div>

        <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <div class="group bg-gradient-to-br from-slate-50 to-white p-6 rounded-2xl text-center shadow-sm hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 cursor-pointer border border-slate-100">
            <div class="text-4xl mb-3 group-hover:scale-110 transition">💊</div>
            <p class="font-semibold text-slate-700">Medicines</p>
          </div>
          <div class="group bg-gradient-to-br from-slate-50 to-white p-6 rounded-2xl text-center shadow-sm hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 cursor-pointer border border-slate-100">
            <div class="text-4xl mb-3 group-hover:scale-110 transition">🩺</div>
            <p class="font-semibold text-slate-700">Devices</p>
          </div>
          <div class="group bg-gradient-to-br from-slate-50 to-white p-6 rounded-2xl text-center shadow-sm hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 cursor-pointer border border-slate-100">
            <div class="text-4xl mb-3 group-hover:scale-110 transition">👶</div>
            <p class="font-semibold text-slate-700">Baby Care</p>
          </div>
          <div class="group bg-gradient-to-br from-slate-50 to-white p-6 rounded-2xl text-center shadow-sm hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 cursor-pointer border border-slate-100">
            <div class="text-4xl mb-3 group-hover:scale-110 transition">🧴</div>
            <p class="font-semibold text-slate-700">Skin Care</p>
          </div>
          <div class="group bg-gradient-to-br from-slate-50 to-white p-6 rounded-2xl text-center shadow-sm hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 cursor-pointer border border-slate-100">
            <div class="text-4xl mb-3 group-hover:scale-110 transition">💇</div>
            <p class="font-semibold text-slate-700">Hair Care</p>
          </div>
          <div class="group bg-gradient-to-br from-slate-50 to-white p-6 rounded-2xl text-center shadow-sm hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 cursor-pointer border border-slate-100">
            <div class="text-4xl mb-3 group-hover:scale-110 transition">🍃</div>
            <p class="font-semibold text-slate-700">Supplements</p>
          </div>
        </div>
      </div>
    </section> -->

    <!-- Today's Best Deals -->
    <!-- <section class="py-16 px-6 bg-gradient-to-br from-slate-50 to-white">
      <div class="container mx-auto">
        <div class="flex justify-between items-center mb-10">
          <div>
            <h2 class="text-3xl font-bold text-slate-800 mb-2">Today's Best Deals</h2>
            <p class="text-slate-500">Limited time offers on popular medicines</p>
          </div>
          <span class="text-sky-600 cursor-pointer font-semibold hover:underline">View All →</span>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div class="group bg-white rounded-2xl shadow-md hover:shadow-2xl transition-all duration-300 overflow-hidden border border-slate-100">
            <div class="h-48 bg-gradient-to-br from-slate-100 to-sky-100 flex items-center justify-center">
              <div class="text-6xl">💊</div>
            </div>
            <div class="p-5">
              <h3 class="font-bold text-slate-800 mb-1">Paracetamol 500mg</h3>
              <p class="text-sm text-slate-500 mb-3">Pain & Fever Relief</p>
              <div class="flex items-center justify-between">
                <div>
                  <span class="text-2xl font-bold text-sky-600">50 ETB</span>
                  <span class="text-sm text-slate-400 line-through ml-2">70 ETB</span>
                </div>
                <button class="bg-gradient-to-r from-slate-800 to-sky-800 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:shadow-md transition">Add</button>
              </div>
            </div>
          </div>

          <div class="group bg-white rounded-2xl shadow-md hover:shadow-2xl transition-all duration-300 overflow-hidden border border-slate-100">
            <div class="h-48 bg-gradient-to-br from-emerald-100 to-slate-100 flex items-center justify-center">
              <div class="text-6xl">🍊</div>
            </div>
            <div class="p-5">
              <h3 class="font-bold text-slate-800 mb-1">Vitamin C 1000mg</h3>
              <p class="text-sm text-slate-500 mb-3">Immunity Booster</p>
              <div class="flex items-center justify-between">
                <div>
                  <span class="text-2xl font-bold text-sky-600">120 ETB</span>
                  <span class="text-sm text-slate-400 line-through ml-2">150 ETB</span>
                </div>
                <button class="bg-gradient-to-r from-slate-800 to-sky-800 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:shadow-md transition">Add</button>
              </div>
            </div>
          </div>

          <div class="group bg-white rounded-2xl shadow-md hover:shadow-2xl transition-all duration-300 overflow-hidden border border-slate-100">
            <div class="h-48 bg-gradient-to-br from-purple-100 to-slate-100 flex items-center justify-center">
              <div class="text-6xl">💪</div>
            </div>
            <div class="p-5">
              <h3 class="font-bold text-slate-800 mb-1">Protein Supplement</h3>
              <p class="text-sm text-slate-500 mb-3">Muscle Growth</p>
              <div class="flex items-center justify-between">
                <div>
                  <span class="text-2xl font-bold text-sky-600">350 ETB</span>
                  <span class="text-sm text-slate-400 line-through ml-2">450 ETB</span>
                </div>
                <button class="bg-gradient-to-r from-slate-800 to-sky-800 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:shadow-md transition">Add</button>
              </div>
            </div>
          </div>

          <div class="group bg-white rounded-2xl shadow-md hover:shadow-2xl transition-all duration-300 overflow-hidden border border-slate-100">
            <div class="h-48 bg-gradient-to-br from-yellow-100 to-slate-100 flex items-center justify-center">
              <div class="text-6xl">🩹</div>
            </div>
            <div class="p-5">
              <h3 class="font-bold text-slate-800 mb-1">First Aid Kit</h3>
              <p class="text-sm text-slate-500 mb-3">Emergency Care</p>
              <div class="flex items-center justify-between">
                <div>
                  <span class="text-2xl font-bold text-sky-600">250 ETB</span>
                  <span class="text-sm text-slate-400 line-through ml-2">300 ETB</span>
                </div>
                <button class="bg-gradient-to-r from-slate-800 to-sky-800 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:shadow-md transition">Add</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section> -->

    <!-- Features Section -->
    <section class="py-20 px-6 bg-white">
      <div class="container mx-auto">
        <div class="text-center mb-14">
          <h2 class="text-4xl font-bold text-slate-800 mb-4">Why Choose Us?</h2>
          <p class="text-slate-500 max-w-2xl mx-auto">We provide the best healthcare services with modern technology</p>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div class="group text-center p-6 rounded-2xl hover:bg-gradient-to-br hover:from-slate-50 hover:to-sky-50 transition-all duration-300">
            <div class="w-20 h-20 bg-gradient-to-br from-slate-800 to-sky-800 rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-lg group-hover:scale-110 transition">
              <span class="text-3xl">🔍</span>
            </div>
            <h3 class="text-xl font-bold mb-2 text-slate-800">Search Medicines</h3>
            <p class="text-slate-500">Find any medicine instantly with real-time stock availability</p>
          </div>
          <div class="group text-center p-6 rounded-2xl hover:bg-gradient-to-br hover:from-slate-50 hover:to-sky-50 transition-all duration-300">
            <div class="w-20 h-20 bg-gradient-to-br from-slate-800 to-sky-800 rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-lg group-hover:scale-110 transition">
              <span class="text-3xl">📄</span>
            </div>
            <h3 class="text-xl font-bold mb-2 text-slate-800">Upload Prescription</h3>
            <p class="text-slate-500">Upload your prescription and we'll verify it automatically</p>
          </div>
          <div class="group text-center p-6 rounded-2xl hover:bg-gradient-to-br hover:from-slate-50 hover:to-sky-50 transition-all duration-300">
            <div class="w-20 h-20 bg-gradient-to-br from-slate-800 to-sky-800 rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-lg group-hover:scale-110 transition">
              <span class="text-3xl">🛒</span>
            </div>
            <h3 class="text-xl font-bold mb-2 text-slate-800">Order Online</h3>
            <p class="text-slate-500">Place orders securely with pickup or delivery options</p>
          </div>
          <div class="group text-center p-6 rounded-2xl hover:bg-gradient-to-br hover:from-slate-50 hover:to-sky-50 transition-all duration-300">
            <div class="w-20 h-20 bg-gradient-to-br from-slate-800 to-sky-800 rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-lg group-hover:scale-110 transition">
              <span class="text-3xl">🚚</span>
            </div>
            <h3 class="text-xl font-bold mb-2 text-slate-800">Fast Delivery</h3>
            <p class="text-slate-500">Real-time tracking from pharmacy to your doorstep</p>
          </div>
        </div>
      </div>
    </section>

    <!-- How It Works -->
    <section class="py-20 px-6 bg-gradient-to-br from-slate-50 to-white">
      <div class="container mx-auto">
        <div class="text-center mb-14">
          <h2 class="text-4xl font-bold text-slate-800 mb-4">How It Works</h2>
          <p class="text-slate-500">Get your medicines in four simple steps</p>
        </div>
        <div class="flex flex-col md:flex-row justify-center items-center gap-8">
          <div class="flex flex-col items-center text-center">
            <div class="w-24 h-24 bg-gradient-to-br from-slate-800 to-sky-800 rounded-full flex items-center justify-center text-white text-3xl font-bold shadow-lg mb-4">1</div>
            <h3 class="font-bold text-xl mb-2 text-slate-800">Search</h3>
            <p class="text-slate-500">Find your required medicines</p>
          </div>
          <div class="hidden md:block text-3xl text-sky-300">→</div>
          <div class="flex flex-col items-center text-center">
            <div class="w-24 h-24 bg-gradient-to-br from-slate-800 to-sky-800 rounded-full flex items-center justify-center text-white text-3xl font-bold shadow-lg mb-4">2</div>
            <h3 class="font-bold text-xl mb-2 text-slate-800">Upload Prescription</h3>
            <p class="text-slate-500">Securely upload your prescription</p>
          </div>
          <div class="hidden md:block text-3xl text-sky-300">→</div>
          <div class="flex flex-col items-center text-center">
            <div class="w-24 h-24 bg-gradient-to-br from-slate-800 to-sky-800 rounded-full flex items-center justify-center text-white text-3xl font-bold shadow-lg mb-4">3</div>
            <h3 class="font-bold text-xl mb-2 text-slate-800">Approval</h3>
            <p class="text-slate-500">Pharmacist verifies your order</p>
          </div>
          <div class="hidden md:block text-3xl text-sky-300">→</div>
          <div class="flex flex-col items-center text-center">
            <div class="w-24 h-24 bg-gradient-to-br from-slate-800 to-sky-800 rounded-full flex items-center justify-center text-white text-3xl font-bold shadow-lg mb-4">4</div>
            <h3 class="font-bold text-xl mb-2 text-slate-800">Delivery</h3>
            <p class="text-slate-500">Fast delivery to your location</p>
          </div>
        </div>
      </div>
    </section>

    <!-- About Section -->
    <section class="py-20 px-6 bg-white">
      <div class="container mx-auto">
        <div class="flex flex-col lg:flex-row items-center gap-12">
          <div class="lg:w-1/2">
            <div class="inline-flex items-center gap-2 bg-slate-100 rounded-full px-4 py-2 mb-4">
              <span class="relative flex h-2 w-2">
                <span class="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span class="text-xs font-medium text-slate-700">Our Legacy</span>
            </div>
          <h2 class="text-4xl font-bold text-slate-800 mb-4">
  Location-Based Drug Store Information System for Yanet Hospital
</h2>

<p class="text-slate-600 mb-6 leading-relaxed">
  The Location-Based Drug Store Information System for Yanet Hospital is designed to improve access to essential medicines by helping patients easily locate nearby drug stores and check medicine availability in real time. By integrating digital mapping and pharmacy data, the system reduces delays, enhances service efficiency, and ensures patients receive accurate and timely pharmaceutical information. This platform supports better healthcare delivery by connecting patients, pharmacies, and healthcare providers through a modern, user-friendly interface.
</p>
  <div class="grid grid-cols-2 gap-6">
              <div class="bg-gradient-to-br from-slate-50 to-white p-5 rounded-xl shadow-sm border border-slate-100">
                <div class="text-3xl font-bold text-sky-600">5000+</div>
                <div class="text-slate-500 text-sm">Happy Patients</div>
              </div>
              <div class="bg-gradient-to-br from-slate-50 to-white p-5 rounded-xl shadow-sm border border-slate-100">
                <div class="text-3xl font-bold text-sky-600">100%</div>
                <div class="text-slate-500 text-sm">Prescription Accuracy</div>
              </div>
              <div class="bg-gradient-to-br from-slate-50 to-white p-5 rounded-xl shadow-sm border border-slate-100">
                <div class="text-3xl font-bold text-sky-600">24/7</div>
                <div class="text-slate-500 text-sm">Customer Support</div>
              </div>
              <div class="bg-gradient-to-br from-slate-50 to-white p-5 rounded-xl shadow-sm border border-slate-100">
                <div class="text-3xl font-bold text-sky-600">30min</div>
                <div class="text-slate-500 text-sm">Average Delivery</div>
              </div>
            </div>
          </div>
          <div class="lg:w-1/2 relative">
            <div class="absolute -top-5 -left-5 w-72 h-72 bg-sky-200 rounded-full filter blur-3xl opacity-30"></div>
            <div class="bg-gradient-to-br from-slate-800 to-sky-800 rounded-3xl p-1 shadow-2xl">
              <div class="bg-white/10 backdrop-blur-sm rounded-2xl p-8 text-center">
                <div class="text-7xl mb-4">🏥</div>
                <p class="text-white text-lg font-medium">"Committed to your health and well-being with modern technology and compassionate care."</p>
                <div class="mt-6 text-white/80 text-sm">— Yanet Hospital Administration</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- CTA Section -->
    <section class="py-20 px-6 relative overflow-hidden">
      <div class="absolute inset-0 bg-gradient-to-r from-slate-800 via-sky-800 to-slate-800"></div>
      <div class="absolute inset-0 opacity-20" style="background-image: url('data:image/svg+xml,%3Csvg width=%2260%22 height=%2260%22 viewBox=%220 0 60 60%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cg fill=%22none%22 fill-rule=%22evenodd%22%3E%3Cg fill=%22%23ffffff%22 fill-opacity=%220.05%22%3E%3Cpath d=%22M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z%22/%3E%3C/g%3E%3C/g%3E%3C/svg%3E');"></div>
      <div class="container mx-auto text-center relative z-10">
        <h2 class="text-3xl md:text-4xl font-bold text-white mb-4">Start Ordering Medicines Today</h2>
        <p class="text-white/90 text-lg mb-8 max-w-2xl mx-auto">Join thousands of patients who trust Yanet Pharmacy for their medication needs.</p>
        <button @click="goRegister" class="px-8 py-3 bg-white text-slate-800 rounded-full font-semibold shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 hover:scale-105">
          Create Free Account
        </button>
      </div>
    </section>

    <!-- Footer -->
    <footer class="bg-slate-900 text-white py-12 px-6">
      <div class="container mx-auto">
        <div class="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          <div>
            <div class="flex items-center space-x-3 mb-4">
              <div class="w-12 h-12 bg-gradient-to-br from-slate-700 to-sky-700 rounded-2xl flex items-center justify-center">
                <svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path>
                </svg>
              </div>
              <div>
                <p class="text-[10px] font-bold uppercase tracking-[0.2em] text-white/50">Yanet Hospital</p>
                <p class="text-lg font-bold text-white">Pharmacy Coordination</p>
              </div>
            </div>
            <p class="text-slate-400 text-sm">Providing quality healthcare services with modern technology and compassionate care.</p>
          </div>
          <div>
            <h4 class="font-semibold mb-4 text-white">Quick Links</h4>
            <ul class="space-y-2 text-slate-400 text-sm">
              <li><a href="#" class="hover:text-white transition" @click.prevent>About Us</a></li>
              <li><a href="#" class="hover:text-white transition" @click.prevent>Services</a></li>
              <li><a href="#" class="hover:text-white transition" @click.prevent>Contact</a></li>
              <li><a href="#" class="hover:text-white transition" @click.prevent>FAQs</a></li>
            </ul>
          </div>
          <div>
            <h4 class="font-semibold mb-4 text-white">Legal</h4>
            <ul class="space-y-2 text-slate-400 text-sm">
              <li><a href="#" class="hover:text-white transition" @click.prevent>Privacy Policy</a></li>
              <li><a href="#" class="hover:text-white transition" @click.prevent>Terms of Service</a></li>
              <li><a href="#" class="hover:text-white transition" @click.prevent>Refund Policy</a></li>
            </ul>
          </div>
          <div>
            <h4 class="font-semibold mb-4 text-white">Contact</h4>
            <ul class="space-y-2 text-slate-400 text-sm">
              <li>📍 Hawassa, Ethiopia</li>
              <li>📞 +251 123 456 789</li>
              <li>✉️ info@yanethospital.et</li>
            </ul>
          </div>
        </div>
        <div class="border-t border-slate-800 pt-8 text-center text-slate-400 text-sm">
          <p>© 2026 Yanet Hospital - Hawassa. All rights reserved.</p>
        </div>
      </div>
    </footer>
  </div>
</template>

<script setup>
import { useRouter } from "vue-router";

const router = useRouter();

const goLogin = () => {
  if (router) {
    router.push("/login");
  }
};

const goRegister = () => {
  if (router) {
    router.push("/signUp");
  }
};
const scrollToAbout = () => {
  const aboutSection = document.querySelector('[id="about"]') || document.getElementById('about');
  if (aboutSection) {
    aboutSection.scrollIntoView({ behavior: 'smooth' });
  }
};

</script>

<style scoped>
.landing-page {
  position: relative;
  width: 100%;
  min-height: 100vh;
  overflow-x: hidden;
}

:global(body) {
  overflow: auto !important;
  height: auto !important;
  margin: 0 !important;
  padding: 0 !important;
}

@keyframes ping {
  75%, 100% {
    transform: scale(2);
    opacity: 0;
  }
}

@keyframes pulse {
  0%, 100% { opacity: 0.3; }
  50% { opacity: 0.6; }
}

.animate-ping {
  animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;
}

.animate-pulse {
  animation: pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite;
}
</style>