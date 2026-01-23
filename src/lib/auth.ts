import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { jwt } from "better-auth/plugins";
import prisma from "./prisma";
import type { JWTPayload } from "jose";
import { SignJWT } from "jose";
import { getPrivateJWK } from "./service-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";

export const auth = betterAuth({
   baseURL: process.env.SITE_URL,
   emailAndPassword: {
      enabled: true,
   },
   rateLimit: { enabled: false },
   plugins: [
      jwt({
         jwks: {
            remoteUrl: "/api/auth/jwks",
            keyPairConfig: { alg: "EdDSA", crv: "Ed25519" },
         },
         jwt: {
            sign: async (jwtPayload: JWTPayload) => {
               return await new SignJWT(jwtPayload)
                  .setProtectedHeader({
                     alg: "EdDSA",
                     typ: "JWT",
                  })
                  .sign(await getPrivateJWK());
            },
         },
      }),
      {
         id: "invite-code",
         hooks: {
            before: [
               {
                  matcher: (context) => context.path == "/sign-up/email",
                  handler: createAuthMiddleware(async (ctx) => {
                     const body = (await ctx.body) as any;
                     if (!body) {
                        throw new APIError("BAD_REQUEST", {
                           message: "Invalid request",
                        });
                     }
                     if (!body.invite || body.invite == "") {
                        throw new APIError("BAD_REQUEST", {
                           message: "Signup requires invitation",
                        });
                     }

                     const link = await prisma.authLink.findUnique({
                        where: { id: body.invite },
                     });
                     if (link == null) {
                        throw new APIError("BAD_REQUEST", {
                           message: "Invalid or expired invitation",
                        });
                     }
                     if (link.used) {
                        throw new APIError("BAD_REQUEST", {
                           message: "Invalid or expired signup ID",
                        });
                     }

                     const expiration = link.creation;
                     expiration.setMinutes(expiration.getMinutes() + 15);
                     if (new Date() >= expiration) {
                        throw new APIError("BAD_REQUEST", {
                           message: "Invalid or expired signup ID",
                        });
                     }
                     await prisma.authLink.update({
                        where: { id: body.invite },
                        data: { used: true },
                     });
                     ctx.context.invite = body.invite;
                     return ctx;
                  }),
               },
            ],
            after: [
               {
                  matcher: (context) => context.path === "/sign-up/email",
                  handler: createAuthMiddleware(async (ctx) => {
                     if (!ctx.context.newSession || !ctx.context.invite) {
                        throw new APIError("BAD_REQUEST", {
                           message: "Invalid request",
                        });
                     }

                     await prisma.authLink.update({
                        where: { id: ctx.context.invite },
                        data: {
                           used: true,
                           usedBy: ctx.context.newSession?.user.email,
                        },
                     });

                     return ctx;
                  }),
               },
            ],
         },
      },
   ],
   database: prismaAdapter(prisma, {
      provider: "postgresql",
   }),
   user: {
      additionalFields: {
         admin: {
            type: "boolean",
            defaultValue: false,
         },
      },
   },
});
