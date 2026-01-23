<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from "vue";
import { authClient } from "../lib/auth-client";
import { getTheme, toggleTheme, type Theme } from "../lib/theme";

const session = ref<any>(null);
const loading = ref(true);
const mobileMenuOpen = ref(false);
const userMenuOpen = ref(false);
const userMenuRef = ref<HTMLElement | null>(null);
const currentPath = ref("");
const currentTheme = ref<Theme>('dark');

const handleClickOutside = (event: MouseEvent) => {
  if (userMenuRef.value && !userMenuRef.value.contains(event.target as Node)) {
    userMenuOpen.value = false;
  }
};

onMounted(async () => {
  // Set current path on client side only
  currentPath.value = window.location.pathname;

  // Initialize theme
  currentTheme.value = getTheme();

  // Add click outside listener
  document.addEventListener("click", handleClickOutside);

  try {
    const { data } = await authClient.getSession();
    session.value = data;
  } catch (error) {
    console.error("Failed to get session:", error);
  } finally {
    loading.value = false;
  }
});

onUnmounted(() => {
  document.removeEventListener("click", handleClickOutside);
});

const isAdmin = computed(() => session.value?.user?.admin === true);
const userName = computed(() => session.value?.user?.name || session.value?.user?.email || "User");
const userInitials = computed(() => {
  const name = userName.value;
  if (name === "User") return "U";
  const parts = name.split(" ");
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.substring(0, 2).toUpperCase();
});

const toggleMobileMenu = () => {
  mobileMenuOpen.value = !mobileMenuOpen.value;
};

const toggleUserMenu = () => {
  userMenuOpen.value = !userMenuOpen.value;
};

const handleLogout = async () => {
  await authClient.signOut();
  window.location.href = "/signin";
};

const handleThemeToggle = () => {
  currentTheme.value = toggleTheme();
};

const isCurrentRoute = (path: string) => {
  return currentPath.value === path;
};
</script>

<template>
  <nav class="sticky top-0 z-50 bg-surface border-b border-border shadow-sm">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="flex justify-between h-16">
        <!-- Logo -->
        <div class="flex items-center">
          <a href="/" class="flex items-center space-x-2 group">
            <svg class="w-8 h-8 text-primary" fill="currentColor" viewBox="0 0 24 24">
              <path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM14 13v4h-4v-4H7l5-5 5 5h-3z"/>
            </svg>
            <span class="text-xl font-bold text-text-primary group-hover:text-primary transition-colors">
              Fise
            </span>
          </a>
        </div>

        <!-- Desktop Navigation -->
        <div class="hidden md:flex items-center space-x-8">
          <a
            href="/"
            :class="isCurrentRoute('/') ? 'nav-link-active' : 'nav-link'"
          >
            Upload
          </a>
          <a
            v-if="isAdmin"
            href="/admin"
            :class="isCurrentRoute('/admin') ? 'nav-link-active' : 'nav-link'"
          >
            Admin
          </a>
        </div>

        <!-- User Menu -->
        <div class="hidden md:flex items-center space-x-4">
          <!-- Theme Toggle Button -->
          <button
            @click="handleThemeToggle"
            class="btn-icon text-text-secondary"
            :aria-label="currentTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'"
          >
            <!-- Sun icon (shown in dark mode) -->
            <svg v-if="currentTheme === 'dark'" class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
            <!-- Moon icon (shown in light mode) -->
            <svg v-else class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
            </svg>
          </button>

          <div class="relative" v-if="!loading && session" ref="userMenuRef">
            <button
              @click="toggleUserMenu"
              class="flex items-center space-x-3 hover:bg-gray-50 rounded-lg px-3 py-2 transition-colors"
            >
              <div class="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center text-sm font-semibold">
                {{ userInitials }}
              </div>
              <span class="text-sm font-medium text-text-primary">{{ userName }}</span>
              <svg class="w-4 h-4 text-text-secondary transition-transform" :class="{ 'rotate-180': userMenuOpen }" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            <!-- Dropdown Menu -->
            <div v-if="userMenuOpen" class="absolute right-0 mt-2 dropdown-menu z-10">
              <div class="px-4 py-3 border-b border-border">
                <p class="text-sm font-medium text-text-primary">{{ userName }}</p>
                <p class="text-xs text-text-secondary mt-1">{{ session.user.email }}</p>
              </div>
              <button @click="handleLogout" class="dropdown-item w-full text-left text-error">
                Sign out
              </button>
            </div>
          </div>
        </div>

        <!-- Mobile menu button -->
        <div class="md:hidden flex items-center">
          <button
            @click="toggleMobileMenu"
            class="btn-icon text-text-secondary"
            aria-label="Toggle menu"
          >
            <svg v-if="!mobileMenuOpen" class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
            <svg v-else class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>
    </div>

    <!-- Mobile Menu -->
    <div v-if="mobileMenuOpen" class="md:hidden border-t border-border bg-surface">
      <div class="px-4 py-3 space-y-1">
        <a
          href="/"
          class="block px-3 py-2 rounded-lg text-base font-medium"
          :class="isCurrentRoute('/') ? 'bg-primary-light text-primary' : 'text-text-secondary hover:bg-gray-50'"
        >
          Upload
        </a>
        <a
          v-if="isAdmin"
          href="/admin"
          class="block px-3 py-2 rounded-lg text-base font-medium"
          :class="isCurrentRoute('/admin') ? 'bg-primary-light text-primary' : 'text-text-secondary hover:bg-gray-50'"
        >
          Admin
        </a>
      </div>

      <!-- Theme Toggle in Mobile Menu -->
      <div class="px-4 py-3 border-t border-border">
        <button
          @click="handleThemeToggle"
          class="w-full text-left px-3 py-2 rounded-lg text-base font-medium text-text-secondary hover:bg-gray-50 flex items-center"
        >
          <svg v-if="currentTheme === 'dark'" class="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
          </svg>
          <svg v-else class="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
          </svg>
          {{ currentTheme === 'dark' ? 'Light mode' : 'Dark mode' }}
        </button>
      </div>

      <div v-if="!loading && session" class="px-4 py-3 border-t border-border">
        <div class="flex items-center space-x-3 mb-3">
          <div class="w-10 h-10 rounded-full bg-primary text-white flex items-center justify-center text-sm font-semibold">
            {{ userInitials }}
          </div>
          <div>
            <p class="text-sm font-medium text-text-primary">{{ userName }}</p>
            <p class="text-xs text-text-secondary">{{ session.user.email }}</p>
          </div>
        </div>
        <button
          @click="handleLogout"
          class="w-full text-left px-3 py-2 rounded-lg text-base font-medium text-error hover:bg-red-50"
        >
          Sign out
        </button>
      </div>
    </div>
  </nav>
</template>
