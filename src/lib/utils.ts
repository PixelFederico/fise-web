export function formatWeight(bytes: number) {
   if (bytes === 0) return "0 Bytes";
   const k = 1024;
   const sizes = ["Bytes", "KB", "MB", "GB"];
   const i = Math.floor(Math.log(bytes) / Math.log(k));
   return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
}
export function getFileExtension(filename: string) {
   return filename.slice(((filename.lastIndexOf(".") - 1) >>> 0) + 2);
}
