import type { APIRoute } from "astro";
import { getPublicJWK } from "../../../lib/service-auth";
export const prerender = false;

export const GET: APIRoute = async () => {
   return new Response(JSON.stringify(await getPublicJWK()), {
      status: 201,
      headers: { "Content-Type": "application/json" },
   });
};
