<script setup>
import { ref, onMounted, computed } from "vue";
import { authClient } from "../lib/auth-client";

const files = ref([]);
const session = ref(undefined);
const loading = ref(true);

// Bulk selection state
const selectedFiles = ref(new Set());
const isAllSelected = ref(false);

// Modal states
const showDeleteModal = ref(false);
const showBulkDeleteModal = ref(false);
const fileToDelete = ref(null);

// Computed properties
const selectedCount = computed(() => selectedFiles.value.size);
const hasSelection = computed(() => selectedCount.value > 0);

// Stats computed
const totalFiles = computed(() => files.value.length);
const filesThisMonth = computed(() => {
   const now = new Date();
   const thisMonth = files.value.filter((file) => {
      const fileDate = new Date(file.creation);
      return (
         fileDate.getMonth() === now.getMonth() &&
         fileDate.getFullYear() === now.getFullYear()
      );
   });
   return thisMonth.length;
});

const totalStorage = computed(() => {
   const bytes = files.value.reduce((sum, file) => sum + (file.size || 0), 0);
   return formatBytes(bytes);
});

// Bulk selection methods
const toggleFileSelection = (fileId) => {
   if (selectedFiles.value.has(fileId)) {
      selectedFiles.value.delete(fileId);
   } else {
      selectedFiles.value.add(fileId);
   }
   selectedFiles.value = new Set(selectedFiles.value);
   updateSelectAllState();
};

const toggleSelectAll = () => {
   if (isAllSelected.value) {
      selectedFiles.value.clear();
   } else {
      files.value.forEach((file) => selectedFiles.value.add(file.id));
   }
   selectedFiles.value = new Set(selectedFiles.value);
   isAllSelected.value = !isAllSelected.value;
};

const updateSelectAllState = () => {
   isAllSelected.value =
      files.value.length > 0 && selectedFiles.value.size === files.value.length;
};

const clearSelection = () => {
   selectedFiles.value.clear();
   selectedFiles.value = new Set(selectedFiles.value);
   isAllSelected.value = false;
};

// Delete methods
const openDeleteDialog = (fileId) => {
   fileToDelete.value = fileId;
   showDeleteModal.value = true;
};

const openBulkDeleteDialog = () => {
   if (hasSelection.value) {
      showBulkDeleteModal.value = true;
   }
};

const handleDelete = async () => {
   if (!fileToDelete.value) return;

   const token_data = await fetch("/api/auth/token");
   if (!token_data.ok) {
      console.error("Failed to get token");
      return;
   }

   const token = (await token_data.json()).token;
   if (!token) {
      console.error("No token received");
      return;
   }

   const backendUrlResponse = await fetch("/api/backend-url");
   const backendUrl = await backendUrlResponse.json();
   const response = await fetch(backendUrl.url, {
      method: "DELETE",
      headers: {
         Authorization: `Bearer ${token}`,
         "X-FILE-ID": fileToDelete.value,
      },
   });

   if ((await response.json()).success == fileToDelete.value) {
      // Delete from database
      await fetch("/api/files/delete", {
         method: "POST",
         headers: { "Content-Type": "application/json" },
         body: JSON.stringify({
            fileid: fileToDelete.value,
         }),
      });

      // Remove from UI
      files.value = files.value.filter((file) => file.id != fileToDelete.value);
   }

   showDeleteModal.value = false;
   fileToDelete.value = null;
};

const handleBulkDelete = async () => {
   const fileIds = Array.from(selectedFiles.value);

   // Call bulk delete API
   const response = await fetch("/api/files/bulk-delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fileIds }),
   });

   if (response.ok) {
      // Remove deleted files from UI
      files.value = files.value.filter(
         (file) => !selectedFiles.value.has(file.id),
      );
      clearSelection();
      showBulkDeleteModal.value = false;
   } else {
      console.error("Failed to delete files");
   }
};

// Utility functions
const formatDate = (date) => {
   return new Date(date).toLocaleString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour12: true,
   });
};

const formatBytes = (bytes) => {
   if (bytes === 0) return "0 B";
   const k = 1024;
   const sizes = ["B", "KB", "MB", "GB"];
   const i = Math.floor(Math.log(bytes) / Math.log(k));
   return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
};

const getFileTypeIcon = (format) => {
   if (format?.includes("video")) return "video";
   if (format?.includes("image")) return "image";
   return "file";
};

// Lifecycle
onMounted(async () => {
   const { data, error } = await authClient.getSession();
   if (error) {
      console.error(error);
   } else {
      files.value = await fetch("/api/files/getall", {
         method: "GET",
         headers: { "Content-Type": "application/json" },
      }).then((r) => r.json());
      session.value = data;
   }
   loading.value = false;
});
</script>

<template>
   <div class="flex-1 bg-bg">
      <!-- Loading State -->
      <div v-if="loading" class="flex-1 flex items-center justify-center">
         <div class="text-center">
            <div class="spinner-large mb-4"></div>
            <p class="text-text-secondary">Loading dashboard...</p>
         </div>
      </div>

      <!-- Main Content -->
      <div v-else class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
         <!-- Header -->
         <div class="mb-8">
            <h1 class="text-3xl font-bold text-text-primary">
               Admin Dashboard
            </h1>
            <p class="text-text-secondary mt-1">
               Manage uploaded files and monitor activity
            </p>
         </div>

         <!-- Stats Cards -->
         <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <!-- Total Files -->
            <div class="stat-card">
               <div class="flex items-center justify-between">
                  <div>
                     <p class="stat-card-label">Total Files</p>
                     <p class="stat-card-value">{{ totalFiles }}</p>
                  </div>
                  <div
                     class="w-12 h-12 bg-primary-light rounded-lg flex items-center justify-center"
                  >
                     <svg
                        class="w-6 h-6 text-primary"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                     >
                        <path
                           fill-rule="evenodd"
                           d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z"
                           clip-rule="evenodd"
                        />
                     </svg>
                  </div>
               </div>
            </div>

            <!-- Files This Month -->
            <div class="stat-card">
               <div class="flex items-center justify-between">
                  <div>
                     <p class="stat-card-label">This Month</p>
                     <p class="stat-card-value">{{ filesThisMonth }}</p>
                  </div>
                  <div
                     class="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center"
                  >
                     <svg
                        class="w-6 h-6 text-green-600"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                     >
                        <path
                           stroke-linecap="round"
                           stroke-linejoin="round"
                           stroke-width="2"
                           d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                        />
                     </svg>
                  </div>
               </div>
            </div>

            <!-- Storage Used -->
            <div class="stat-card">
               <div class="flex items-center justify-between">
                  <div>
                     <p class="stat-card-label">Storage Used</p>
                     <p class="stat-card-value text-2xl">{{ totalStorage }}</p>
                  </div>
                  <div
                     class="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center"
                  >
                     <svg
                        class="w-6 h-6 text-purple-600"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                     >
                        <path
                           stroke-linecap="round"
                           stroke-linejoin="round"
                           stroke-width="2"
                           d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4"
                        />
                     </svg>
                  </div>
               </div>
            </div>

            <!-- Active Users (placeholder) -->
            <div class="stat-card">
               <div class="flex items-center justify-between">
                  <div>
                     <p class="stat-card-label">Active Users</p>
                     <p class="stat-card-value">1</p>
                  </div>
                  <div
                     class="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center"
                  >
                     <svg
                        class="w-6 h-6 text-orange-600"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                     >
                        <path
                           stroke-linecap="round"
                           stroke-linejoin="round"
                           stroke-width="2"
                           d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
                        />
                     </svg>
                  </div>
               </div>
            </div>
         </div>

         <!-- Bulk Actions Toolbar -->
         <div
            v-if="hasSelection"
            class="bg-primary-light border border-primary rounded-lg p-4 mb-4"
         >
            <div
               class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
            >
               <span class="text-sm font-semibold text-text-primary">
                  {{ selectedCount }} file{{ selectedCount > 1 ? "s" : "" }}
                  selected
               </span>
               <div class="flex gap-2 w-full sm:w-auto">
                  <button
                     @click="clearSelection"
                     class="btn-secondary text-sm flex-1 sm:flex-none"
                  >
                     Clear
                  </button>
                  <button
                     @click="openBulkDeleteDialog"
                     class="btn-danger text-sm flex-1 sm:flex-none"
                  >
                     <svg
                        class="w-4 h-4 inline mr-1"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                     >
                        <path
                           stroke-linecap="round"
                           stroke-linejoin="round"
                           stroke-width="2"
                           d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                        />
                     </svg>
                     Delete Selected
                  </button>
               </div>
            </div>
         </div>

         <!-- Files Table -->
         <div
            class="bg-surface rounded-lg shadow-md border border-border overflow-hidden"
         >
            <div class="overflow-x-auto">
               <table class="w-full">
                  <thead class="table-header border-b border-border">
                     <tr>
                        <th class="px-4 py-3 w-12">
                           <input
                              type="checkbox"
                              :checked="isAllSelected"
                              @change="toggleSelectAll"
                              class="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
                           />
                        </th>
                        <th
                           class="px-6 py-3 text-left text-xs font-semibold text-text-secondary uppercase tracking-wider"
                        >
                           Title
                        </th>
                        <th
                           class="px-6 py-3 text-left text-xs font-semibold text-text-secondary uppercase tracking-wider"
                        >
                           File Name
                        </th>
                        <th
                           class="px-6 py-3 text-left text-xs font-semibold text-text-secondary uppercase tracking-wider hidden lg:table-cell"
                        >
                           Uploaded At
                        </th>
                        <th
                           class="px-6 py-3 text-left text-xs font-semibold text-text-secondary uppercase tracking-wider hidden md:table-cell"
                        >
                           Uploaded By
                        </th>
                        <th
                           class="px-6 py-3 text-left text-xs font-semibold text-text-secondary uppercase tracking-wider"
                        >
                           Actions
                        </th>
                     </tr>
                  </thead>
                  <tbody>
                     <tr
                        v-for="file in files"
                        :key="file.id"
                        :class="
                           selectedFiles.has(file.id)
                              ? 'row-selected'
                              : 'row-normal'
                        "
                        class="row-hover transition-colors"
                     >
                        <td class="px-4 py-4">
                           <input
                              type="checkbox"
                              :checked="selectedFiles.has(file.id)"
                              @change="toggleFileSelection(file.id)"
                              class="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
                           />
                        </td>
                        <td class="px-6 py-4">
                           <a
                              :href="`/download/${file.id}`"
                              target="_blank"
                              class="flex items-center space-x-3 group"
                           >
                              <div
                                 class="shrink-0 w-8 h-8 bg-primary-light rounded flex items-center justify-center"
                              >
                                 <svg
                                    v-if="
                                       getFileTypeIcon(file.format) === 'video'
                                    "
                                    class="w-4 h-4 text-primary"
                                    fill="currentColor"
                                    viewBox="0 0 20 20"
                                 >
                                    <path
                                       d="M2 6a2 2 0 012-2h6a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V6zM14.553 7.106A1 1 0 0014 8v4a1 1 0 00.553.894l2 1A1 1 0 0018 13V7a1 1 0 00-1.447-.894l-2 1z"
                                    />
                                 </svg>
                                 <svg
                                    v-else-if="
                                       getFileTypeIcon(file.format) === 'image'
                                    "
                                    class="w-4 h-4 text-primary"
                                    fill="currentColor"
                                    viewBox="0 0 20 20"
                                 >
                                    <path
                                       fill-rule="evenodd"
                                       d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z"
                                       clip-rule="evenodd"
                                    />
                                 </svg>
                                 <svg
                                    v-else
                                    class="w-4 h-4 text-primary"
                                    fill="currentColor"
                                    viewBox="0 0 20 20"
                                 >
                                    <path
                                       fill-rule="evenodd"
                                       d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z"
                                       clip-rule="evenodd"
                                    />
                                 </svg>
                              </div>
                              <span
                                 class="text-sm font-semibold text-text-primary group-hover:text-primary transition-colors"
                              >
                                 {{ file.title }}
                              </span>
                           </a>
                        </td>
                        <td class="px-6 py-4">
                           <div
                              class="text-sm text-text-secondary truncate max-w-xs"
                           >
                              {{ file.name }}
                           </div>
                        </td>
                        <td
                           class="px-6 py-4 text-sm text-text-secondary hidden lg:table-cell whitespace-nowrap"
                        >
                           {{ formatDate(file.creation) }}
                        </td>
                        <td
                           class="px-6 py-4 text-sm text-text-primary hidden md:table-cell"
                        >
                           {{ file.creatorEmail }}
                        </td>
                        <td class="px-6 py-4">
                           <button
                              @click="openDeleteDialog(file.id)"
                              class="text-error hover:bg-error-light p-2 rounded-lg transition-colors"
                              title="Delete file"
                           >
                              <svg
                                 class="w-5 h-5"
                                 fill="none"
                                 stroke="currentColor"
                                 viewBox="0 0 24 24"
                              >
                                 <path
                                    stroke-linecap="round"
                                    stroke-linejoin="round"
                                    stroke-width="2"
                                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                 />
                              </svg>
                           </button>
                        </td>
                     </tr>
                  </tbody>
               </table>
            </div>

            <!-- Empty State -->
            <div v-if="files.length === 0" class="text-center py-12">
               <svg
                  class="w-16 h-16 mx-auto text-text-tertiary mb-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
               >
                  <path
                     stroke-linecap="round"
                     stroke-linejoin="round"
                     stroke-width="2"
                     d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                  />
               </svg>
               <p class="text-text-secondary">No files uploaded yet</p>
            </div>
         </div>
      </div>

      <!-- Single Delete Modal -->
      <div
         v-if="showDeleteModal"
         class="modal-overlay"
         @click.self="showDeleteModal = false"
      >
         <div class="modal-content">
            <h2 class="text-xl font-bold text-text-primary mb-2">
               Delete File
            </h2>
            <p class="text-text-secondary mb-6">
               Are you sure you want to delete this file? This action cannot be
               undone.
            </p>
            <div class="flex justify-end gap-3">
               <button @click="showDeleteModal = false" class="btn-secondary">
                  Cancel
               </button>
               <button @click="handleDelete" class="btn-danger">Delete</button>
            </div>
         </div>
      </div>

      <!-- Bulk Delete Modal -->
      <div
         v-if="showBulkDeleteModal"
         class="modal-overlay"
         @click.self="showBulkDeleteModal = false"
      >
         <div class="modal-content">
            <h2 class="text-xl font-bold text-text-primary mb-2">
               Delete Multiple Files
            </h2>
            <p class="text-text-secondary mb-6">
               Are you sure you want to delete {{ selectedCount }} file{{
                  selectedCount > 1 ? "s" : ""
               }}? This action cannot be undone.
            </p>
            <div class="flex justify-end gap-3">
               <button
                  @click="showBulkDeleteModal = false"
                  class="btn-secondary"
               >
                  Cancel
               </button>
               <button @click="handleBulkDelete" class="btn-danger">
                  Delete {{ selectedCount }} File{{
                     selectedCount > 1 ? "s" : ""
                  }}
               </button>
            </div>
         </div>
      </div>
   </div>
</template>
