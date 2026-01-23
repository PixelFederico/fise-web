<script setup lang="ts">
import { ref, reactive } from "vue";
import { authClient } from "../lib/auth-client";

interface Props {
  code: string;
}

const props = defineProps<Props>();

const formData = reactive({
  name: "",
  email: "",
  password: "",
  confirmPassword: "",
});

const loading = ref(false);
const error = ref("");

const handleSignup = async () => {
  error.value = "";

  // Validate passwords match
  if (formData.password !== formData.confirmPassword) {
    error.value = "Passwords do not match";
    return;
  }

  // Validate password length
  if (formData.password.length < 8) {
    error.value = "Password must be at least 8 characters";
    return;
  }

  // Validate invite code exists
  if (!props.code) {
    error.value = "Invalid or missing invite code";
    return;
  }

  loading.value = true;

  try {
    const result = await authClient.signUp.email({
      email: formData.email,
      password: formData.password,
      name: formData.name,
      callbackURL: "/",
      fetchOptions: {
        body: {
          invite: props.code,
        },
      },
    });

    if (result.error) {
      error.value = result.error.message || "Failed to create account";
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
        Create Account
      </h2>
      <p class="text-text-secondary text-center mb-8">
        Sign up with your invite code
      </p>

      <form @submit.prevent="handleSignup" class="space-y-5">
        <div>
          <label for="name" class="block text-sm font-semibold text-text-primary mb-2">
            Name
          </label>
          <input
            id="name"
            v-model="formData.name"
            type="text"
            placeholder="Enter your name"
            required
            :disabled="loading"
            class="input-field"
          />
        </div>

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
            placeholder="Enter your password (min 8 characters)"
            required
            minlength="8"
            :disabled="loading"
            class="input-field"
          />
        </div>

        <div>
          <label for="confirmPassword" class="block text-sm font-semibold text-text-primary mb-2">
            Confirm Password
          </label>
          <input
            id="confirmPassword"
            v-model="formData.confirmPassword"
            type="password"
            placeholder="Confirm your password"
            required
            minlength="8"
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
          <span v-if="!loading">Sign Up</span>
          <span v-else class="flex items-center">
            <span class="spinner mr-2"></span>
            Creating account...
          </span>
        </button>
      </form>

      <div class="mt-6 text-center">
        <p class="text-sm text-text-secondary">
          Already have an account?
          <a href="/signin" class="text-primary font-semibold hover:underline ml-1">
            Sign In
          </a>
        </p>
      </div>
    </div>
  </div>
</template>
