import type { APIRoute } from "astro";
import prisma from "../../../../lib/prisma";

export const prerender = false;

export const GET: APIRoute = async ({ params }) => {
   const { id } = params;
   if (!id || id == "") {
      return new Response(null, {
         status: 500,
      });
   }
   try {
      const file = await prisma.file.findUnique({
         where: { id: id },
      });
      if (file) {
         return new Response(JSON.stringify(file), {
            status: 201,
            headers: { "Content-Type": "application/json" },
         });
      } else {
         return new Response(null, {
            status: 500,
         });
      }
   } catch (error) {
      console.error(error);
      return new Response(null, {
         status: 500,
      });
   }
};
