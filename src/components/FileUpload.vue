<script setup>
import { formatWeight, getFileExtension } from "../lib/utils";
import { ref, computed, onMounted } from "vue";
import { authClient } from "../lib/auth-client";
import axios from "axios";

// State
const file = ref(null);
const title = ref("");
const description = ref("");
const isDragActive = ref(false);
const progress = ref(null);
const result = ref(null);
const fileInput = ref(null);
const error = ref("");
const origin = ref("");

// Get origin on client side only
onMounted(() => {
   origin.value = window.location.origin;
});

// Computed for download URL
const downloadUrl = computed(() => {
   if (!result.value || !origin.value) return "";
   return `${origin.value}/download/${result.value}`;
});

// Drag counter to handle nested elements
let dragCounter = 0;

// Drag and Drop Handlers
function handleDragEnter(e) {
   e.preventDefault();
   dragCounter++;
   if (dragCounter === 1) {
      isDragActive.value = true;
   }
}

function handleDragOver(e) {
   e.preventDefault();
}

function handleDragLeave(e) {
   e.preventDefault();
   dragCounter--;
   if (dragCounter === 0) {
      isDragActive.value = false;
   }
}

function handleDrop(e) {
   e.preventDefault();
   dragCounter = 0;
   isDragActive.value = false;

   const droppedFiles = e.dataTransfer?.files;
   if (droppedFiles && droppedFiles.length > 0) {
      file.value = droppedFiles[0];
   }
}

// File Input Handler
function handleFileInput(e) {
   const selectedFiles = e.target.files;
   if (selectedFiles && selectedFiles.length > 0) {
      file.value = selectedFiles[0];
   }
}

// Form Submit Handler
async function handleSubmit() {
   if (!file.value) return;
   progress.value = 0;
   error.value = "";

   const token_data = await fetch("/api/auth/token");
   if (!token_data.ok) {
      error.value = "Failed to get authentication token";
      return;
   }

   const token = (await token_data.json()).token;
   if (!token) {
      error.value = "No authentication token received";
      return;
   }

   const options = {
      headers: {
         "Content-Type": "application/octet-stream",
         "Content-Length": file.value.size,
         Authorization: `Bearer ${token}`,
         "Content-Disposition": `attachment; filename=${file.value.name}`,
      },
      onUploadProgress: (progressEvent) => {
         if (progressEvent.total) {
            const percentage =
               (progressEvent.loaded * 100) / progressEvent.total;
            progress.value = percentage.toFixed(2);
         }
      },
   };

   try {
      const backendUrlResponse = await fetch("/api/backend-url");
      const backendUrl = await backendUrlResponse.json();
      const response = await axios.post(backendUrl.url, file.value, options);

      if (response.data.error) {
         error.value = response.data.error;
         return;
      }

      const id = response.data.success;
      const { data: session, error: sessionError } =
         await authClient.getSession();

      if (sessionError) {
         error.value = "Failed to get session";
         return;
      }

      const metaResponse = await fetch("/api/files/add", {
         method: "POST",
         headers: { "Content-Type": "application/json" },
         body: JSON.stringify({
            type: file.value.type,
            id: id,
            name: file.value.name,
            size: file.value.size,
            description: description.value,
            title: title.value,
         }),
      });

      if (metaResponse.ok) {
         result.value = id;
      } else {
         const responseJson = await metaResponse.json();
         error.value = responseJson.error || "Failed to save file metadata";
         progress.value = null;
      }
   } catch (errorCatch) {
      error.value = errorCatch.message || "Failed to upload file";
      progress.value = null;
      console.error("Error:", errorCatch);
   }
}

function copyToClipboard() {
   navigator.clipboard.writeText(downloadUrl.value);
}

function resetForm() {
   file.value = null;
   title.value = "";
   description.value = "";
   progress.value = null;
   result.value = null;
   error.value = "";
}
</script>

<template>
   <div
      class="flex-1 bg-bg flex items-center justify-center px-4 overflow-hidden"
      @dragenter.prevent="handleDragEnter"
      @dragover.prevent="handleDragOver"
      @dragleave.prevent="handleDragLeave"
      @drop.prevent="handleDrop"
   >
      <!-- Drag Active Overlay -->
      <div
         v-if="isDragActive"
         class="fixed inset-0 z-50 bg-primary/20 backdrop-blur-sm flex items-center justify-center"
      >
         <div class="text-center">
            <svg
               class="w-24 h-24 mx-auto text-primary mb-4"
               fill="currentColor"
               viewBox="0 0 24 24"
            >
               <path
                  d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM14 13v4h-4v-4H7l5-5 5 5h-3z"
               />
            </svg>
            <h2 class="text-3xl font-bold text-primary mb-2">
               Drop your file here
            </h2>
            <p class="text-text-secondary text-lg">Release to upload</p>
         </div>
      </div>

      <!-- Main Upload Card -->
      <div class="card-large w-full max-w-xl">
         <h1 class="text-3xl font-bold text-text-primary mb-2">Upload File</h1>
         <p class="text-text-secondary mb-8">
            Share files securely with authorized users
         </p>

         <form @submit.prevent="handleSubmit" class="space-y-6">
            <!-- Hidden File Input -->
            <input
               ref="fileInput"
               type="file"
               id="file"
               class="hidden"
               @change="handleFileInput"
            />

            <!-- Drag & Drop Zone or File Preview -->
            <div v-if="!file">
               <label
                  for="file"
                  class="block border-2 border-dashed border-border-dark rounded-lg py-12 px-6 text-center transition-all duration-200 cursor-pointer hover:border-primary hover:bg-primary-light"
                  :class="{ 'border-primary bg-primary-light': isDragActive }"
               >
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
                        d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                     />
                  </svg>
                  <p class="text-lg font-semibold text-text-primary mb-2">
                     Drag and drop your file here
                  </p>
                  <p class="text-sm text-text-secondary mb-4">
                     or click anywhere to browse
                  </p>
                  <div class="inline-block btn-secondary pointer-events-none">
                     Select File
                  </div>
               </label>
            </div>

            <!-- File Preview Card -->
            <div v-else class="card border-2 border-primary">
               <div class="flex items-center justify-between">
                  <div class="flex items-center space-x-4 flex-1 min-w-0">
                     <div class="shrink-0">
                        <div
                           class="w-12 h-12 rounded-lg bg-primary-light flex items-center justify-center"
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
                     <div class="flex-1 min-w-0">
                        <p
                           class="text-sm font-semibold text-text-primary truncate"
                        >
                           {{ file.name }}
                        </p>
                        <p class="text-xs text-text-secondary">
                           {{ formatWeight(file.size) }} ·
                           {{ getFileExtension(file.name).toUpperCase() }}
                        </p>
                     </div>
                  </div>
                  <button
                     type="button"
                     @click="file = null"
                     class="btn-icon shrink-0 text-text-secondary hover:text-error"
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
                           d="M6 18L18 6M6 6l12 12"
                        />
                     </svg>
                  </button>
               </div>
            </div>

            <!-- Title Input -->
            <div>
               <label
                  for="title"
                  class="block text-sm font-semibold text-text-primary mb-2"
               >
                  Title
               </label>
               <input
                  id="title"
                  v-model="title"
                  type="text"
                  placeholder="Enter a title for your file"
                  class="input-field"
               />
            </div>

            <!-- Description Textarea -->
            <div>
               <label
                  for="description"
                  class="block text-sm font-semibold text-text-primary mb-2"
               >
                  Description
               </label>
               <textarea
                  id="description"
                  v-model="description"
                  placeholder="Enter a description"
                  rows="4"
                  class="input-field resize-none"
               ></textarea>
            </div>

            <!-- Error Alert -->
            <div v-if="error" class="card border-2 border-error">
               <div class="flex items-start space-x-4">
                  <div class="shrink-0">
                     <div
                        class="w-10 h-10 rounded-lg bg-error/10 flex items-center justify-center"
                     >
                        <svg
                           class="w-5 h-5 text-error"
                           fill="none"
                           stroke="currentColor"
                           viewBox="0 0 24 24"
                        >
                           <path
                              stroke-linecap="round"
                              stroke-linejoin="round"
                              stroke-width="2"
                              d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                           />
                        </svg>
                     </div>
                  </div>
                  <div class="flex-1 min-w-0">
                     <p class="text-sm font-semibold text-text-primary mb-1">
                        Upload failed
                     </p>
                     <p class="text-sm text-text-secondary">{{ error }}</p>
                  </div>
               </div>
            </div>

            <!-- Progress Bar -->
            <div v-if="progress !== null && progress < 100" class="space-y-2">
               <div class="flex justify-between text-sm">
                  <span class="text-text-secondary">Uploading...</span>
                  <span class="text-text-primary font-semibold"
                     >{{ progress }}%</span
                  >
               </div>
               <div class="progress-bar">
                  <div
                     class="progress-bar-fill"
                     :style="{ width: `${progress}%` }"
                  ></div>
               </div>
            </div>

            <!-- Success Result with Copy -->
            <div v-if="result" class="card border-2 border-success">
               <div class="flex items-start space-x-4">
                  <div class="shrink-0">
                     <div
                        class="w-10 h-10 rounded-lg bg-success/10 flex items-center justify-center"
                     >
                        <svg
                           class="w-5 h-5 text-success"
                           fill="none"
                           stroke="currentColor"
                           viewBox="0 0 24 24"
                        >
                           <path
                              stroke-linecap="round"
                              stroke-linejoin="round"
                              stroke-width="2"
                              d="M5 13l4 4L19 7"
                           />
                        </svg>
                     </div>
                  </div>
                  <div class="flex-1 min-w-0">
                     <p class="text-sm font-semibold text-text-primary mb-1">
                        Upload successful!
                     </p>
                     <p class="text-sm text-text-secondary break-all">
                        {{ downloadUrl }}
                     </p>
                  </div>
                  <button
                     type="button"
                     @click="copyToClipboard"
                     class="btn-secondary shrink-0"
                     title="Copy link"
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
                           d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                        />
                     </svg>
                  </button>
               </div>
               <button
                  type="button"
                  @click="resetForm"
                  class="btn-primary w-full mt-4"
               >
                  Upload Another File
               </button>
            </div>

            <!-- Upload Button -->
            <button
               v-if="!result"
               type="submit"
               class="btn-primary w-full flex items-center justify-center"
               :disabled="!file || progress !== null"
            >
               <svg
                  class="w-5 h-5 mr-2"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
               >
                  <path
                     stroke-linecap="round"
                     stroke-linejoin="round"
                     stroke-width="2"
                     d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                  />
               </svg>
               Upload File
            </button>
         </form>

         <p class="text-xs text-text-tertiary mt-6 text-center">
            By using this service, you confirm that you are an authorized user
         </p>
      </div>
   </div>
</template>
