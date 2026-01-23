<script setup lang="ts">
import { formatWeight, getFileExtension } from "../lib/utils";
import { ref, onMounted, computed } from "vue";

interface Props {
   slug: string;
}

const props = defineProps<Props>();

interface FileInfo {
   id: string;
   creation: Date;
   format: string;
   size: number;
   name: string;
   title: string | null;
   description: string | null;
   creatorEmail: string;
}

const file = ref<FileInfo | null | undefined>();
const loading = ref(true);
const previewOpen = ref(false);
const backendUrl = ref(undefined);

const getFileInfo = async (slug: string): Promise<FileInfo | null> => {
   try {
      const response = await fetch(`/api/files/get/${slug}`);
      if (response.status != 201) return null;
      const data = await response.json();
      return {
         ...data,
         creation: new Date(data.creation),
      };
   } catch (error) {
      console.error("Error fetching file info:", error);
      return null;
   }
};

const isVideo = computed(() => file.value?.format?.includes("video") || false);
const isImage = computed(() => file.value?.format?.includes("image") || false);
const canPreview = computed(() => isVideo.value || isImage.value);

const formatDate = (date: Date) => {
   const now = new Date();
   const diffMs = now.getTime() - date.getTime();
   const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
   const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

   if (diffHours < 1) return "Less than an hour ago";
   if (diffHours < 24)
      return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;
   if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? "s" : ""} ago`;

   return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
   });
};

onMounted(async () => {
   if (props.slug) {
      const fileInfo = await getFileInfo(props.slug);
      file.value = fileInfo;
      loading.value = false;
      const backendUrlResponse = await fetch("/api/backend-url");
      backendUrl.value = (await backendUrlResponse.json()).url;
   }
});
</script>

<template>
   <!-- Loading State -->
   <div
      v-if="loading"
      class="flex-1 bg-bg flex items-center justify-center overflow-hidden"
   >
      <div class="text-center">
         <div class="spinner-large mb-4"></div>
         <p class="text-text-secondary">Loading file...</p>
      </div>
   </div>

   <!-- Error 404 State -->
   <div
      v-else-if="!file"
      class="flex-1 bg-bg flex items-center justify-center overflow-hidden px-4"
   >
      <div class="card-large max-w-md text-center">
         <svg
            class="w-20 h-20 mx-auto text-text-tertiary mb-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
         >
            <path
               stroke-linecap="round"
               stroke-linejoin="round"
               stroke-width="2"
               d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
         </svg>
         <h1 class="text-4xl font-bold text-text-primary mb-4">
            File Not Found
         </h1>
         <p class="text-text-secondary mb-8">
            The file you're looking for doesn't exist, has been deleted, or the
            link has expired.
         </p>
         <a href="/" class="btn-primary inline-flex items-center">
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
                  d="M10 19l-7-7m0 0l7-7m-7 7h18"
               />
            </svg>
            Go Back
         </a>
      </div>
   </div>

   <!-- Main Content -->
   <div
      v-else
      class="flex-1 bg-bg flex items-center justify-center overflow-hidden px-4 py-12"
   >
      <!-- Preview Modal -->
      <Teleport to="body">
         <div
            v-if="previewOpen"
            class="modal-overlay"
            @click.self="previewOpen = false"
         >
            <div class="relative max-w-6xl w-full">
               <button
                  type="button"
                  @click="previewOpen = false"
                  class="absolute -top-12 right-0 btn-icon bg-white/10 backdrop-blur-sm text-white hover:bg-white/20"
               >
                  <svg
                     class="w-6 h-6"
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
               <div class="bg-surface rounded-lg overflow-hidden shadow-xl">
                  <video v-if="isVideo" class="w-full h-auto" autoplay controls>
                     <source
                        :src="`${backendUrl}/api/${file.id}`"
                        :type="file.format"
                     />
                     Your browser does not support the video tag.
                  </video>
                  <img
                     v-else-if="isImage"
                     :src="`${backendUrl}/api/${file.id}`"
                     class="w-full h-auto"
                     alt="Preview"
                  />
               </div>
            </div>
         </div>
      </Teleport>

      <!-- Main Download Card -->
      <div class="card-large max-w-xl w-full">
         <!-- File Icon -->
         <div class="flex justify-center mb-6">
            <div
               class="w-20 h-20 rounded-2xl bg-primary-light flex items-center justify-center"
            >
               <svg
                  v-if="isVideo"
                  class="w-10 h-10 text-primary"
                  fill="currentColor"
                  viewBox="0 0 20 20"
               >
                  <path
                     d="M2 6a2 2 0 012-2h6a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V6zM14.553 7.106A1 1 0 0014 8v4a1 1 0 00.553.894l2 1A1 1 0 0018 13V7a1 1 0 00-1.447-.894l-2 1z"
                  />
               </svg>
               <svg
                  v-else-if="isImage"
                  class="w-10 h-10 text-primary"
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
                  class="w-10 h-10 text-primary"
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

         <!-- File Name Badge -->
         <div class="bg-gray-50 border border-border rounded-lg px-4 py-3 mb-6">
            <p class="text-sm font-semibold text-text-primary truncate">
               {{ file.name }}
            </p>
            <p class="text-xs text-text-secondary mt-1">
               {{ formatWeight(file.size) }} ·
               {{ getFileExtension(file.name).toUpperCase() }}
            </p>
         </div>

         <!-- File Details -->
         <div class="space-y-4 mb-8">
            <div>
               <h1 class="text-2xl font-bold text-text-primary mb-2">
                  {{ file.title || "Untitled" }}
               </h1>
               <p class="text-text-secondary">
                  {{ file.description || "No description provided" }}
               </p>
            </div>

            <div
               class="flex items-center text-sm text-text-secondary space-x-4"
            >
               <div class="flex items-center">
                  <svg
                     class="w-4 h-4 mr-1"
                     fill="none"
                     stroke="currentColor"
                     viewBox="0 0 24 24"
                  >
                     <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                     />
                  </svg>
                  {{ formatDate(file.creation) }}
               </div>
               <div class="flex items-center" v-if="file.creatorEmail">
                  <svg
                     class="w-4 h-4 mr-1"
                     fill="none"
                     stroke="currentColor"
                     viewBox="0 0 24 24"
                  >
                     <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                     />
                  </svg>
                  {{ file.creatorEmail }}
               </div>
            </div>
         </div>

         <div class="border-t border-border pt-6 mb-6">
            <p class="text-text-primary font-semibold mb-2">
               Your file is ready!
            </p>
            <p class="text-sm text-text-secondary">
               Click below to preview or download your file.
            </p>
         </div>

         <!-- Action Buttons -->
         <div class="flex flex-col sm:flex-row gap-3">
            <button
               v-if="canPreview"
               @click="previewOpen = true"
               class="btn-secondary flex-1 flex items-center justify-center"
            >
               <svg
                  v-if="isVideo"
                  class="w-5 h-5 mr-2"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
               >
                  <path
                     stroke-linecap="round"
                     stroke-linejoin="round"
                     stroke-width="2"
                     d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"
                  />
                  <path
                     stroke-linecap="round"
                     stroke-linejoin="round"
                     stroke-width="2"
                     d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
               </svg>
               <svg
                  v-else
                  class="w-5 h-5 mr-2"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
               >
                  <path
                     stroke-linecap="round"
                     stroke-linejoin="round"
                     stroke-width="2"
                     d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                  <path
                     stroke-linecap="round"
                     stroke-linejoin="round"
                     stroke-width="2"
                     d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                  />
               </svg>
               Preview
            </button>
            <a
               v-if="backendUrl"
               :href="`${backendUrl}/api/${file.id}`"
               class="btn-primary flex-1 flex items-center justify-center"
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
                     d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                  />
               </svg>
               Download
            </a>
         </div>
      </div>
   </div>
</template>
