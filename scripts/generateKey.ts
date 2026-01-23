import { generateKeyPairSync } from "crypto";
import { writeFileSync, mkdirSync, existsSync } from "fs";
import { dirname } from "path";

function generateAuthKey() {
   const outputPath = "private/key.pem";

   if (existsSync(outputPath)) {
      console.log("Key already exists, skipping generation");
      return;
   }

   try {
      const dir = dirname(outputPath);
      mkdirSync(dir, { recursive: true });

      const { privateKey } = generateKeyPairSync("ed25519", {
         privateKeyEncoding: {
            type: "pkcs8",
            format: "pem",
         },
         publicKeyEncoding: {
            type: "spki",
            format: "pem",
         },
      });

      writeFileSync(outputPath, privateKey, { mode: 0o600 });
      console.log("Key generated successfully");
   } catch (error) {
      console.error("Error generating key pair:", error);
      throw error;
   }
}

generateAuthKey();
