<script setup lang="ts">
import { ref, reactive } from "vue";
import { authClient } from "../lib/auth-client";

const formData = reactive({
  email: "",
  password: "",
});

const loading = ref(false);
const error = ref("");

const handleSignin = async () => {
  error.value = "";
  loading.value = true;

  try {
    const result = await authClient.signIn.email({
      email: formData.email,
      password: formData.password,
      callbackURL: "/",
    });

    if (result.error) {
      error.value = result.error.message || "Failed to sign in";
    } else {
      window.location.href = "/";
    }
  } catch (e: any) {
    error.value = e.message || "An unexpected error occurred";
  } finally {
    loading.value = false;
  }
};
</script>

<template>
  <div class="flex-1 flex items-center justify-center px-4 bg-bg overflow-hidden">
    <div class="card-large w-full max-w-md">
      <!-- Logo Icon -->
      <div class="flex justify-center mb-8">
        <svg class="w-12 h-12 text-primary" fill="currentColor" viewBox="0 0 24 24">
          <path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM14 13v4h-4v-4H7l5-5 5 5h-3z"/>
        </svg>
      </div>

      <h2 class="text-3xl font-bold text-text-primary text-center mb-2">
        Welcome Back
      </h2>
      <p class="text-text-secondary text-center mb-8">
        Sign in to continue to Fise
      </p>

      <form @submit.prevent="handleSignin" class="space-y-5">
        <div>
          <label for="email" class="block text-sm font-semibold text-text-primary mb-2">
            Email
          </label>
          <input
            id="email"
            v-model="formData.email"
            type="email"
            placeholder="Enter your email"
            required
            :disabled="loading"
            class="input-field"
          />
        </div>

        <div>
          <label for="password" class="block text-sm font-semibold text-text-primary mb-2">
            Password
          </label>
          <input
            id="password"
            v-model="formData.password"
            type="password"
            placeholder="Enter your password"
            required
            :disabled="loading"
            class="input-field"
          />
        </div>

        <div v-if="error" class="alert-error">
          {{ error }}
        </div>

        <button
          type="submit"
          class="btn-primary w-full mt-6 flex items-center justify-center"
          :disabled="loading"
        >
          <span v-if="!loading">Sign In</span>
          <span v-else class="flex items-center">
            <span class="spinner mr-2"></span>
            Signing in...
          </span>
        </button>
      </form>

      <div class="mt-6 text-center">
        <p class="text-sm text-text-secondary">
          Need an invite code? Contact your administrator
        </p>
      </div>
    </div>
  </div>
</template>
