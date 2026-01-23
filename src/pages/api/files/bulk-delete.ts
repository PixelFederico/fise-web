import type { APIRoute } from "astro";
import prisma from "../../../lib/prisma";
import { auth } from "../../../lib/auth";
import { SignJWT } from "jose";
import { getPrivateJWK } from "../../../lib/service-auth";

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

      if (!session.user.admin) {
         return new Response(
            JSON.stringify({ error: "Admin access required" }),
            {
               status: 403,
               headers: { "Content-Type": "application/json" },
            },
         );
      }

      const data = await request.json();
      const fileIds = data.fileIds as string[];

      if (!Array.isArray(fileIds) || fileIds.length === 0) {
         return new Response(JSON.stringify({ error: "Invalid file IDs" }), {
            status: 400,
            headers: { "Content-Type": "application/json" },
         });
      }

      // Delete files from database
      await prisma.file.deleteMany({
         where: {
            id: {
               in: fileIds,
            },
         },
      });

      const jwt = await new SignJWT({ admin: true })
         .setProtectedHeader({
            alg: "EdDSA",
            typ: "JWT",
         })
         .setIssuedAt()
         .setExpirationTime("1m")
         .sign(await getPrivateJWK());
      await Promise.allSettled(
         fileIds.map((fileId) =>
            fetch(process.env.BACKEND_URL as string, {
               method: "DELETE",
               headers: {
                  Authorization: `Bearer ${jwt}`,
                  "X-FILE-ID": fileId,
               },
            }),
         ),
      );

      return new Response(
         JSON.stringify({ success: true, deleted: fileIds.length }),
         {
            status: 200,
            headers: { "Content-Type": "application/json" },
         },
      );
   } catch (error) {
      console.error("Bulk delete error:", error);
      return new Response(JSON.stringify({ error: "Failed to delete files" }), {
         status: 500,
         headers: { "Content-Type": "application/json" },
      });
   }
};
