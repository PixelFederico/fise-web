import type { APIRoute } from "astro";
import prisma from "../../../lib/prisma";
import { auth } from "../../../lib/auth";

export const prerender = false;

export const GET: APIRoute = async ({ request }) => {
   try {
      const session = await auth.api.getSession({
         headers: request.headers,
      });
      if (!session?.user) {
         return new Response(JSON.stringify({ error: "Unauthorized" }), {
            status: 401,
            headers: { "Content-Type": "application/json" },
         });
      }

      if (!session.user.admin) {
         return new Response(
            JSON.stringify({ error: "Admin access required" }),
            {
               status: 403,
               headers: { "Content-Type": "application/json" },
            },
         );
      }
      const file = await prisma.file.findMany({});
      return new Response(JSON.stringify(file), {
         status: 201,
         headers: { "Content-Type": "application/json" },
      });
   } catch (error) {
      console.error(error);
      return new Response(null, {
         status: 500,
      });
   }
};
