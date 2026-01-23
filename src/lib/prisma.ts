import "dotenv/config";
import { PrismaClient } from "../generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const globalForPrisma = global as unknown as {
   prisma: PrismaClient;
};

const prisma =
   globalForPrisma.prisma ||
   new PrismaClient({
      adapter: new PrismaPg({
         connectionString: `postgresql://${process.env.DB_USER}:${process.env.DB_PASSWORD}@${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_NAME}`,
      }),
   });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export default prisma;
