import { PrismaClient } from "../src/generated/prisma/client";
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";

const prisma = new PrismaClient({
   adapter: new PrismaPg({
      connectionString: `postgresql://${process.env.DB_USER}:${process.env.DB_PASSWORD}@${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_NAME}`,
   }),
});

async function generateLink() {
   const data = await prisma.authLink.create({
      data: {},
   });

   console.log(
      `\nA new temporary access link has been generated: ${process.env.SITE_URL}/signup/${data.id}`,
   );
   console.log("\nThe link will expire in 15 minutes!");
}

generateLink()
   .catch(console.error)
   .finally(() => prisma.$disconnect());
