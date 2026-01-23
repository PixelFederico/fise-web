import { PrismaClient } from "../src/generated/prisma/client";
import * as readline from "readline";
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";

const prisma = new PrismaClient({
   adapter: new PrismaPg({
      connectionString: `postgresql://${process.env.DB_USER}:${process.env.DB_PASSWORD}@${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_NAME}`,
   }),
});

// Create readline interface for user input
const rl = readline.createInterface({
   input: process.stdin,
   output: process.stdout,
});

// Helper function to ask questions
function question(query: any) {
   return new Promise((resolve) => {
      rl.question(query, resolve);
   });
}

async function updateUser() {
   try {
      const email = await question("Enter user email to update: ");

      if (!email || email == "") {
         console.log("Invalid user email.");
         return;
      }

      // Check if user exists
      const existingUser = await prisma.user.findFirst({
         where: { email: email },
      });

      if (!existingUser) {
         console.log(`User with email ${email} not found.`);
         return;
      }

      console.log("\nCurrent user data:");
      console.log(existingUser);
      console.log("\n");

      const adminQuestion = (await question(
         "Should be admin? (y/n): ",
      )) as string;
      if (!adminQuestion) {
         console.log("No admin value provided");
         return;
      }
      const admin = adminQuestion
         .trim()
         .toLowerCase()
         .startsWith("y".toLowerCase());

      const updatedUser = await prisma.user.updateMany({
         where: { email: email },
         data: { admin: admin },
      });
      if (updatedUser.count <= 0) {
         console.error("Error while changing user");
         return;
      }
      if (admin) {
         console.log(`\n${email} is now admin!`);
      } else {
         console.log(`\n${email} is not admin anymore!`);
      }
   } catch (error) {
      console.error("Error updating user:", error);
   } finally {
      rl.close();
      await prisma.$disconnect();
   }
}

// Run the function
updateUser();
