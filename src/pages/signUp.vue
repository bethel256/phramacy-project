<script setup>
import Input from '@/components/new_form_elements/Input.vue';
import InputPassword from '@/components/new_form_elements/InputPassword.vue';
import Select from '@/components/new_form_elements/Select.vue';
import Form from '@/components/new_form_builder/Form.vue';
import { useForm } from '@/components/new_form_builder/useForm';

import { useApiRequest } from '@/composables/useApiRequest';
import { toasted, allRequest } from '@/utils/utils';
import { useRouter } from 'vue-router';
import { ref, watch } from 'vue';
import { signup } from './login/api/LoginApi';

const { submit } = useForm('signup-form');

const signupReq = useApiRequest();
import { getAllRole } from '../features/roles/Api/RoleApi';
import { onMounted } from 'vue';
const customerRoleId = ref(null);
onMounted(async () => {
  const res = await getAllRole();

  if (!res?.success) {
    toasted(false, '', 'Failed to load roles');
    return;
  }

  // roles come from res.data.roles
  const roles = res.data?.roles || [];

  const customerRole = roles.find(
    role => role.name?.toLowerCase() === 'customer'
  );

  if (!customerRole) {
    toasted(false, '', 'Customer role not found');
    return;
  }

  customerRoleId.value = customerRole._id;
});

const validateForm = (values) => {
  const errors = {};
  
  if (!values.username || values.username.trim() === '') {
    errors.username = 'Username is required';
  }
  
  if (!values.email || values.email.trim() === '') {
    errors.email = 'Email is required';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
    errors.email = 'Please enter a valid email address';
  }
  
  if (!values.password || values.password.length < 6) {
    errors.password = 'Password must be at least 6 characters';
  }
  
  if (!values.first_name || values.first_name.trim() === '') {
    errors.first_name = 'First name is required';
  }
  
  if (!values.last_name || values.last_name.trim() === '') {
    errors.last_name = 'Last name is required';
  }
  
  if (!values.phone_number || values.phone_number.trim() === '') {
    errors.phone_number = 'Phone number is required';
  } else if (!/^\d+$/.test(values.phone_number)) {
    errors.phone_number = 'Phone number must contain only numbers';
  }
  
  return errors;
};


function handleSignup({ values }) {
  
  // Prepare user data for API
  const userData = {
   
    username: values.username,
    email: values.email,
    password: values.password,
    first_name: values.first_name,
    last_name: values.last_name,
    phone_number: values.phone_number,
    role: customerRoleId.value,
  };

  signupReq.send(
    () => signup(userData),
    (res) => {
      if (res.success) {
        toasted(true, 'Signup successful');
        router.push('/login');
      } else {
        toasted(false, "", res.error || res.message || 'Signup failed');
      }
    }
  );
}
</script>

<template>
  <div class="min-h-screen flex items-center justify-center bg-gradient-to-br from-secondary via-primary-dark to-dark py-10 px-5">
    <div class="bg-white shadow-2xl rounded-xl p-10 max-w-5xl w-full">
      <!-- Header -->
      <div class="mb-6 text-center">
        <h2 class="text-3xl font-bold text-primary-dark">Create an Account</h2>
        <p class="text-gray-600 mt-2">Sign up to get started with your insurance management</p>
      </div>

      <!-- Form -->
      <Form id="signup-form" :inner="false" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Input 
          name="username" 
          label="Username" 
          validation="required"
          :attributes="{ placeholder: 'Enter your username' }" 
        />
        
        <Input 
          name="email" 
          label="Email" 
          validation="required|email"
          :attributes="{ placeholder: 'Enter your email' }" 
        />
        
        <InputPassword 
          name="password" 
          validation="required|min:6" 
          label="Password" 
          :attributes="{ placeholder: 'Secure password', required: true }" 
        />
        
        <Input
          name="first_name"
          label="First Name"
          validation="required"
          :attributes="{ placeholder: 'Enter first name' }"
        />

        <Input
          name="last_name"
          label="Last Name"
          validation="required"
          :attributes="{ placeholder: 'Enter last name' }"
        />

        <Input
          name="phone_number"
          label="Phone Number"
          validation="required|numeric"
          :attributes="{ placeholder: 'Enter phone number', type: 'tel' }"
        />

        <!-- Submit Button -->
        <div class="col-span-full mt-4 flex justify-end">
          <button
            type="button"
            @click.prevent="submit(handleSignup)"
            class="bg-primary-dark hover:bg-primary-dark/90 text-white font-semibold px-8 py-3 rounded-lg shadow transition disabled:opacity-50 disabled:cursor-not-allowed"
            :disabled="signupReq.pending.value"
          >
            <span v-if="signupReq.pending.value">Signing Up...</span>
            <span v-else>Sign Up</span>
          </button>
        </div>
      </Form>

      <!-- Already have an account -->
      <div class="text-center mt-6 text-sm text-gray-600">
        Already have an account?
        <router-link to="/login" class="text-primary-dark font-medium hover:underline">
          Login here
        </router-link>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Fix for modal overlay */
:deep(.modal-open) {
  overflow: hidden;
}
</style>