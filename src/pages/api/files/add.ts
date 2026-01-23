import type { APIRoute } from "astro";
import prisma from "../../../lib/prisma";
import { auth } from "../../../lib/auth";

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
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

      const data = await request.json();

      await prisma.file.create({
         data: {
            creatorEmail: session.user.email,
            format: data.type,
            id: data.id,
            name: data.name,
            size: data.size,
            description: data.description,
            title: data.title,
         },
      });

      return new Response(null, {
         status: 201,
      });
   } catch (error) {
      console.error(error);
      return new Response(null, {
         status: 500,
      });
   }
};
