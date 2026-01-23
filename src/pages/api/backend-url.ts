import type { APIRoute } from "astro";

export const prerender = false;

export const GET: APIRoute = async () => {
   return new Response(JSON.stringify({ url: process.env.BACKEND_URL }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
   });
};
